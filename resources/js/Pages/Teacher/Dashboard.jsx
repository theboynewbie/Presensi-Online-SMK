import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import StatusBadge from '../../Components/StatusBadge';
import { Play, QrCode, Check, X, Plus, Trash2, UserCheck } from 'lucide-react';

const DAYS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
];

export default function TeacherDashboard({ schedules, allSchedules = [], openSessions, pendingLeaves, classrooms = [], subjects = [], students = [] }) {
    const [useNewSubject, setUseNewSubject] = useState(false);

    const scheduleForm = useForm({
        classroom_id: classrooms[0]?.id || '',
        subject_id: subjects[0]?.id || '',
        new_subject_name: '',
        new_subject_code: '',
        day_of_week: new Date().getDay() || 1,
        start_time: '07:15',
        end_time: '09:30',
        room: '',
    });

    const manualForm = useForm({
        student_id: students[0]?.id || '',
        type: 'gate_in',
        status: 'present',
        notes: 'HP siswa mengalami kendala / rusak',
    });

    const openSession = (scheduleId) => {
        router.post(`/guru/jadwal/${scheduleId}/buka`);
    };

    const reviewLeave = (id, status) => {
        router.post(`/guru/izin/${id}/review`, { status });
    };

    const submitSchedule = (e) => {
        e.preventDefault();
        if (useNewSubject) {
            scheduleForm.setData('subject_id', '');
        }
        scheduleForm.post('/guru/jadwal', {
            preserveScroll: true,
            onSuccess: () => scheduleForm.reset('new_subject_name', 'new_subject_code', 'room'),
        });
    };

    const deleteSchedule = (id) => {
        if (confirm('Hapus jadwal mengajar ini?')) {
            router.delete(`/guru/jadwal/${id}`, { preserveScroll: true });
        }
    };

    const submitManual = (e) => {
        e.preventDefault();
        manualForm.post('/guru/presensi-manual', { preserveScroll: true });
    };

    return (
        <AppLayout title="Dashboard Guru & Wali Kelas">
            <Head title="Dashboard Guru" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Today's Schedules */}
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">Jadwal Mengajar Hari Ini</h2>
                    {schedules.length === 0 ? (
                        <p className="text-sm text-slate-500">Tidak ada jadwal mengajar hari ini. Tambahkan jadwal di form bawah.</p>
                    ) : (
                        <div className="space-y-3">
                            {schedules.map((sch) => (
                                <div key={sch.id} className="border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-bold text-slate-900">{sch.subject?.name}</div>
                                        <div className="text-xs text-slate-600 mt-0.5">
                                            Kelas {sch.classroom?.name} • {sch.start_time.slice(0, 5)} - {sch.end_time.slice(0, 5)} • {sch.room || 'Kelas'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => openSession(sch.id)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white text-xs font-semibold min-h-[44px] shrink-0"
                                    >
                                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Buka Sesi QR</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <p className="text-[11px] text-slate-500 mt-3">
                        Tips: Klik <strong>Buka Sesi QR</strong> untuk menampilkan QR dinamis kelas sekaligus tombol absen manual (H/S/I/A) per siswa.
                    </p>
                </div>

                {/* Today's Sessions */}
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">Sesi Presensi Hari Ini</h2>
                    {openSessions.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada sesi presensi yang dibuka hari ini.</p>
                    ) : (
                        <div className="space-y-3">
                            {openSessions.map((ses) => (
                                <div key={ses.id} className="border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-slate-900">
                                                {ses.schedule?.subject?.name || 'Sesi Kelas'}
                                            </span>
                                            <StatusBadge status={ses.status} />
                                        </div>
                                        <div className="text-xs text-slate-500 mt-0.5">{ses.classroom?.name}</div>
                                    </div>
                                    <Link
                                        href={`/guru/sesi/${ses.id}`}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold min-h-[44px]"
                                    >
                                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Kelola & Absen Manual</span>
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Add Subject/Schedule & Emergency Manual Gate Attendance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <form onSubmit={submitSchedule} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Plus className="w-4 h-4 text-[#0f2b5b]" />
                            <span>Tambah Mata Pelajaran & Jadwal Mengajar</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                const next = !useNewSubject;
                                setUseNewSubject(next);
                                scheduleForm.setData('subject_id', next ? '' : (subjects[0]?.id || ''));
                            }}
                            className="text-xs font-semibold text-[#0f2b5b] underline"
                        >
                            {useNewSubject ? 'Pilih dari Daftar Mapel' : '+ Buat Mapel Baru'}
                        </button>
                    </div>

                    {useNewSubject ? (
                        <div className="grid grid-cols-3 gap-2">
                            <input
                                type="text"
                                placeholder="Kode (mis. IOT)"
                                value={scheduleForm.data.new_subject_code}
                                onChange={(e) => scheduleForm.setData('new_subject_code', e.target.value)}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="text"
                                placeholder="Nama Mata Pelajaran Baru"
                                value={scheduleForm.data.new_subject_name}
                                onChange={(e) => scheduleForm.setData('new_subject_name', e.target.value)}
                                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                        </div>
                    ) : (
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Mata Pelajaran</label>
                            <select
                                value={scheduleForm.data.subject_id}
                                onChange={(e) => scheduleForm.setData('subject_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                {subjects.map((sub) => (
                                    <option key={sub.id} value={sub.id}>{sub.code} - {sub.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                            <select
                                value={scheduleForm.data.classroom_id}
                                onChange={(e) => scheduleForm.setData('classroom_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                {classrooms.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Hari</label>
                            <select
                                value={scheduleForm.data.day_of_week}
                                onChange={(e) => scheduleForm.setData('day_of_week', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                {DAYS.map((d) => (
                                    <option key={d.value} value={d.value}>{d.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Mulai</label>
                            <input
                                type="time"
                                value={scheduleForm.data.start_time}
                                onChange={(e) => scheduleForm.setData('start_time', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Selesai</label>
                            <input
                                type="time"
                                value={scheduleForm.data.end_time}
                                onChange={(e) => scheduleForm.setData('end_time', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Ruang/Lab</label>
                            <input
                                type="text"
                                placeholder="Lab 1"
                                value={scheduleForm.data.room}
                                onChange={(e) => scheduleForm.setData('room', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={scheduleForm.processing}
                        className="w-full rounded-lg bg-[#0f2b5b] hover:bg-[#173d7a] text-white py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                        Simpan Jadwal Mengajar
                    </button>

                    {allSchedules.length > 0 && (
                        <div className="pt-3 border-t border-slate-200 space-y-1.5 max-h-40 overflow-y-auto">
                            <div className="text-xs font-semibold text-slate-500">Semua Jadwal Anda:</div>
                            {allSchedules.map((s) => (
                                <div key={s.id} className="flex items-center justify-between text-xs py-1">
                                    <span>
                                        {DAYS.find((d) => d.value === s.day_of_week)?.label} • {s.subject?.name} ({s.classroom?.name}) {s.start_time.slice(0, 5)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => deleteSchedule(s.id)}
                                        className="text-rose-600 hover:text-rose-800 p-1"
                                        aria-label="Hapus Jadwal"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </form>

                {/* Manual Gate Attendance for Broken/Lost Phone */}
                <form onSubmit={submitManual} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <UserCheck className="w-4 h-4 text-emerald-700" />
                        <span>Absen Manual Siswa (Darurat HP Rusak / Hilang)</span>
                    </div>
                    <p className="text-xs text-slate-500">
                        Gunakan form ini untuk mencatat kehadiran Gerbang Masuk/Pulang siswa yang HP-nya bermasalah. Tercatat di Audit Log & mengirim notifikasi ke orang tua.
                    </p>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Siswa</label>
                        <select
                            value={manualForm.data.student_id}
                            onChange={(e) => manualForm.setData('student_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        >
                            {students.map((st) => (
                                <option key={st.id} value={st.id}>
                                    {st.user?.name} ({st.classroom?.name} - {st.nisn})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Presensi</label>
                            <select
                                value={manualForm.data.type}
                                onChange={(e) => manualForm.setData('type', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="gate_in">Gerbang Masuk</option>
                                <option value="gate_out">Gerbang Pulang</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                            <select
                                value={manualForm.data.status}
                                onChange={(e) => manualForm.setData('status', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="present">Hadir</option>
                                <option value="late">Terlambat</option>
                                <option value="sick">Sakit</option>
                                <option value="permit">Izin</option>
                                <option value="alpha">Alpha</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Alasan / Keterangan</label>
                        <input
                            type="text"
                            value={manualForm.data.notes}
                            onChange={(e) => manualForm.setData('notes', e.target.value)}
                            placeholder="Contoh: HP siswa rusak / tertinggal di rumah"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={manualForm.processing}
                        className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                        Catat Presensi Manual
                    </button>
                </form>
            </div>

            {/* Homeroom Pending Leaves */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Persetujuan Izin / Sakit (Wali Kelas)</h2>
                {pendingLeaves.length === 0 ? (
                    <p className="text-sm text-slate-500">Tidak ada pengajuan izin yang menunggu persetujuan.</p>
                ) : (
                    <div className="space-y-3">
                        {pendingLeaves.map((leave) => (
                            <div key={leave.id} className="border border-slate-200 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-900">{leave.student?.user?.name}</span>
                                        <span className="text-xs text-slate-500">({leave.student?.classroom?.name})</span>
                                        <StatusBadge status={leave.type} />
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5">
                                        {leave.start_date?.slice(0, 10)} s/d {leave.end_date?.slice(0, 10)}
                                    </div>
                                    <p className="text-sm text-slate-700 mt-1">{leave.reason}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => reviewLeave(leave.id, 'approved')}
                                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[44px]"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Setujui</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => reviewLeave(leave.id, 'rejected')}
                                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold min-h-[44px]"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Tolak</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
