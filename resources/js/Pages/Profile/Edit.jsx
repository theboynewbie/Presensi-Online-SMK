import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { UserCog, KeyRound } from 'lucide-react';

export default function ProfileEdit() {
    const { auth } = usePage().props;
    const user = auth.user;

    const profileForm = useForm({
        name: user?.name || '',
        nip: user?.nip || '',
        nisn: user?.nisn || '',
        email: user?.email || '',
        phone: user?.phone || '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitProfile = (e) => {
        e.preventDefault();
        profileForm.post('/profil', { preserveScroll: true });
    };

    const submitPassword = (e) => {
        e.preventDefault();
        passwordForm.post('/profil/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AppLayout title="Profil Saya">
            <Head title="Profil Saya" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Profile Info Form */}
                <form onSubmit={submitProfile} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <UserCog className="w-4 h-4 text-[#0f2b5b]" />
                        <span>Informasi Profil Saya</span>
                    </div>

                    <div>
                        <label htmlFor="name" className="block text-xs font-medium text-slate-700 mb-1">
                            Nama Lengkap & Gelar
                        </label>
                        <input
                            id="name"
                            type="text"
                            value={profileForm.data.name}
                            onChange={(e) => profileForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        {profileForm.errors.name && <p className="text-xs text-rose-600 mt-1">{profileForm.errors.name}</p>}
                    </div>

                    {user?.role === 'student' ? (
                        <div>
                            <label htmlFor="nisn" className="block text-xs font-medium text-slate-700 mb-1">
                                NISN
                            </label>
                            <input
                                id="nisn"
                                type="text"
                                placeholder="Contoh: 0071234561"
                                value={profileForm.data.nisn}
                                onChange={(e) => profileForm.setData('nisn', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                            {profileForm.errors.nisn && <p className="text-xs text-rose-600 mt-1">{profileForm.errors.nisn}</p>}
                        </div>
                    ) : user?.role !== 'parent' && (
                        <div>
                            <label htmlFor="nip" className="block text-xs font-medium text-slate-700 mb-1">
                                NIP / NUPTK
                            </label>
                            <input
                                id="nip"
                                type="text"
                                placeholder="Contoh: 198504122010011012"
                                value={profileForm.data.nip}
                                onChange={(e) => profileForm.setData('nip', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            {profileForm.errors.nip && <p className="text-xs text-rose-600 mt-1">{profileForm.errors.nip}</p>}
                        </div>
                    )}

                    <div>
                        <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1">
                            Email Login
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={profileForm.data.email}
                            onChange={(e) => profileForm.setData('email', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        {profileForm.errors.email && <p className="text-xs text-rose-600 mt-1">{profileForm.errors.email}</p>}
                    </div>

                    <div>
                        <label htmlFor="phone" className="block text-xs font-medium text-slate-700 mb-1">
                            Nomor HP / WhatsApp
                        </label>
                        <input
                            id="phone"
                            type="text"
                            placeholder="0812..."
                            value={profileForm.data.phone}
                            onChange={(e) => profileForm.setData('phone', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        {profileForm.errors.phone && <p className="text-xs text-rose-600 mt-1">{profileForm.errors.phone}</p>}
                    </div>

                    <button
                        type="submit"
                        disabled={profileForm.processing}
                        className="w-full rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                        {profileForm.processing ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                    </button>
                </form>

                {/* Change Password Form */}
                <form onSubmit={submitPassword} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <KeyRound className="w-4 h-4 text-[#0f2b5b]" />
                        <span>Ganti Kata Sandi</span>
                    </div>

                    <div>
                        <label htmlFor="current_password" className="block text-xs font-medium text-slate-700 mb-1">
                            Kata Sandi Saat Ini
                        </label>
                        <input
                            id="current_password"
                            type="password"
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        {passwordForm.errors.current_password && (
                            <p className="text-xs text-rose-600 mt-1">{passwordForm.errors.current_password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1">
                            Kata Sandi Baru (minimal 6 karakter)
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={passwordForm.data.password}
                            onChange={(e) => passwordForm.setData('password', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        {passwordForm.errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{passwordForm.errors.password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-xs font-medium text-slate-700 mb-1">
                            Konfirmasi Kata Sandi Baru
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            value={passwordForm.data.password_confirmation}
                            onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={passwordForm.processing}
                        className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                        {passwordForm.processing ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
