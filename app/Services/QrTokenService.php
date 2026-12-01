<?php

namespace App\Services;

use App\Models\AttendanceSession;
use App\Models\SchoolSetting;
use Illuminate\Support\Facades\Cache;

class QrTokenService
{
    /**
     * Generate a rotating signed QR payload for an open attendance session.
     *
     * @return array{payload: string, expires_in: int, rotation_seconds: int, bucket: int}
     */
    public function generateForSession(AttendanceSession $session): array
    {
        $rotation = max(10, SchoolSetting::current()->qr_rotation_seconds);
        $now = time();
        $bucket = (int) floor($now / $rotation);
        $expiresIn = $rotation - ($now % $rotation);

        $signature = $this->sign($session->id, $bucket);
        $payload = json_encode([
            'sid' => $session->id,
            'b' => $bucket,
            'sig' => $signature,
        ], JSON_THROW_ON_ERROR);

        Cache::put("qr_bucket:{$session->id}:{$bucket}", true, now()->addSeconds($rotation * 2));

        return [
            'payload' => base64_encode($payload),
            'expires_in' => $expiresIn,
            'rotation_seconds' => $rotation,
            'bucket' => $bucket,
        ];
    }

    /**
     * Validate a scanned QR payload against current or immediately preceding time bucket.
     *
     * @return array{valid: bool, session: ?AttendanceSession, message: string}
     */
    public function validatePayload(string $encodedPayload): array
    {
        $decodedJson = base64_decode($encodedPayload, true);
        if ($decodedJson === false) {
            return ['valid' => false, 'session' => null, 'message' => 'Format QR Code tidak dikenali.'];
        }

        $data = json_decode($decodedJson, true);
        if (! is_array($data) || ! isset($data['sid'], $data['b'], $data['sig'])) {
            return ['valid' => false, 'session' => null, 'message' => 'Data QR Code tidak lengkap.'];
        }

        $sessionId = (int) $data['sid'];
        $bucket = (int) $data['b'];
        $signature = (string) $data['sig'];

        $session = AttendanceSession::find($sessionId);
        if (! $session || $session->status !== 'open') {
            return ['valid' => false, 'session' => null, 'message' => 'Sesi presensi sudah ditutup atau tidak ditemukan.'];
        }

        $rotation = max(10, SchoolSetting::current()->qr_rotation_seconds);
        $currentBucket = (int) floor(time() / $rotation);

        // Allow current bucket and 1 previous bucket (grace window for network latency)
        if ($bucket < ($currentBucket - 1) || $bucket > $currentBucket) {
            return ['valid' => false, 'session' => $session, 'message' => 'QR Code sudah kedaluwarsa. Silakan scan QR terbaru di layar.'];
        }

        $expected = $this->sign($sessionId, $bucket);
        if (! hash_equals($expected, $signature)) {
            return ['valid' => false, 'session' => $session, 'message' => 'Tanda tangan keamanan QR Code tidak valid.'];
        }

        return ['valid' => true, 'session' => $session, 'message' => 'QR Code valid.'];
    }

    private function sign(int $sessionId, int $bucket): string
    {
        $secret = (string) config('app.key');

        return substr(hash_hmac('sha256', "{$sessionId}|{$bucket}", $secret), 0, 24);
    }
}
