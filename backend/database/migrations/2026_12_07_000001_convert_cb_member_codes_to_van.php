<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Exact member code columns to migrate from CB<digits> to VAN<digits>.
     *
     * @var array<string, list<string>>
     */
    private array $codeColumns = [
        'users' => ['user_code', 'sponsor_id'],
        'direct_incomes' => ['user_code', 'source_user_code', 'sponsor_id'],
        'direct_income_order_summaries' => ['user_code', 'source_user_code'],
        'level_incomes' => ['user_code', 'level_id'],
        'total_level_incomes' => ['user_code', 'level_id'],
        'notifications' => ['target_user_code'],
        'user_notification_reads' => ['user_code'],
        'orders' => ['customer_user_code', 'sponsor'],
        'sale_payments' => ['customer_user_code', 'sponsor'],
        'order_payment_dumps' => ['customer_user_code'],
        'reward_claims' => ['user_code'],
        'user_bank_accounts' => ['user_code'],
        'user_upi_accounts' => ['user_code'],
        'user_payouts' => ['user_code'],
        'diamond_reward_audits' => ['source_member_code', 'target_sponsor_code'],
        'diamond_transactions' => ['source_member_code'],
    ];

    /**
     * Text label columns that may embed member codes in parentheses (e.g. "Name (CB100001)").
     *
     * @var array<string, list<string>>
     */
    private array $labelColumns = [
        'orders' => ['customer'],
        'user_payouts' => ['sponsor'],
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->rewritePrefix('CB', 'VAN');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->rewritePrefix('VAN', 'CB');
    }

    private function rewritePrefix(string $from, string $to): void
    {
        $pattern = '/^' . preg_quote($from, '/') . '(\d+)$/i';
        $embeddedPattern = '/\b' . preg_quote($from, '/') . '(\d+)\b/i';

        DB::transaction(function () use ($from, $to, $pattern, $embeddedPattern) {
            foreach ($this->codeColumns as $table => $columns) {
                if (!Schema::hasTable($table)) {
                    continue;
                }

                foreach ($columns as $column) {
                    if (!Schema::hasColumn($table, $column)) {
                        continue;
                    }

                    $rows = DB::table($table)
                        ->select('id', $column)
                        ->whereNotNull($column)
                        ->where($column, 'like', $from . '%')
                        ->get();

                    foreach ($rows as $row) {
                        $current = (string) $row->{$column};
                        if (!preg_match($pattern, $current, $matches)) {
                            continue;
                        }

                        $next = $to . $matches[1];
                        if ($table === 'users' && $column === 'user_code') {
                            $exists = DB::table('users')
                                ->where('user_code', $next)
                                ->where('id', '!=', $row->id)
                                ->exists();
                            if ($exists) {
                                continue;
                            }
                        }

                        DB::table($table)
                            ->where('id', $row->id)
                            ->update([$column => $next]);
                    }
                }
            }

            foreach ($this->labelColumns as $table => $columns) {
                if (!Schema::hasTable($table)) {
                    continue;
                }

                foreach ($columns as $column) {
                    if (!Schema::hasColumn($table, $column)) {
                        continue;
                    }

                    $rows = DB::table($table)
                        ->select('id', $column)
                        ->whereNotNull($column)
                        ->where($column, 'like', '%' . $from . '%')
                        ->get();

                    foreach ($rows as $row) {
                        $current = (string) $row->{$column};
                        $next = preg_replace($embeddedPattern, $to . '$1', $current);
                        if ($next !== null && $next !== $current) {
                            DB::table($table)
                                ->where('id', $row->id)
                                ->update([$column => $next]);
                        }
                    }
                }
            }
        });
    }
};
