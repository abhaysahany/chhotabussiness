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
        if (Schema::hasTable('business_groups')) {
            Schema::table('business_groups', function (Blueprint $table) {
                if (!Schema::hasColumn('business_groups', 'member_count')) {
                    $table->unsignedInteger('member_count')->default(1)->after('group_name');
                }
            });

            $columnsToDrop = array_values(array_filter(
                ['platform', 'group_link', 'business_category', 'description'],
                fn (string $col) => Schema::hasColumn('business_groups', $col)
            ));

            if (!empty($columnsToDrop)) {
                Schema::table('business_groups', function (Blueprint $table) use ($columnsToDrop) {
                    $table->dropColumn($columnsToDrop);
                });
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('business_groups')) {
            Schema::table('business_groups', function (Blueprint $table) {
                if (!Schema::hasColumn('business_groups', 'platform')) {
                    $table->string('platform', 60)->nullable();
                }
                if (!Schema::hasColumn('business_groups', 'group_link')) {
                    $table->string('group_link', 500)->nullable();
                }
                if (!Schema::hasColumn('business_groups', 'business_category')) {
                    $table->string('business_category', 120)->nullable();
                }
                if (!Schema::hasColumn('business_groups', 'description')) {
                    $table->text('description')->nullable();
                }
                if (Schema::hasColumn('business_groups', 'member_count')) {
                    $table->dropColumn('member_count');
                }
            });
        }
    }
};
