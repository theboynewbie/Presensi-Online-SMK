import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

const DEMO_ACCOUNTS = [
    { role: 'Admin TU / BK', identifier: 'admin@smkn1jember.sch.id', password: 'password' },
    { role: 'Guru Mapel', identifier: 'guru@smkn1jember.sch.id', password: 'password' },
    { role: 'Siswa (XI TKJ 1)', identifier: 'siswa@smkn1jember.sch.id', password: 'password' },
    { role: 'Orang Tua', identifier: 'ortu@smkn1jember.sch.id', password: 'password' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        identifier: '',
        password: '',
        remember: true,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login');
    };

    const fillDemo = (account) => {
        setData({
            identifier: account.identifier,
            password: account.password,
            remember: true,
        });
    };

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
            <Head title="Masuk" />
            <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-sm p-6 md:p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 rounded-lg bg-[#0f2b5b] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">SMK Negeri 1 Jember</div>
                        <h1 className="text-xl font-bold text-slate-900">Presensi Siswa Online</h1>
                    </div>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="identifier" className="block text-sm font-medium text-slate-700 mb-1">
                            Email, NISN, atau Nomor HP
                        </label>
                        <input
                            id="identifier"
                            type="text"
                            value={data.identifier}
                            onChange={(e) => setData('identifier', e.target.value)}
                            placeholder="contoh: 0071234561 atau email@smkn1jember.sch.id"
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f2b5b] focus:outline-none focus:ring-2 focus:ring-[#0f2b5b]/20"
                            required
                        />
                        {errors.identifier && <p className="mt-1 text-xs text-rose-600">{errors.identifier}</p>}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                            Kata Sandi
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Masukkan kata sandi"
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0f2b5b] focus:outline-none focus:ring-2 focus:ring-[#0f2b5b]/20"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white font-semibold py-2.5 text-sm transition disabled:opacity-60 min-h-[44px]"
                    >
                        {processing ? 'Memproses...' : 'Masuk ke Sistem'}
                    </button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                        Akun Uji Coba Lokal (Klik untuk isi otomatis)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.identifier}
                                type="button"
                                onClick={() => fillDemo(acc)}
                                className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-[#0f2b5b] hover:bg-slate-50 transition"
                            >
                                <div className="text-xs font-semibold text-slate-800">{acc.role}</div>
                                <div className="text-[11px] text-slate-500 truncate">{acc.identifier}</div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
