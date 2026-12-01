<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\BackupRecord;
use App\Models\Classroom;
use App\Models\Geofence;
use App\Models\Major;
use App\Models\SchoolSetting;
use App\Models\Student;
use App\Models\User;
use App\Models\WhatsappLog;
use App\Services\ActivityLogService;
use App\Services\BackupService;
use App\Services\DeviceBindingService;
use App\Services\SpreadsheetImportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function __construct(
        private DeviceBindingService $deviceBindingService,
        private BackupService $backupService,
        private SpreadsheetImportService $spreadsheetImportService,
    ) {}

    public function dashboard()
    {
        $today = now()->toDateString();
        $totalStudents = Student::count();

        $gateInToday = Attendance::whereDate('attendance_date', $today)
            ->where('type', 'gate_in')
            ->get();

        $checkedInIds = $gateInToday->pluck('student_id')->all();

        $absentStudents = Student::with(['user', 'classroom'])
            ->whereNotIn('id', $checkedInIds)
            ->take(15)
            ->get();

        $boundDevicesCount = User::where('role', 'student')->whereNotNull('device_id')->count();
        $latestBackup = BackupRecord::latest()->first();
        $recentLogs = ActivityLog::with('user')->latest()->take(8)->get();
        $recentWa = WhatsappLog::with('student.user')->latest()->take(6)->get();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total_students' => $totalStudents,
                'present_today' => $gateInToday->where('status', 'present')->count(),
                'late_today' => $gateInToday->where('status', 'late')->count(),
                'not_checked_in' => max(0, $totalStudents - count($checkedInIds)),
                'bound_devices' => $boundDevicesCount,
            ],
            'absentStudents' => $absentStudents,
            'latestBackup' => $latestBackup,
            'recentLogs' => $recentLogs,
            'recentWa' => $recentWa,
        ]);
    }

    public function gateQr()
    {
        return Inertia::render('Admin/GateQr', [
            'setting' => SchoolSetting::current(),
        ]);
    }

    public function teachers()
    {
        $teachers = User::where('role', 'teacher')
            ->latest()
            ->get()
            ->map(function (User $teacher) {
                $teacher->homeroom_classes = Classroom::where('homeroom_teacher_id', $teacher->id)->pluck('name');
                return $teacher;
            });

        return Inertia::render('Admin/Teachers', [
            'teachers' => $teachers,
            'classrooms' => Classroom::with(['major', 'homeroomTeacher'])->orderBy('name')->get(),
            'majors' => Major::orderBy('name')->get(),
        ]);
    }

    public function storeTeacher(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['nullable', 'string', 'min:6'],
        ]);

        $teacher = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make(($validated['password'] ?? null) ?: 'password'),
            'role' => 'teacher',
            'is_active' => true,
        ]);

        ActivityLogService::record('teacher_created', User::class, $teacher->id, null, ['name' => $teacher->name, 'email' => $teacher->email], $request->user());

        return back()->with('success', "Akun guru {$teacher->name} berhasil ditambahkan.");
    }

    public function toggleTeacherStatus(Request $request, User $user)
    {
        if ($user->role !== 'teacher') {
            abort(404);
        }

        $user->update(['is_active' => ! $user->is_active]);

        ActivityLogService::record('teacher_status_toggled', User::class, $user->id, null, ['is_active' => $user->is_active], $request->user());

        return back()->with('success', "Status akun {$user->name} diperbarui.");
    }

    public function resetTeacherPassword(Request $request, User $user)
    {
        if ($user->role !== 'teacher') {
            abort(404);
        }

        $user->update(['password' => Hash::make('password')]);

        ActivityLogService::record('teacher_password_reset', User::class, $user->id, null, ['email' => $user->email], $request->user());

        return back()->with('success', "Kata sandi {$user->name} berhasil direset menjadi: password");
    }

    public function destroyTeacher(Request $request, User $user)
    {
        if ($user->role !== 'teacher') {
            abort(404);
        }

        $name = $user->name;
        $userId = $user->id;
        $user->delete();

        ActivityLogService::record('teacher_deleted', User::class, $userId, ['name' => $name], null, $request->user());

        return back()->with('success', "Data guru {$name} berhasil dihapus.");
    }

    public function importTeachers(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,csv,txt', 'max:5120'],
        ]);

        $rows = $this->spreadsheetImportService->parseRows($request->file('file'));
        $imported = 0;

        foreach ($rows as $index => $row) {
            if ($index === 0 || count($row) < 2) {
                continue;
            }

            $name = trim($row[0] ?? '');
            $email = trim($row[1] ?? '');
            $phone = trim($row[2] ?? '');
            $password = trim($row[3] ?? '');

            if ($name === '' || $email === '' || User::where('email', $email)->exists()) {
                continue;
            }

            User::create([
                'name' => $name,
                'email' => $email,
                'phone' => $phone !== '' ? $phone : null,
                'password' => Hash::make($password !== '' ? $password : 'password'),
                'role' => 'teacher',
                'is_active' => true,
            ]);
            $imported++;
        }

        ActivityLogService::record('teachers_imported', null, null, null, ['imported' => $imported], $request->user());

        return back()->with('success', "{$imported} data guru berhasil diimpor dari file.");
    }

    public function downloadTeacherTemplate(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Nama Guru', 'Email', 'No WA', 'Password (Opsional)']);
            fputcsv($out, ['Drs. Ahmad Fauzi', 'ahmad.fauzi@smkn1jember.sch.id', '081234567800', 'password']);
            fclose($out);
        }, 'template_import_guru_smkn1.csv');
    }

    public function storeClassroom(Request $request)
    {
        $validated = $request->validate([
            'major_id' => ['required', 'exists:majors,id'],
            'name' => ['required', 'string', 'max:100'],
            'grade_level' => ['required', 'integer', 'in:10,11,12'],
            'homeroom_teacher_id' => ['nullable', 'exists:users,id'],
        ]);

        $classroom = Classroom::create($validated);

        ActivityLogService::record('classroom_created', Classroom::class, $classroom->id, null, $validated, $request->user());

        return back()->with('success', "Kelas {$classroom->name} berhasil ditambahkan.");
    }

    public function students(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $classroomId = $request->query('classroom_id');

        $students = Student::with(['user', 'classroom.major', 'pklGeofence'])
            ->when($search !== '', function ($q) use ($search) {
                $q->where('nisn', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%"));
            })
            ->when($classroomId, fn ($q) => $q->where('classroom_id', $classroomId))
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Students', [
            'students' => $students,
            'classrooms' => Classroom::with('major')->orderBy('name')->get(),
            'geofences' => Geofence::where('is_active', true)->get(),
            'filters' => ['search' => $search, 'classroom_id' => $classroomId],
        ]);
    }

    public function storeStudent(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nisn' => ['required', 'string', 'max:30', 'unique:students,nisn'],
            'email' => ['required', 'email', 'unique:users,email'],
            'classroom_id' => ['required', 'exists:classrooms,id'],
            'parent_phone' => ['nullable', 'string', 'max:20'],
            'is_pkl' => ['boolean'],
            'pkl_geofence_id' => ['nullable', 'exists:geofences,id'],
        ]);

        DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make('password'),
                'role' => 'student',
            ]);

            Student::create([
                'user_id' => $user->id,
                'nisn' => $validated['nisn'],
                'classroom_id' => $validated['classroom_id'],
                'parent_phone' => $validated['parent_phone'] ?? null,
                'is_pkl' => $validated['is_pkl'] ?? false,
                'pkl_geofence_id' => $validated['pkl_geofence_id'] ?? null,
            ]);
        });

        return back()->with('success', 'Data siswa berhasil ditambahkan (password default: password).');
    }

    public function importStudents(Request $request)
    {
        $request->validate([
            'csv_file' => ['required', 'file', 'mimes:xlsx,csv,txt', 'max:5120'],
        ]);

        $rows = $this->spreadsheetImportService->parseRows($request->file('csv_file'));
        $imported = 0;
        $defaultClassroom = Classroom::first();

        foreach ($rows as $index => $row) {
            if ($index === 0 || count($row) < 3) {
                continue;
            }
            $nisn = trim($row[0] ?? '');
            $name = trim($row[1] ?? '');
            $email = trim($row[2] ?? '');
            $classroomName = trim($row[3] ?? '');
            $parentPhone = trim($row[4] ?? '');

            if ($nisn === '' || $email === '' || Student::where('nisn', $nisn)->exists() || User::where('email', $email)->exists()) {
                continue;
            }

            $classroom = $classroomName !== ''
                ? Classroom::where('name', $classroomName)->first() ?? $defaultClassroom
                : $defaultClassroom;

            if (! $classroom) {
                continue;
            }

            DB::transaction(function () use ($nisn, $name, $email, $classroom, $parentPhone, &$imported) {
                $user = User::create([
                    'name' => $name,
                    'email' => $email,
                    'password' => Hash::make('password'),
                    'role' => 'student',
                ]);

                Student::create([
                    'user_id' => $user->id,
                    'nisn' => $nisn,
                    'classroom_id' => $classroom->id,
                    'parent_phone' => $parentPhone !== '' ? $parentPhone : null,
                ]);
                $imported++;
            });
        }

        return back()->with('success', "{$imported} siswa berhasil diimpor.");
    }

    public function downloadStudentTemplate(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['NISN', 'Nama Siswa', 'Email', 'Nama Kelas', 'No WA Orang Tua']);
            fputcsv($out, ['0071234999', 'Siti Rahma', 'siti.rahma@smkn1jember.sch.id', 'XI TKJ 1', '081234567899']);
            fclose($out);
        }, 'template_import_siswa_smkn1.csv');
    }

    public function resetDevice(Request $request, Student $student)
    {
        $this->deviceBindingService->resetDevice($student->user, $request->user());

        return back()->with('success', "Device binding untuk {$student->user->name} berhasil direset.");
    }

    public function reports(Request $request)
    {
        $date = $request->query('date', now()->toDateString());
        $classroomId = $request->query('classroom_id');

        $attendances = Attendance::with(['student.user', 'student.classroom', 'session.schedule.subject'])
            ->whereDate('attendance_date', $date)
            ->when($classroomId, fn ($q) => $q->whereHas('student', fn ($sq) => $sq->where('classroom_id', $classroomId)))
            ->latest('check_in_time')
            ->paginate(30)
            ->withQueryString();

        return Inertia::render('Admin/Reports', [
            'attendances' => $attendances,
            'classrooms' => Classroom::orderBy('name')->get(),
            'filters' => ['date' => $date, 'classroom_id' => $classroomId],
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $date = $request->query('date', now()->toDateString());
        $rows = Attendance::with(['student.user', 'student.classroom', 'session.schedule.subject'])
            ->whereDate('attendance_date', $date)
            ->orderBy('check_in_time')
            ->get();

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Tanggal', 'NISN', 'Nama Siswa', 'Kelas', 'Jenis', 'Mata Pelajaran', 'Status', 'Jam Scan', 'Telat (Menit)', 'Jarak (Meter)']);
            foreach ($rows as $row) {
                fputcsv($out, [
                    $row->attendance_date?->format('Y-m-d'),
                    $row->student?->nisn,
                    $row->student?->user?->name,
                    $row->student?->classroom?->name,
                    $row->type,
                    $row->session?->schedule?->subject?->name ?? 'Gerbang',
                    $row->status,
                    $row->check_in_time?->format('H:i:s'),
                    $row->late_minutes,
                    $row->distance_meters,
                ]);
            }
            fclose($out);
        }, "rekap_presensi_{$date}.csv");
    }

    public function settings()
    {
        return Inertia::render('Admin/Settings', [
            'setting' => SchoolSetting::current(),
            'geofences' => Geofence::orderBy('type')->get(),
        ]);
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'school_name' => ['required', 'string', 'max:255'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'radius_meters' => ['required', 'integer', 'min:20', 'max:5000'],
            'gate_open_time' => ['required', 'string'],
            'gate_late_time' => ['required', 'string'],
            'gate_close_time' => ['required', 'string'],
            'qr_rotation_seconds' => ['required', 'integer', 'min:10', 'max:120'],
            'wa_enabled' => ['boolean'],
            'wa_gateway_url' => ['nullable', 'string', 'max:255'],
            'wa_gateway_token' => ['nullable', 'string', 'max:255'],
            'photo_retention_days' => ['required', 'integer', 'min:7', 'max:365'],
            'backup_auto_enabled' => ['boolean'],
        ]);

        $setting = SchoolSetting::current();
        $setting->update($validated);

        ActivityLogService::record('school_settings_updated', SchoolSetting::class, $setting->id, null, $validated, $request->user());

        return back()->with('success', 'Pengaturan sekolah dan anti-titip-absen berhasil disimpan.');
    }

    public function storeGeofence(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:school,pkl,event'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'radius_meters' => ['required', 'integer', 'min:20', 'max:5000'],
        ]);

        Geofence::create($validated);

        return back()->with('success', 'Zona Geofence baru berhasil ditambahkan.');
    }

    public function backups()
    {
        return Inertia::render('Admin/Backups', [
            'backups' => BackupRecord::with('creator')->latest()->get(),
            'activityLogs' => ActivityLog::with('user')->latest()->take(20)->get(),
        ]);
    }

    public function createBackup(Request $request)
    {
        $record = $this->backupService->createBackup($request->user());

        return $record->status === 'success'
            ? back()->with('success', "Backup {$record->filename} berhasil dibuat.")
            : back()->with('error', "Backup gagal: {$record->notes}");
    }

    public function downloadBackup(BackupRecord $backup)
    {
        $path = $this->backupService->backupDirectory() . DIRECTORY_SEPARATOR . $backup->filename;
        if (! File::exists($path)) {
            return back()->with('error', 'File backup tidak ditemukan di server.');
        }

        return response()->download($path);
    }

    public function restoreBackup(Request $request)
    {
        $request->validate([
            'backup_file' => ['required', 'file', 'mimes:zip', 'max:102400'],
        ]);

        $path = $request->file('backup_file')->getRealPath();

        try {
            $this->backupService->restoreFromZip($path, $request->user());

            return back()->with('success', 'Restore database & file storage berhasil diselesaikan.');
        } catch (\Throwable $e) {
            return back()->with('error', 'Restore gagal: ' . $e->getMessage());
        }
    }
}
