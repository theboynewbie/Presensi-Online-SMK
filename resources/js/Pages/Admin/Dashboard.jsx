import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { QrCode, Users, DatabaseBackup, AlertCircle } from 'lucide-react';

export default function AdminDashboard({ stats, absentStudents, latestBackup, recentLogs, recentWa }) {
    return (
        <AppLayout title="Dashboard Admin TU / BK">
            <Head title="Dashboard Admin" />

            {/* Actionable Morning Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Total Siswa</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total_students}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-emerald-700">Hadir Tepat Waktu</div>
                    <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.present_today}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-amber-700">Terlambat</div>
                    <div className="text-2xl font-bold text-amber-700 mt-1">{stats.late_today}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-rose-700">Belum Absen Masuk</div>
                    <div className="text-2xl font-bold text-rose-700 mt-1">{stats.not_checked_in}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Perangkat Terikat</div>
                    <div className="text-2xl font-bold text-[#0f2b5b] mt-1">{stats.bound_devices}</div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/admin/kiosk-qr" className="bg-[#0f2b5b] text-white rounded-xl p-4 flex items-center gap-3 hover:bg-[#173d7a] transition">
                    <QrCode className="w-6 h-6 shrink-0" />
                    <div>
                        <div className="text-sm font-bold">Buka Kiosk QR Gerbang</div>
                        <div className="text-xs text-blue-200">Tampilkan Dynamic QR Masuk / Pulang</div>
                    </div>
                </Link>
                <Link href="/admin/siswa" className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-[#0f2b5b] transition">
                    <Users className="w-6 h-6 text-[#0f2b5b] shrink-0" />
                    <div>
                        <div className="text-sm font-bold text-slate-900">Kelola Siswa & Reset HP</div>
                        <div className="text-xs text-slate-500">Import CSV & reset device binding</div>
                    </div>
                </Link>
                <Link href="/admin/backup" className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-[#0f2b5b] transition">
                    <DatabaseBackup className="w-6 h-6 text-[#0f2b5b] shrink-0" />
                    <div>
                        <div className="text-sm font-bold text-slate-900">Backup & Restore</div>
                        <div className="text-xs text-slate-500">
                            {latestBackup ? `Terakhir: ${new Date(latestBackup.created_at).toLocaleString('id-ID')}` : 'Belum ada backup'}
                        </div>
                    </div>
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Students Not Checked In Today */}
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        <h2 className="text-sm font-bold text-slate-900">Siswa Belum Presensi Masuk Hari Ini</h2>
                    </div>
                    {absentStudents.length === 0 ? (
                        <p className="text-sm text-emerald-700">Semua siswa sudah melakukan presensi masuk hari ini.</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {absentStudents.map((st) => (
                                <div key={st.id} className="py-2.5 flex items-center justify-between text-sm">
                                    <div>
                                        <div className="font-medium text-slate-900">{st.user?.name}</div>
                                        <div className="text-xs text-slate-500">{st.classroom?.name} • NISN {st.nisn}</div>
                                    </div>
                                    <span className="text-xs text-slate-500">{st.parent_phone || '-'}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent WhatsApp & Audit Logs */}
                <div className="space-y-5">
                    <div className="bg-white rounded-xl border border-slate-200 p-5">
                        <h2 className="text-sm font-bold text-slate-900 mb-3">Log Notifikasi WhatsApp Terbaru</h2>
                        {recentWa.length === 0 ? (
                            <p className="text-xs text-slate-500">Belum ada notifikasi WhatsApp hari ini.</p>
                        ) : (
                            <div className="space-y-2">
                                {recentWa.map((wa) => (
                                    <div key={wa.id} className="text-xs border border-slate-100 rounded-lg p-2.5">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-slate-800">{wa.recipient_phone}</span>
                                            <StatusBadge status={wa.status} />
                                        </div>
                                        <p className="text-slate-600">{wa.message}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-5">
                        <h2 className="text-sm font-bold text-slate-900 mb-3">Audit Trail Aktivitas</h2>
                        {recentLogs.length === 0 ? (
                            <p className="text-xs text-slate-500">Belum ada catatan aktivitas sensitif.</p>
                        ) : (
                            <div className="space-y-2">
                                {recentLogs.map((log) => (
                                    <div key={log.id} className="text-xs flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                                        <div>
                                            <span className="font-semibold text-slate-800">{log.action}</span>
                                            <span className="text-slate-500"> oleh {log.user?.name || 'Sistem'}</span>
                                        </div>
                                        <span className="text-slate-400">{new Date(log.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
