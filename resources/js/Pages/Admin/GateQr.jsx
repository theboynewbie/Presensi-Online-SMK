import React, { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { QRCodeSVG } from 'qrcode.react';

export default function AdminGateQr({ setting }) {
    const [mode, setMode] = useState('gate_in');
    const [tokenData, setTokenData] = useState(null);
    const [countdown, setCountdown] = useState(20);

    const fetchToken = async (selectedMode = mode) => {
        const res = await fetch(`/qr/gate-token?type=${selectedMode}`);
        if (res.ok) {
            const json = await res.json();
            setTokenData(json);
            setCountdown(json.expires_in);
        }
    };

    useEffect(() => {
        fetchToken(mode);
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    fetchToken(mode);
                    return setting.qr_rotation_seconds || 20;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [mode]);

    return (
        <AppLayout title="Kiosk QR Gerbang Sekolah">
            <Head title="Kiosk QR Gerbang" />

            <div className="max-w-xl mx-auto bg-white rounded-xl border border-slate-200 p-6 md:p-8 text-center space-y-5">
                <div className="flex justify-center gap-2">
                    <button
                        type="button"
                        onClick={() => setMode('gate_in')}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold min-h-[44px] ${
                            mode === 'gate_in' ? 'bg-[#0f2b5b] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                        Gerbang Masuk
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('gate_out')}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold min-h-[44px] ${
                            mode === 'gate_out' ? 'bg-[#0f2b5b] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                        Gerbang Pulang
                    </button>
                </div>

                <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{setting.school_name}</div>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                        {mode === 'gate_in' ? 'Presensi Masuk Sekolah' : 'Presensi Pulang Sekolah'}
                    </h2>
                </div>

                {tokenData ? (
                    <div className="flex flex-col items-center">
                        <div className="p-4 border-2 border-slate-900 rounded-xl bg-white">
                            <QRCodeSVG value={tokenData.payload} size={260} level="M" />
                        </div>
                        <div className="mt-4 text-sm font-semibold text-[#0f2b5b]">
                            QR otomatis diperbarui dalam {countdown} detik
                        </div>
                        <div className="mt-2 text-xs text-slate-500">
                            Dilarang memotret QR untuk dikirim ke teman. Sistem memverifikasi waktu token, GPS, dan wajah.
                        </div>
                    </div>
                ) : (
                    <div className="py-12 text-sm text-slate-500">Memuat QR Dinamis...</div>
                )}
            </div>
        </AppLayout>
    );
}
