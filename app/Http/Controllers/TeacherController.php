<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AttendanceSession;
use App\Models\Classroom;
use App\Models\LeaveRequest;
use App\Models\Schedule;
use App\Models\Student;
use App\Models\Subject;
use App\Services\ActivityLogService;
use App\Services\AttendanceService;
use App\Services\QrTokenService;
use App\Services\WhatsappService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TeacherController extends Controller
{
    public function __construct(
        private QrTokenService $qrTokenService,
        private AttendanceService $attendanceService,
        private WhatsappService $whatsappService,
    ) {}

    public function dashboard(Request $request)
    {
        $teacher = $request->user();
        $todayDow = now()->dayOfWeekIso;

        $schedules = Schedule::with(['classroom', 'subject'])
            ->where('teacher_id', $teacher->id)
            ->where('day_of_week', $todayDow)
            ->orderBy('start_time')
            ->get();

        $allSchedules = Schedule::with(['classroom', 'subject'])
            ->where('teacher_id', $teacher->id)
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->get();

        $openSessions = AttendanceSession::with(['schedule.subject', 'classroom'])
            ->where('teacher_id', $teacher->id)
            ->where('session_date', now()->toDateString())
            ->orderByDesc('opened_at')
            ->get();

        $homeroomClassIds = Classroom::where('homeroom_teacher_id', $teacher->id)->pluck('id');
        $pendingLeaves = LeaveRequest::with(['student.user', 'student.classroom'])
            ->whereHas('student', fn ($q) => $q->whereIn('classroom_id', $homeroomClassIds))
            ->where('status', 'pending')
            ->latest()
            ->get();

        $students = Student::with(['user', 'classroom'])
            ->orderBy('classroom_id')
            ->get();

        return Inertia::render('Teacher/Dashboard', [
            'schedules' => $schedules,
            'allSchedules' => $allSchedules,
            'openSessions' => $openSessions,
            'pendingLeaves' => $pendingLeaves,
            'classrooms' => Classroom::orderBy('name')->get(),
            'subjects' => Subject::orderBy('name')->get(),
            'students' => $students,
        ]);
    }

    public function storeSchedule(Request $request)
    {
        $validated = $request->validate([
            'classroom_id' => ['required', 'exists:classrooms,id'],
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'new_subject_name' => ['nullable', 'string', 'max:150'],
            'new_subject_code' => ['nullable', 'string', 'max:20'],
            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'start_time' => ['required', 'string'],
            'end_time' => ['required', 'string'],
            'room' => ['nullable', 'string', 'max:50'],
        ]);

        $subjectId = $validated['subject_id'] ?? null;

        if (! $subjectId) {
            if (empty($validated['new_subject_name'])) {
                return back()->withErrors(['new_subject_name' => 'Pilih mata pelajaran atau tulis nama mata pelajaran baru.']);
            }
            $code = strtoupper(trim($validated['new_subject_code'] ?: substr(preg_replace('/[^A-Za-z0-9]/', '', $validated['new_subject_name']), 0, 6) . rand(10, 99)));
            $subject = Subject::firstOrCreate(
                ['code' => $code],
                ['name' => trim($validated['new_subject_name'])]
            );
            $subjectId = $subject->id;
        }

        $schedule = Schedule::create([
            'classroom_id' => $validated['classroom_id'],
            'subject_id' => $subjectId,
            'teacher_id' => $request->user()->id,
            'day_of_week' => $validated['day_of_week'],
            'start_time' => strlen($validated['start_time']) === 5 ? $validated['start_time'] . ':00' : $validated['start_time'],
            'end_time' => strlen($validated['end_time']) === 5 ? $validated['end_time'] . ':00' : $validated['end_time'],
            'room' => $validated['room'] ?? null,
        ]);

        ActivityLogService::record('teacher_schedule_created', Schedule::class, $schedule->id, null, $schedule->toArray(), $request->user());

        return back()->with('success', 'Mata pelajaran dan jadwal mengajar berhasil ditambahkan.');
    }

    public function destroySchedule(Request $request, Schedule $schedule)
    {
        if ($schedule->teacher_id !== $request->user()->id && $request->user()->role !== 'admin') {
            abort(403);
        }

        $schedule->delete();

        return back()->with('success', 'Jadwal mengajar berhasil dihapus.');
    }

    public function manualGateAttendance(Request $request)
    {
        $validated = $request->validate([
            'student_id' => ['required', 'exists:students,id'],
            'type' => ['required', 'in:gate_in,gate_out'],
            'status' => ['required', 'in:present,late,sick,permit,alpha'],
            'notes' => ['required', 'string', 'max:255'],
        ]);

        $student = Student::with(['user', 'classroom', 'parentUser'])->findOrFail($validated['student_id']);
        $session = $this->attendanceService->getOrCreateDailyGateSession($validated['type']);

        $existing = Attendance::where('student_id', $student->id)
            ->where('attendance_session_id', $session->id)
            ->first();

        $attendance = Attendance::updateOrCreate(
            [
                'student_id' => $student->id,
                'attendance_session_id' => $session->id,
            ],
            [
                'attendance_date' => $session->session_date,
                'type' => $validated['type'],
                'status' => $validated['status'],
                'check_in_time' => $existing?->check_in_time ?? now(),
                'verified_by' => $request->user()->id,
                'notes' => $validated['notes'],
            ]
        );

        ActivityLogService::record(
            'manual_gate_attendance',
            Attendance::class,
            $attendance->id,
            ['status' => $existing?->status],
            ['status' => $validated['status'], 'notes' => $validated['notes']],
            $request->user()
        );

        $timeStr = now()->format('H:i');
        $label = $validated['type'] === 'gate_in' ? 'masuk sekolah' : 'pulang sekolah';
        $this->whatsappService->notifyParent(
            $student,
            $validated['type'],
            "[SMKN 1 Jember] Ananda {$student->user->name} ({$student->classroom->name}) dicatat {$label} secara manual oleh Guru pukul {$timeStr} WIB. Ket: {$validated['notes']}"
        );

        return back()->with('success', "Presensi manual untuk {$student->user->name} berhasil dicatat.");
    }

    public function openSession(Request $request, Schedule $schedule)
    {
        if ($schedule->teacher_id !== $request->user()->id && $request->user()->role !== 'admin') {
            abort(403, 'Anda bukan pengajar jadwal ini.');
        }

        $session = AttendanceSession::firstOrCreate(
            [
                'type' => 'subject',
                'schedule_id' => $schedule->id,
                'session_date' => now()->toDateString(),
            ],
            [
                'classroom_id' => $schedule->classroom_id,
                'teacher_id' => $request->user()->id,
                'status' => 'open',
                'opened_at' => now(),
            ]
        );

        if ($session->status === 'closed') {
            $session->update(['status' => 'open', 'closed_at' => null]);
        }

        return redirect()->route('teacher.session.show', $session);
    }

    public function showSession(Request $request, AttendanceSession $session)
    {
        $session->load(['schedule.subject', 'classroom']);

        $students = Student::with(['user'])
            ->where('classroom_id', $session->classroom_id)
            ->get()
            ->map(function (Student $student) use ($session) {
                $attendance = Attendance::where('attendance_session_id', $session->id)
                    ->where('student_id', $student->id)
                    ->first();

                return [
                    'id' => $student->id,
                    'nisn' => $student->nisn,
                    'name' => $student->user->name,
                    'attendance' => $attendance,
                ];
            });

        $qr = $session->status === 'open' ? $this->qrTokenService->generateForSession($session) : null;

        return Inertia::render('Teacher/Session', [
            'session' => $session,
            'students' => $students,
            'initialQr' => $qr,
        ]);
    }

    public function sessionQr(AttendanceSession $session)
    {
        if ($session->status !== 'open') {
            return response()->json(['message' => 'Sesi sudah ditutup.'], 422);
        }

        $attendances = Attendance::with('student.user')
            ->where('attendance_session_id', $session->id)
            ->latest('check_in_time')
            ->get();

        return response()->json([
            'qr' => $this->qrTokenService->generateForSession($session),
            'attendances' => $attendances,
        ]);
    }

    public function closeSession(AttendanceSession $session)
    {
        $session->update([
            'status' => 'closed',
            'closed_at' => now(),
        ]);

        return back()->with('success', 'Sesi presensi telah ditutup.');
    }

    public function overrideAttendance(Request $request, AttendanceSession $session)
    {
        $validated = $request->validate([
            'student_id' => ['required', 'exists:students,id'],
            'status' => ['required', 'in:present,late,sick,permit,alpha'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $existing = Attendance::where('attendance_session_id', $session->id)
            ->where('student_id', $validated['student_id'])
            ->first();

        $oldStatus = $existing?->status;

        $attendance = Attendance::updateOrCreate(
            [
                'student_id' => $validated['student_id'],
                'attendance_session_id' => $session->id,
            ],
            [
                'attendance_date' => $session->session_date,
                'type' => $session->type,
                'status' => $validated['status'],
                'check_in_time' => $existing?->check_in_time ?? now(),
                'verified_by' => $request->user()->id,
                'notes' => $validated['notes'] ?? 'Koreksi manual oleh Guru',
            ]
        );

        ActivityLogService::record(
            'attendance_manual_override',
            Attendance::class,
            $attendance->id,
            ['status' => $oldStatus],
            ['status' => $validated['status'], 'notes' => $validated['notes'] ?? null],
            $request->user()
        );

        return back()->with('success', 'Status kehadiran siswa berhasil diperbarui.');
    }

    public function reviewLeave(Request $request, LeaveRequest $leaveRequest)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'review_notes' => ['nullable', 'string', 'max:500'],
        ]);

        $leaveRequest->update([
            'status' => $validated['status'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'review_notes' => $validated['review_notes'] ?? null,
        ]);

        ActivityLogService::record(
            'leave_request_' . $validated['status'],
            LeaveRequest::class,
            $leaveRequest->id,
            ['status' => 'pending'],
            ['status' => $validated['status']],
            $request->user()
        );

        return back()->with('success', 'Pengajuan izin siswa telah diproses.');
    }
}
