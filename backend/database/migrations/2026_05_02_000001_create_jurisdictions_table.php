<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jurisdictions', function (Blueprint $table) {
            $table->id();

            $table->string('name');

            // String not enum — validated at app layer via Jurisdiction::TYPES constant.
            // Valid values: country, region, zone, city, sub_city, woreda, kebele
            // String allows adding new types (e.g. "district") without a DB migration.
            $table->string('type', 30);

            // null = root node (Ethiopia)
            $table->unsignedBigInteger('parent_id')->nullable();

            // Code is unique within its parent, not globally.
            // "01" can exist under Gelan AND Sebeta — different parent_id.
            // MySQL treats all NULLs as distinct in unique indexes — root node is safe.
            $table->string('code', 20);

            // Advisory depth. 0=country, 1=region, 2=zone|city, 3=sub_city|woreda,
            // 4=woreda|kebele depending on urban/rural path.
            // NOT enforced at DB level — rural and urban paths have different depths.
            // Used for performance (avoids recursive COUNT), not for validation.
            $table->tinyInteger('level')->unsigned()->default(0);

            // Denormalized path cache — NOT source of truth.
            // Rebuilt by JurisdictionObserver on name or parent change.
            // Cascades: jurisdiction → blocks → houses (full_code regeneration).
            $table->string('full_path', 500)->nullable();       // Ethiopia/Oromia/Sheger/Gelan
            $table->string('full_path_code', 120)->nullable();  // ET/OR/SH/GL — max ~103 chars in worst case

            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();

            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            // Self-referencing FK — nullOnDelete so restructuring doesn't cascade-destroy children
            $table->foreign('parent_id')
                  ->references('id')->on('jurisdictions')
                  ->nullOnDelete();

            // Code unique within parent
            $table->unique(['parent_id', 'code'], 'jurisdictions_parent_code_unique');

            $table->index('parent_id');
            $table->index('type');
            $table->index('level');
            $table->index('is_active');
            $table->index('full_path_code'); // hot path — used in house code generation
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jurisdictions');
    }
};
