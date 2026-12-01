import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { Plus, UserPlus, Upload, Download, KeyRound, Trash2 } from 'lucide-react';

export default function AdminTeachers({ teachers, classrooms, majors }) {
    const teacherForm = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
    });

    const importForm = useForm({
        file: null,
    });

    const classForm = useForm({
        major_id: majors[0]?.id || '',
        grade_level: 10,
        name: '',
        homeroom_teacher_id: teachers[0]?.id || '',
    });

    const submitTeacher = (e) => {
        e.preventDefault();
        teacherForm.post('/admin/guru', {
            preserveScroll: true,
            onSuccess: () => teacherForm.reset('name', 'email', 'phone', 'password'),
        });
    };

    const submitImport = (e) => {
        e.preventDefault();
        importForm.post('/admin/guru/import', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const submitClass = (e) => {
        e.preventDefault();
        classForm.post('/admin/kelas', {
            preserveScroll: true,
            onSuccess: () => classForm.reset('name'),
        });
    };

    const toggleStatus = (id) => {
        router.post(`/admin/guru/${id}/toggle`, {}, { preserveScroll: true });
    };

    const resetPassword = (t) => {
        if (confirm(`Reset kata sandi guru "${t.name}" menjadi "password"?`)) {
            router.post(`/admin/guru/${t.id}/reset-password`, {}, { preserveScroll: true });
        }
    };

    const deleteTeacher = (t) => {
        if (confirm(`Hapus permanen data guru "${t.name}"?`)) {
            router.delete(`/admin/guru/${t.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="Data Guru & Kelas">
            <Head title="Data Guru & Kelas" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Left Forms */}
                <div className="space-y-5">
                    <form onSubmit={submitTeacher} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <UserPlus className="w-4 h-4 text-[#0f2b5b]" />
                            <span>Tambah Data Guru</span>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap & Gelar</label>
                            <input
                                type="text"
                                placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd"
                                value={teacherForm.data.name}
                                onChange={(e) => teacherForm.setData('name', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Email Login Guru</label>
                            <input
                                type="email"
                                placeholder="nama@smkn1jember.sch.id"
                                value={teacherForm.data.email}
                                onChange={(e) => teacherForm.setData('email', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                            {teacherForm.errors.email && <p className="text-xs text-rose-600 mt-1">{teacherForm.errors.email}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">No. HP / WhatsApp</label>
                            <input
                                type="text"
                                placeholder="0812..."
                                value={teacherForm.data.phone}
                                onChange={(e) => teacherForm.setData('phone', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi (Opsional, default: password)</label>
                            <input
                                type="password"
                                placeholder="Minimal 6 karakter"
                                value={teacherForm.data.password}
                                onChange={(e) => teacherForm.setData('password', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={teacherForm.processing}
                            className="w-full rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                            Simpan Data Guru
                        </button>
                    </form>

                    {/* Excel / CSV Import for Teachers */}
                    <form onSubmit={submitImport} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                <Upload className="w-4 h-4 text-[#0f2b5b]" />
                                <span>Import Guru (Excel / CSV)</span>
                            </div>
                            <a
                                href="/admin/guru/template"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2b5b] underline"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span>Template</span>
                            </a>
                        </div>
                        <p className="text-xs text-slate-500">
                            Mendukung file <strong>.xlsx</strong> (Excel) dan <strong>.csv</strong>. Kolom: Nama Guru, Email, No WA, Password.
                        </p>
                        <input
                            type="file"
                            accept=".xlsx,.csv,.txt"
                            onChange={(e) => importForm.setData('file', e.target.files[0])}
                            className="w-full text-xs"
                            required
                        />
                        <button
                            type="submit"
                            disabled={importForm.processing}
                            className="w-full rounded-lg border border-slate-300 hover:bg-slate-50 py-2 text-sm font-semibold min-h-[44px]"
                        >
                            {importForm.processing ? 'Mengimpor...' : 'Upload & Import Guru'}
                        </button>
                    </form>

                    <form onSubmit={submitClass} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Plus className="w-4 h-4 text-[#0f2b5b]" />
                            <span>Tambah Kelas & Wali Kelas</span>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Jurusan / Kompetensi Keahlian</label>
                            <select
                                value={classForm.data.major_id}
                                onChange={(e) => classForm.setData('major_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                {majors.map((m) => (
                                    <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Tingkat</label>
                                <select
                                    value={classForm.data.grade_level}
                                    onChange={(e) => classForm.setData('grade_level', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    <option value={10}>Kelas X</option>
                                    <option value={11}>Kelas XI</option>
                                    <option value={12}>Kelas XII</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Kelas</label>
                                <input
                                    type="text"
                                    placeholder="XII TKJ 2"
                                    value={classForm.data.name}
                                    onChange={(e) => classForm.setData('name', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Wali Kelas</label>
                            <select
                                value={classForm.data.homeroom_teacher_id}
                                onChange={(e) => classForm.setData('homeroom_teacher_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="">Belum ditentukan</option>
                                {teachers.map((t) => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                ))}
                            </select>
                        </div>
                        <button
                            type="submit"
                            disabled={classForm.processing}
                            className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                            Simpan Kelas Baru
                        </button>
                    </form>
                </div>

                {/* Right Tables */}
                <div className="lg:col-span-2 space-y-5">
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-200">
                            <h2 className="text-sm font-bold text-slate-900">Daftar Guru Terdaftar ({teachers.length})</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3">Nama Guru</th>
                                        <th className="px-4 py-3">Kontak</th>
                                        <th className="px-4 py-3">Wali Kelas</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {teachers.map((t) => (
                                        <tr key={t.id}>
                                            <td className="px-4 py-3 font-medium text-slate-900">{t.name}</td>
                                            <td className="px-4 py-3 text-xs text-slate-600">
                                                <div>{t.email}</div>
                                                <div>{t.phone || '-'}</div>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-700">
                                                {t.homeroom_classes?.length ? t.homeroom_classes.join(', ') : '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge status={t.is_active ? 'active' : 'inactive'} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(t.id)}
                                                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium"
                                                    >
                                                        {t.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => resetPassword(t)}
                                                        title="Reset Password ke default"
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-medium"
                                                    >
                                                        <KeyRound className="w-3.5 h-3.5" />
                                                        <span>Reset PW</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteTeacher(t)}
                                                        title="Hapus Akun Guru"
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-200">
                            <h2 className="text-sm font-bold text-slate-900">Daftar Kelas & Wali Kelas ({classrooms.length})</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3">Kelas</th>
                                        <th className="px-4 py-3">Jurusan</th>
                                        <th className="px-4 py-3">Wali Kelas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {classrooms.map((c) => (
                                        <tr key={c.id}>
                                            <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                                            <td className="px-4 py-3 text-xs text-slate-600">{c.major?.name}</td>
                                            <td className="px-4 py-3 text-xs text-slate-700">{c.homeroom_teacher?.name || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
