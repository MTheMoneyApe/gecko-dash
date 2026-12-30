// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {BoosterVault} from "../src/BoosterVault.sol";
import {TydroForkPool} from "../src/TydroForkPool.sol";
import {TydroForkAToken} from "../src/TydroForkAToken.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";

contract TydroForkTest is Test {
    MockUSDC internal usdc;
    TydroForkPool internal pool;
    TydroForkAToken internal aUSDC;
    BoosterVault internal vault;

    address internal owner = makeAddr("owner");
    address internal treasury = makeAddr("treasury");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint256 internal constant SEED_SUPPLY = 100_000e6;
    uint256 internal constant SEED_BORROW = 65_000e6;

    uint256 internal constant MAX_DEPOSIT = 10_000e6;
    uint256 internal constant COOLDOWN = 60; // 60 seconds
    uint256 internal constant EXPRESS_FEE_BPS = 50; // 0.50%
    uint256 internal constant TIER_1_MIN = 100e6;
    uint256 internal constant TIER_2_MIN = 500e6;
    uint256 internal constant TIER_3_MIN = 2_000e6;

    uint256 internal constant RAY = 1e27;

    function setUp() public {
        usdc = new MockUSDC();
        pool = new TydroForkPool(address(usdc), owner);
        aUSDC = pool.aToken();

        vault = new BoosterVault(
            address(usdc),
            address(aUSDC),
            address(pool),
            treasury,
            owner,
            MAX_DEPOSIT,
            COOLDOWN,
            EXPRESS_FEE_BPS,
            TIER_1_MIN,
            TIER_2_MIN,
            TIER_3_MIN
        );

        // Seed pool to 65% utilization: 100,000 USDC supplied, 65,000 USDC borrowed
        usdc.mint(owner, SEED_SUPPLY);
        vm.startPrank(owner);
        usdc.approve(address(pool), SEED_SUPPLY);
        pool.supply(address(usdc), SEED_SUPPLY, owner, 0);
        pool.borrow(address(usdc), SEED_BORROW, pool.VARIABLE_INTEREST_RATE_MODE(), 0, owner);
        vm.stopPrank();

        // Fund test users
        usdc.mint(alice, 50_000e6);
        usdc.mint(bob, 50_000e6);

        vm.prank(alice);
        usdc.approve(address(vault), type(uint256).max);

        vm.prank(bob);
        usdc.approve(address(vault), type(uint256).max);
    }

    // -------------------------------------------------------------------------
    // 1. Automatic Time-Based Accrual (Zero Manual Buttons)
    // -------------------------------------------------------------------------

    function test_AutomaticTimeBasedAccrualWithZeroTransactions() public {
        // Verify seeded 65% utilization & 6%-8% supply APY
        (
            uint256 totalSupplied,
            uint256 totalBorrowed,
            uint256 availableLiquidity,
            uint256 utilizationBps,
            uint256 supplyApyRay,
            uint256 borrowApyRay
        ) = pool.getPoolMetrics();

        assertEq(totalSupplied, SEED_SUPPLY, "totalSupplied should equal 100,000 USDC");
        assertEq(totalBorrowed, SEED_BORROW, "totalBorrowed should equal 65,000 USDC");
        assertEq(availableLiquidity, 35_000e6, "availableLiquidity should equal 35,000 USDC");
        assertEq(utilizationBps, 6500, "utilizationBps should equal 6500 (65%)");
        assertGe(supplyApyRay, 0.06e27, "supplyApyRay should be >= 6%");
        assertLe(supplyApyRay, 0.08e27, "supplyApyRay should be <= 8%");
        assertGt(borrowApyRay, supplyApyRay, "borrowApyRay should exceed supplyApyRay");

        // Deposit into BoosterVault
        uint256 depositAmount = 10_000e6;
        vm.prank(alice);
        vault.deposit(depositAmount);

        uint256 indexAtDeposit = pool.getReserveNormalizedIncome(address(usdc));
        uint256 aBalAtDeposit = aUSDC.balanceOf(address(vault));
        assertEq(aBalAtDeposit, depositAmount, "initial vault aUSDC should equal deposit");

        // Warp +1 hour with ZERO transactions
        vm.warp(block.timestamp + 1 hours);

        uint256 indexAfter1Hour = pool.getReserveNormalizedIncome(address(usdc));
        uint256 aBalAfter1Hour = aUSDC.balanceOf(address(vault));

        assertGt(indexAfter1Hour, indexAtDeposit, "normalized income should grow after 1 hour");
        assertGt(aBalAfter1Hour, aBalAtDeposit, "vault aUSDC balance should grow after 1 hour");

        // Warp +30 days with ZERO transactions
        vm.warp(block.timestamp + 30 days);

        uint256 indexAfter30Days = pool.getReserveNormalizedIncome(address(usdc));
        uint256 aBalAfter30Days = aUSDC.balanceOf(address(vault));

        assertGt(indexAfter30Days, indexAfter1Hour, "normalized income should grow after 30 days");
        assertGt(aBalAfter30Days, aBalAfter1Hour, "vault aUSDC balance should grow after 30 days");

        // Sanity check magnitude: ~10,000 USDC at ~6% effective rate for ~30 days -> ~40-70 USDC yield
        uint256 accruedYield = aBalAfter30Days - depositAmount;
        assertGt(accruedYield, 30e6, "30-day yield on 10,000 USDC should exceed 30 USDC");
        assertLt(accruedYield, 100e6, "30-day yield on 10,000 USDC should be realistic (< 100 USDC)");
    }

    // -------------------------------------------------------------------------
    // 2. Full BoosterVault Yield Harvest Flow & Principal Protection
    // -------------------------------------------------------------------------

    function test_FullBoosterVaultHarvestYieldPreservesUserPrincipal() public {
        uint256 depositAmount = 10_000e6;
        uint256 aliceStart = usdc.balanceOf(alice);
        uint256 treasuryStart = usdc.balanceOf(treasury);

        vm.prank(alice);
        vault.deposit(depositAmount);

        assertEq(vault.balances(alice), depositAmount);
        assertEq(vault.totalLiability(), depositAmount);

        // Accrue 30 days of real time-based interest
        vm.warp(block.timestamp + 30 days);

        uint256 aBalBeforeHarvest = aUSDC.balanceOf(address(vault));
        uint256 expectedYield = aBalBeforeHarvest - depositAmount;
        assertGt(expectedYield, 0, "yield must accrue over 30 days");

        // Harvest yield -> real USDC transferred to treasury
        uint256 harvested = vault.harvestYield();
        assertEq(harvested, expectedYield, "harvested should match accrued surplus");
        assertEq(
            usdc.balanceOf(treasury) - treasuryStart,
            expectedYield,
            "treasury should receive exact harvested USDC"
        );

        // User's active principal & vault liability remain 100% intact
        assertEq(vault.balances(alice), depositAmount, "user active principal must remain intact");
        assertEq(vault.totalLiability(), depositAmount, "totalLiability must remain intact");

        // Wait 1 second so rounding dust cannot block exact principal withdrawal if any, or claim directly
        // Request + claim full principal after 60s cooldown -> 100% principal returned
        vm.startPrank(alice);
        vault.requestWithdraw(depositAmount);
        vm.warp(block.timestamp + COOLDOWN);
        vault.claimWithdraw();
        vm.stopPrank();

        assertEq(usdc.balanceOf(alice), aliceStart, "alice should recover 100% of principal");
        assertEq(vault.balances(alice), 0);
        assertEq(vault.totalLiability(), 0);
    }

    // -------------------------------------------------------------------------
    // 3. Cooldown Withdraw (0% fee) & Instant Withdraw (0.5% fee) While Yield Pending
    // -------------------------------------------------------------------------

    function test_CooldownAndInstantWithdrawWhileYieldIsPending() public {
        uint256 aliceDeposit = 4_000e6;
        uint256 bobDeposit = 4_000e6;

        uint256 aliceStart = usdc.balanceOf(alice);
        uint256 bobStart = usdc.balanceOf(bob);
        uint256 treasuryStart = usdc.balanceOf(treasury);

        vm.prank(alice);
        vault.deposit(aliceDeposit);

        vm.prank(bob);
        vault.deposit(bobDeposit);

        // Accrue 30 days of yield on the vault (leave yield unharvested / pending)
        vm.warp(block.timestamp + 30 days);

        uint256 pendingYieldBeforeWithdraws = aUSDC.balanceOf(address(vault)) - vault.totalLiability();
        assertGt(pendingYieldBeforeWithdraws, 0, "yield should be pending on vault");

        // Alice performs standard 0%-fee cooldown withdrawal (requestWithdraw + 60s + claimWithdraw)
        vm.prank(alice);
        vault.requestWithdraw(aliceDeposit);

        vm.warp(block.timestamp + COOLDOWN);

        vm.prank(alice);
        vault.claimWithdraw();

        assertEq(usdc.balanceOf(alice), aliceStart, "alice should get 100% principal with 0% fee");
        assertEq(vault.balances(alice), 0);

        // Bob performs instant withdrawal (0.5% express fee to treasury) while yield is still pending
        uint256 expectedExpressFee = (bobDeposit * EXPRESS_FEE_BPS) / 10_000; // 20 USDC
        uint256 expectedBobNet = bobDeposit - expectedExpressFee;

        vm.prank(bob);
        vault.instantWithdraw(bobDeposit);

        assertEq(
            usdc.balanceOf(bob),
            bobStart - expectedExpressFee,
            "bob should receive principal minus 0.5% express fee"
        );
        assertEq(
            usdc.balanceOf(bob) - (bobStart - bobDeposit),
            expectedBobNet,
            "bob net withdrawal should match 99.5% of deposit"
        );
        assertEq(
            usdc.balanceOf(treasury) - treasuryStart,
            expectedExpressFee,
            "treasury should receive 0.5% express fee"
        );
        assertEq(vault.balances(bob), 0);
        assertEq(vault.totalLiability(), 0);

        // Remaining accrued yield is still sitting on the vault and harvestable by treasury!
        uint256 remainingYield = aUSDC.balanceOf(address(vault));
        assertGe(
            remainingYield,
            pendingYieldBeforeWithdraws,
            "accrued yield should remain intact after user withdrawals"
        );

        uint256 harvested = vault.harvestYield();
        assertEq(harvested, remainingYield, "all remaining yield should be harvested");
        assertEq(
            usdc.balanceOf(treasury) - treasuryStart,
            expectedExpressFee + harvested,
            "treasury should hold express fee + harvested yield"
        );
    }

    // -------------------------------------------------------------------------
    // 4. Pool Security & Interest Rate Curve Sanity
    // -------------------------------------------------------------------------

    function test_UnauthorizedBorrowerReverts() public {
        uint256 rateMode = pool.VARIABLE_INTEREST_RATE_MODE();
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(TydroForkPool.UnauthorizedBorrower.selector, alice));
        pool.borrow(address(usdc), 1_000e6, rateMode, 0, alice);
    }

    function test_RepayReducesDebtAndUpdatesMetrics() public {
        vm.warp(block.timestamp + 30 days);

        uint256 debtBefore = pool.getUserVariableDebt(owner);
        assertGt(debtBefore, SEED_BORROW, "variable debt should accrue interest over 30 days");

        // Mint extra USDC to owner to cover accrued borrow interest and repay in full
        usdc.mint(owner, debtBefore);
        vm.startPrank(owner);
        usdc.approve(address(pool), debtBefore);
        uint256 repaid = pool.repay(
            address(usdc),
            type(uint256).max,
            pool.VARIABLE_INTEREST_RATE_MODE(),
            owner
        );
        vm.stopPrank();

        assertEq(repaid, debtBefore, "max repay should repay exact accrued debt");
        assertEq(pool.getUserVariableDebt(owner), 0, "debt should be zero after full repay");

        (, uint256 totalBorrowed, , uint256 utilizationBps, uint256 supplyApyRay, ) = pool
            .getPoolMetrics();
        assertEq(totalBorrowed, 0);
        assertEq(utilizationBps, 0);
        assertEq(supplyApyRay, 0);
    }
}
