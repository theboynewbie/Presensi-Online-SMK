<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('school_settings', function (Blueprint $table) {
            $table->id();
            $table->string('school_name')->default('SMK Negeri 1 Jember');
            $table->decimal('latitude', 10, 7)->default(-8.1724000);
            $table->decimal('longitude', 10, 7)->default(113.6995000);
            $table->unsignedInteger('radius_meters')->default(100);
            $table->time('gate_open_time')->default('06:00:00');
            $table->time('gate_late_time')->default('07:00:00');
            $table->time('gate_close_time')->default('16:00:00');
            $table->unsignedSmallInteger('qr_rotation_seconds')->default(20);
            $table->boolean('wa_enabled')->default(false);
            $table->string('wa_gateway_url')->nullable();
            $table->string('wa_gateway_token')->nullable();
            $table->unsignedSmallInteger('photo_retention_days')->default(90);
            $table->boolean('backup_auto_enabled')->default(true);
            $table->timestamps();
        });

        Schema::create('geofences', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('type', ['school', 'pkl', 'event'])->default('school');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->unsignedInteger('radius_meters')->default(100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('majors', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('classrooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('major_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedTinyInteger('grade_level'); // 10, 11, 12
            $table->foreignId('homeroom_teacher_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('nisn', 30)->unique();
            $table->foreignId('classroom_id')->constrained()->cascadeOnDelete();
            $table->foreignId('parent_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('parent_phone', 20)->nullable()->index();
            $table->boolean('is_pkl')->default(false);
            $table->foreignId('pkl_geofence_id')->nullable()->constrained('geofences')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('classroom_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->foreignId('teacher_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 1 (Senin) - 7 (Minggu)
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room', 50)->nullable();
            $table->timestamps();

            $table->index(['classroom_id', 'day_of_week']);
            $table->index(['teacher_id', 'day_of_week']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('schedules');
        Schema::dropIfExists('students');
        Schema::dropIfExists('subjects');
        Schema::dropIfExists('classrooms');
        Schema::dropIfExists('majors');
        Schema::dropIfExists('geofences');
        Schema::dropIfExists('school_settings');
    }
};
