<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('business_groups')) {
            return;
        }

        Schema::table('business_groups', function (Blueprint $table) {
            if (!Schema::hasColumn('business_groups', 'number_confirmed')) {
                $table->boolean('number_confirmed')->default(false)->after('member_count');
            }
            if (!Schema::hasColumn('business_groups', 'confirmed_official_number')) {
                $table->string('confirmed_official_number', 30)->nullable()->after('number_confirmed');
            }
            if (!Schema::hasColumn('business_groups', 'number_confirmed_at')) {
                $table->timestamp('number_confirmed_at')->nullable()->after('confirmed_official_number');
            }
            $table->string('status', 40)->default('pending')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('business_groups')) {
            return;
        }

        Schema::table('business_groups', function (Blueprint $table) {
            $colsToDrop = array_values(array_filter(
                ['number_confirmed', 'confirmed_official_number', 'number_confirmed_at'],
                fn (string $col) => Schema::hasColumn('business_groups', $col)
            ));

            if (!empty($colsToDrop)) {
                $table->dropColumn($colsToDrop);
            }

            $table->string('status', 40)->default('active')->change();
        });
    }
};
