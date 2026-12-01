import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';

export default function StudentLeaves({ leaves }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        type: 'sick',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        reason: '',
        attachment: null,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/siswa/izin', {
            forceFormData: true,
            onSuccess: () => reset('reason', 'attachment'),
        });
    };

    return (
        <AppLayout title="Pengajuan Izin & Sakit">
            <Head title="Izin & Sakit" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={submit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">Ajukan Izin / Sakit Baru</h2>

                    <div>
                        <label htmlFor="type" className="block text-xs font-medium text-slate-700 mb-1">Jenis</label>
                        <select
                            id="type"
                            value={data.type}
                            onChange={(e) => setData('type', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        >
                            <option value="sick">Sakit</option>
                            <option value="permit">Izin</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="start_date" className="block text-xs font-medium text-slate-700 mb-1">Mulai</label>
                            <input
                                id="start_date"
                                type="date"
                                value={data.start_date}
                                onChange={(e) => setData('start_date', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="end_date" className="block text-xs font-medium text-slate-700 mb-1">Sampai</label>
                            <input
                                id="end_date"
                                type="date"
                                value={data.end_date}
                                onChange={(e) => setData('end_date', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="reason" className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
                        <textarea
                            id="reason"
                            rows={3}
                            value={data.reason}
                            onChange={(e) => setData('reason', e.target.value)}
                            placeholder="Tuliskan alasan sakit atau izin..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        {errors.reason && <p className="text-xs text-rose-600 mt-1">{errors.reason}</p>}
                    </div>

                    <div>
                        <label htmlFor="attachment" className="block text-xs font-medium text-slate-700 mb-1">
                            Foto Surat Dokter / Izin Orang Tua (Opsional)
                        </label>
                        <input
                            id="attachment"
                            type="file"
                            accept="image/*"
                            onChange={(e) => setData('attachment', e.target.files[0])}
                            className="w-full text-xs text-slate-600"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white font-semibold py-2.5 text-sm min-h-[44px]"
                    >
                        {processing ? 'Mengirim...' : 'Kirim Pengajuan'}
                    </button>
                </form>

                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-4">Riwayat Pengajuan Izin</h2>
                    {leaves.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada pengajuan izin atau sakit.</p>
                    ) : (
                        <div className="space-y-3">
                            {leaves.map((item) => (
                                <div key={item.id} className="border border-slate-200 rounded-lg p-3.5 flex items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <StatusBadge status={item.type} />
                                            <span className="text-xs font-medium text-slate-700">
                                                {item.start_date?.slice(0, 10)} s/d {item.end_date?.slice(0, 10)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-800 mt-1.5">{item.reason}</p>
                                    </div>
                                    <StatusBadge status={item.status} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
