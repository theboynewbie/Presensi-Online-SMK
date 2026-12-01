import React from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { Clock, MessageSquare, BookOpen } from 'lucide-react';

export default function ParentDashboard({ children, selectedChild, timeline, todaySchedules, monthlySummary, whatsappLogs }) {
    const switchChild = (id) => {
        router.get('/orang-tua/dashboard', { student_id: id }, { preserveState: true });
    };

    return (
        <AppLayout title="Portal Pantau Orang Tua">
            <Head title="Pantau Kehadiran Anak" />

            {children.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-600">
                    Akun Anda belum terhubung dengan data siswa. Hubungi Admin TU SMKN 1 Jember.
                </div>
            ) : (
                <>
                    {/* Child Selector & Identity */}
                    <div className="bg-[#0f2b5b] text-white rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div className="text-xs text-blue-200">Memantau Ananda</div>
                            <h2 className="text-xl font-bold mt-0.5">{selectedChild?.user?.name}</h2>
                            <div className="text-sm text-blue-100 mt-0.5">
                                {selectedChild?.classroom?.name} • NISN {selectedChild?.nisn}
                            </div>
                        </div>

                        {children.length > 1 && (
                            <select
                                value={selectedChild?.id}
                                onChange={(e) => switchChild(e.target.value)}
                                className="rounded-lg bg-white text-slate-900 px-3 py-2 text-sm font-medium"
                            >
                                {children.map((c) => (
                                    <option key={c.id} value={c.id}>{c.user?.name} ({c.classroom?.name})</option>
                                ))}
                            </select>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {/* Vertical Timeline Today */}
                        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Clock className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-slate-900">Timeline Aktivitas Anak Hari Ini</h3>
                            </div>

                            {timeline.length === 0 ? (
                                <p className="text-sm text-slate-500">Ananda belum melakukan presensi hari ini.</p>
                            ) : (
                                <div className="space-y-4 border-l-2 border-slate-200 ml-2 pl-4">
                                    {timeline.map((item) => (
                                        <div key={item.id} className="relative">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="text-sm font-bold text-slate-900">
                                                    {item.type === 'gate_in'
                                                        ? 'Hadir di Gerbang Sekolah'
                                                        : item.type === 'gate_out'
                                                            ? 'Presensi Pulang Sekolah'
                                                            : `Mengikuti Pelajaran: ${item.session?.schedule?.subject?.name || 'Kelas'}`}
                                                </div>
                                                <StatusBadge status={item.status} />
                                            </div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                Pukul {item.check_in_time ? new Date(item.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} WIB
                                                {item.distance_meters != null ? ` • Jarak ${Math.round(item.distance_meters)}m dari titik sekolah` : ''}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Today's Class Schedule */}
                            <div className="mt-6 pt-5 border-t border-slate-200">
                                <div className="flex items-center gap-2 mb-3">
                                    <BookOpen className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Jadwal Pelajaran Hari Ini</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {todaySchedules.map((sch) => {
                                        const attended = timeline.find((t) => t.session?.schedule_id === sch.id);
                                        return (
                                            <div key={sch.id} className="border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                                                <div>
                                                    <div className="text-xs font-bold text-slate-800">{sch.subject?.name}</div>
                                                    <div className="text-[11px] text-slate-500">{sch.start_time.slice(0, 5)} - {sch.end_time.slice(0, 5)}</div>
                                                </div>
                                                {attended ? <StatusBadge status={attended.status} /> : <span className="text-xs text-slate-400">Belum</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Monthly Summary & WhatsApp Logs */}
                        <div className="space-y-5">
                            <div className="bg-white rounded-xl border border-slate-200 p-5">
                                <h3 className="text-sm font-bold text-slate-900 mb-3">Rekap Bulan Ini</h3>
                                <div className="grid grid-cols-2 gap-2.5 text-center">
                                    <div className="p-3 rounded-lg bg-emerald-50">
                                        <div className="text-lg font-bold text-emerald-700">{monthlySummary.present}</div>
                                        <div className="text-xs text-emerald-800">Hadir</div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-amber-50">
                                        <div className="text-lg font-bold text-amber-700">{monthlySummary.late}</div>
                                        <div className="text-xs text-amber-800">Terlambat</div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-sky-50">
                                        <div className="text-lg font-bold text-sky-700">{monthlySummary.sick + monthlySummary.permit}</div>
                                        <div className="text-xs text-sky-800">Sakit / Izin</div>
                                    </div>
                                    <div className="p-3 rounded-lg bg-rose-50">
                                        <div className="text-lg font-bold text-rose-700">{monthlySummary.alpha}</div>
                                        <div className="text-xs text-rose-800">Alpha</div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl border border-slate-200 p-5">
                                <div className="flex items-center gap-2 mb-3">
                                    <MessageSquare className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                                    <h3 className="text-sm font-bold text-slate-900">Riwayat Notifikasi WhatsApp</h3>
                                </div>
                                {whatsappLogs.length === 0 ? (
                                    <p className="text-xs text-slate-500">Belum ada notifikasi yang dikirim.</p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {whatsappLogs.map((log) => (
                                            <div key={log.id} className="border border-slate-200 rounded-lg p-2.5 text-xs">
                                                <div className="flex items-center justify-between mb-1">
                                                    <StatusBadge status={log.status} />
                                                    <span className="text-[11px] text-slate-400">
                                                        {new Date(log.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p className="text-slate-700">{log.message}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </AppLayout>
    );
}
