<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Copy data from property_ownerships to property_person if property_ownerships exists and has records
        if (Schema::hasTable('property_ownerships') && Schema::hasTable('property_person')) {
            $records = DB::table('property_ownerships')->get();

            foreach ($records as $record) {
                // Determine share. If share is in range 0..1 (like in property_ownerships), convert to percentage
                $share = (float)$record->ownership_share;
                if ($share <= 1.0) {
                    $share = $share * 100;
                }

                DB::table('property_person')->insert([
                    'property_id' => $record->property_id,
                    'person_id' => $record->person_id,
                    'ownership_type' => $record->ownership_type,
                    'ownership_share' => $share,
                    'title_deed_number' => $record->title_deed_number,
                    'created_at' => $record->created_at ?? now(),
                    'updated_at' => $record->updated_at ?? now(),
                ]);
            }
        }

        // Also check if persons table has any legacy ownership fields (just in case)
        if (Schema::hasColumn('persons', 'ownership_type') && Schema::hasColumn('persons', 'property_id')) {
            $persons = DB::table('persons')->whereNotNull('property_id')->get();
            foreach ($persons as $person) {
                // Only insert if not already present
                $exists = DB::table('property_person')
                    ->where('property_id', $person->property_id)
                    ->where('person_id', $person->id)
                    ->exists();

                if (!$exists) {
                    DB::table('property_person')->insert([
                        'property_id' => $person->property_id,
                        'person_id' => $person->id,
                        'ownership_type' => $person->ownership_type ?? 'sole',
                        'ownership_share' => $person->ownership_share ?? 100.00,
                        'title_deed_number' => $person->title_deed_number ?? null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Drop columns from persons table to keep it clean
            Schema::table('persons', function ($table) {
                $table->dropColumn(['ownership_type', 'ownership_share', 'title_deed_number', 'property_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Truncate property_person table
        if (Schema::hasTable('property_person')) {
            DB::table('property_person')->truncate();
        }
    }
};
