<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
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

        $indexes = collect(DB::select('SHOW INDEX FROM business_groups'))
            ->pluck('Key_name')
            ->unique()
            ->all();

        // Keep an index on user_id for InnoDB foreign key enforcement before dropping unique key.
        if (!in_array('business_groups_user_id_index', $indexes, true)) {
            Schema::table('business_groups', function (Blueprint $table) {
                $table->index('user_id', 'business_groups_user_id_index');
            });
        }

        if (in_array('business_groups_user_id_unique', $indexes, true)) {
            Schema::table('business_groups', function (Blueprint $table) {
                $table->dropUnique('business_groups_user_id_unique');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('business_groups')) {
            return;
        }

        $indexes = collect(DB::select('SHOW INDEX FROM business_groups'))
            ->pluck('Key_name')
            ->unique()
            ->all();

        if (!in_array('business_groups_user_id_unique', $indexes, true)) {
            $hasDuplicates = DB::table('business_groups')
                ->select('user_id')
                ->groupBy('user_id')
                ->havingRaw('COUNT(*) > 1')
                ->exists();

            if (!$hasDuplicates) {
                Schema::table('business_groups', function (Blueprint $table) {
                    $table->unique('user_id', 'business_groups_user_id_unique');
                });
            }
        }
    }
};
