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
        if (!Schema::hasTable('business_links')) {
            Schema::create('business_links', function (Blueprint $table) {
                $table->id();
                $table->string('title', 180);
                $table->text('description')->nullable();
                $table->string('url', 500);
                $table->string('status', 40)->default('active')->index();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('business_links');
    }
};
