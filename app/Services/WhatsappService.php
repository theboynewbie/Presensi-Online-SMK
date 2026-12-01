<?php

namespace App\Services;

use App\Models\SchoolSetting;
use App\Models\Student;
use App\Models\WhatsappLog;
use Illuminate\Support\Facades\Http;

class WhatsappService
{
    public function notifyParent(Student $student, string $eventType, string $message): WhatsappLog
    {
        $phone = $student->parent_phone ?: $student->parentUser?->phone;
        $parentName = $student->parentUser?->name ?? 'Orang Tua / Wali Murid';

        if (empty($phone)) {
            return WhatsappLog::create([
                'recipient_phone' => '-',
                'recipient_name' => $parentName,
                'student_id' => $student->id,
                'event_type' => $eventType,
                'message' => $message,
                'status' => 'failed',
                'provider_response' => 'Nomor WhatsApp orang tua belum diisi.',
            ]);
        }

        $setting = SchoolSetting::current();

        if (! $setting->wa_enabled || empty($setting->wa_gateway_url)) {
            return WhatsappLog::create([
                'recipient_phone' => $phone,
                'recipient_name' => $parentName,
                'student_id' => $student->id,
                'event_type' => $eventType,
                'message' => $message,
                'status' => 'simulated',
                'provider_response' => 'Mode Simulasi Lokal (WA Gateway belum diaktifkan).',
                'sent_at' => now(),
            ]);
        }

        try {
            $response = Http::timeout(10)
                ->withHeaders([
                    'Authorization' => $setting->wa_gateway_token ?? '',
                ])
                ->post($setting->wa_gateway_url, [
                    'target' => $phone,
                    'message' => $message,
                ]);

            $ok = $response->successful();

            return WhatsappLog::create([
                'recipient_phone' => $phone,
                'recipient_name' => $parentName,
                'student_id' => $student->id,
                'event_type' => $eventType,
                'message' => $message,
                'status' => $ok ? 'sent' : 'failed',
                'provider_response' => substr($response->body(), 0, 500),
                'sent_at' => $ok ? now() : null,
            ]);
        } catch (\Throwable $e) {
            return WhatsappLog::create([
                'recipient_phone' => $phone,
                'recipient_name' => $parentName,
                'student_id' => $student->id,
                'event_type' => $eventType,
                'message' => $message,
                'status' => 'failed',
                'provider_response' => $e->getMessage(),
            ]);
        }
    }
}
