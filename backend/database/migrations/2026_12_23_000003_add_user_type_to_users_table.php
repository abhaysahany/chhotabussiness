<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'user_type')) {
            Schema::table('users', function (Blueprint $table) {
                $afterCol = Schema::hasColumn('users', 'advertiser_status') ? 'advertiser_status' : 'status';
                $table->string('user_type', 40)->default('Normal')->after($afterCol);
            });
        }

        if (Schema::hasColumn('users', 'advertiser_status')) {
            DB::table('users')
                ->where('advertiser_status', 'approved')
                ->update(['user_type' => 'Advertiser']);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'user_type')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('user_type');
            });
        }
    }
};
