// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockAToken} from "../src/mocks/MockAToken.sol";
import {MockTydroPool} from "../src/mocks/MockTydroPool.sol";
import {BoosterVault} from "../src/BoosterVault.sol";
import {OriginalGear} from "../src/OriginalGear.sol";

/// @title DeployInkSepolia
/// @notice Deploys MockUSDC, MockAToken, MockTydroPool, BoosterVault, and OriginalGear to Ink Sepolia.
contract DeployInkSepolia is Script {
    uint256 internal constant MAX_DEPOSIT_PER_USER = 10_000e6;
    uint256 internal constant COOLDOWN_DURATION = 60; // 60 seconds
    uint256 internal constant EXPRESS_FEE_BPS = 50; // 0.50%
    uint256 internal constant TIER_1_MIN = 100e6;
    uint256 internal constant TIER_2_MIN = 500e6;
    uint256 internal constant TIER_3_MIN = 2_000e6;

    string internal constant INITIAL_GEAR_URI = "https://geckodash.xyz/metadata/gear/{id}.json";

    function run()
        external
        returns (
            MockUSDC usdc,
            MockAToken aToken,
            MockTydroPool pool,
            BoosterVault vault,
            OriginalGear gear
        )
    {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        address treasury = vm.envOr("TREASURY_ADDRESS", deployer);
        address signer = vm.envOr("SIGNER_ADDRESS", deployer);

        vm.startBroadcast(deployerPrivateKey);

        usdc = new MockUSDC();

        aToken = new MockAToken(address(0));
        pool = new MockTydroPool(address(usdc), address(aToken));
        aToken.setPool(address(pool));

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

        gear = new OriginalGear(INITIAL_GEAR_URI, signer, deployer);
        gear.setMaxSupply(1, 1_000);
        gear.setMaxSupply(2, 500);
        gear.setMaxSupply(3, 100);

        vm.stopBroadcast();

        console2.log("=== Ink Sepolia Deployment ===");
        console2.log("Deployer:      ", deployer);
        console2.log("Treasury:      ", treasury);
        console2.log("VoucherSigner: ", signer);
        console2.log("MockUSDC:      ", address(usdc));
        console2.log("MockAToken:    ", address(aToken));
        console2.log("MockTydroPool: ", address(pool));
        console2.log("BoosterVault:  ", address(vault));
        console2.log("OriginalGear:  ", address(gear));
    }
}
