<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('users', 'user_type')) {
            DB::table('users')
                ->whereNull('user_type')
                ->orWhere('user_type', 'Normal')
                ->orWhere('user_type', '')
                ->update(['user_type' => 'Associate']);

            Schema::table('users', function (Blueprint $table) {
                $table->string('user_type', 40)->default('Associate')->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'user_type')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('user_type', 40)->default('Normal')->change();
            });

            DB::table('users')
                ->where('user_type', 'Associate')
                ->update(['user_type' => 'Normal']);
        }
    }
};
