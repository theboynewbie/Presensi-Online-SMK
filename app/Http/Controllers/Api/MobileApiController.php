<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Student;
use App\Models\User;
use App\Services\AttendanceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class MobileApiController extends Controller
{
    public function __construct(private AttendanceService $attendanceService) {}

    public function login(Request $request)
    {
        $validated = $request->validate([
            'identifier' => ['required', 'string'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string'],
        ]);

        $identifier = trim($validated['identifier']);
        $user = User::where('email', $identifier)->orWhere('phone', $identifier)->first();

        if (! $user) {
            $student = Student::where('nisn', $identifier)->first();
            $user = $student?->user;
        }

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Kredensial tidak valid.'], 401);
        }

        $token = $user->createToken($validated['device_name'] ?? 'mobile-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'device_id' => $user->device_id,
            ],
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user()->load(['student.classroom', 'children.user']),
        ]);
    }

    public function checkIn(Request $request)
    {
        $validated = $request->validate([
            'qr_payload' => ['required', 'string'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'accuracy' => ['nullable', 'numeric'],
            'device_id' => ['required', 'string'],
            'device_name' => ['nullable', 'string'],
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

        return response()->json($result, $result['status_code']);
    }

    public function parentTimeline(Request $request)
    {
        $user = $request->user();
        if ($user->role !== 'parent') {
            return response()->json(['message' => 'Khusus akun orang tua.'], 403);
        }

        $children = Student::with(['user', 'classroom'])
            ->where('parent_user_id', $user->id)
            ->get()
            ->map(function (Student $child) {
                $today = Attendance::with(['session.schedule.subject'])
                    ->where('student_id', $child->id)
                    ->whereDate('attendance_date', now()->toDateString())
                    ->orderBy('check_in_time')
                    ->get();

                return [
                    'student' => $child,
                    'today_timeline' => $today,
                ];
            });

        return response()->json(['children' => $children]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logout berhasil.']);
    }
}
