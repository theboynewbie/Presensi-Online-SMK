import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { Download } from 'lucide-react';

export default function AdminReports({ attendances, classrooms, filters }) {
    const [date, setDate] = useState(filters.date);
    const [classroomId, setClassroomId] = useState(filters.classroom_id || '');
    const [previewPhoto, setPreviewPhoto] = useState(null);

    const applyFilter = (e) => {
        e.preventDefault();
        router.get('/admin/laporan', { date, classroom_id: classroomId }, { preserveState: true });
    };

    return (
        <AppLayout title="Laporan & Audit Presensi">
            <Head title="Laporan Presensi" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <form onSubmit={applyFilter} className="flex flex-wrap items-center gap-2">
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                        value={classroomId}
                        onChange={(e) => setClassroomId(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                        <option value="">Semua Kelas</option>
                        {classrooms.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f2b5b] text-white text-sm font-semibold min-h-[44px]">
                        Tampilkan
                    </button>
                </form>

                <a
                    href={`/admin/laporan/export?date=${date}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold min-h-[44px]"
                >
                    <Download className="w-4 h-4" />
                    <span>Ekspor CSV / Excel</span>
                </a>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {attendances.data.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">Tidak ada data presensi pada tanggal yang dipilih.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Siswa</th>
                                    <th className="px-4 py-3">Kelas</th>
                                    <th className="px-4 py-3">Sesi</th>
                                    <th className="px-4 py-3">Jam Scan</th>
                                    <th className="px-4 py-3">Jarak</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Bukti Selfie</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {attendances.data.map((row) => (
                                    <tr key={row.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900">{row.student?.user?.name}</div>
                                            <div className="text-xs text-slate-500">NISN {row.student?.nisn}</div>
                                        </td>
                                        <td className="px-4 py-3">{row.student?.classroom?.name}</td>
                                        <td className="px-4 py-3">
                                            {row.type === 'gate_in'
                                                ? 'Gerbang Masuk'
                                                : row.type === 'gate_out'
                                                    ? 'Gerbang Pulang'
                                                    : row.session?.schedule?.subject?.name || 'Pelajaran'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.check_in_time
                                                ? new Date(row.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                                                : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-xs">{row.distance_meters != null ? `${Math.round(row.distance_meters)} m` : '-'}</td>
                                        <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                                        <td className="px-4 py-3">
                                            {row.photo_path ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewPhoto(`/storage/${row.photo_path}`)}
                                                    className="text-xs text-[#0f2b5b] font-semibold underline"
                                                >
                                                    Lihat Foto
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400">-</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {previewPhoto && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
                    onClick={() => setPreviewPhoto(null)}
                >
                    <div className="bg-white rounded-xl p-4 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
                        <img src={previewPhoto} alt="Bukti Selfie Presensi" className="w-full rounded-lg" />
                        <button
                            type="button"
                            onClick={() => setPreviewPhoto(null)}
                            className="mt-3 w-full py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
