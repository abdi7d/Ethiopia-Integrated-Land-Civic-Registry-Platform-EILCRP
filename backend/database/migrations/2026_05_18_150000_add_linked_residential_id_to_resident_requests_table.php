<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('resident_requests', function (Blueprint $table) {
            $table->string('linked_residential_id')->nullable()->after('request_data');
        });
    }

    public function down(): void {
        Schema::table('resident_requests', function (Blueprint $table) {
            $table->dropColumn('linked_residential_id');
        });
    }
};
?>
