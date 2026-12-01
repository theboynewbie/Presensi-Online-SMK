<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\AttendanceSession;
use App\Models\SchoolSetting;
use App\Models\Student;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AttendanceService
{
    public function __construct(
        private GeofenceService $geofenceService,
        private QrTokenService $qrTokenService,
        private DeviceBindingService $deviceBindingService,
        private WhatsappService $whatsappService,
    ) {}

    public function getOrCreateDailyGateSession(string $type): AttendanceSession
    {
        return AttendanceSession::firstOrCreate(
            [
                'type' => $type,
                'session_date' => now()->toDateString(),
                'schedule_id' => null,
            ],
            [
                'status' => 'open',
                'opened_at' => now(),
            ]
        );
    }

    /**
     * Execute 4-layer anti-titip-absen validation and record attendance.
     *
     * @return array{ok: bool, status_code: int, message: string, attendance?: Attendance, zone?: string}
     */
    public function submitCheckIn(
        User $user,
        string $qrPayload,
        float $latitude,
        float $longitude,
        ?float $accuracy,
        string $deviceId,
        ?string $deviceName,
        string $photoBase64
    ): array {
        if ($user->role !== 'student' || ! $user->student) {
            return ['ok' => false, 'status_code' => 403, 'message' => 'Hanya akun siswa yang dapat melakukan presensi.'];
        }

        $student = $user->student()->with(['classroom', 'parentUser', 'pklGeofence'])->first();

        // Layer 1: Device Binding
        $deviceCheck = $this->deviceBindingService->verifyOrBind($user, $deviceId, $deviceName);
        if (! $deviceCheck['valid']) {
            return ['ok' => false, 'status_code' => 403, 'message' => $deviceCheck['message']];
        }

        // Layer 2: Dynamic QR Token
        $qrCheck = $this->qrTokenService->validatePayload($qrPayload);
        if (! $qrCheck['valid'] || ! $qrCheck['session']) {
            return ['ok' => false, 'status_code' => 422, 'message' => $qrCheck['message']];
        }
        $session = $qrCheck['session'];

        // Check classroom match for subject attendance
        if ($session->type === 'subject' && $session->classroom_id && $session->classroom_id !== $student->classroom_id) {
            return ['ok' => false, 'status_code' => 403, 'message' => 'QR Code ini bukan untuk kelas Anda.'];
        }

        // Layer 3: GPS Geofencing
        $geoCheck = $this->geofenceService->validateStudentLocation($student, $latitude, $longitude, $accuracy);
        if (! $geoCheck['valid']) {
            return ['ok' => false, 'status_code' => 422, 'message' => $geoCheck['message']];
        }

        // Layer 4: Duplicate Check
        $exists = Attendance::where('student_id', $student->id)
            ->where('attendance_session_id', $session->id)
            ->exists();

        if ($exists) {
            return ['ok' => false, 'status_code' => 409, 'message' => 'Anda sudah melakukan presensi untuk sesi ini hari ini.'];
        }

        // Layer 5: Store Live Selfie Photo
        $photoPath = $this->storeBase64Photo($photoBase64, $student->nisn);
        if (! $photoPath) {
            return ['ok' => false, 'status_code' => 422, 'message' => 'Foto selfie kamera langsung wajib diambil.'];
        }

        $setting = SchoolSetting::current();
        $now = now();
        $status = 'present';
        $lateMinutes = 0;

        if ($session->type === 'gate_in') {
            $lateThreshold = now()->setTimeFromTimeString($setting->gate_late_time);
            if ($now->greaterThan($lateThreshold)) {
                $status = 'late';
                $lateMinutes = (int) $lateThreshold->diffInMinutes($now);
            }
        } elseif ($session->type === 'subject' && $session->schedule) {
            $startThreshold = now()->setTimeFromTimeString($session->schedule->start_time)->addMinutes(15);
            if ($now->greaterThan($startThreshold)) {
                $status = 'late';
                $lateMinutes = (int) $startThreshold->diffInMinutes($now);
            }
        }

        $attendance = DB::transaction(function () use ($student, $session, $status, $now, $lateMinutes, $latitude, $longitude, $accuracy, $geoCheck, $photoPath, $deviceId) {
            return Attendance::create([
                'student_id' => $student->id,
                'attendance_session_id' => $session->id,
                'attendance_date' => $now->toDateString(),
                'type' => $session->type,
                'status' => $status,
                'check_in_time' => $now,
                'late_minutes' => $lateMinutes,
                'latitude' => $latitude,
                'longitude' => $longitude,
                'accuracy_meters' => $accuracy,
                'distance_meters' => $geoCheck['distance_meters'],
                'photo_path' => $photoPath,
                'device_id_used' => $deviceId,
            ]);
        });

        // Send WhatsApp Notification to Parent
        $timeStr = $now->format('H:i');
        $message = match ($session->type) {
            'gate_in' => $status === 'late'
                ? "[SMKN 1 Jember] Ananda {$user->name} ({$student->classroom->name}) hadir di sekolah pukul {$timeStr} WIB (Terlambat {$lateMinutes} menit)."
                : "[SMKN 1 Jember] Ananda {$user->name} ({$student->classroom->name}) telah hadir di sekolah pukul {$timeStr} WIB.",
            'gate_out' => "[SMKN 1 Jember] Ananda {$user->name} ({$student->classroom->name}) telah melakukan presensi pulang pukul {$timeStr} WIB.",
            'subject' => "[SMKN 1 Jember] Ananda {$user->name} mengikuti pelajaran " . ($session->schedule?->subject?->name ?? 'Kelas') . " pukul {$timeStr} WIB.",
        };

        $this->whatsappService->notifyParent($student, $session->type, $message);

        return [
            'ok' => true,
            'status_code' => 201,
            'message' => 'Presensi berhasil dicatat (' . ($status === 'late' ? "Terlambat {$lateMinutes} menit" : 'Tepat Waktu') . ').',
            'attendance' => $attendance,
            'zone' => $geoCheck['zone_name'],
        ];
    }

    private function storeBase64Photo(string $base64, string $nisn): ?string
    {
        if (empty($base64)) {
            return null;
        }

        if (preg_match('/^data:image\/(\w+);base64,/', $base64, $matches)) {
            $ext = strtolower($matches[1]) === 'png' ? 'png' : 'jpg';
            $raw = substr($base64, strpos($base64, ',') + 1);
            $decoded = base64_decode($raw, true);

            if ($decoded === false || strlen($decoded) < 50) {
                return null;
            }

            $filename = 'attendances/' . now()->format('Y-m-d') . '/' . $nisn . '_' . uniqid() . '.' . $ext;
            Storage::disk('public')->put($filename, $decoded);

            return $filename;
        }

        return null;
    }
}
