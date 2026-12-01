import React from 'react';

const STATUS_MAP = {
    present: { label: 'Hadir', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    late: { label: 'Terlambat', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    sick: { label: 'Sakit', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
    permit: { label: 'Izin', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    alpha: { label: 'Alpha', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    pending: { label: 'Menunggu', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    approved: { label: 'Disetujui', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    rejected: { label: 'Ditolak', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    active: { label: 'Aktif', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    inactive: { label: 'Nonaktif', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    open: { label: 'Aktif', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    closed: { label: 'Ditutup', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
    success: { label: 'Berhasil', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    failed: { label: 'Gagal', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    sent: { label: 'Terkirim', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    simulated: { label: 'Simulasi', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
};

export default function StatusBadge({ status }) {
    const item = STATUS_MAP[status] || { label: status || '-', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${item.cls}`}>
            {item.label}
        </span>
    );
}
