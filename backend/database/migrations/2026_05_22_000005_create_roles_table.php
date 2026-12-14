<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {

        // Create pivot table only if it does not exist
        if (!Schema::hasTable('property_type_definition_role')) {
            Schema::create('property_type_definition_role', function (Blueprint $table) {
                $table->id();
                $table->foreignId('property_type_definition_id')
                    ->constrained('property_type_definitions')
                    ->onDelete('cascade');
                $table->foreignId('role_id')
                    ->constrained('roles')
                    ->onDelete('cascade');
                $table->unique(['property_type_definition_id', 'role_id'], 'ptdr_unique');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('property_type_definition_role')) {
            Schema::dropIfExists('property_type_definition_role');
        }
        if (Schema::hasTable('roles')) {
            Schema::dropIfExists('roles');
        }
    }
};
?>
