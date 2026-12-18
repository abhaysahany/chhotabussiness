<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuthAndSsoTest extends TestCase
{
    use RefreshDatabase;

    public function test_direct_register_and_login_are_disabled(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Abhay Sahany',
            'email' => 'abhay@example.com',
            'password' => 'secret123',
        ])
            ->assertStatus(403)
            ->assertJsonStructure(['message', 'main_panel_url']);

        $this->postJson('/api/auth/login', [
            'email' => 'abhay@example.com',
            'password' => 'secret123',
        ])
            ->assertStatus(403)
            ->assertJsonStructure(['message', 'main_panel_url']);
    }

    public function test_sso_verify_logs_in_user_and_blocks_replay_and_bad_signature(): void
    {
        $payloadData = [
            'user_id' => 'MP-999',
            'name' => 'Main Panel User',
            'email' => 'sso@mainpanel.test',
            'phone' => '+91 99999 88888',
            'business_name' => 'Main Panel Corp',
            'nonce' => Str::random(24),
            'exp' => now()->addSeconds(60)->timestamp,
        ];

        $payload = rtrim(strtr(base64_encode(json_encode($payloadData)), '+/', '-_'), '=');
        $sig = hash_hmac('sha256', $payload, (string) config('sso.shared_secret'));

        // First SSO verification succeeds
        $ssoResponse = $this->postJson('/api/auth/sso-verify', [
            'payload' => $payload,
            'sig' => $sig,
        ]);

        $ssoResponse->assertStatus(200)
            ->assertJsonPath('user.main_panel_user_id', 'MP-999')
            ->assertJsonStructure(['token']);

        $token = $ssoResponse->json('token');
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('user.email', 'sso@mainpanel.test');

        // Replay of the same nonce fails
        $this->postJson('/api/auth/sso-verify', [
            'payload' => $payload,
            'sig' => $sig,
        ])->assertStatus(401);

        // Tampered signature fails
        $this->postJson('/api/auth/sso-verify', [
            'payload' => $payload,
            'sig' => 'invalid-signature',
        ])->assertStatus(401);
    }

    public function test_dev_sso_test_link_and_redirect_require_flag_and_work_when_enabled(): void
    {
        $this->getJson('/api/sso/test-link?member_id=VAN100042&name=Ravi&email=ravi@example.com')
            ->assertStatus(403);
        $this->get('/sso-test-redirect?member_id=VAN100042&email=ravi@example.com')
            ->assertStatus(403);

        config(['sso.enable_dev_test' => true]);

        $response = $this->getJson('/api/sso/test-link?member_id=VAN100042&name=Ravi&email=ravi@example.com');
        $response->assertStatus(200)->assertJsonStructure(['sso_url', 'expires_in_seconds']);
        $this->assertStringContainsString('/sso-login?payload=', $response->json('sso_url'));

        $redirect = $this->get('/sso-test-redirect?member_id=VAN100042&email=ravi@example.com');
        $redirect->assertStatus(302);
        $this->assertStringContainsString('/sso-login?payload=', (string) $redirect->headers->get('Location'));
    }

    public function test_regular_user_is_blocked_from_admin_overview_and_van_series_increments(): void
    {
        $first = User::create([
            'name' => 'Normal User',
            'email' => 'normal@example.com',
            'password' => 'secret123',
        ]);
        $first->syncRootAdminAccess();
        $regularToken = $first->createToken('test-token')->plainTextToken;

        $this->assertFalse($first->is_admin);
        $this->assertSame('VAN100002', $first->main_panel_user_id);

        $second = User::create([
            'name' => 'Second User',
            'email' => 'second@example.com',
            'password' => 'secret123',
        ]);
        $second->syncRootAdminAccess();

        $this->assertFalse($second->is_admin);
        $this->assertSame('VAN100003', $second->main_panel_user_id);

        $this->withHeader('Authorization', "Bearer {$regularToken}")
            ->getJson('/api/admin/overview')
            ->assertStatus(403);
    }

    public function test_root_id_gets_admin_permissions_and_access(): void
    {
        $payloadData = [
            'member_id' => 'VAN100001',
            'name' => 'Root Admin',
            'email' => 'root@mainpanel.test',
            'nonce' => Str::random(24),
            'exp' => now()->addSeconds(60)->timestamp,
        ];
        $payload = rtrim(strtr(base64_encode(json_encode($payloadData)), '+/', '-_'), '=');
        $sig = hash_hmac('sha256', $payload, (string) config('sso.shared_secret'));

        $sso = $this->postJson('/api/auth/sso-verify', [
            'payload' => $payload,
            'sig' => $sig,
        ]);

        $sso->assertStatus(200)
            ->assertJsonPath('user.is_admin', true);

        $adminToken = $sso->json('token');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/admin/overview')
            ->assertStatus(200)
            ->assertJsonPath('admin_users', 1);
    }

    public function test_sync_user_webhook_registers_user_with_valid_secret_only(): void
    {
        $this->withHeader('X-SSO-Secret', 'wrong-secret')
            ->postJson('/api/sso/sync-user', [
                'main_panel_user_id' => 'VAN100055',
                'name' => 'Synced Member',
                'email' => 'synced@mainpanel.test',
            ])
            ->assertStatus(401);

        $this->withHeader('X-SSO-Secret', (string) config('sso.shared_secret'))
            ->postJson('/api/sso/sync-user', [
                'main_panel_user_id' => 'VAN100055',
                'name' => 'Synced Member',
                'email' => 'synced@mainpanel.test',
                'phone' => '9876543210',
                'business_name' => 'Vyapar AdNET',
            ])
            ->assertStatus(200)
            ->assertJsonPath('main_panel_user_id', 'VAN100055');

        $this->assertDatabaseHas('mt_users', [
            'main_panel_user_id' => 'VAN100055',
            'email' => 'synced@mainpanel.test',
            'role' => 'Marketer',
            'is_admin' => 0,
        ]);
    }
}
