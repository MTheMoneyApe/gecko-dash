// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {OriginalGear} from "../src/OriginalGear.sol";

contract OriginalGearTest is Test {
    OriginalGear internal gear;

    address internal owner = makeAddr("owner");
    address internal player = makeAddr("player");
    address internal otherPlayer = makeAddr("otherPlayer");

    address internal signer;
    uint256 internal signerKey;

    address internal attacker;
    uint256 internal attackerKey;

    uint256 internal constant TOKEN_ID_1 = 1;
    uint256 internal constant TOKEN_ID_2 = 2;

    function setUp() public {
        (signer, signerKey) = makeAddrAndKey("signer");
        (attacker, attackerKey) = makeAddrAndKey("attacker");

        gear = new OriginalGear("https://geckodash.xyz/metadata/gear/{id}.json", signer, owner);

        vm.startPrank(owner);
        gear.setMaxSupply(TOKEN_ID_1, 10);
        gear.setMaxSupply(TOKEN_ID_2, 2);
        vm.stopPrank();
    }

    function _signVoucher(OriginalGear.MintVoucher memory voucher, uint256 privateKey)
        internal
        view
        returns (bytes memory)
    {
        bytes32 digest = gear.hashVoucher(voucher);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, digest);
        return abi.encodePacked(r, s, v);
    }

    // -------------------------------------------------------------------------
    // Valid Minting
    // -------------------------------------------------------------------------

    function test_ValidVoucherMintsAndUpdatesState() public {
        OriginalGear.MintVoucher memory voucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_1,
            amount: 3,
            nonce: 1001,
            deadline: block.timestamp + 1 hours
        });
        bytes memory signature = _signVoucher(voucher, signerKey);

        assertFalse(gear.usedNonces(voucher.nonce));
        assertEq(gear.totalSupply(TOKEN_ID_1), 0);
        assertEq(gear.balanceOf(player, TOKEN_ID_1), 0);

        vm.prank(player);
        gear.mintWithVoucher(voucher, signature);

        assertTrue(gear.usedNonces(voucher.nonce));
        assertEq(gear.totalSupply(TOKEN_ID_1), 3);
        assertEq(gear.balanceOf(player, TOKEN_ID_1), 3);
    }

    // -------------------------------------------------------------------------
    // Replay Protection
    // -------------------------------------------------------------------------

    function test_ReplayVoucherReverts() public {
        OriginalGear.MintVoucher memory voucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_1,
            amount: 1,
            nonce: 42,
            deadline: block.timestamp + 1 hours
        });
        bytes memory signature = _signVoucher(voucher, signerKey);

        vm.prank(player);
        gear.mintWithVoucher(voucher, signature);

        vm.prank(player);
        vm.expectRevert(abi.encodeWithSelector(OriginalGear.NonceAlreadyUsed.selector, 42));
        gear.mintWithVoucher(voucher, signature);
    }

    // -------------------------------------------------------------------------
    // Max Supply Enforcement
    // -------------------------------------------------------------------------

    function test_ExceedingMaxSupplyReverts() public {
        // Mint up to cap (2) for TOKEN_ID_2
        OriginalGear.MintVoucher memory firstVoucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_2,
            amount: 2,
            nonce: 1,
            deadline: block.timestamp + 1 hours
        });
        bytes memory firstSig = _signVoucher(firstVoucher, signerKey);
        gear.mintWithVoucher(firstVoucher, firstSig);
        assertEq(gear.totalSupply(TOKEN_ID_2), 2);

        // Minting 1 more exceeds maxSupply of 2
        OriginalGear.MintVoucher memory overCapVoucher = OriginalGear.MintVoucher({
            to: otherPlayer,
            tokenId: TOKEN_ID_2,
            amount: 1,
            nonce: 2,
            deadline: block.timestamp + 1 hours
        });
        bytes memory overCapSig = _signVoucher(overCapVoucher, signerKey);

        vm.expectRevert(
            abi.encodeWithSelector(OriginalGear.MaxSupplyExceeded.selector, TOKEN_ID_2, 3, 2)
        );
        gear.mintWithVoucher(overCapVoucher, overCapSig);
    }

    function test_UnconfiguredTokenMaxSupplyReverts() public {
        uint256 unconfiguredTokenId = 999;
        OriginalGear.MintVoucher memory voucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: unconfiguredTokenId,
            amount: 1,
            nonce: 77,
            deadline: block.timestamp + 1 hours
        });
        bytes memory signature = _signVoucher(voucher, signerKey);

        vm.expectRevert(
            abi.encodeWithSelector(OriginalGear.MaxSupplyNotSet.selector, unconfiguredTokenId)
        );
        gear.mintWithVoucher(voucher, signature);
    }

    // -------------------------------------------------------------------------
    // Deadline & Signature Validation
    // -------------------------------------------------------------------------

    function test_ExpiredDeadlineReverts() public {
        uint256 deadline = vm.getBlockTimestamp() + 30;
        OriginalGear.MintVoucher memory voucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_1,
            amount: 1,
            nonce: 500,
            deadline: deadline
        });
        bytes memory signature = _signVoucher(voucher, signerKey);

        vm.warp(deadline + 1);

        vm.expectRevert(
            abi.encodeWithSelector(OriginalGear.VoucherExpired.selector, deadline + 1, deadline)
        );
        gear.mintWithVoucher(voucher, signature);
    }

    function test_InvalidSignerSignatureReverts() public {
        OriginalGear.MintVoucher memory voucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_1,
            amount: 1,
            nonce: 600,
            deadline: block.timestamp + 1 hours
        });
        // Signed by unauthorized attacker key
        bytes memory badSignature = _signVoucher(voucher, attackerKey);

        vm.expectRevert(OriginalGear.InvalidSignature.selector);
        gear.mintWithVoucher(voucher, badSignature);
    }

    function test_TamperedVoucherFieldsRevert() public {
        OriginalGear.MintVoucher memory signedVoucher = OriginalGear.MintVoucher({
            to: player,
            tokenId: TOKEN_ID_1,
            amount: 1,
            nonce: 700,
            deadline: block.timestamp + 1 hours
        });
        bytes memory signature = _signVoucher(signedVoucher, signerKey);

        // Attacker tries to increase amount using the original signature
        OriginalGear.MintVoucher memory tampered = signedVoucher;
        tampered.amount = 5;

        vm.expectRevert(OriginalGear.InvalidSignature.selector);
        gear.mintWithVoucher(tampered, signature);
    }
}
