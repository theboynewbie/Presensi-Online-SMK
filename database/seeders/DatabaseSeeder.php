<?php

namespace Database\Seeders;

use App\Models\AttendanceSession;
use App\Models\Classroom;
use App\Models\Geofence;
use App\Models\Major;
use App\Models\Schedule;
use App\Models\SchoolSetting;
use App\Models\Student;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        SchoolSetting::create([
            'school_name' => 'SMK Negeri 1 Jember',
            'latitude' => -8.1724000,
            'longitude' => 113.6995000,
            'radius_meters' => 150,
            'gate_open_time' => '06:00:00',
            'gate_late_time' => '07:00:00',
            'gate_close_time' => '16:00:00',
            'qr_rotation_seconds' => 20,
            'wa_enabled' => false,
            'photo_retention_days' => 90,
            'backup_auto_enabled' => true,
        ]);

        Geofence::create([
            'name' => 'Kampus Utama SMKN 1 Jember',
            'type' => 'school',
            'latitude' => -8.1724000,
            'longitude' => 113.6995000,
            'radius_meters' => 150,
            'is_active' => true,
        ]);

        $pklZone = Geofence::create([
            'name' => 'Telkom Witel Jember (DUDI PKL)',
            'type' => 'pkl',
            'latitude' => -8.1700000,
            'longitude' => 113.7020000,
            'radius_meters' => 120,
            'is_active' => true,
        ]);

        // Admin / TU / BK
        User::create([
            'name' => 'Admin TU SMKN 1 Jember',
            'email' => 'admin@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'admin',
            'phone' => '081234567890',
        ]);

        // Teachers
        $teacher1 = User::create([
            'name' => 'Budi Santoso, S.Kom',
            'email' => 'guru@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'teacher',
            'phone' => '081234567891',
        ]);

        $teacher2 = User::create([
            'name' => 'Siti Aminah, S.Pd',
            'email' => 'siti.guru@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'teacher',
            'phone' => '081234567892',
        ]);

        // Majors
        $tkj = Major::create(['code' => 'TKJ', 'name' => 'Teknik Komputer dan Jaringan']);
        $rpl = Major::create(['code' => 'RPL', 'name' => 'Rekayasa Perangkat Lunak']);
        $akl = Major::create(['code' => 'AKL', 'name' => 'Akuntansi dan Keuangan Lembaga']);

        // Classrooms
        $classTkj = Classroom::create([
            'major_id' => $tkj->id,
            'name' => 'XI TKJ 1',
            'grade_level' => 11,
            'homeroom_teacher_id' => $teacher1->id,
        ]);

        $classRpl = Classroom::create([
            'major_id' => $rpl->id,
            'name' => 'XI RPL 1',
            'grade_level' => 11,
            'homeroom_teacher_id' => $teacher2->id,
        ]);

        Classroom::create([
            'major_id' => $akl->id,
            'name' => 'X AKL 1',
            'grade_level' => 10,
            'homeroom_teacher_id' => $teacher2->id,
        ]);

        // Subjects
        $subJarkom = Subject::create(['code' => 'ASJ', 'name' => 'Administrasi Sistem Jaringan']);
        $subWeb = Subject::create(['code' => 'PWEB', 'name' => 'Pemrograman Web']);
        $subMtk = Subject::create(['code' => 'MTK', 'name' => 'Matematika Terapan']);

        // Schedules for today (and weekdays)
        $todayDow = now()->dayOfWeekIso;
        foreach ([$todayDow, 1, 2, 3, 4, 5] as $dow) {
            Schedule::firstOrCreate([
                'classroom_id' => $classTkj->id,
                'subject_id' => $subJarkom->id,
                'teacher_id' => $teacher1->id,
                'day_of_week' => $dow,
            ], [
                'start_time' => '07:15:00',
                'end_time' => '09:30:00',
                'room' => 'Lab TKJ 1',
            ]);

            Schedule::firstOrCreate([
                'classroom_id' => $classRpl->id,
                'subject_id' => $subWeb->id,
                'teacher_id' => $teacher1->id,
                'day_of_week' => $dow,
            ], [
                'start_time' => '09:45:00',
                'end_time' => '12:00:00',
                'room' => 'Lab RPL 2',
            ]);

            Schedule::firstOrCreate([
                'classroom_id' => $classTkj->id,
                'subject_id' => $subMtk->id,
                'teacher_id' => $teacher2->id,
                'day_of_week' => $dow,
            ], [
                'start_time' => '10:00:00',
                'end_time' => '11:30:00',
                'room' => 'Ruang 14',
            ]);
        }

        // Parent 1
        $parent1 = User::create([
            'name' => 'Hendra Wijaya (Wali Murid)',
            'email' => 'ortu@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'parent',
            'phone' => '081299998888',
        ]);

        // Student 1 (Main demo student)
        $studentUser1 = User::create([
            'name' => 'Ahmad Dani Pratama',
            'email' => 'siswa@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'student',
            'phone' => '085711112222',
        ]);

        Student::create([
            'user_id' => $studentUser1->id,
            'nisn' => '0071234561',
            'classroom_id' => $classTkj->id,
            'parent_user_id' => $parent1->id,
            'parent_phone' => '081299998888',
            'is_pkl' => false,
        ]);

        // Student 2 (PKL student)
        $studentUser2 = User::create([
            'name' => 'Rina Kusuma',
            'email' => 'rina.siswa@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'student',
            'phone' => '085711113333',
        ]);

        Student::create([
            'user_id' => $studentUser2->id,
            'nisn' => '0071234562',
            'classroom_id' => $classTkj->id,
            'parent_user_id' => $parent1->id,
            'parent_phone' => '081299998888',
            'is_pkl' => true,
            'pkl_geofence_id' => $pklZone->id,
        ]);

        // Student 3 (RPL student)
        $studentUser3 = User::create([
            'name' => 'Dimas Saputra',
            'email' => 'dimas.siswa@smkn1jember.sch.id',
            'password' => Hash::make('password'),
            'role' => 'student',
            'phone' => '085711114444',
        ]);

        Student::create([
            'user_id' => $studentUser3->id,
            'nisn' => '0071234563',
            'classroom_id' => $classRpl->id,
            'parent_phone' => '081277776666',
            'is_pkl' => false,
        ]);

        // Open Today's Gate In Session automatically
        AttendanceSession::create([
            'type' => 'gate_in',
            'session_date' => now()->toDateString(),
            'status' => 'open',
            'opened_at' => now(),
        ]);
    }
}
