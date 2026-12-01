<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'teacher', 'student', 'parent'])->default('student')->after('email');
            $table->string('phone', 20)->nullable()->index()->after('role');
            $table->string('device_id', 191)->nullable()->index()->after('phone');
            $table->string('device_name', 191)->nullable()->after('device_id');
            $table->timestamp('device_bound_at')->nullable()->after('device_name');
            $table->boolean('is_active')->default(true)->after('device_bound_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'phone', 'device_id', 'device_name', 'device_bound_at', 'is_active']);
        });
    }
};
