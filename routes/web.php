<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ParentController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QrDisplayController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\TeacherController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route(auth()->user()->dashboardRoute())
        : redirect()->route('login');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login.post');
});

Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

// Profile Routes (All authenticated users, especially Teachers & Admin)
Route::middleware('auth')->group(function () {
    Route::get('/profil', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::post('/profil', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profil/password', [ProfileController::class, 'updatePassword'])->name('profile.password');
});

// Public/Kiosk QR token endpoint (used by Gate Kiosk & Local Testing)
Route::get('/qr/gate-token', [QrDisplayController::class, 'gateToken'])->name('qr.gate-token');

// Student Routes
Route::middleware(['auth', 'role:student'])->prefix('siswa')->name('student.')->group(function () {
    Route::get('/dashboard', [StudentController::class, 'dashboard'])->name('dashboard');
    Route::get('/scan', [StudentController::class, 'scan'])->name('scan');
    Route::post('/presensi', [StudentController::class, 'submitAttendance'])->middleware('throttle:15,1')->name('submit');
    Route::get('/izin', [StudentController::class, 'leaves'])->name('leaves');
    Route::post('/izin', [StudentController::class, 'storeLeave'])->name('leaves.store');
    Route::get('/riwayat', [StudentController::class, 'history'])->name('history');
});

// Teacher Routes
Route::middleware(['auth', 'role:teacher,admin'])->prefix('guru')->name('teacher.')->group(function () {
    Route::get('/dashboard', [TeacherController::class, 'dashboard'])->name('dashboard');
    Route::post('/jadwal', [TeacherController::class, 'storeSchedule'])->name('schedule.store');
    Route::delete('/jadwal/{schedule}', [TeacherController::class, 'destroySchedule'])->name('schedule.destroy');
    Route::post('/presensi-manual', [TeacherController::class, 'manualGateAttendance'])->name('manual-attendance');
    Route::post('/jadwal/{schedule}/buka', [TeacherController::class, 'openSession'])->name('session.open');
    Route::get('/sesi/{session}', [TeacherController::class, 'showSession'])->name('session.show');
    Route::get('/sesi/{session}/qr', [TeacherController::class, 'sessionQr'])->name('session.qr');
    Route::post('/sesi/{session}/tutup', [TeacherController::class, 'closeSession'])->name('session.close');
    Route::post('/sesi/{session}/override', [TeacherController::class, 'overrideAttendance'])->name('session.override');
    Route::post('/izin/{leaveRequest}/review', [TeacherController::class, 'reviewLeave'])->name('leave.review');
});

// Parent Routes
Route::middleware(['auth', 'role:parent'])->prefix('orang-tua')->name('parent.')->group(function () {
    Route::get('/dashboard', [ParentController::class, 'dashboard'])->name('dashboard');
});

// Admin Routes
Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [AdminController::class, 'dashboard'])->name('dashboard');
    Route::get('/kiosk-qr', [AdminController::class, 'gateQr'])->name('gate-qr');
    Route::get('/guru', [AdminController::class, 'teachers'])->name('teachers');
    Route::post('/guru', [AdminController::class, 'storeTeacher'])->name('teachers.store');
    Route::post('/guru/import', [AdminController::class, 'importTeachers'])->name('teachers.import');
    Route::get('/guru/template', [AdminController::class, 'downloadTeacherTemplate'])->name('teachers.template');
    Route::post('/guru/{user}/toggle', [AdminController::class, 'toggleTeacherStatus'])->name('teachers.toggle');
    Route::post('/guru/{user}/reset-password', [AdminController::class, 'resetTeacherPassword'])->name('teachers.reset-password');
    Route::delete('/guru/{user}', [AdminController::class, 'destroyTeacher'])->name('teachers.destroy');
    Route::post('/kelas', [AdminController::class, 'storeClassroom'])->name('classrooms.store');
    Route::get('/siswa', [AdminController::class, 'students'])->name('students');
    Route::post('/siswa', [AdminController::class, 'storeStudent'])->name('students.store');
    Route::post('/siswa/import', [AdminController::class, 'importStudents'])->name('students.import');
    Route::get('/siswa/template', [AdminController::class, 'downloadStudentTemplate'])->name('students.template');
    Route::post('/siswa/{student}/reset-device', [AdminController::class, 'resetDevice'])->name('students.reset-device');
    Route::get('/laporan', [AdminController::class, 'reports'])->name('reports');
    Route::get('/laporan/export', [AdminController::class, 'exportCsv'])->name('reports.export');
    Route::get('/pengaturan', [AdminController::class, 'settings'])->name('settings');
    Route::post('/pengaturan', [AdminController::class, 'updateSettings'])->name('settings.update');
    Route::post('/geofence', [AdminController::class, 'storeGeofence'])->name('geofence.store');
    Route::get('/backup', [AdminController::class, 'backups'])->name('backups');
    Route::post('/backup/buat', [AdminController::class, 'createBackup'])->name('backups.create');
    Route::get('/backup/{backup}/download', [AdminController::class, 'downloadBackup'])->name('backups.download');
    Route::post('/backup/restore', [AdminController::class, 'restoreBackup'])->name('backups.restore');
});
