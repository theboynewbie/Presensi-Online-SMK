import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { DatabaseBackup, Download, Upload } from 'lucide-react';

export default function AdminBackups({ backups, activityLogs }) {
    const restoreForm = useForm({
        backup_file: null,
    });

    const triggerBackup = () => {
        router.post('/admin/backup/buat');
    };

    const submitRestore = (e) => {
        e.preventDefault();
        if (confirm('PERINGATAN: Restore akan menimpa database saat ini dengan isi file backup. Lanjutkan?')) {
            restoreForm.post('/admin/backup/restore', { forceFormData: true });
        }
    };

    return (
        <AppLayout title="Backup & Restore (Disaster Recovery)">
            <Head title="Backup & Restore" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Actions */}
                <div className="space-y-5">
                    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <h2 className="text-sm font-bold text-slate-900">Buat Cadangan Sekarang</h2>
                        <p className="text-xs text-slate-600">
                            Mencadangkan seluruh database MySQL dan folder foto presensi menjadi satu arsip ZIP siap unduh.
                        </p>
                        <button
                            type="button"
                            onClick={triggerBackup}
                            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                            <DatabaseBackup className="w-4 h-4" />
                            <span>Backup Sekarang</span>
                        </button>
                    </div>

                    <form onSubmit={submitRestore} className="bg-white rounded-xl border border-rose-200 p-5 space-y-3">
                        <h2 className="text-sm font-bold text-rose-800">Restore dari File Backup (.zip)</h2>
                        <p className="text-xs text-slate-600">
                            Gunakan fitur ini saat memulihkan server baru atau setelah terjadi gangguan. Sistem akan masuk mode pemeliharaan sesaat selama proses restore.
                        </p>
                        <input
                            type="file"
                            accept=".zip"
                            onChange={(e) => restoreForm.setData('backup_file', e.target.files[0])}
                            className="w-full text-xs"
                            required
                        />
                        <button
                            type="submit"
                            disabled={restoreForm.processing}
                            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                            <Upload className="w-4 h-4" />
                            <span>{restoreForm.processing ? 'Memulihkan...' : 'Mulai Restore Database'}</span>
                        </button>
                    </form>
                </div>

                {/* Backup History */}
                <div className="lg:col-span-2 space-y-5">
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-200">
                            <h2 className="text-sm font-bold text-slate-900">Riwayat File Backup</h2>
                        </div>
                        {backups.length === 0 ? (
                            <div className="p-6 text-sm text-slate-500">Belum ada file backup. Klik "Backup Sekarang" untuk membuat cadangan pertama.</div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {backups.map((b) => (
                                    <div key={b.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-slate-900">{b.filename}</span>
                                                <StatusBadge status={b.status} />
                                            </div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                {(b.size_bytes / 1024).toFixed(1)} KB • {new Date(b.created_at).toLocaleString('id-ID')}
                                            </div>
                                            {b.notes && <div className="text-xs text-slate-600 mt-0.5">{b.notes}</div>}
                                        </div>
                                        {b.status === 'success' && (
                                            <a
                                                href={`/admin/backup/${b.id}/download`}
                                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>Unduh</span>
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-5">
                        <h2 className="text-sm font-bold text-slate-900 mb-3">Log Audit Sistem</h2>
                        {activityLogs.length === 0 ? (
                            <p className="text-xs text-slate-500">Belum ada log aktivitas.</p>
                        ) : (
                            <div className="space-y-2">
                                {activityLogs.map((log) => (
                                    <div key={log.id} className="text-xs flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                                        <div>
                                            <span className="font-semibold text-slate-800">{log.action}</span>
                                            <span className="text-slate-500"> • {log.user?.name || 'Sistem'}</span>
                                        </div>
                                        <span className="text-slate-400">{new Date(log.created_at).toLocaleString('id-ID')}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
