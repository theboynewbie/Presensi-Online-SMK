<?php

namespace App\Services;

use App\Models\User;

class DeviceBindingService
{
    /**
     * Bind or verify student device_id.
     *
     * @return array{valid: bool, message: string}
     */
    public function verifyOrBind(User $user, string $deviceId, ?string $deviceName = null): array
    {
        if ($user->role !== 'student') {
            return ['valid' => true, 'message' => 'Non-student role.'];
        }

        if (empty($deviceId)) {
            return ['valid' => false, 'message' => 'Identitas perangkat (Device ID) tidak terdeteksi.'];
        }

        if (empty($user->device_id)) {
            $user->update([
                'device_id' => $deviceId,
                'device_name' => $deviceName ?? 'Browser Perangkat Siswa',
                'device_bound_at' => now(),
            ]);

            return ['valid' => true, 'message' => 'Perangkat berhasil didaftarkan ke akun Anda.'];
        }

        if (! hash_equals($user->device_id, $deviceId)) {
            return [
                'valid' => false,
                'message' => 'Akun ini terkunci pada perangkat lain (' . ($user->device_name ?? 'Perangkat Terdaftar') . '). Hubungi Admin/Wali Kelas untuk reset perangkat.',
            ];
        }

        return ['valid' => true, 'message' => 'Perangkat terverifikasi.'];
    }

    public function resetDevice(User $studentUser, ?User $admin = null): void
    {
        $old = ['device_id' => $studentUser->device_id, 'device_name' => $studentUser->device_name];

        $studentUser->update([
            'device_id' => null,
            'device_name' => null,
            'device_bound_at' => null,
        ]);

        ActivityLogService::record(
            'device_reset',
            User::class,
            $studentUser->id,
            $old,
            ['device_id' => null],
            $admin
        );
    }
}
