<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\CommissionSetting;
use App\Models\LevelIncome;
use App\Models\Order;
use App\Models\SalePayment;
use App\Models\TotalLevelIncome;
use App\Models\User;
use App\Models\WalletTransfer;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LevelIncomeDistributionTest extends TestCase
{
    use DatabaseTransactions;

    protected Admin $admin;
    protected string $adminToken;
    protected User $userL5;
    protected User $userL4;
    protected User $userL3;
    protected User $userL2;
    protected User $userL1;
    protected User $buyer;

    protected function setUp(): void
    {
        parent::setUp();

        CommissionSetting::updateOrCreate(
            ['setting_key' => 'global'],
            [
                'direct_percent' => 40.00,
                'level_1_percent' => 0.00,
                'level_2_percent' => 40.00,
                'level_3_percent' => 0.00,
                'level_4_percent' => 0.00,
                'level_5_percent' => 0.00,
                'reward_percent' => 20.00,
                'reward_level_1_percent' => 15.00,
                'reward_level_2_percent' => 5.00,
            ]
        );

        // Admin
        $this->admin = Admin::where('status', 'active')->first() ?? Admin::create([
            'name' => 'Admin Level Test',
            'username' => 'admin_level_' . uniqid(),
            'email' => 'admin_lvl_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'role' => 'superadmin',
            'status' => 'active',
        ]);
        $this->adminToken = $this->admin->createToken('admin_test_lvl', ['admin'])->plainTextToken;

        // Hierarchy Setup:
        // Root -> UserL5 -> UserL4 -> UserL3 -> UserL2 -> UserL1 (Direct Sponsor) -> Buyer
        $this->userL5 = User::create([
            'name' => 'Level 5 Sponsor',
            'email' => 'l5_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'L5_' . rand(10000, 99999),
            'sponsor_id' => 'Root',
            'commission_balance' => 0.00,
        ]);

        $this->userL4 = User::create([
            'name' => 'Level 4 Sponsor',
            'email' => 'l4_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'L4_' . rand(10000, 99999),
            'sponsor_id' => $this->userL5->user_code,
            'commission_balance' => 0.00,
        ]);

        $this->userL3 = User::create([
            'name' => 'Level 3 Sponsor',
            'email' => 'l3_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'L3_' . rand(10000, 99999),
            'sponsor_id' => $this->userL4->user_code,
            'commission_balance' => 0.00,
        ]);

        $this->userL2 = User::create([
            'name' => 'Level 2 Sponsor',
            'email' => 'l2_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'L2_' . rand(10000, 99999),
            'sponsor_id' => $this->userL3->user_code,
            'commission_balance' => 0.00,
        ]);

        $this->userL1 = User::create([
            'name' => 'Level 1 Direct Sponsor',
            'email' => 'l1_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'L1_' . rand(10000, 99999),
            'sponsor_id' => $this->userL2->user_code,
            'commission_balance' => 0.00,
        ]);

        $this->buyer = User::create([
            'name' => 'Buyer Customer',
            'email' => 'buyer_' . uniqid() . '@example.com',
            'password' => bcrypt('password123'),
            'user_code' => 'BUYER_' . rand(10000, 99999),
            'sponsor_id' => $this->userL1->user_code,
            'commission_balance' => 0.00,
        ]);
    }

    /**
     * Test 1: levelIncome() distributes 100% of Level Pool exclusively to Level 2, skips Level 1 & removes Levels 3-5.
     */
    public function test_level_income_helper_distributes_correct_percentages(): void
    {
        $levelPool = 4000.00; // 40% of 10,000 Admin Cut
        $dumpAmount = 50.00;

        $created = levelIncome($this->buyer->user_code, $levelPool, $dumpAmount);

        // Expect ONLY 1 record (Level 2)
        $this->assertCount(1, $created);

        // Level 1 must receive ZERO Level Income
        $l1Income = LevelIncome::where('user_code', $this->userL1->user_code)->count();
        $this->assertEquals(0, $l1Income);
        $this->userL1->refresh();
        $this->assertEquals(0.00, (float) $this->userL1->commission_balance);

        // Level 2 receives 100% of 4000 = 4000
        $this->userL2->refresh();
        $this->assertEquals(4000.00, (float) $this->userL2->commission_balance);
        $l2Record = LevelIncome::where('user_code', $this->userL2->user_code)->where('level', '2')->first();
        $this->assertNotNull($l2Record);
        $this->assertEquals(4000.00, (float) $l2Record->total_amount);
        $this->assertEquals(4000.00, (float) $l2Record->paid_amount);
        $this->assertEquals(0.00, (float) $l2Record->balance_amount);

        // Levels 3, 4, 5 MUST receive ZERO Level Income and zero records
        $this->userL3->refresh();
        $this->userL4->refresh();
        $this->userL5->refresh();
        $this->assertEquals(0.00, (float) $this->userL3->commission_balance);
        $this->assertEquals(0.00, (float) $this->userL4->commission_balance);
        $this->assertEquals(0.00, (float) $this->userL5->commission_balance);
        $this->assertEquals(0, LevelIncome::whereIn('user_code', [
            $this->userL3->user_code,
            $this->userL4->user_code,
            $this->userL5->user_code,
        ])->count());

        // Verify Wallet Transfer for Level 2
        $transfer = WalletTransfer::where('memberid', $this->userL2->user_code)->first();
        $this->assertNotNull($transfer);
        $this->assertEquals('Level Income', $transfer->walletType);
        $this->assertEquals(4000.00, (float) $transfer->credit);
    }

    /**
     * Test 2: Traversal stops correctly at Level 2 and when sponsor is Root.
     */
    public function test_traversal_stops_when_sponsor_is_root(): void
    {
        // Set L2 sponsor to 'Root', so hierarchy ends at L2
        $this->userL2->update(['sponsor_id' => 'Root']);

        $created = levelIncome($this->buyer->user_code, 4000.00);

        // Only Level 2 gets processed (100% of Level Pool = 4000)
        $this->assertCount(1, $created);
        $this->userL2->refresh();
        $this->assertEquals(4000.00, (float) $this->userL2->commission_balance);

        $this->userL3->refresh();
        $this->assertEquals(0.00, (float) $this->userL3->commission_balance);

        // If Direct Sponsor (Level 1) has Root as sponsor (no Level 2 exists), zero Level Income created
        $this->userL1->update(['sponsor_id' => 'Root']);
        $createdNone = levelIncome($this->buyer->user_code, 4000.00);
        $this->assertCount(0, $createdNone);
    }

    /**
     * Test 3: Payment income allocation distributes Direct Income (Level 1) and Level Income (Level 2 only).
     */
    public function test_payment_allocation_triggers_both_direct_and_level_income(): void
    {
        $order = Order::create([
            'invoice_number' => 'INV-LVL-' . rand(1000, 9999),
            'entity_name' => 'Test Biz',
            'entity_type' => 'business',
            'customer_name' => $this->buyer->name,
            'customer_user_code' => $this->buyer->user_code,
            'customer' => "{$this->buyer->name} ({$this->buyer->user_code})",
            'sponsor' => $this->userL1->user_code,
            'item' => 'Biz Package',
            'item_type' => 'service',
            'gross_amount' => 50000.00,
            'admin_commission_cut' => 10000.00,
            'advance_payment' => 25000.00,
            'balance_due' => 25000.00,
            'status' => 'partial',
            'dump_amount' => 100.00,
        ]);

        $payment = SalePayment::create([
            'sales_record_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'entity_name' => $order->entity_name,
            'customer_name' => $this->buyer->name,
            'customer_user_code' => $this->buyer->user_code,
            'sponsor' => $this->userL1->user_code,
            'amount' => 25000.00,
            'admin_commission_cut' => 10000.00,
            'net_entity_amount' => 15000.00,
            'income_distribution_status' => 'pending',
            'payment_date' => now()->toDateString(),
            'payment_type' => 'advance',
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->adminToken)
            ->postJson("/api/admin/payments/{$payment->id}/income-allocation");

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals('success', $data['status']);

        // Check payment status updated to completed
        $payment->refresh();
        $this->assertEquals('completed', $payment->income_distribution_status);

        // Level 1 receives Direct Income ONLY (40% of 10,000 = 4,000)
        $this->userL1->refresh();
        $this->assertEquals(4000.00, (float) $this->userL1->commission_balance);

        // Level 2 receives Level Income ONLY (40% of 10,000 = 4,000)
        $this->userL2->refresh();
        $this->assertEquals(4000.00, (float) $this->userL2->commission_balance);

        // Levels 3, 4, and 5 receive ZERO Level Income
        $this->userL3->refresh();
        $this->userL4->refresh();
        $this->userL5->refresh();
        $this->assertEquals(0.00, (float) $this->userL3->commission_balance);
        $this->assertEquals(0.00, (float) $this->userL4->commission_balance);
        $this->assertEquals(0.00, (float) $this->userL5->commission_balance);

        // Verify TotalLevelIncome created ONLY for Level 2
        $tliLevels = TotalLevelIncome::where('order_id', $order->id)->pluck('level')->all();
        $this->assertEquals(['2'], array_map('strval', $tliLevels));
    }

    /**
     * Test 4: Admin Level Income reporting APIs exclude historical L3-L5 rows while keeping DB intact.
     */
    public function test_admin_level_income_reporting_excludes_historical_levels_3_to_5(): void
    {
        DB::table('level_incomes')->delete();
        DB::table('total_level_incomes')->delete();
        DB::table('wallet_transfers')->where('walletType', 'Level Income')->delete();

        $order = Order::create([
            'invoice_number' => 'INV-HIST-' . rand(1000, 9999),
            'entity_name' => 'Hist Biz',
            'entity_type' => 'business',
            'customer_name' => $this->buyer->name,
            'customer_user_code' => $this->buyer->user_code,
            'customer' => "{$this->buyer->name} ({$this->buyer->user_code})",
            'sponsor' => $this->userL1->user_code,
            'item' => 'Legacy Pkg',
            'item_type' => 'service',
            'gross_amount' => 10000.00,
            'admin_commission_cut' => 2000.00,
            'advance_payment' => 10000.00,
            'balance_due' => 0.00,
            'status' => 'completed',
        ]);

        TotalLevelIncome::create([
            'order_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'user_code' => $this->userL2->user_code,
            'level_id' => $this->buyer->user_code,
            'level' => '2',
            'payment_type' => 'advance',
            'total_amount' => 800.00,
            'paid_amount' => 800.00,
            'balance_amount' => 0.00,
            'dump_amount' => 0.00,
        ]);
        TotalLevelIncome::create([
            'order_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'user_code' => $this->userL3->user_code,
            'level_id' => $this->buyer->user_code,
            'level' => '3',
            'payment_type' => 'advance',
            'total_amount' => 600.00,
            'paid_amount' => 600.00,
            'balance_amount' => 0.00,
            'dump_amount' => 0.00,
        ]);

        LevelIncome::create([
            'order_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'user_code' => $this->userL2->user_code,
            'level_id' => $this->buyer->user_code,
            'level' => 2,
            'payment_type' => 'advance',
            'amount' => 800.00,
        ]);
        LevelIncome::create([
            'order_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'user_code' => $this->userL3->user_code,
            'level_id' => $this->buyer->user_code,
            'level' => 3,
            'payment_type' => 'advance',
            'amount' => 600.00,
        ]);

        WalletTransfer::create([
            'memberid' => $this->userL2->user_code,
            'walletType' => 'Level Income',
            'credit' => 800.00,
            'debit' => 0.00,
            'balance' => 800.00,
            'particular' => "Level 2 Income credited from member {$this->buyer->user_code}. Record #1",
        ]);
        WalletTransfer::create([
            'memberid' => $this->userL3->user_code,
            'walletType' => 'Level Income',
            'credit' => 600.00,
            'debit' => 0.00,
            'balance' => 600.00,
            'particular' => "Level 3 Income credited from member {$this->buyer->user_code}. Record #2",
        ]);

        // Overview must count ONLY Level 2 and reconcile to ₹0 variance
        $overviewRes = $this->withHeader('Authorization', 'Bearer ' . $this->adminToken)
            ->getJson('/api/admin/income/level-overview');
        $overviewRes->assertStatus(200);
        $ov = $overviewRes->json('data');
        $this->assertEquals(800.0, (float) $ov['total_expected_level_income']);
        $this->assertEquals(800.0, (float) $ov['total_distributed_level_income']);
        $this->assertEquals(1, (int) $ov['total_distributions_count']);
        $this->assertEquals(0.0, (float) $ov['reconciliation_difference']);
        $this->assertTrue((bool) $ov['is_wallet_matched']);
        $this->assertCount(1, $ov['level_breakdown']);
        $this->assertEquals(2, (int) $ov['level_breakdown'][0]['level']);

        // List & Order details must also expose ONLY Level 2 while preserving historical L3 in DB
        $listRes = $this->withHeader('Authorization', 'Bearer ' . $this->adminToken)
            ->getJson('/api/admin/income/level-orders');
        $listRes->assertStatus(200);
        $this->assertCount(1, $listRes->json('records'));
        $this->assertEquals(2, (int) $listRes->json('records.0.level'));

        $detailRes = $this->withHeader('Authorization', 'Bearer ' . $this->adminToken)
            ->getJson("/api/admin/income/level-orders/{$order->id}");
        $detailRes->assertStatus(200);
        $this->assertCount(1, $detailRes->json('data.levels'));
        $this->assertCount(1, $detailRes->json('data.installments'));
        $this->assertEquals(0.0, (float) $detailRes->json('data.financials.reconciliation_difference'));

        // Historical DB record stays preserved
        $this->assertDatabaseHas('level_incomes', ['order_id' => $order->id, 'level' => 3, 'amount' => 600.00]);
    }
}
