<?php

namespace Tests\Feature;

use App\Models\AttendanceSession;
use App\Models\BackupRecord;
use App\Models\Schedule;
use App\Models\User;
use App\Services\QrTokenService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class PresensiAntiTitipAbsenTest extends TestCase
{
    use RefreshDatabase;

    private string $dummyPhoto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_four_layer_anti_titip_absen_checkin_and_rejections(): void
    {
        $student = User::where('email', 'siswa@smkn1jember.sch.id')->firstOrFail();
        $session = AttendanceSession::where('type', 'gate_in')->firstOrFail();
        $qr = app(QrTokenService::class)->generateForSession($session);

        // 1. Reject if GPS is far outside SMKN 1 Jember
        $outOfRange = $this->actingAs($student)->postJson('/siswa/presensi', [
            'qr_payload' => $qr['payload'],
            'latitude' => -8.0000,
            'longitude' => 113.0000,
            'accuracy' => 15,
            'device_id' => 'hp-siswa-asli',
            'device_name' => 'Android Siswa',
            'photo_base64' => $this->dummyPhoto,
        ]);
        $outOfRange->assertStatus(422);

        // 2. Succeed with valid QR, valid School GPS, first Device ID, and live photo
        $success = $this->actingAs($student)->postJson('/siswa/presensi', [
            'qr_payload' => $qr['payload'],
            'latitude' => -8.1724,
            'longitude' => 113.6995,
            'accuracy' => 12,
            'device_id' => 'hp-siswa-asli',
            'device_name' => 'Android Siswa',
            'photo_base64' => $this->dummyPhoto,
        ]);
        $success->assertStatus(201)->assertJson(['ok' => true]);
        $this->assertDatabaseHas('whatsapp_logs', ['student_id' => $student->student->id, 'event_type' => 'gate_in']);

        // 3. Reject duplicate check-in on same session
        $duplicate = $this->actingAs($student)->postJson('/siswa/presensi', [
            'qr_payload' => $qr['payload'],
            'latitude' => -8.1724,
            'longitude' => 113.6995,
            'accuracy' => 12,
            'device_id' => 'hp-siswa-asli',
            'photo_base64' => $this->dummyPhoto,
        ]);
        $duplicate->assertStatus(409);

        // 4. Reject if someone tries to login/scan from a DIFFERENT device_id (titip absen)
        $wrongDevice = $this->actingAs($student)->postJson('/siswa/presensi', [
            'qr_payload' => $qr['payload'],
            'latitude' => -8.1724,
            'longitude' => 113.6995,
            'accuracy' => 12,
            'device_id' => 'hp-teman-titip',
            'photo_base64' => $this->dummyPhoto,
        ]);
        $wrongDevice->assertStatus(403);
    }

    public function test_teacher_can_open_subject_session_and_override(): void
    {
        $teacher = User::where('email', 'guru@smkn1jember.sch.id')->firstOrFail();
        $schedule = Schedule::where('teacher_id', $teacher->id)->firstOrFail();

        $response = $this->actingAs($teacher)->post("/guru/jadwal/{$schedule->id}/buka");
        $response->assertRedirect();

        $session = AttendanceSession::where('schedule_id', $schedule->id)->firstOrFail();
        $student = User::where('email', 'siswa@smkn1jember.sch.id')->firstOrFail()->student;

        $this->actingAs($teacher)->post("/guru/sesi/{$session->id}/override", [
            'student_id' => $student->id,
            'status' => 'present',
            'notes' => 'HP siswa tertinggal',
        ])->assertRedirect();

        $this->assertDatabaseHas('attendances', [
            'student_id' => $student->id,
            'attendance_session_id' => $session->id,
            'status' => 'present',
        ]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'attendance_manual_override']);
    }

    public function test_mobile_sanctum_api_login_and_parent_timeline(): void
    {
        $login = $this->postJson('/api/v1/login', [
            'identifier' => 'ortu@smkn1jember.sch.id',
            'password' => 'password',
            'device_name' => 'Flutter Parent App',
        ]);

        $login->assertOk()->assertJsonStructure(['token', 'user']);
        $token = $login->json('token');

        $timeline = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/parent/timeline');

        $timeline->assertOk()->assertJsonStructure(['children']);
    }

    public function test_teacher_can_create_subject_schedule_and_manual_gate_attendance(): void
    {
        $teacher = User::where('email', 'guru@smkn1jember.sch.id')->firstOrFail();
        $student = User::where('email', 'siswa@smkn1jember.sch.id')->firstOrFail()->student;

        $this->actingAs($teacher)->post('/guru/jadwal', [
            'classroom_id' => $student->classroom_id,
            'new_subject_name' => 'Internet of Things',
            'new_subject_code' => 'IOT',
            'day_of_week' => now()->dayOfWeekIso,
            'start_time' => '13:00',
            'end_time' => '15:00',
            'room' => 'Lab IoT',
        ])->assertRedirect();

        $this->assertDatabaseHas('subjects', ['code' => 'IOT', 'name' => 'Internet of Things']);

        $this->actingAs($teacher)->post('/guru/presensi-manual', [
            'student_id' => $student->id,
            'type' => 'gate_in',
            'status' => 'present',
            'notes' => 'HP siswa rusak di jalan',
        ])->assertRedirect();

        $this->assertDatabaseHas('attendances', [
            'student_id' => $student->id,
            'type' => 'gate_in',
            'notes' => 'HP siswa rusak di jalan',
        ]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'manual_gate_attendance']);
    }

    public function test_admin_can_create_teacher_and_classroom(): void
    {
        $admin = User::where('email', 'admin@smkn1jember.sch.id')->firstOrFail();

        $this->actingAs($admin)->post('/admin/guru', [
            'name' => 'Drs. Wahyu Hidayat',
            'email' => 'wahyu@smkn1jember.sch.id',
            'phone' => '081234000999',
        ])->assertRedirect();

        $teacher = User::where('email', 'wahyu@smkn1jember.sch.id')->firstOrFail();
        $this->assertSame('teacher', $teacher->role);

        $majorId = \App\Models\Major::firstOrFail()->id;
        $this->actingAs($admin)->post('/admin/kelas', [
            'major_id' => $majorId,
            'grade_level' => 12,
            'name' => 'XII TKJ 2',
            'homeroom_teacher_id' => $teacher->id,
        ])->assertRedirect();

        $this->assertDatabaseHas('classrooms', [
            'name' => 'XII TKJ 2',
            'homeroom_teacher_id' => $teacher->id,
        ]);

        // Reset teacher password
        $this->actingAs($admin)->post("/admin/guru/{$teacher->id}/reset-password")->assertRedirect();
        $this->assertDatabaseHas('activity_logs', ['action' => 'teacher_password_reset']);

        // Import teachers via CSV
        $csv = \Illuminate\Http\UploadedFile::fake()->createWithContent(
            'guru.csv',
            "Nama Guru;Email;No WA;Password\nIbu Rini;rini@smkn1jember.sch.id;0812333444;rahasia123\n"
        );
        $this->actingAs($admin)->post('/admin/guru/import', ['file' => $csv])->assertRedirect();
        $this->assertDatabaseHas('users', ['email' => 'rini@smkn1jember.sch.id', 'role' => 'teacher']);

        // Delete teacher
        $this->actingAs($admin)->delete("/admin/guru/{$teacher->id}")->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $teacher->id]);
    }

    public function test_teacher_can_update_profile_nip_and_change_password(): void
    {
        $teacher = User::where('email', 'guru@smkn1jember.sch.id')->firstOrFail();

        $this->actingAs($teacher)->post('/profil', [
            'name' => 'Budi Santoso, M.Kom',
            'nip' => '198705152014021001',
            'email' => 'budi.baru@smkn1jember.sch.id',
            'phone' => '081234569999',
        ])->assertRedirect();

        $this->assertDatabaseHas('users', [
            'id' => $teacher->id,
            'name' => 'Budi Santoso, M.Kom',
            'nip' => '198705152014021001',
            'email' => 'budi.baru@smkn1jember.sch.id',
            'phone' => '081234569999',
        ]);

        $this->actingAs($teacher)->post('/profil/password', [
            'current_password' => 'password',
            'password' => 'rahasia2026',
            'password_confirmation' => 'rahasia2026',
        ])->assertRedirect();

        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('rahasia2026', $teacher->fresh()->password));
    }

    public function test_student_can_update_profile_nisn_and_change_password(): void
    {
        $studentUser = User::where('email', 'siswa@smkn1jember.sch.id')->firstOrFail();

        $this->actingAs($studentUser)->post('/profil', [
            'name' => 'Ahmad Dani Pratama S.',
            'nisn' => '0079998881',
            'email' => 'siswa@smkn1jember.sch.id',
            'phone' => '085700001111',
        ])->assertRedirect();

        $this->assertDatabaseHas('users', [
            'id' => $studentUser->id,
            'name' => 'Ahmad Dani Pratama S.',
            'phone' => '085700001111',
        ]);
        $this->assertDatabaseHas('students', [
            'user_id' => $studentUser->id,
            'nisn' => '0079998881',
        ]);

        $this->actingAs($studentUser)->post('/profil/password', [
            'current_password' => 'password',
            'password' => 'siswabaru123',
            'password_confirmation' => 'siswabaru123',
        ])->assertRedirect();

        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('siswabaru123', $studentUser->fresh()->password));
    }
}
