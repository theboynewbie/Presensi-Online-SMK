import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Smartphone, Upload, Plus, Download } from 'lucide-react';

export default function AdminStudents({ students, classrooms, geofences, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [classroomId, setClassroomId] = useState(filters.classroom_id || '');

    const addForm = useForm({
        name: '',
        nisn: '',
        email: '',
        classroom_id: classrooms[0]?.id || '',
        parent_phone: '',
        is_pkl: false,
        pkl_geofence_id: '',
    });

    const importForm = useForm({
        csv_file: null,
    });

    const applyFilter = (e) => {
        e.preventDefault();
        router.get('/admin/siswa', { search, classroom_id: classroomId }, { preserveState: true });
    };

    const submitAdd = (e) => {
        e.preventDefault();
        addForm.post('/admin/siswa', {
            onSuccess: () => addForm.reset('name', 'nisn', 'email', 'parent_phone'),
        });
    };

    const submitImport = (e) => {
        e.preventDefault();
        importForm.post('/admin/siswa/import', { forceFormData: true });
    };

    const resetDevice = (studentId) => {
        if (confirm('Reset kunci perangkat siswa ini? Siswa dapat mengikat ulang di HP barunya.')) {
            router.post(`/admin/siswa/${studentId}/reset-device`);
        }
    };

    return (
        <AppLayout title="Data Siswa & Device Binding">
            <Head title="Data Siswa" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Add Student & CSV Import */}
                <div className="space-y-5">
                    <form onSubmit={submitAdd} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Plus className="w-4 h-4 text-[#0f2b5b]" />
                            <span>Tambah Siswa Baru</span>
                        </div>
                        <input
                            type="text"
                            placeholder="Nama Lengkap"
                            value={addForm.data.name}
                            onChange={(e) => addForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <input
                            type="text"
                            placeholder="NISN"
                            value={addForm.data.nisn}
                            onChange={(e) => addForm.setData('nisn', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <input
                            type="email"
                            placeholder="Email Siswa"
                            value={addForm.data.email}
                            onChange={(e) => addForm.setData('email', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <select
                            value={addForm.data.classroom_id}
                            onChange={(e) => addForm.setData('classroom_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        >
                            {classrooms.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                        <input
                            type="text"
                            placeholder="No. WA Orang Tua (08...)"
                            value={addForm.data.parent_phone}
                            onChange={(e) => addForm.setData('parent_phone', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        <label className="flex items-center gap-2 text-xs text-slate-700">
                            <input
                                type="checkbox"
                                checked={addForm.data.is_pkl}
                                onChange={(e) => addForm.setData('is_pkl', e.target.checked)}
                            />
                            <span>Siswa sedang PKL / Prakerin</span>
                        </label>
                        {addForm.data.is_pkl && (
                            <select
                                value={addForm.data.pkl_geofence_id}
                                onChange={(e) => addForm.setData('pkl_geofence_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="">Pilih Lokasi DUDI PKL...</option>
                                {geofences.filter((g) => g.type === 'pkl').map((g) => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                ))}
                            </select>
                        )}
                        <button
                            type="submit"
                            disabled={addForm.processing}
                            className="w-full rounded-lg bg-[#0f2b5b] text-white py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                            Simpan Siswa
                        </button>
                    </form>

                    <form onSubmit={submitImport} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                <Upload className="w-4 h-4 text-[#0f2b5b]" />
                                <span>Import Massal (Excel / CSV)</span>
                            </div>
                            <a
                                href="/admin/siswa/template"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2b5b] underline"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span>Template</span>
                            </a>
                        </div>
                        <p className="text-xs text-slate-500">Mendukung <strong>.xlsx</strong> (Excel) & <strong>.csv</strong>. Kolom: NISN, Nama, Email, Nama Kelas, No WA Ortu</p>
                        <input
                            type="file"
                            accept=".xlsx,.csv,.txt"
                            onChange={(e) => importForm.setData('csv_file', e.target.files[0])}
                            className="w-full text-xs"
                            required
                        />
                        <button
                            type="submit"
                            disabled={importForm.processing}
                            className="w-full rounded-lg border border-slate-300 hover:bg-slate-50 py-2 text-sm font-semibold min-h-[44px]"
                        >
                            Upload & Import Siswa
                        </button>
                    </form>
                </div>

                {/* Students Table */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <form onSubmit={applyFilter} className="p-4 border-b border-slate-200 flex flex-wrap gap-2">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau NISN..."
                            className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
                            Filter
                        </button>
                    </form>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Siswa</th>
                                    <th className="px-4 py-3">Kelas</th>
                                    <th className="px-4 py-3">Perangkat</th>
                                    <th className="px-4 py-3">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {students.data.map((st) => (
                                    <tr key={st.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900">{st.user?.name}</div>
                                            <div className="text-xs text-slate-500">NISN {st.nisn} • WA Ortu: {st.parent_phone || '-'}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>{st.classroom?.name}</div>
                                            {st.is_pkl && <span className="text-[11px] text-indigo-700 font-semibold">Mode PKL</span>}
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            {st.user?.device_id ? (
                                                <span className="text-emerald-700 font-medium">Terikat</span>
                                            ) : (
                                                <span className="text-slate-400">Belum terikat</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {st.user?.device_id && (
                                                <button
                                                    type="button"
                                                    onClick={() => resetDevice(st.id)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-medium hover:bg-amber-100"
                                                >
                                                    <Smartphone className="w-3.5 h-3.5" />
                                                    <span>Reset HP</span>
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
