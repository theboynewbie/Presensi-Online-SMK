import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

export default function AdminSettings({ setting, geofences }) {
    const form = useForm({
        school_name: setting.school_name,
        latitude: setting.latitude,
        longitude: setting.longitude,
        radius_meters: setting.radius_meters,
        gate_open_time: setting.gate_open_time,
        gate_late_time: setting.gate_late_time,
        gate_close_time: setting.gate_close_time,
        qr_rotation_seconds: setting.qr_rotation_seconds,
        wa_enabled: setting.wa_enabled,
        wa_gateway_url: setting.wa_gateway_url || '',
        wa_gateway_token: setting.wa_gateway_token || '',
        photo_retention_days: setting.photo_retention_days,
        backup_auto_enabled: setting.backup_auto_enabled,
    });

    const geoForm = useForm({
        name: '',
        type: 'pkl',
        latitude: -8.1724,
        longitude: 113.6995,
        radius_meters: 100,
    });

    const saveSettings = (e) => {
        e.preventDefault();
        form.post('/admin/pengaturan');
    };

    const addGeofence = (e) => {
        e.preventDefault();
        geoForm.post('/admin/geofence', { onSuccess: () => geoForm.reset('name') });
    };

    return (
        <AppLayout title="Pengaturan Sekolah & WhatsApp Gateway">
            <Head title="Pengaturan Sekolah" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form onSubmit={saveSettings} className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">Konfigurasi Utama & Anti Titip Absen</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Sekolah</label>
                            <input
                                type="text"
                                value={form.data.school_name}
                                onChange={(e) => form.setData('school_name', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Radius Geofence Utama (meter)</label>
                            <input
                                type="number"
                                value={form.data.radius_meters}
                                onChange={(e) => form.setData('radius_meters', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Latitude Kampus</label>
                            <input
                                type="text"
                                value={form.data.latitude}
                                onChange={(e) => form.setData('latitude', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Longitude Kampus</label>
                            <input
                                type="text"
                                value={form.data.longitude}
                                onChange={(e) => form.setData('longitude', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Jam Batas Terlambat</label>
                            <input
                                type="time"
                                value={form.data.gate_late_time.slice(0, 5)}
                                onChange={(e) => form.setData('gate_late_time', e.target.value + ':00')}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Rotasi Dynamic QR (detik)</label>
                            <input
                                type="number"
                                value={form.data.qr_rotation_seconds}
                                onChange={(e) => form.setData('qr_rotation_seconds', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900">Integrasi WhatsApp Gateway (Orang Tua)</h3>
                        <label className="flex items-center gap-2 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={form.data.wa_enabled}
                                onChange={(e) => form.setData('wa_enabled', e.target.checked)}
                            />
                            <span>Aktifkan pengiriman WhatsApp nyata (jika nonaktif, berjalan di Mode Simulasi)</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="URL Endpoint WA Gateway (mis. https://api.fonnte.com/send)"
                                value={form.data.wa_gateway_url}
                                onChange={(e) => form.setData('wa_gateway_url', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="text"
                                placeholder="API Token WA Gateway"
                                value={form.data.wa_gateway_token}
                                onChange={(e) => form.setData('wa_gateway_token', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Retensi Foto Selfie (Hari)</label>
                            <input
                                type="number"
                                value={form.data.photo_retention_days}
                                onChange={(e) => form.setData('photo_retention_days', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-700 mt-4">
                            <input
                                type="checkbox"
                                checked={form.data.backup_auto_enabled}
                                onChange={(e) => form.setData('backup_auto_enabled', e.target.checked)}
                            />
                            <span>Backup Otomatis Tengah Malam</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="px-6 py-2.5 rounded-lg bg-[#0f2b5b] text-white font-semibold text-sm min-h-[44px]"
                    >
                        Simpan Pengaturan
                    </button>
                </form>

                {/* Geofence Zones */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">Zona Geofence (Sekolah & PKL)</h2>
                    <div className="space-y-2">
                        {geofences.map((g) => (
                            <div key={g.id} className="border border-slate-200 rounded-lg p-3 text-xs">
                                <div className="font-bold text-slate-800">{g.name}</div>
                                <div className="text-slate-500 mt-0.5">
                                    Tipe: {g.type.toUpperCase()} • Radius {g.radius_meters}m
                                </div>
                            </div>
                        ))}
                    </div>

                    <form onSubmit={addGeofence} className="pt-3 border-t border-slate-200 space-y-2.5">
                        <div className="text-xs font-bold text-slate-800">Tambah Zona Baru</div>
                        <input
                            type="text"
                            placeholder="Nama Lokasi (mis. DUDI PT Telkom)"
                            value={geoForm.data.name}
                            onChange={(e) => geoForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            required
                        />
                        <select
                            value={geoForm.data.type}
                            onChange={(e) => geoForm.setData('type', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        >
                            <option value="pkl">Lokasi PKL / DUDI</option>
                            <option value="school">Area Kampus Sekolah</option>
                            <option value="event">Kegiatan Luar</option>
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="text"
                                placeholder="Latitude"
                                value={geoForm.data.latitude}
                                onChange={(e) => geoForm.setData('latitude', e.target.value)}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            />
                            <input
                                type="text"
                                placeholder="Longitude"
                                value={geoForm.data.longitude}
                                onChange={(e) => geoForm.setData('longitude', e.target.value)}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            />
                        </div>
                        <input
                            type="number"
                            placeholder="Radius (meter)"
                            value={geoForm.data.radius_meters}
                            onChange={(e) => geoForm.setData('radius_meters', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button type="submit" className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold min-h-[40px]">
                            Tambah Zona
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
