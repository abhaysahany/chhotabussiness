<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mt_contact_lists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('mt_users')->cascadeOnDelete();
            $table->string('name', 140);
            $table->string('description', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('mt_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('mt_users')->cascadeOnDelete();
            $table->foreignId('contact_list_id')->nullable()->constrained('mt_contact_lists')->nullOnDelete();
            $table->string('name', 150);
            $table->string('phone', 40);
            $table->string('email', 150)->nullable();
            $table->string('company_name', 160)->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('last_messaged_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mt_contacts');
        Schema::dropIfExists('mt_contact_lists');
    }
};
