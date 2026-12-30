// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {TydroForkPool} from "../src/TydroForkPool.sol";
import {TydroForkAToken} from "../src/TydroForkAToken.sol";
import {BoosterVault} from "../src/BoosterVault.sol";

/// @title DeployTydroFork
/// @notice Deploys TydroForkPool (and its immutable TydroForkAToken) + BoosterVault,
///         reusing an existing MockUSDC when `MOCK_USDC_ADDRESS` is set (or deploying a fresh one),
///         and automatically seeds 100,000 USDC supply + 65,000 USDC borrow (65% utilization).
contract DeployTydroFork is Script {
    uint256 internal constant MAX_DEPOSIT_PER_USER = 10_000e6;
    uint256 internal constant COOLDOWN_DURATION = 60; // 60 seconds
    uint256 internal constant EXPRESS_FEE_BPS = 50; // 0.50%
    uint256 internal constant TIER_1_MIN = 100e6;
    uint256 internal constant TIER_2_MIN = 500e6;
    uint256 internal constant TIER_3_MIN = 2_000e6;

    uint256 internal constant SEED_SUPPLY_AMOUNT = 100_000e6;
    uint256 internal constant SEED_BORROW_AMOUNT = 65_000e6;

    function run()
        external
        returns (
            MockUSDC usdc,
            TydroForkAToken aToken,
            TydroForkPool pool,
            BoosterVault vault
        )
    {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        address treasury = vm.envOr("TREASURY_ADDRESS", deployer);
        address existingUsdc = vm.envOr("MOCK_USDC_ADDRESS", address(0));

        vm.startBroadcast(deployerPrivateKey);

        if (existingUsdc != address(0)) {
            usdc = MockUSDC(existingUsdc);
        } else {
            usdc = new MockUSDC();
        }

        // TydroForkPool deploys its immutable TydroForkAToken and authorizes `deployer` as borrower.
        pool = new TydroForkPool(address(usdc), deployer);
        aToken = pool.aToken();

        vault = new BoosterVault(
            address(usdc),
            address(aToken),
            address(pool),
            treasury,
            deployer,
            MAX_DEPOSIT_PER_USER,
            COOLDOWN_DURATION,
            EXPRESS_FEE_BPS,
            TIER_1_MIN,
            TIER_2_MIN,
            TIER_3_MIN
        );

        // Automatic seed: 100,000 MockUSDC supplied + 65,000 MockUSDC borrowed -> 65% utilization
        usdc.mint(deployer, SEED_SUPPLY_AMOUNT);
        usdc.approve(address(pool), SEED_SUPPLY_AMOUNT);
        pool.supply(address(usdc), SEED_SUPPLY_AMOUNT, deployer, 0);
        pool.borrow(
            address(usdc),
            SEED_BORROW_AMOUNT,
            pool.VARIABLE_INTEREST_RATE_MODE(),
            0,
            deployer
        );

        vm.stopBroadcast();

        (
            uint256 totalSupplied,
            uint256 totalBorrowed,
            uint256 availableLiquidity,
            uint256 utilizationBps,
            uint256 supplyApyRay,
            uint256 borrowApyRay
        ) = pool.getPoolMetrics();

        console2.log("=== Tydro Fork Deployment ===");
        console2.log("Deployer:           ", deployer);
        console2.log("Treasury:           ", treasury);
        console2.log("MockUSDC:           ", address(usdc));
        console2.log("TydroForkAToken:    ", address(aToken));
        console2.log("TydroForkPool:      ", address(pool));
        console2.log("BoosterVault:       ", address(vault));
        console2.log("--- Initial Pool Metrics ---");
        console2.log("totalSupplied:      ", totalSupplied);
        console2.log("totalBorrowed:      ", totalBorrowed);
        console2.log("availableLiquidity: ", availableLiquidity);
        console2.log("utilizationBps:     ", utilizationBps);
        console2.log("supplyApyRay:       ", supplyApyRay);
        console2.log("borrowApyRay:       ", borrowApyRay);
    }
}
