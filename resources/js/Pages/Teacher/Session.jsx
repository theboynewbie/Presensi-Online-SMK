import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { QRCodeSVG } from 'qrcode.react';
import { Maximize2, Minimize2, Lock } from 'lucide-react';

export default function TeacherSession({ session, students, initialQr }) {
    const [qr, setQr] = useState(initialQr);
    const [countdown, setCountdown] = useState(initialQr?.expires_in || 20);
    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        if (session.status !== 'open') return;

        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    refreshQr();
                    return qr?.rotation_seconds || 20;
                }
                return prev - 1;
            });
        }, 1000);

        const poll = setInterval(() => {
            router.reload({ only: ['students'], preserveScroll: true });
        }, 5000);

        return () => {
            clearInterval(timer);
            clearInterval(poll);
        };
    }, [session.status]);

    const refreshQr = async () => {
        const res = await fetch(`/guru/sesi/${session.id}/qr`);
        if (res.ok) {
            const json = await res.json();
            setQr(json.qr);
            setCountdown(json.qr.expires_in);
        }
    };

    const overrideStatus = (studentId, status) => {
        router.post(`/guru/sesi/${session.id}/override`, { student_id: studentId, status }, { preserveScroll: true });
    };

    const closeSession = () => {
        router.post(`/guru/sesi/${session.id}/tutup`);
    };

    return (
        <AppLayout title={`Sesi: ${session.schedule?.subject?.name || 'Pelajaran'}`}>
            <Head title="Sesi Presensi Kelas" />

            <div className={fullscreen ? 'fixed inset-0 z-50 bg-white p-8 flex flex-col items-center justify-center' : 'grid grid-cols-1 lg:grid-cols-3 gap-5'}>
                {/* Dynamic QR Projector Card */}
                <div className={`bg-white rounded-xl border border-slate-200 p-6 flex flex-col items-center text-center ${fullscreen ? 'max-w-lg w-full shadow-lg' : ''}`}>
                    <div className="flex items-center justify-between w-full mb-4">
                        <div className="text-left">
                            <div className="text-xs text-slate-500">{session.classroom?.name}</div>
                            <div className="text-base font-bold text-slate-900">{session.schedule?.subject?.name}</div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFullscreen(!fullscreen)}
                            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
                            aria-label="Mode Proyektor Layar Penuh"
                        >
                            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                    </div>

                    {session.status === 'open' && qr ? (
                        <>
                            <div className="p-4 bg-white border-2 border-slate-900 rounded-xl">
                                <QRCodeSVG value={qr.payload} size={fullscreen ? 300 : 220} level="M" />
                            </div>
                            <div className="mt-4 text-sm font-semibold text-[#0f2b5b]">
                                QR berganti otomatis dalam {countdown} detik
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                                Siswa wajib scan langsung di kelas menggunakan kamera aplikasi.
                            </p>
                            <button
                                type="button"
                                onClick={closeSession}
                                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold min-h-[44px]"
                            >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Tutup Sesi Presensi</span>
                            </button>
                        </>
                    ) : (
                        <div className="py-10 text-sm text-slate-500">Sesi presensi ini sudah ditutup.</div>
                    )}
                </div>

                {/* Student List & 1-Click Override */}
                {!fullscreen && (
                    <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                            <h2 className="text-sm font-bold text-slate-900">Daftar Kehadiran Siswa ({students.length})</h2>
                            <span className="text-xs text-slate-500">Klik H / S / I / A untuk koreksi manual</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3">Siswa</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Jam Scan</th>
                                        <th className="px-4 py-3">Koreksi Cepat</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {students.map((st) => (
                                        <tr key={st.id}>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-slate-900">{st.name}</div>
                                                <div className="text-xs text-slate-500">NISN {st.nisn}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {st.attendance ? <StatusBadge status={st.attendance.status} /> : <span className="text-xs text-slate-400">Belum Scan</span>}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600">
                                                {st.attendance?.check_in_time
                                                    ? new Date(st.attendance.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                                                    : '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex gap-1">
                                                    {[
                                                        ['present', 'H', 'hover:bg-emerald-100 text-emerald-700'],
                                                        ['sick', 'S', 'hover:bg-sky-100 text-sky-700'],
                                                        ['permit', 'I', 'hover:bg-indigo-100 text-indigo-700'],
                                                        ['alpha', 'A', 'hover:bg-rose-100 text-rose-700'],
                                                    ].map(([statusKey, label, cls]) => (
                                                        <button
                                                            key={statusKey}
                                                            type="button"
                                                            onClick={() => overrideStatus(st.id, statusKey)}
                                                            className={`px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold ${cls}`}
                                                        >
                                                            {label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
