<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'downline')) {
            Schema::table('users', function (Blueprint $table) {
                $table->unsignedInteger('downline')->default(0)->after('sponsor_id')->index();
            });
        }

        // Backfill existing downline counts from current users.sponsor_id relationships
        $users = DB::table('users')->select('id', 'user_code', 'email', 'sponsor_id')->get();

        $codeToId = [];
        $emailToId = [];
        $validIds = [];

        foreach ($users as $u) {
            $validIds[(string) $u->id] = (int) $u->id;
            if (!empty($u->user_code)) {
                $codeToId[strtolower(trim((string) $u->user_code))] = (int) $u->id;
            }
            if (!empty($u->email)) {
                $emailToId[strtolower(trim((string) $u->email))] = (int) $u->id;
            }
        }

        $counts = [];
        foreach ($users as $u) {
            $key = strtolower(trim((string) ($u->sponsor_id ?? '')));
            if ($key === '' || $key === 'root') {
                continue;
            }

            $sponsorId = $codeToId[$key]
                ?? (ctype_digit($key) ? ($validIds[$key] ?? null) : null)
                ?? ($emailToId[$key] ?? null);

            if ($sponsorId && $sponsorId !== (int) $u->id) {
                $counts[$sponsorId] = ($counts[$sponsorId] ?? 0) + 1;
            }
        }

        DB::table('users')->update(['downline' => 0]);
        foreach ($counts as $sponsorId => $count) {
            DB::table('users')->where('id', $sponsorId)->update(['downline' => $count]);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'downline')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropIndex(['downline']);
                $table->dropColumn('downline');
            });
        }
    }
};
