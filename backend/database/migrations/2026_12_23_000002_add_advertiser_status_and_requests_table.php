<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'advertiser_status')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('advertiser_status', 30)->default('none')->after('status');
            });
        }

        if (!Schema::hasTable('advertiser_requests')) {
            Schema::create('advertiser_requests', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('user_code', 50)->nullable()->index();
                $table->string('business_name', 180);
                $table->string('contact_name', 150);
                $table->string('email', 180);
                $table->string('phone', 30);
                $table->string('website_or_social', 255)->nullable();
                $table->string('business_category', 120);
                $table->string('ad_budget', 80)->nullable();
                $table->text('message');
                $table->string('status', 30)->default('pending')->index();
                $table->text('admin_note')->nullable();
                $table->unsignedBigInteger('reviewed_by_admin_id')->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('advertiser_requests');

        if (Schema::hasColumn('users', 'advertiser_status')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('advertiser_status');
            });
        }
    }
};
