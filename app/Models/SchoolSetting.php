<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SchoolSetting extends Model
{
    protected $fillable = [
        'school_name',
        'latitude',
        'longitude',
        'radius_meters',
        'gate_open_time',
        'gate_late_time',
        'gate_close_time',
        'qr_rotation_seconds',
        'wa_enabled',
        'wa_gateway_url',
        'wa_gateway_token',
        'photo_retention_days',
        'backup_auto_enabled',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'wa_enabled' => 'boolean',
            'backup_auto_enabled' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return self::firstOrCreate([], [
            'school_name' => 'SMK Negeri 1 Jember',
            'latitude' => -8.1724000,
            'longitude' => 113.6995000,
            'radius_meters' => 150,
            'gate_open_time' => '06:00:00',
            'gate_late_time' => '07:00:00',
            'gate_close_time' => '16:00:00',
            'qr_rotation_seconds' => 20,
        ]);
    }
}
