<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('central_leads')) {
            Schema::create('central_leads', function (Blueprint $table) {
                $table->id();
                $table->string('lead_code', 40)->unique();
                $table->enum('lead_category', ['company', 'individual'])->default('company')->index();

                // Marketing User Reference (from SSO / Main Panel users)
                $table->unsignedBigInteger('marketing_user_id')->nullable()->index();
                $table->string('marketing_user_code', 60)->nullable()->index();
                $table->string('marketing_user_name', 150)->nullable();
                $table->string('marketing_user_email', 180)->nullable();

                // Company Fields
                $table->string('company_name', 200)->nullable();
                $table->string('contact_person_name', 150)->nullable();
                $table->string('designation', 120)->nullable();
                $table->string('website', 255)->nullable();
                $table->string('industry', 120)->nullable();
                $table->text('company_address')->nullable();

                // Individual & Shared Contact Fields
                $table->string('full_name', 150)->nullable();
                $table->string('email', 180)->nullable()->index();
                $table->string('contact_number', 40)->index();
                $table->string('alternate_contact_number', 40)->nullable();
                $table->string('city', 100)->nullable();
                $table->string('state', 100)->nullable();
                $table->string('country', 100)->nullable();

                // Project & Requirement Details
                $table->text('requirement_details');
                $table->decimal('estimated_budget', 14, 2)->nullable();
                $table->string('lead_source', 100)->nullable()->index();
                $table->text('additional_notes')->nullable();

                // Verification & Workflow Status
                $table->enum('approval_status', ['pending', 'approved', 'rejected'])->default('pending')->index();
                $table->enum('lead_status', ['New', 'Following Up', 'Success', 'Closed', 'Cancelled', 'Hold'])->default('New')->index();
                $table->text('rejection_reason')->nullable();
                $table->text('cancellation_reason')->nullable();
                $table->text('admin_public_remark')->nullable();
                $table->text('internal_admin_note')->nullable();
                $table->text('closure_summary')->nullable();

                // Admin Assignment & Audit
                $table->unsignedBigInteger('assigned_to_admin_id')->nullable()->index();
                $table->string('assigned_to_admin_name', 150)->nullable();
                $table->unsignedBigInteger('approved_by_admin_id')->nullable();
                $table->string('approved_by_admin_name', 150)->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->unsignedBigInteger('rejected_by_admin_id')->nullable();
                $table->string('rejected_by_admin_name', 150)->nullable();
                $table->timestamp('rejected_at')->nullable();
                $table->timestamp('closed_at')->nullable();

                // Next Follow-Up Schedule
                $table->date('next_follow_up_date')->nullable()->index();
                $table->string('next_follow_up_time', 10)->nullable();

                // Duplicate Prevention
                $table->string('duplicate_hash', 64)->nullable()->index();

                $table->timestamps();
            });
        }

        if (!Schema::hasTable('central_lead_follow_ups')) {
            Schema::create('central_lead_follow_ups', function (Blueprint $table) {
                $table->id();
                $table->foreignId('lead_id')->constrained('central_leads')->cascadeOnDelete();
                $table->unsignedBigInteger('admin_id')->nullable()->index();
                $table->string('admin_name', 150)->nullable();
                $table->string('channel', 40)->default('Call');
                $table->string('summary', 255);
                $table->text('notes')->nullable();
                $table->date('next_follow_up_date')->nullable();
                $table->string('next_follow_up_time', 10)->nullable();
                $table->boolean('visible_to_marketing')->default(false);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('central_lead_status_histories')) {
            Schema::create('central_lead_status_histories', function (Blueprint $table) {
                $table->id();
                $table->foreignId('lead_id')->constrained('central_leads')->cascadeOnDelete();
                $table->string('previous_status', 40)->nullable();
                $table->string('new_status', 40);
                $table->string('action_type', 40)->default('status_changed');
                $table->text('reason')->nullable();
                $table->string('updated_by_type', 30)->default('admin');
                $table->unsignedBigInteger('updated_by_id')->nullable();
                $table->string('updated_by_name', 150)->default('System');
                $table->timestamp('created_at')->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('central_lead_status_histories');
        Schema::dropIfExists('central_lead_follow_ups');
        Schema::dropIfExists('central_leads');
    }
};
