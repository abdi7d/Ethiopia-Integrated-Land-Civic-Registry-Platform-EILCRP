<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * Stores owner data submitted during property registration (Step 1).
     * This is separate from ResidentRequest which stores owner data from /la/dashboard/residents (Step 3).
     * 
     * Fields are dynamic based on property type via the owner_data JSON column.
     */
    public function up(): void
    {
        Schema::create('property_draft_owners', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained('properties')->onDelete('cascade');
            $table->string('type')->default('owner'); // owner, co-owner, etc.
            $table->json('owner_data'); // Dynamic fields based on property type
            $table->string('status')->default('draft'); // draft, submitted, verified, rejected
            $table->foreignId('submitted_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('submitted_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            
            $table->index('property_id');
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_draft_owners');
    }
};
