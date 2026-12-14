<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Add 'draft' to the properties status enum.
     * MySQL requires ALTER COLUMN to modify enum values.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE properties MODIFY COLUMN status ENUM('draft','pending','active','under_construction','vacant','demolished','disputed') DEFAULT 'pending'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE properties MODIFY COLUMN status ENUM('pending','active','under_construction','vacant','demolished','disputed') DEFAULT 'pending'");
    }
};
