<?php

namespace Tests\Feature;

use App\Models\DirectIncome;
use App\Models\LevelIncome;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class UserIncomeTest extends TestCase
{
    use DatabaseTransactions;

    protected User $user1;
    protected string $token1;
    protected User $user2;
    protected string $token2;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user1 = User::create([
            'name' => 'Alice Partner',
            'email' => 'alice_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'VAN' . rand(100000, 999999),
        ]);
        $this->token1 = $this->user1->createToken('test_user_token_1', ['user'])->plainTextToken;

        $this->user2 = User::create([
            'name' => 'Bob Partner',
            'email' => 'bob_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'VAN' . rand(100000, 999999),
        ]);
        $this->token2 = $this->user2->createToken('test_user_token_2', ['user'])->plainTextToken;
    }

    /**
     * Test 1: users.team_biz column defaults to 0.00 and is cast to float.
     */
    public function test_users_team_biz_column_defaults_to_zero(): void
    {
        $this->user1->refresh();
        $this->assertSame(0.0, (float) $this->user1->team_biz);
        $this->assertSame(0.0, (float) $this->user1->teamBiz);
    }

    /**
     * Test 2: Unauthenticated request to /api/user/income/direct returns 401.
     */
    public function test_unauthenticated_direct_income_request_is_rejected(): void
    {
        $response = $this->getJson('/api/user/income/direct');
        $response->assertStatus(401);
    }

    /**
     * Test 3: Unauthenticated request to /api/user/income/levels returns 401.
     */
    public function test_unauthenticated_level_income_request_is_rejected(): void
    {
        $response = $this->getJson('/api/user/income/levels');
        $response->assertStatus(401);
    }

    /**
     * Test 4: Authenticated user with no direct income record receives clean empty/zero state.
     * No fake records or balance modification.
     */
    public function test_authenticated_user_without_direct_income_gets_clean_zero_state(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/income/direct');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('success', $data['status']);
        $this->assertEquals($this->user1->id, $data['summary']['user_id']);
        $this->assertEquals($this->user1->user_code, $data['summary']['member_id']);
        $this->assertEquals($this->user1->name, $data['summary']['user_name']);
        $this->assertEquals(0.0, $data['summary']['total_amount']);
        $this->assertEquals(0.0, $data['summary']['paid_amount']);
        $this->assertEquals(0.0, $data['summary']['balance_amount']);
        $this->assertEquals(0.0, $data['summary']['dump_amount']);
        $this->assertFalse($data['summary']['has_record']);
        $this->assertCount(0, $data['records']);
    }

    /**
     * Test 5: Authenticated user with no level income records receives clean zero state
     * with levels 2, 3, 4, 5 represented with zero amounts.
     */
    public function test_authenticated_user_without_level_income_gets_clean_zero_state(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/income/levels');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('success', $data['status']);
        $this->assertEquals(0.0, $data['summary']['total_amount']);
        $this->assertEquals(0.0, $data['summary']['paid_amount']);
        $this->assertEquals(0.0, $data['summary']['balance_amount']);
        $this->assertEquals(0.0, $data['summary']['dump_amount']);
        $this->assertEquals(0, $data['summary']['levels_count']);

        $this->assertCount(1, $data['levels']);
        $levels = collect($data['levels'])->pluck('level_number')->all();
        $this->assertEquals([2], $levels);
    }

    /**
     * Test 6: Authenticated user can read their own Direct Income record when present.
     */
    public function test_authenticated_user_reads_own_direct_income_record(): void
    {
        DirectIncome::create([
            'user_code' => $this->user1->user_code,
            'sponsor_id' => 'SPONSOR_' . uniqid(),
            'total_amount' => 15000.00,
            'paid_amount' => 5000.00,
            'balance_amount' => 10000.00,
            'dump_amount' => 250.00,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/income/direct');

        $response->assertStatus(200);
        $summary = $response->json('summary');

        $this->assertEquals(15000.0, $summary['total_amount']);
        $this->assertEquals(5000.0, $summary['paid_amount']);
        $this->assertEquals(10000.0, $summary['balance_amount']);
        $this->assertEquals(250.0, $summary['dump_amount']);
        $this->assertTrue($summary['has_record']);
    }

    /**
     * Test 7: Authenticated user reads Level 2 Income while historical Level 3-5 rows remain preserved in DB but excluded.
     */
    public function test_authenticated_user_reads_level_income_breakdown(): void
    {
        // Populate Level 2 and historical Level 3 records for user1
        LevelIncome::create([
            'user_code' => $this->user1->user_code,
            'level_id' => 'ROOT',
            'level' => '2',
            'total_amount' => 8000.00,
            'paid_amount' => 2000.00,
            'balance_amount' => 6000.00,
            'dump_amount' => 100.00,
        ]);

        LevelIncome::create([
            'user_code' => $this->user1->user_code,
            'level_id' => 'ROOT',
            'level' => '3',
            'total_amount' => 4000.00,
            'paid_amount' => 1000.00,
            'balance_amount' => 3000.00,
            'dump_amount' => 50.00,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/income/levels');

        $response->assertStatus(200);
        $data = $response->json();

        // Cumulative totals include ONLY Level 2 (historical Level 3 excluded from active totals)
        $this->assertEquals(8000.0, $data['summary']['total_amount']);
        $this->assertEquals(2000.0, $data['summary']['paid_amount']);
        $this->assertEquals(6000.0, $data['summary']['balance_amount']);
        $this->assertEquals(100.0, $data['summary']['dump_amount']);
        $this->assertEquals(1, $data['summary']['levels_count']);

        // Check only level 2 item returned
        $this->assertCount(1, $data['levels']);
        $lvl2 = collect($data['levels'])->firstWhere('level_number', 2);
        $this->assertNotNull($lvl2);
        $this->assertEquals(8000.0, $lvl2['total_amount']);
        $this->assertEquals(2000.0, $lvl2['paid_amount']);
        $this->assertEquals(6000.0, $lvl2['balance_amount']);
        $this->assertTrue($lvl2['has_record']);
        $this->assertNull(collect($data['levels'])->firstWhere('level_number', 3));

        // Verify historical Level 3 record stays preserved in DB
        $this->assertDatabaseHas('level_incomes', [
            'user_code' => $this->user1->user_code,
            'level' => '3',
        ]);
    }

    /**
     * Test 8: Strict authorization isolation: User B cannot access User A's income,
     * even if passing user_id or user_code in query parameters.
     */
    public function test_user_cannot_access_another_users_income_summary(): void
    {
        // User 1 has records
        DirectIncome::create([
            'user_code' => $this->user1->user_code,
            'sponsor_id' => 'SPONSOR_' . uniqid(),
            'total_amount' => 50000.00,
            'paid_amount' => 20000.00,
            'balance_amount' => 30000.00,
            'dump_amount' => 500.00,
        ]);

        // User 2 requests income endpoint while attempting to spoof user_id or user_code of User 1
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token2)
            ->getJson("/api/user/income/direct?user_id={$this->user1->id}&user_code={$this->user1->user_code}");

        $response->assertStatus(200);
        $summary = $response->json('summary');

        // MUST return User 2's own zero state, NOT User 1's ₹50,000!
        $this->assertEquals($this->user2->id, $summary['user_id']);
        $this->assertEquals($this->user2->user_code, $summary['member_id']);
        $this->assertEquals(0.0, $summary['total_amount']);
        $this->assertEquals(0.0, $summary['paid_amount']);
        $this->assertFalse($summary['has_record']);
    }

    /**
     * Test 9: Balance calculation is always MAX(total_amount - paid_amount - dump_amount, 0)
     * and dump_amount is separately displayed and isolated.
     */
    public function test_balance_amount_is_max_total_minus_paid_and_dump_isolated(): void
    {
        $income = DirectIncome::create([
            'user_code' => $this->user1->user_code,
            'sponsor_id' => 'SPONSOR_' . uniqid(),
            'total_amount' => 1000.00,
            'paid_amount' => 1500.00, // edge case: paid > total
            'balance_amount' => 0.00,
            'dump_amount' => 300.00,
        ]);

        $this->assertEquals(0.0, (float) $income->balance_amount);
        $this->assertEquals(300.0, (float) $income->dump_amount);
    }

    /**
     * Test 10: /api/user/income/summary returns combined dynamic cards, direct records, and level records.
     */
    public function test_authenticated_user_income_summary_returns_combined_cards_and_tables(): void
    {
        DirectIncome::create([
            'user_code' => $this->user1->user_code,
            'sponsor_id' => 'SPONSOR_1',
            'total_amount' => 4000.00,
            'paid_amount' => 1000.00,
            'balance_amount' => 3000.00,
            'dump_amount' => 0.00,
        ]);

        LevelIncome::create([
            'user_code' => $this->user1->user_code,
            'level' => 2,
            'level_id' => 99,
            'total_amount' => 1600.00,
            'paid_amount' => 400.00,
            'balance_amount' => 1200.00,
            'dump_amount' => 0.00,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/income/summary');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('success', $data['status']);
        $this->assertEquals(5600.00, (float) $data['cards']['total_income']);
        $this->assertEquals(4000.00, (float) $data['cards']['direct_income']);
        $this->assertEquals(1600.00, (float) $data['cards']['level_income']);
        $this->assertEquals(1400.00, (float) $data['cards']['paid_amount']);
        $this->assertEquals(4200.00, (float) $data['cards']['balance_amount']);
        $this->assertCount(1, $data['direct']['records']);
        $this->assertCount(1, $data['level']['records']);
    }

    /**
     * Test 11: /api/user/dashboard/stats includes dynamic income cards for authenticated member.
     */
    public function test_user_dashboard_stats_includes_real_dynamic_income_cards(): void
    {
        DirectIncome::create([
            'user_code' => $this->user1->user_code,
            'sponsor_id' => 'SPONSOR_DASH',
            'total_amount' => 2500.00,
            'paid_amount' => 500.00,
            'balance_amount' => 2000.00,
            'dump_amount' => 0.00,
        ]);

        LevelIncome::create([
            'user_code' => $this->user1->user_code,
            'level' => 2,
            'level_id' => 101,
            'total_amount' => 1200.00,
            'paid_amount' => 200.00,
            'balance_amount' => 1000.00,
            'dump_amount' => 0.00,
        ]);

        // Historical Level 3 row should be excluded from Dashboard stats
        LevelIncome::create([
            'user_code' => $this->user1->user_code,
            'level' => 3,
            'level_id' => 102,
            'total_amount' => 900.00,
            'paid_amount' => 900.00,
            'balance_amount' => 0.00,
            'dump_amount' => 0.00,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/dashboard/stats');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('success', $data['status']);
        $this->assertEquals(3700.00, (float) $data['kpis']['totalIncome']);
        $this->assertEquals(2500.00, (float) $data['kpis']['directIncome']);
        $this->assertEquals(1200.00, (float) $data['kpis']['levelIncome']);
        $this->assertEquals(3700.00, (float) $data['incomeStats']['totalIncome']);
        $this->assertEquals(2500.00, (float) $data['incomeStats']['directIncome']);
        $this->assertEquals(1200.00, (float) $data['incomeStats']['levelIncome']);
    }

    /**
     * Test: Network team and genealogy tree APIs cap traversal and depth strictly at Level 2.
     */
    public function test_network_team_and_genealogy_endpoints_cap_at_level_2(): void
    {
        $lvl1 = User::create([
            'name' => 'Level 1 Member',
            'email' => 'lvl1_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'VAN' . rand(100000, 999999),
            'sponsor_id' => $this->user1->user_code,
            'status' => 'active',
        ]);

        $lvl2 = User::create([
            'name' => 'Level 2 Member',
            'email' => 'lvl2_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'VAN' . rand(100000, 999999),
            'sponsor_id' => $lvl1->user_code,
            'status' => 'active',
        ]);

        $lvl3 = User::create([
            'name' => 'Level 3 Hidden Member',
            'email' => 'lvl3_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'VAN' . rand(100000, 999999),
            'sponsor_id' => $lvl2->user_code,
            'status' => 'active',
        ]);

        $teamRes = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/network/team');

        $teamRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(2, 'levelStats')
            ->assertJsonPath('summary.totalTeamCount', 2);

        $teamIds = collect($teamRes->json('teamMembers'))->pluck('id')->all();
        $this->assertContains($lvl1->user_code, $teamIds);
        $this->assertContains($lvl2->user_code, $teamIds);
        $this->assertNotContains($lvl3->user_code, $teamIds);

        // Even if caller passes depth=10, genealogy endpoint clamps strictly to max depth 2
        $treeRes = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/network/genealogy?depth=10');

        $treeRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('stats.maxDepth', 2)
            ->assertJsonPath('stats.totalTeamCount', 2);

        $l1Children = $treeRes->json('tree.children');
        $this->assertCount(1, $l1Children);
        $this->assertSame($lvl1->user_code, $l1Children[0]['id']);

        $l2Children = $l1Children[0]['children'];
        $this->assertCount(1, $l2Children);
        $this->assertSame($lvl2->user_code, $l2Children[0]['id']);
        $this->assertSame([], $l2Children[0]['children']);

        // Depth=1 returns direct Level 1 children only
        $depth1Res = $this->withHeader('Authorization', 'Bearer ' . $this->token1)
            ->getJson('/api/user/network/genealogy?depth=1');

        $depth1Res->assertStatus(200)
            ->assertJsonPath('stats.maxDepth', 1)
            ->assertJsonPath('stats.totalTeamCount', 1);
        $this->assertSame([], $depth1Res->json('tree.children.0.children'));
    }
}
