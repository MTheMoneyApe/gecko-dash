// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {BoosterVault} from "../src/BoosterVault.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockAToken} from "../src/mocks/MockAToken.sol";
import {MockTydroPool} from "../src/mocks/MockTydroPool.sol";

contract BoosterVaultTest is Test {
    MockUSDC internal usdc;
    MockAToken internal aToken;
    MockTydroPool internal pool;
    BoosterVault internal vault;

    address internal owner = makeAddr("owner");
    address internal treasury = makeAddr("treasury");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint256 internal constant MAX_DEPOSIT = 10_000e6;
    uint256 internal constant COOLDOWN = 60;
    uint256 internal constant EXPRESS_FEE_BPS = 50; // 0.50%
    uint256 internal constant TIER_1_MIN = 100e6;
    uint256 internal constant TIER_2_MIN = 500e6;
    uint256 internal constant TIER_3_MIN = 2_000e6;

    function setUp() public {
        usdc = new MockUSDC();
        aToken = new MockAToken(address(0));
        pool = new MockTydroPool(address(usdc), address(aToken));
        aToken.setPool(address(pool));

        vault = new BoosterVault(
            address(usdc),
            address(aToken),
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

        usdc.mint(alice, 50_000e6);
        usdc.mint(bob, 50_000e6);

        vm.prank(alice);
        usdc.approve(address(vault), type(uint256).max);

        vm.prank(bob);
        usdc.approve(address(vault), type(uint256).max);
    }

    // -------------------------------------------------------------------------
    // Deposit & Cap Enforcement
    // -------------------------------------------------------------------------

    function test_DepositUpToMaxCapSucceeds() public {
        vm.startPrank(alice);
        vault.deposit(4_000e6);
        assertEq(vault.balances(alice), 4_000e6);
        assertEq(vault.totalLiability(), 4_000e6);
        assertEq(aToken.balanceOf(address(vault)), 4_000e6);

        vault.deposit(6_000e6);
        vm.stopPrank();

        assertEq(vault.balances(alice), MAX_DEPOSIT);
        assertEq(vault.totalLiability(), MAX_DEPOSIT);
        assertEq(aToken.balanceOf(address(vault)), MAX_DEPOSIT);
    }

    function test_DepositAboveMaxCapReverts() public {
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(
                BoosterVault.DepositCapExceeded.selector,
                MAX_DEPOSIT + 1,
                MAX_DEPOSIT
            )
        );
        vault.deposit(MAX_DEPOSIT + 1);
    }

    function test_CumulativeDepositAboveMaxCapReverts() public {
        vm.startPrank(alice);
        vault.deposit(7_000e6);

        vm.expectRevert(
            abi.encodeWithSelector(
                BoosterVault.DepositCapExceeded.selector,
                10_001e6,
                MAX_DEPOSIT
            )
        );
        vault.deposit(3_001e6);
        vm.stopPrank();
    }

    function test_DepositZeroReverts() public {
        vm.prank(alice);
        vm.expectRevert(BoosterVault.ZeroAmount.selector);
        vault.deposit(0);
    }

    // -------------------------------------------------------------------------
    // Boost Tiers
    // -------------------------------------------------------------------------

    function test_GetBoostTierAcrossThresholdsAndAfterWithdraw() public {
        assertEq(vault.getBoostTier(alice), 0);

        vm.startPrank(alice);

        // Just below Tier 1
        vault.deposit(99e6);
        assertEq(vault.getBoostTier(alice), 0);

        // Exact Tier 1 threshold (100 USDC)
        vault.deposit(1e6);
        assertEq(vault.getBoostTier(alice), 1);

        // Exact Tier 2 threshold (500 USDC)
        vault.deposit(400e6);
        assertEq(vault.getBoostTier(alice), 2);

        // Exact Tier 3 threshold (2,000 USDC)
        vault.deposit(1_500e6);
        assertEq(vault.getBoostTier(alice), 3);

        // Request withdraw drops active balance from 2,000 -> 1,999 (Tier 2)
        vault.requestWithdraw(1e6);
        assertEq(vault.getBoostTier(alice), 2);

        // Instant withdraw drops active balance from 1,999 -> 499 (Tier 1)
        vault.instantWithdraw(1_500e6);
        assertEq(vault.getBoostTier(alice), 1);

        // Instant withdraw drops active balance from 499 -> 99 (Tier 0)
        vault.instantWithdraw(400e6);
        assertEq(vault.getBoostTier(alice), 0);

        vm.stopPrank();
    }

    // -------------------------------------------------------------------------
    // Standard Cooldown Withdraw (0% Fee)
    // -------------------------------------------------------------------------

    function test_RequestAndClaimWithdrawZeroFee() public {
        uint256 depositAmount = 1_500e6;
        uint256 aliceBefore = usdc.balanceOf(alice);
        uint256 treasuryBefore = usdc.balanceOf(treasury);

        vm.startPrank(alice);
        vault.deposit(depositAmount);

        uint256 requestTime = vm.getBlockTimestamp();
        vault.requestWithdraw(depositAmount);

        assertEq(vault.balances(alice), 0);
        // Liability stays intact until claimed
        assertEq(vault.totalLiability(), depositAmount);

        (uint256 reqAmount, uint256 unlockTime) = vault.withdrawRequests(alice);
        assertEq(reqAmount, depositAmount);
        assertEq(unlockTime, requestTime + COOLDOWN);

        // Cannot claim before cooldown elapses
        vm.warp(requestTime + COOLDOWN - 1);
        vm.expectRevert(
            abi.encodeWithSelector(
                BoosterVault.CooldownNotElapsed.selector,
                requestTime + COOLDOWN - 1,
                unlockTime
            )
        );
        vault.claimWithdraw();

        // Can claim once cooldown elapses -> 100% principal, 0% fee
        vm.warp(requestTime + COOLDOWN);
        vault.claimWithdraw();
        vm.stopPrank();

        assertEq(usdc.balanceOf(alice), aliceBefore);
        assertEq(usdc.balanceOf(treasury), treasuryBefore);
        assertEq(vault.totalLiability(), 0);

        (uint256 reqAmountAfter, uint256 unlockTimeAfter) = vault.withdrawRequests(alice);
        assertEq(reqAmountAfter, 0);
        assertEq(unlockTimeAfter, 0);
    }

    function test_RequestWithdrawWhilePendingReverts() public {
        vm.startPrank(alice);
        vault.deposit(1_000e6);
        vault.requestWithdraw(400e6);

        vm.expectRevert(BoosterVault.PendingWithdrawExists.selector);
        vault.requestWithdraw(200e6);
        vm.stopPrank();
    }

    function test_ClaimWithdrawWithoutPendingReverts() public {
        vm.prank(alice);
        vm.expectRevert(BoosterVault.NoPendingWithdraw.selector);
        vault.claimWithdraw();
    }

    // -------------------------------------------------------------------------
    // Instant Withdraw & Express Fee Cap (<= 500 bps / 5%)
    // -------------------------------------------------------------------------

    function test_InstantWithdrawChargesExactExpressFee() public {
        uint256 depositAmount = 2_000e6;
        uint256 withdrawAmount = 1_000e6;
        uint256 expectedFee = (withdrawAmount * EXPRESS_FEE_BPS) / 10_000; // 5e6 (0.50%)
        uint256 expectedNet = withdrawAmount - expectedFee;

        vm.startPrank(alice);
        vault.deposit(depositAmount);
        uint256 aliceBeforeWithdraw = usdc.balanceOf(alice);
        uint256 treasuryBefore = usdc.balanceOf(treasury);

        vault.instantWithdraw(withdrawAmount);
        vm.stopPrank();

        assertEq(usdc.balanceOf(treasury) - treasuryBefore, expectedFee);
        assertEq(usdc.balanceOf(alice) - aliceBeforeWithdraw, expectedNet);
        assertEq(vault.balances(alice), depositAmount - withdrawAmount);
        assertEq(vault.totalLiability(), depositAmount - withdrawAmount);
    }

    function test_ExpressFeeCapEnforcedAt500Bps() public {
        // Exactly 500 bps (5%) is allowed
        vm.prank(owner);
        vault.setExpressFeeBps(500);
        assertEq(vault.expressFeeBps(), 500);

        // Above 500 bps reverts
        vm.prank(owner);
        vm.expectRevert(
            abi.encodeWithSelector(BoosterVault.ExpressFeeTooHigh.selector, 501, 500)
        );
        vault.setExpressFeeBps(501);

        // Constructor also enforces <= 500 bps
        vm.expectRevert(
            abi.encodeWithSelector(BoosterVault.ExpressFeeTooHigh.selector, 501, 500)
        );
        new BoosterVault(
            address(usdc),
            address(aToken),
            address(pool),
            treasury,
            owner,
            MAX_DEPOSIT,
            COOLDOWN,
            501,
            TIER_1_MIN,
            TIER_2_MIN,
            TIER_3_MIN
        );
    }

    function test_SetExpressFeeBpsOnlyOwner() public {
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice)
        );
        vault.setExpressFeeBps(100);
    }

    // -------------------------------------------------------------------------
    // Yield Harvesting & Principal Protection
    // -------------------------------------------------------------------------

    function test_HarvestYieldProtectsActiveAndPendingPrincipal() public {
        uint256 aliceDeposit = 3_000e6;
        uint256 bobDeposit = 2_000e6;
        uint256 yieldAmount = 350e6;

        uint256 aliceStart = usdc.balanceOf(alice);
        uint256 bobStart = usdc.balanceOf(bob);
        uint256 treasuryStart = usdc.balanceOf(treasury);

        // Alice deposits and keeps active balance
        vm.prank(alice);
        vault.deposit(aliceDeposit);

        // Bob deposits and starts a cooldown withdrawal (pending principal)
        vm.startPrank(bob);
        vault.deposit(bobDeposit);
        vault.requestWithdraw(bobDeposit);
        vm.stopPrank();

        uint256 expectedLiability = aliceDeposit + bobDeposit;
        assertEq(vault.totalLiability(), expectedLiability);

        // Simulate yield accrual in MockTydroPool
        pool.simulateYield(address(vault), yieldAmount);
        assertEq(aToken.balanceOf(address(vault)), expectedLiability + yieldAmount);

        // Harvest yield -> treasury receives exact yield, totalLiability unchanged
        uint256 harvested = vault.harvestYield();
        assertEq(harvested, yieldAmount);
        assertEq(usdc.balanceOf(treasury) - treasuryStart, yieldAmount);
        assertEq(vault.totalLiability(), expectedLiability);
        assertEq(aToken.balanceOf(address(vault)), expectedLiability);

        // Second harvest with no new yield reverts
        vm.expectRevert(BoosterVault.NoYieldAvailable.selector);
        vault.harvestYield();

        // Bob claims pending cooldown withdrawal -> gets 100% principal
        skip(COOLDOWN);
        vm.prank(bob);
        vault.claimWithdraw();
        assertEq(usdc.balanceOf(bob), bobStart);

        // Alice requests & claims her full active deposit -> gets 100% principal
        vm.startPrank(alice);
        vault.requestWithdraw(aliceDeposit);
        skip(COOLDOWN);
        vault.claimWithdraw();
        vm.stopPrank();

        assertEq(usdc.balanceOf(alice), aliceStart);
        assertEq(vault.totalLiability(), 0);
        assertEq(aToken.balanceOf(address(vault)), 0);
    }

    function test_HarvestYieldRevertsWhenNoYield() public {
        vm.prank(alice);
        vault.deposit(1_000e6);

        vm.expectRevert(BoosterVault.NoYieldAvailable.selector);
        vault.harvestYield();
    }
}
