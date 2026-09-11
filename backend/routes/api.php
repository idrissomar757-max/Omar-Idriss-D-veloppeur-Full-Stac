<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\ProfileController;
use App\Http\Controllers\API\SkillController;
use App\Http\Controllers\API\ExperienceController;
use App\Http\Controllers\API\ProjectController;
use App\Http\Controllers\API\ServiceController;
use App\Http\Controllers\API\ClientRequestController;
use App\Http\Controllers\API\TransactionController;
use App\Http\Controllers\API\CalendarEventController;
use App\Http\Controllers\API\TestimonialController;
use App\Http\Controllers\API\MessageController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\ChatSessionController;

// Auth Routes — register limité à 3 tentatives/minute pour éviter les abus
Route::middleware('throttle:3,1')->post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public API routes (Read-Only usually for portfolio display)
Route::get('/projects', [ProjectController::class, 'index']);
Route::get('/projects/{project}', [ProjectController::class, 'show']);
Route::get('/services', [ServiceController::class, 'index']);
Route::get('/services/{service}', [ServiceController::class, 'show']);
Route::get('/profiles', [ProfileController::class, 'index']);
Route::get('/profiles/{profile}', [ProfileController::class, 'show']);
Route::get('/skills', [SkillController::class, 'index']);
Route::get('/experiences', [ExperienceController::class, 'index']);
Route::get('/testimonials', [TestimonialController::class, 'index']);

// Public route for contact form — limité à 5 messages/minute pour éviter le spam
Route::middleware('throttle:5,1')->post('/messages', [MessageController::class, 'store']);

// Protected API routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    // Protected operations on standard resources
    Route::apiResource('projects', ProjectController::class)->except(['index', 'show']);
    Route::apiResource('services', ServiceController::class)->except(['index', 'show']);
    Route::apiResource('profiles', ProfileController::class)->except(['index', 'show']);
    Route::apiResource('skills', SkillController::class)->except(['index']);
    Route::apiResource('experiences', ExperienceController::class)->except(['index']);
    Route::apiResource('testimonials', TestimonialController::class)->except(['index']);
    
    // Fully protected resources
    Route::apiResource('requests', ClientRequestController::class);
    Route::apiResource('transactions', TransactionController::class);
    Route::apiResource('calendar-events', CalendarEventController::class);
    Route::apiResource('messages', MessageController::class)->except(['store']);
    Route::apiResource('notifications', NotificationController::class);
    Route::apiResource('chat-sessions', ChatSessionController::class);
});