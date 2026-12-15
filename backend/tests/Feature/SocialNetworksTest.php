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
            'user_code' => 'VAN881101',
        ]);

        $otherUser = User::create([
            'name' => 'Other Member',
            'email' => 'other_member@test.com',
            'password' => Hash::make('password123'),
            'user_code' => 'VAN881102',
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

        // Invalid payload triggers 422 (missing/false number confirmation, short name, invalid count)
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'group_name' => 'A',
                'member_count' => 0,
                'number_confirmed' => false,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'group_name',
                'member_count',
                'number_confirmed',
            ]);

        // Valid name/count without number_confirmed must still be blocked
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'group_name' => 'Unconfirmed Group Attempt',
                'member_count' => 120,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['number_confirmed']);

        // Create Group 1 (ignoring any spoofed user_id or status='verified')
        $res1 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'user_id' => $otherUser->id,
                'status' => 'verified',
                'group_name' => 'Meerut Digital Promoters',
                'member_count' => 250,
                'number_confirmed' => true,
            ])
            ->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('is_updated', false)
            ->assertJsonPath('business_group.user_id', $user->id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters')
            ->assertJsonPath('business_group.member_count', 250)
            ->assertJsonPath('business_group.number_confirmed', true)
            ->assertJsonPath('business_group.confirmed_official_number', BusinessGroup::OFFICIAL_WHATSAPP_NUMBER)
            ->assertJsonPath('business_group.status', BusinessGroup::STATUS_PENDING);

        $group1Id = $res1->json('business_group.id');

        // Create Group 2 — must store separate Pending record without overwriting Group 1
        $res2 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/user/whatsapp-group', [
                'group_name' => 'Delhi Wholesale Traders',
                'member_count' => 480,
                'number_confirmed' => true,
            ])
            ->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('is_updated', false)
            ->assertJsonPath('business_group.user_id', $user->id)
            ->assertJsonPath('business_group.group_name', 'Delhi Wholesale Traders')
            ->assertJsonPath('business_group.member_count', 480)
            ->assertJsonPath('business_group.number_confirmed', true)
            ->assertJsonPath('business_group.status', BusinessGroup::STATUS_PENDING);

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
                'number_confirmed' => true,
            ])
            ->assertStatus(403);

        // Owner views Group 1 individually
        $this->actingAs($user, 'sanctum')
            ->getJson("/api/user/whatsapp-group/{$group1Id}")
            ->assertStatus(200)
            ->assertJsonPath('business_group.id', $group1Id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters')
            ->assertJsonPath('business_group.number_confirmed', true)
            ->assertJsonPath('business_group.status', BusinessGroup::STATUS_PENDING);

        // Owner cannot update Group 1 if confirmation checkbox is unchecked
        $this->actingAs($user, 'sanctum')
            ->putJson("/api/user/whatsapp-group/{$group1Id}", [
                'group_name' => 'Unconfirmed Update Attempt',
                'member_count' => 300,
                'number_confirmed' => false,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['number_confirmed']);

        // Owner edits Group 1 specifically — cannot self-verify and Group 2 must remain unchanged
        $this->actingAs($user, 'sanctum')
            ->putJson("/api/user/whatsapp-group/{$group1Id}", [
                'group_name' => 'Meerut Digital Promoters Hub',
                'member_count' => 420,
                'number_confirmed' => true,
                'status' => 'verified',
            ])
            ->assertStatus(200)
            ->assertJsonPath('is_updated', true)
            ->assertJsonPath('business_group.id', $group1Id)
            ->assertJsonPath('business_group.group_name', 'Meerut Digital Promoters Hub')
            ->assertJsonPath('business_group.member_count', 420)
            ->assertJsonPath('business_group.status', BusinessGroup::STATUS_PENDING);

        $this->assertEquals(2, BusinessGroup::where('user_id', $user->id)->count());
        $group2Fresh = BusinessGroup::find($group2Id);
        $this->assertEquals('Delhi Wholesale Traders', $group2Fresh->group_name);
        $this->assertEquals(480, (int) $group2Fresh->member_count);
        $this->assertEquals(BusinessGroup::STATUS_PENDING, $group2Fresh->status);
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

    public function test_admin_whatsapp_group_routes_reject_unauthenticated_and_non_admin_users()
    {
        $user = \App\Models\User::create([
            'user_code' => 'USR' . rand(100000, 999999),
            'name' => 'Group Owner Auth Check',
            'email' => 'groupowner_auth_' . uniqid() . '@example.com',
            'phone' => '98' . rand(10000000, 99999999),
            'password' => bcrypt('password123'),
            'status' => 'active',
        ]);

        $group = \App\Models\BusinessGroup::create([
            'user_id' => $user->id,
            'group_name' => 'Auth Check Group',
            'member_count' => 25,
            'status' => 'active',
        ]);

        // Unauthenticated requests are rejected with 401
        $this->getJson('/api/admin/whatsapp-groups')->assertStatus(401);
        $this->putJson("/api/admin/whatsapp-groups/{$group->id}", [
            'group_name' => 'Hacked Name',
            'member_count' => 10,
        ])->assertStatus(401);

        // Non-admin user is forbidden with 403
        $userToken = $user->createToken('user_token')->plainTextToken;
        $this->withHeader('Authorization', 'Bearer ' . $userToken)
            ->getJson('/api/admin/whatsapp-groups')
            ->assertStatus(403);
        $this->withHeader('Authorization', 'Bearer ' . $userToken)
            ->putJson("/api/admin/whatsapp-groups/{$group->id}", [
                'group_name' => 'Blocked Edit',
                'member_count' => 20,
            ])
            ->assertStatus(403);
    }

    public function test_admin_can_list_filter_and_edit_whatsapp_groups()
    {
        $user = \App\Models\User::create([
            'user_code' => 'USR' . rand(100000, 999999),
            'name' => 'Group Owner',
            'email' => 'groupowner_' . uniqid() . '@example.com',
            'phone' => '98' . rand(10000000, 99999999),
            'password' => bcrypt('password123'),
            'status' => 'active',
        ]);

        $group1 = \App\Models\BusinessGroup::create([
            'user_id' => $user->id,
            'group_name' => 'Pune Wholesalers',
            'member_count' => 145,
            'number_confirmed' => true,
            'confirmed_official_number' => BusinessGroup::OFFICIAL_WHATSAPP_NUMBER,
            'number_confirmed_at' => now(),
            'status' => BusinessGroup::STATUS_PENDING,
        ]);

        $group2 = \App\Models\BusinessGroup::create([
            'user_id' => $user->id,
            'group_name' => 'Mumbai Suppliers Hub',
            'member_count' => 280,
            'number_confirmed' => true,
            'confirmed_official_number' => BusinessGroup::OFFICIAL_WHATSAPP_NUMBER,
            'number_confirmed_at' => now(),
            'status' => BusinessGroup::STATUS_PENDING,
        ]);

        // Active Admin can list, filter, validate, approve/reject, and edit independently
        $admin = \App\Models\Admin::where('status', 'active')->first()
            ?? \App\Models\Admin::create([
                'name' => 'QA Admin',
                'username' => 'qaadmin_' . uniqid(),
                'email' => 'qaadmin_' . uniqid() . '@example.com',
                'password' => bcrypt('password123'),
                'role' => 'superadmin',
                'status' => 'active',
            ]);
        $adminToken = $admin->createToken('admin_whatsapp_test')->plainTextToken;

        $listRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->getJson('/api/admin/whatsapp-groups')
            ->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'status',
                'groups',
                'stats' => [
                    'total_groups',
                    'pending_groups',
                    'verified_groups',
                    'rejected_groups',
                    'active_groups',
                    'inactive_groups',
                    'total_members',
                ],
            ]);

        $groups = collect($listRes->json('groups'));
        $found = $groups->firstWhere('id', $group1->id);
        $this->assertNotNull($found);
        $this->assertSame('Pune Wholesalers', $found['group_name']);
        $this->assertSame(145, $found['member_count']);
        $this->assertTrue((bool) $found['number_confirmed']);
        $this->assertSame(BusinessGroup::OFFICIAL_WHATSAPP_NUMBER, $found['confirmed_official_number']);
        $this->assertSame('pending', $found['status']);
        $this->assertSame('Group Owner', $found['user']['name']);

        // Search filter matches our newly created group
        $searchRes = $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->getJson('/api/admin/whatsapp-groups?search=' . urlencode('Pune Wholesalers'))
            ->assertStatus(200);
        $this->assertNotNull(collect($searchRes->json('groups'))->firstWhere('id', $group1->id));

        // Validation failure returns 422
        $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson("/api/admin/whatsapp-groups/{$group1->id}", [
                'group_name' => 'A',
                'member_count' => 0,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['group_name', 'member_count']);

        // Empty update triggers 422
        $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson("/api/admin/whatsapp-groups/{$group1->id}", [])
            ->assertStatus(422);

        // Admin approves Group 1 -> status changes to verified; Group 2 remains pending
        $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson("/api/admin/whatsapp-groups/{$group1->id}", [
                'group_name' => 'Pune Wholesalers Updated',
                'member_count' => 320,
                'status' => 'verified',
            ])
            ->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('group.group_name', 'Pune Wholesalers Updated')
            ->assertJsonPath('group.member_count', 320)
            ->assertJsonPath('group.status', 'verified');

        $this->assertDatabaseHas('business_groups', [
            'id' => $group1->id,
            'group_name' => 'Pune Wholesalers Updated',
            'member_count' => 320,
            'status' => 'verified',
        ]);
        $this->assertDatabaseHas('business_groups', [
            'id' => $group2->id,
            'status' => 'pending',
        ]);

        // Admin rejects Group 2 independently -> Group 1 stays verified
        $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson("/api/admin/whatsapp-groups/{$group2->id}", [
                'status' => 'rejected',
            ])
            ->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('group.id', $group2->id)
            ->assertJsonPath('group.group_name', 'Mumbai Suppliers Hub')
            ->assertJsonPath('group.status', 'rejected');

        $this->assertDatabaseHas('business_groups', [
            'id' => $group1->id,
            'status' => 'verified',
        ]);
        $this->assertDatabaseHas('business_groups', [
            'id' => $group2->id,
            'status' => 'rejected',
        ]);

        // User sees updated independent statuses
        auth()->forgetGuards();
        $userGroupsRes = $this->actingAs($user, 'sanctum')
            ->getJson('/api/user/whatsapp-group')
            ->assertStatus(200);
        $userGroups = collect($userGroupsRes->json('business_groups'));
        $this->assertSame('verified', $userGroups->firstWhere('id', $group1->id)['status']);
        $this->assertSame('rejected', $userGroups->firstWhere('id', $group2->id)['status']);

        // Status filter returns matching verified and rejected subsets
        auth()->forgetGuards();
        $verifiedRes = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/whatsapp-groups?status=verified')
            ->assertStatus(200);
        $this->assertNotNull(collect($verifiedRes->json('groups'))->firstWhere('id', $group1->id));
        $this->assertNull(collect($verifiedRes->json('groups'))->firstWhere('id', $group2->id));

        // Missing ID returns 404
        $this->withHeader('Authorization', 'Bearer ' . $adminToken)
            ->putJson('/api/admin/whatsapp-groups/9999999', [
                'group_name' => 'Nonexistent',
                'member_count' => 10,
            ])
            ->assertStatus(404);
    }
}
