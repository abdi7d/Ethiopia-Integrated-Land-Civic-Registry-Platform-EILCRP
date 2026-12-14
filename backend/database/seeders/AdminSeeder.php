<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@gelan.gov.et'],
            [
                'name' => 'Land Admin',
                'username' => 'admin',
                'email' => 'admin@gelan.gov.et',
                'password' => Hash::make('admin'),
                // 'role' => 'admin', // optional (if you have role column)
            ]
        );
    }
}