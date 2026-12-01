<?php

namespace App\Http\Controllers;

use App\Services\AttendanceService;
use App\Services\QrTokenService;
use Illuminate\Http\Request;

class QrDisplayController extends Controller
{
    public function __construct(
        private AttendanceService $attendanceService,
        private QrTokenService $qrTokenService,
    ) {}

    public function gateToken(Request $request)
    {
        $type = $request->query('type') === 'gate_out' ? 'gate_out' : 'gate_in';
        $session = $this->attendanceService->getOrCreateDailyGateSession($type);
        $qr = $this->qrTokenService->generateForSession($session);

        return response()->json([
            'session_id' => $session->id,
            'type' => $type,
            'date' => $session->session_date->format('d M Y'),
            ...$qr,
        ]);
    }
}
