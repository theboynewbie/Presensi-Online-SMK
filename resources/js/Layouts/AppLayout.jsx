import React, { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    QrCode,
    Users,
    FileSpreadsheet,
    Settings,
    DatabaseBackup,
    LogOut,
    Menu,
    X,
    CalendarCheck,
    FileText,
    Clock,
    ShieldCheck,
    GraduationCap,
    UserCog,
} from 'lucide-react';

const NAV_BY_ROLE = {
    admin: [
        { label: 'Ringkasan', href: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Kiosk QR Gerbang', href: '/admin/kiosk-qr', icon: QrCode },
        { label: 'Data Guru & Kelas', href: '/admin/guru', icon: GraduationCap },
        { label: 'Data Siswa & Device', href: '/admin/siswa', icon: Users },
        { label: 'Laporan & Ekspor', href: '/admin/laporan', icon: FileSpreadsheet },
        { label: 'Pengaturan Sekolah', href: '/admin/pengaturan', icon: Settings },
        { label: 'Backup & Restore', href: '/admin/backup', icon: DatabaseBackup },
        { label: 'Profil Saya', href: '/profil', icon: UserCog },
    ],
    teacher: [
        { label: 'Jadwal & Kelas', href: '/guru/dashboard', icon: CalendarCheck },
        { label: 'Profil Saya', href: '/profil', icon: UserCog },
    ],
    student: [
        { label: 'Beranda', href: '/siswa/dashboard', icon: LayoutDashboard },
        { label: 'Scan Presensi', href: '/siswa/scan', icon: QrCode },
        { label: 'Izin / Sakit', href: '/siswa/izin', icon: FileText },
        { label: 'Riwayat', href: '/siswa/riwayat', icon: Clock },
        { label: 'Profil Saya', href: '/profil', icon: UserCog },
    ],
    parent: [
        { label: 'Pantau Anak', href: '/orang-tua/dashboard', icon: ShieldCheck },
        { label: 'Profil Saya', href: '/profil', icon: UserCog },
    ],
};

export default function AppLayout({ title, children }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;
    const [mobileOpen, setMobileOpen] = useState(false);

    const navItems = NAV_BY_ROLE[user?.role] || [];
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex md:w-64 md:flex-col bg-[#0f2b5b] text-white shrink-0">
                <div className="px-5 py-5 border-b border-white/10">
                    <div className="text-xs uppercase tracking-wider text-blue-200 font-semibold">SMK Negeri 1 Jember</div>
                    <div className="text-lg font-bold tracking-tight mt-0.5">Presensi Online</div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = currentPath.startsWith(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                                    active
                                        ? 'bg-white text-[#0f2b5b]'
                                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-white/10">
                    <div className="text-sm font-medium truncate">{user?.name}</div>
                    <div className="text-xs text-blue-200 capitalize mb-3">{user?.role}</div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition"
                    >
                        <LogOut className="w-4 h-4" aria-hidden="true" />
                        <span>Keluar</span>
                    </button>
                </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="md:hidden bg-[#0f2b5b] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30">
                <div>
                    <div className="text-xs text-blue-200">SMKN 1 Jember</div>
                    <div className="text-base font-bold">{title || 'Presensi Online'}</div>
                </div>
                <button
                    type="button"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle Menu"
                    className="p-2 rounded-lg bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                    {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
            </header>

            {mobileOpen && (
                <div className="md:hidden fixed inset-x-0 top-[60px] z-40 bg-[#0f2b5b] text-white px-4 pb-4 space-y-1 border-t border-white/10 shadow-xl">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-blue-100 hover:bg-white/10"
                            >
                                <Icon className="w-4 h-4" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-rose-200 hover:bg-white/10"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar ({user?.name})</span>
                    </button>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 min-w-0 pb-24 md:pb-8">
                <div className="hidden md:flex items-center justify-between bg-white border-b border-slate-200 px-6 py-4">
                    <h1 className="text-xl font-bold text-slate-900">{title}</h1>
                    <div className="text-sm text-slate-500">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>

                <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4">
                    {flash?.success && (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                            {flash.error}
                        </div>
                    )}
                    {children}
                </div>
            </main>

            {/* Student Mobile Bottom Navigation */}
            {user?.role === 'student' && (
                <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around z-30">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = currentPath.startsWith(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex flex-col items-center justify-center py-2 px-3 min-h-[56px] text-xs font-medium ${
                                    active ? 'text-[#0f2b5b]' : 'text-slate-500'
                                }`}
                            >
                                <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
            )}
        </div>
    );
}
