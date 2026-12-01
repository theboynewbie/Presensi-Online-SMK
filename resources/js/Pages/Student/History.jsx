import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';

export default function StudentHistory({ attendances }) {
    const rows = attendances?.data || [];

    return (
        <AppLayout title="Riwayat Presensi">
            <Head title="Riwayat Presensi" />

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                    <h2 className="text-sm font-bold text-slate-900">Catatan Kehadiran Anda</h2>
                </div>

                {rows.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">Belum ada riwayat presensi yang tercatat.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Tanggal</th>
                                    <th className="px-4 py-3">Sesi</th>
                                    <th className="px-4 py-3">Jam Scan</th>
                                    <th className="px-4 py-3">Jarak</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((row) => (
                                    <tr key={row.id}>
                                        <td className="px-4 py-3">{row.attendance_date?.slice(0, 10)}</td>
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
                                        <td className="px-4 py-3">{row.distance_meters != null ? `${Math.round(row.distance_meters)} m` : '-'}</td>
                                        <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
