<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\BusinessGroup;
use App\Models\BusinessLink;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SocialNetworksTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'database.default' => 'mysql',
            'database.connections.mysql.database' => env('DB_DATABASE', 'chhotabiz_test'),
        ]);
    }

    public function test_business_group_requires_authenticated_user(): void
    {
        $this->getJson('/api/user/whatsapp-group')->assertStatus(401);
        $this->postJson('/api/user/whatsapp-group', [])->assertStatus(401);

        $admin = Admin::create([
            'name' => 'Social Test Admin',
            'email' => 'social_admin@test.com',
            'username' => 'social_admin_test',
            'password' => Hash::make('password123'),
            'role' => 'superadmin',
            'status' => 'active',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/user/whatsapp-group')
            ->assertStatus(403);
    }

    public function test_business_group_validates_fields_and_saves_for_logged_in_user(): void
    {
        $user = User::create([
            'name' => 'Network Member',
            'email' => 'network_member@test.com',
            'password' => Hash::make('password123'),
            'user_code' => 'CB881101',
        ]);

        $otherUser = User::create([
            'name' => 'Other Member',
            'email' => 'other_member@test.com',
            'password' => Hash::make('password123'),
            'user_code' => 'CB881102',
        ]);

        // Initial GET returns empty list
        $this->actingAs($user, 'sanctum')
            ->getJson('/api/user/whatsapp-group')
            ->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'business_groups' => [],
                'business_group' => null,
            ]);

        // Invalid payload triggers 422
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'group_name' => 'A',
                'member_count' => 0,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'group_name',
                'member_count',
            ]);

        // Create Group 1 (ignoring any spoofed user_id)
        $res1 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'user_id' => $otherUser->id,
                'group_name' => 'Meerut Digital Promoters',
                'member_count' => 250,
            ])
            ->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('is_updated', false)
            ->assertJsonPath('business_group.user_id', $user->id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters')
            ->assertJsonPath('business_group.member_count', 250);

        $group1Id = $res1->json('business_group.id');

        // Create Group 2 — must store separate record without overwriting Group 1
        $res2 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'group_name' => 'Delhi Wholesale Traders',
                'member_count' => 480,
            ])
            ->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('is_updated', false)
            ->assertJsonPath('business_group.user_id', $user->id)
            ->assertJsonPath('business_group.group_name', 'Delhi Wholesale Traders')
            ->assertJsonPath('business_group.member_count', 480);

        $group2Id = $res2->json('business_group.id');
        $this->assertNotEquals($group1Id, $group2Id);
        $this->assertEquals(2, BusinessGroup::where('user_id', $user->id)->count());

        // User fetches both saved groups
        $listRes = $this->actingAs($user, 'sanctum')
            ->getJson('/api/user/whatsapp-group')
            ->assertStatus(200);
        $this->assertCount(2, $listRes->json('business_groups'));

        // Another user sees empty list, cannot view or edit $user's groups
        $this->actingAs($otherUser, 'sanctum')
            ->getJson('/api/user/whatsapp-group')
            ->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'business_groups' => [],
                'business_group' => null,
            ]);

        $this->actingAs($otherUser, 'sanctum')
            ->getJson("/api/user/whatsapp-group/{$group1Id}")
            ->assertStatus(403);

        $this->actingAs($otherUser, 'sanctum')
            ->putJson("/api/user/whatsapp-group/{$group1Id}", [
                'group_name' => 'Unauthorized Edit Attempt',
                'member_count' => 999,
            ])
            ->assertStatus(403);

        // Owner views Group 1 individually
        $this->actingAs($user, 'sanctum')
            ->getJson("/api/user/whatsapp-group/{$group1Id}")
            ->assertStatus(200)
            ->assertJsonPath('business_group.id', $group1Id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters');

        // Owner edits Group 1 specifically — Group 2 must remain unchanged
        $this->actingAs($user, 'sanctum')
            ->putJson("/api/user/whatsapp-group/{$group1Id}", [
                'group_name' => 'Meerut Digital Promoters Hub',
                'member_count' => 420,
            ])
            ->assertStatus(200)
            ->assertJsonPath('is_updated', true)
            ->assertJsonPath('business_group.id', $group1Id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters Hub')
            ->assertJsonPath('business_group.member_count', 420);

        $this->assertEquals(2, BusinessGroup::where('user_id', $user->id)->count());
        $group2Fresh = BusinessGroup::find($group2Id);
        $this->assertEquals('Delhi Wholesale Traders', $group2Fresh->group_name);
        $this->assertEquals(480, (int) $group2Fresh->member_count);
    }

    public function test_business_links_returns_only_active_valid_links_or_empty_list(): void
    {
        BusinessLink::query()->delete();
        SystemSetting::where('key', 'social_platform_links')->delete();

        // Empty DB state
        $this->getJson('/api/business-links')
            ->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'links' => [],
            ]);

        // Admin saves links via Platform Master Settings -> Social Media Platforms & Links endpoint
        $this->postJson('/api/settings/social-links', [
            'social_links' => [
                'whatsapp' => [
                    'enabled' => false,
                    'channelUrl' => 'https://chat.whatsapp.com/AdminOfficialChannel',
                    'handle' => 'Vyapar Alerts',
                    'followers' => '1.5K',
                ],
                'youtube' => [
                    'enabled' => false,
                    'channelUrl' => 'https://www.youtube.com/@VyaparAdNET',
                    'handle' => '@VyaparAdNET',
                    'followers' => '10K',
                    'embedVideoUrl' => 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                ],
                'instagram' => [
                    'enabled' => false,
                    'profileUrl' => '',
                    'handle' => '',
                    'followers' => '',
                ],
            ],
        ])->assertStatus(200);

        $res = $this->getJson('/api/business-links')->assertStatus(200);
        $links = $res->json('links');
        $this->assertCount(2, $links);
        $this->assertSame('YouTube Channel', $links[0]['title']);
        $this->assertSame('https://www.youtube.com/@VyaparAdNET', $links[0]['url']);
        $this->assertSame('https://www.youtube.com/embed/dQw4w9WgXcQ', $links[0]['embed_url']);
        $this->assertSame('WhatsApp Channel / Group', $links[1]['title']);
        $this->assertSame('https://chat.whatsapp.com/AdminOfficialChannel', $links[1]['url']);
    }
}
