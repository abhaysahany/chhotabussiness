<?php

namespace Tests\Feature;

use App\Mail\HomepageEnquiryMail;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PublicEnquiryMailTest extends TestCase
{
    public function test_enquiry_validation_rejects_missing_fields(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/public/enquiry', [
            'full_name' => '',
            'mobile' => '123',
            'email' => 'not-an-email',
            'city' => '',
            'message' => 'short',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'error');

        Mail::assertNothingSent();
    }

    public function test_enquiry_sends_email_to_abhaysahany1982_gmail(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/public/enquiry', [
            'full_name' => 'Rahul Sharma',
            'mobile' => '9897282660',
            'email' => 'rahul.sharma@example.com',
            'city' => 'Meerut',
            'message' => 'Interested in joining Vyapar AdNET with our WhatsApp business community.',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('email_sent', true)
            ->assertJsonPath('recipient', 'abhaysahany1982@gmail.com');

        Mail::assertSent(HomepageEnquiryMail::class, function (HomepageEnquiryMail $mail) {
            return $mail->hasTo('abhaysahany1982@gmail.com')
                && $mail->hasReplyTo('rahul.sharma@example.com')
                && $mail->fullName === 'Rahul Sharma'
                && $mail->mobile === '9897282660'
                && $mail->city === 'Meerut';
        });
    }
}
