<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\LeaveRequest;
use App\Models\Schedule;
use App\Models\SchoolSetting;
use App\Services\AttendanceService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class StudentController extends Controller
{
    public function __construct(private AttendanceService $attendanceService) {}

    public function dashboard(Request $request)
    {
        $user = $request->user();
        $student = $user->student()->with(['classroom.major', 'pklGeofence'])->firstOrFail();
        $today = now()->toDateString();

        $todayAttendances = Attendance::with(['session.schedule.subject'])
            ->where('student_id', $student->id)
            ->whereDate('attendance_date', $today)
            ->orderBy('check_in_time')
            ->get();

        $schedules = Schedule::with(['subject', 'teacher'])
            ->where('classroom_id', $student->classroom_id)
            ->where('day_of_week', now()->dayOfWeekIso)
            ->orderBy('start_time')
            ->get();

        $summary = [
            'present' => Attendance::where('student_id', $student->id)->where('status', 'present')->count(),
            'late' => Attendance::where('student_id', $student->id)->where('status', 'late')->count(),
            'sick' => Attendance::where('student_id', $student->id)->where('status', 'sick')->count(),
            'permit' => Attendance::where('student_id', $student->id)->where('status', 'permit')->count(),
            'alpha' => Attendance::where('student_id', $student->id)->where('status', 'alpha')->count(),
        ];

        return Inertia::render('Student/Dashboard', [
            'student' => $student,
            'todayAttendances' => $todayAttendances,
            'schedules' => $schedules,
            'summary' => $summary,
        ]);
    }

    public function scan(Request $request)
    {
        $student = $request->user()->student()->with(['classroom', 'pklGeofence'])->firstOrFail();
        $setting = SchoolSetting::current();

        return Inertia::render('Student/Scan', [
            'student' => $student,
            'schoolLocation' => [
                'name' => $student->is_pkl && $student->pklGeofence ? $student->pklGeofence->name : $setting->school_name,
                'latitude' => $student->is_pkl && $student->pklGeofence ? $student->pklGeofence->latitude : $setting->latitude,
                'longitude' => $student->is_pkl && $student->pklGeofence ? $student->pklGeofence->longitude : $setting->longitude,
                'radius_meters' => $student->is_pkl && $student->pklGeofence ? $student->pklGeofence->radius_meters : $setting->radius_meters,
            ],
            'isLocalEnv' => app()->environment('local'),
        ]);
    }

    public function submitAttendance(Request $request)
    {
        $validated = $request->validate([
            'qr_payload' => ['required', 'string'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'accuracy' => ['nullable', 'numeric', 'min:0'],
            'device_id' => ['required', 'string', 'max:191'],
            'device_name' => ['nullable', 'string', 'max:191'],
            'photo_base64' => ['required', 'string'],
        ]);

        $result = $this->attendanceService->submitCheckIn(
            $request->user(),
            $validated['qr_payload'],
            (float) $validated['latitude'],
            (float) $validated['longitude'],
            isset($validated['accuracy']) ? (float) $validated['accuracy'] : null,
            $validated['device_id'],
            $validated['device_name'] ?? null,
            $validated['photo_base64']
        );

        return response()->json([
            'ok' => $result['ok'],
            'message' => $result['message'],
            'attendance' => $result['attendance'] ?? null,
            'zone' => $result['zone'] ?? null,
        ], $result['status_code']);
    }

    public function leaves(Request $request)
    {
        $student = $request->user()->student()->firstOrFail();
        $leaves = LeaveRequest::with('reviewer')
            ->where('student_id', $student->id)
            ->latest()
            ->get();

        return Inertia::render('Student/Leaves', [
            'leaves' => $leaves,
        ]);
    }

    public function storeLeave(Request $request)
    {
        $student = $request->user()->student()->firstOrFail();

        $validated = $request->validate([
            'type' => ['required', 'in:sick,permit'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['required', 'string', 'max:1000'],
            'attachment' => ['nullable', 'image', 'max:2048'],
        ]);

        $path = null;
        if ($request->hasFile('attachment')) {
            $path = $request->file('attachment')->store('leaves', 'public');
        }

        LeaveRequest::create([
            'student_id' => $student->id,
            'type' => $validated['type'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'reason' => $validated['reason'],
            'attachment_path' => $path,
            'status' => 'pending',
        ]);

        return back()->with('success', 'Pengajuan izin berhasil dikirim dan menunggu persetujuan Wali Kelas.');
    }

    public function history(Request $request)
    {
        $student = $request->user()->student()->firstOrFail();
        $attendances = Attendance::with(['session.schedule.subject'])
            ->where('student_id', $student->id)
            ->latest('attendance_date')
            ->latest('check_in_time')
            ->paginate(20);

        return Inertia::render('Student/History', [
            'attendances' => $attendances,
        ]);
    }
}
