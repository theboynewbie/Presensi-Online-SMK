<?php

use App\Http\Controllers\Api\MobileApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/login', [MobileApiController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [MobileApiController::class, 'me']);
        Route::post('/attendance/check-in', [MobileApiController::class, 'checkIn'])->middleware('throttle:15,1');
        Route::get('/parent/timeline', [MobileApiController::class, 'parentTimeline']);
        Route::post('/logout', [MobileApiController::class, 'logout']);
    });
});
