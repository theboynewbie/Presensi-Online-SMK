<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function edit(Request $request)
    {
        return Inertia::render('Profile/Edit');
    }

    public function update(Request $request)
    {
        $user = $request->user();

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:20'],
        ];

        if ($user->role === 'student' && $user->student) {
            $rules['nisn'] = ['required', 'string', 'max:30', Rule::unique('students', 'nisn')->ignore($user->student->id)];
        }

        $validated = $request->validate($rules);

        $old = [
            'name' => $user->name,
            'nip' => $user->nip,
            'nisn' => $user->student?->nisn,
            'email' => $user->email,
            'phone' => $user->phone,
        ];

        $user->update([
            'name' => $validated['name'],
            'nip' => $validated['nip'] ?? $user->nip,
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
        ]);

        if ($user->role === 'student' && $user->student && isset($validated['nisn'])) {
            $user->student->update(['nisn' => $validated['nisn']]);
        }

        ActivityLogService::record('profile_updated', User::class, $user->id, $old, $validated, $user);

        return back()->with('success', 'Profil Anda berhasil diperbarui.');
    }

    public function updatePassword(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return back()->withErrors([
                'current_password' => 'Kata sandi saat ini tidak sesuai.',
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        ActivityLogService::record('password_changed', User::class, $user->id, null, null, $user);

        return back()->with('success', 'Kata sandi Anda berhasil diubah.');
    }
}
