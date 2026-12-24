<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'staff_status')) {
            Schema::table('users', function (Blueprint $table) {
                $afterCol = Schema::hasColumn('users', 'user_type') ? 'user_type' : 'status';
                $table->tinyInteger('staff_status')
                    ->default(0)
                    ->after($afterCol)
                    ->comment('1 = Special staff user eligible for Level 3, 4, and 5 income');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'staff_status')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('staff_status');
            });
        }
    }
};
