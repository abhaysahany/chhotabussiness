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
                $table->tinyInteger('staff_status')->default(0)->after('status')->index();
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

