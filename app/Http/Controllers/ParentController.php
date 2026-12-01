<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\LeaveRequest;
use App\Models\Schedule;
use App\Models\Student;
use App\Models\WhatsappLog;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ParentController extends Controller
{
    public function dashboard(Request $request)
    {
        $user = $request->user();
        $children = Student::with(['user', 'classroom.major', 'pklGeofence'])
            ->where('parent_user_id', $user->id)
            ->get();

        $selectedChildId = (int) $request->query('student_id', $children->first()?->id ?? 0);
        $child = $children->firstWhere('id', $selectedChildId) ?? $children->first();

        $timeline = collect();
        $todaySchedules = collect();
        $monthlySummary = ['present' => 0, 'late' => 0, 'sick' => 0, 'permit' => 0, 'alpha' => 0];
        $whatsappLogs = collect();
        $leaves = collect();

        if ($child) {
            $today = now()->toDateString();

            $timeline = Attendance::with(['session.schedule.subject', 'session.teacher'])
                ->where('student_id', $child->id)
                ->whereDate('attendance_date', $today)
                ->orderBy('check_in_time')
                ->get();

            $todaySchedules = Schedule::with(['subject', 'teacher'])
                ->where('classroom_id', $child->classroom_id)
                ->where('day_of_week', now()->dayOfWeekIso)
                ->orderBy('start_time')
                ->get();

            $monthStart = now()->startOfMonth()->toDateString();
            $monthlySummary = [
                'present' => Attendance::where('student_id', $child->id)->where('attendance_date', '>=', $monthStart)->where('status', 'present')->count(),
                'late' => Attendance::where('student_id', $child->id)->where('attendance_date', '>=', $monthStart)->where('status', 'late')->count(),
                'sick' => Attendance::where('student_id', $child->id)->where('attendance_date', '>=', $monthStart)->where('status', 'sick')->count(),
                'permit' => Attendance::where('student_id', $child->id)->where('attendance_date', '>=', $monthStart)->where('status', 'permit')->count(),
                'alpha' => Attendance::where('student_id', $child->id)->where('attendance_date', '>=', $monthStart)->where('status', 'alpha')->count(),
            ];

            $whatsappLogs = WhatsappLog::where('student_id', $child->id)->latest()->take(10)->get();
            $leaves = LeaveRequest::where('student_id', $child->id)->latest()->take(5)->get();
        }

        return Inertia::render('Parent/Dashboard', [
            'children' => $children,
            'selectedChild' => $child,
            'timeline' => $timeline,
            'todaySchedules' => $todaySchedules,
            'monthlySummary' => $monthlySummary,
            'whatsappLogs' => $whatsappLogs,
            'leaves' => $leaves,
        ]);
    }
}
