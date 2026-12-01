<?php

use App\Models\Attendance;
use App\Models\SchoolSetting;
use App\Services\BackupService;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Storage;

Schedule::call(function () {
    $setting = SchoolSetting::current();
    if ($setting->backup_auto_enabled) {
        app(BackupService::class)->createBackup();
    }
})->dailyAt('00:00')->name('nightly-backup');

Schedule::call(function () {
    $days = max(7, SchoolSetting::current()->photo_retention_days);
    $cutoff = now()->subDays($days);

    Attendance::whereNotNull('photo_path')
        ->where('created_at', '<', $cutoff)
        ->chunkById(200, function ($rows) {
            foreach ($rows as $row) {
                if ($row->photo_path && Storage::disk('public')->exists($row->photo_path)) {
                    Storage::disk('public')->delete($row->photo_path);
                }
                $row->update(['photo_path' => null]);
            }
        });
})->dailyAt('01:00')->name('photo-retention-cleanup');
