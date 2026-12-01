<?php

namespace App\Services;

use App\Models\Geofence;
use App\Models\SchoolSetting;
use App\Models\Student;

class GeofenceService
{
    public function distanceMeters(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2))
            * sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round($earthRadius * $c, 2);
    }

    /**
     * Validate student GPS coordinates against school or PKL geofence.
     *
     * @return array{valid: bool, distance_meters: float, radius_meters: int, zone_name: string, message: string}
     */
    public function validateStudentLocation(Student $student, float $lat, float $lng, ?float $accuracy = null): array
    {
        if ($accuracy !== null && $accuracy > 500) {
            return [
                'valid' => false,
                'distance_meters' => 0,
                'radius_meters' => 0,
                'zone_name' => 'Akurasi Rendah',
                'message' => 'Akurasi GPS terlalu rendah (' . round($accuracy) . 'm). Silakan aktifkan GPS akurasi tinggi dan coba lagi.',
            ];
        }

        if ($student->is_pkl && $student->pklGeofence && $student->pklGeofence->is_active) {
            $zone = $student->pklGeofence;
            $distance = $this->distanceMeters($lat, $lng, $zone->latitude, $zone->longitude);
            $valid = $distance <= $zone->radius_meters;

            return [
                'valid' => $valid,
                'distance_meters' => $distance,
                'radius_meters' => $zone->radius_meters,
                'zone_name' => $zone->name . ' (PKL)',
                'message' => $valid
                    ? 'Lokasi valid di area PKL.'
                    : "Anda berada {$distance}m dari lokasi PKL ({$zone->name}), maksimal {$zone->radius_meters}m.",
            ];
        }

        $setting = SchoolSetting::current();
        $activeZones = Geofence::where('is_active', true)->where('type', 'school')->get();

        if ($activeZones->isEmpty()) {
            $distance = $this->distanceMeters($lat, $lng, $setting->latitude, $setting->longitude);
            $valid = $distance <= $setting->radius_meters;

            return [
                'valid' => $valid,
                'distance_meters' => $distance,
                'radius_meters' => $setting->radius_meters,
                'zone_name' => $setting->school_name,
                'message' => $valid
                    ? 'Lokasi valid di area sekolah.'
                    : "Anda berada {$distance}m dari {$setting->school_name} (maksimal {$setting->radius_meters}m).",
            ];
        }

        $closestDistance = PHP_FLOAT_MAX;
        $closestZone = $activeZones->first();

        foreach ($activeZones as $zone) {
            $dist = $this->distanceMeters($lat, $lng, $zone->latitude, $zone->longitude);
            if ($dist < $closestDistance) {
                $closestDistance = $dist;
                $closestZone = $zone;
            }
            if ($dist <= $zone->radius_meters) {
                return [
                    'valid' => true,
                    'distance_meters' => $dist,
                    'radius_meters' => $zone->radius_meters,
                    'zone_name' => $zone->name,
                    'message' => "Lokasi valid di zona {$zone->name}.",
                ];
            }
        }

        return [
            'valid' => false,
            'distance_meters' => $closestDistance,
            'radius_meters' => $closestZone->radius_meters,
            'zone_name' => $closestZone->name,
            'message' => "Anda berada {$closestDistance}m dari area {$closestZone->name} (maksimal {$closestZone->radius_meters}m).",
        ];
    }
}
