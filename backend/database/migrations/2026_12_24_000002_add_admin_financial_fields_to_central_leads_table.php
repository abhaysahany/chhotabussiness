<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('central_leads', function (Blueprint $table) {
            if (!Schema::hasColumn('central_leads', 'quotation_amount')) {
                $table->decimal('quotation_amount', 14, 2)->nullable()->after('estimated_budget');
            }
            if (!Schema::hasColumn('central_leads', 'project_amount')) {
                $table->decimal('project_amount', 14, 2)->nullable()->after('quotation_amount');
            }
            if (!Schema::hasColumn('central_leads', 'deal_value')) {
                $table->decimal('deal_value', 14, 2)->nullable()->after('project_amount');
            }
            if (!Schema::hasColumn('central_leads', 'payment_status')) {
                $table->string('payment_status', 40)->default('Unpaid')->after('deal_value');
            }
            if (!Schema::hasColumn('central_leads', 'payment_notes')) {
                $table->text('payment_notes')->nullable()->after('payment_status');
            }
            if (!Schema::hasColumn('central_leads', 'interest_level')) {
                $table->string('interest_level', 30)->nullable()->after('payment_notes');
            }
        });
    }

    public function down(): void
    {
        Schema::table('central_leads', function (Blueprint $table) {
            $cols = ['quotation_amount', 'project_amount', 'deal_value', 'payment_status', 'payment_notes', 'interest_level'];
            foreach ($cols as $col) {
                if (Schema::hasColumn('central_leads', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
