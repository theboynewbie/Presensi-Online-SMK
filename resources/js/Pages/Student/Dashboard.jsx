import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { QrCode, Smartphone, MapPin, Calendar } from 'lucide-react';

export default function StudentDashboard({ student, todayAttendances, schedules, summary }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const gateIn = todayAttendances.find((a) => a.type === 'gate_in');
    const gateOut = todayAttendances.find((a) => a.type === 'gate_out');

    return (
        <AppLayout title="Beranda Siswa">
            <Head title="Beranda Siswa" />

            {/* Primary CTA Card */}
            <div className="bg-[#0f2b5b] text-white rounded-xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="text-xs text-blue-200 font-medium">
                        {student.classroom?.name} • NISN {student.nisn}
                    </div>
                    <h2 className="text-xl font-bold mt-1">Halo, {user.name}</h2>
                    <p className="text-sm text-blue-100 mt-1">
                        {gateIn
                            ? `Sudah absen masuk pukul ${new Date(gateIn.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB.`
                            : 'Anda belum melakukan presensi masuk hari ini.'}
                    </p>
                </div>

                <Link
                    href="/siswa/scan"
                    className="inline-flex items-center justify-center gap-2 bg-white text-[#0f2b5b] hover:bg-blue-50 font-semibold px-5 py-3 rounded-lg text-sm transition min-h-[48px] shrink-0"
                >
                    <QrCode className="w-5 h-5" aria-hidden="true" />
                    <span>Scan Presensi Sekarang</span>
                </Link>
            </div>

            {/* Device & Zone Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                    <Smartphone className="w-5 h-5 text-[#0f2b5b] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                        <div className="text-sm font-semibold text-slate-900">Status Perangkat (Device Binding)</div>
                        <div className="text-xs text-slate-600 mt-1">
                            {user.device_id
                                ? `Terkunci ke: ${user.device_name || 'Perangkat Terdaftar'} (${user.device_bound_at})`
                                : 'Belum terikat. Perangkat pertama saat Anda absen akan otomatis dikunci ke akun ini.'}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#0f2b5b] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                        <div className="text-sm font-semibold text-slate-900">Zona Presensi</div>
                        <div className="text-xs text-slate-600 mt-1">
                            {student.is_pkl && student.pkl_geofence
                                ? `Mode PKL: ${student.pkl_geofence.name} (Radius ${student.pkl_geofence.radius_meters}m)`
                                : 'Kampus Utama SMK Negeri 1 Jember'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Today's Gate & Subject Schedule */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">Status Gerbang Hari Ini</h3>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between py-2 border-b border-slate-100">
                            <span className="text-sm text-slate-700">Presensi Masuk</span>
                            {gateIn ? (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500">
                                        {new Date(gateIn.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <StatusBadge status={gateIn.status} />
                                </div>
                            ) : (
                                <span className="text-xs text-slate-400">Belum absen</span>
                            )}
                        </div>
                        <div className="flex items-center justify-between py-2">
                            <span className="text-sm text-slate-700">Presensi Pulang</span>
                            {gateOut ? (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500">
                                        {new Date(gateOut.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <StatusBadge status={gateOut.status} />
                                </div>
                            ) : (
                                <span className="text-xs text-slate-400">Belum absen</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <Calendar className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-slate-900">Jadwal Pelajaran Hari Ini</h3>
                    </div>
                    {schedules.length === 0 ? (
                        <p className="text-sm text-slate-500">Tidak ada jadwal pelajaran hari ini.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {schedules.map((sch) => {
                                const att = todayAttendances.find((a) => a.session?.schedule_id === sch.id);
                                return (
                                    <div key={sch.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-800">{sch.subject?.name}</div>
                                            <div className="text-xs text-slate-500">
                                                {sch.start_time.slice(0, 5)} - {sch.end_time.slice(0, 5)} • {sch.room || 'Kelas'}
                                            </div>
                                        </div>
                                        {att ? <StatusBadge status={att.status} /> : <span className="text-xs text-slate-400">Belum scan</span>}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Attendance Summary */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Rekap Kehadiran Keseluruhan</h3>
                <div className="grid grid-cols-5 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-emerald-50">
                        <div className="text-lg font-bold text-emerald-700">{summary.present}</div>
                        <div className="text-xs text-emerald-800">Hadir</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-50">
                        <div className="text-lg font-bold text-amber-700">{summary.late}</div>
                        <div className="text-xs text-amber-800">Telat</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-sky-50">
                        <div className="text-lg font-bold text-sky-700">{summary.sick}</div>
                        <div className="text-xs text-sky-800">Sakit</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-indigo-50">
                        <div className="text-lg font-bold text-indigo-700">{summary.permit}</div>
                        <div className="text-xs text-indigo-800">Izin</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-rose-50">
                        <div className="text-lg font-bold text-rose-700">{summary.alpha}</div>
                        <div className="text-xs text-rose-800">Alpha</div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
