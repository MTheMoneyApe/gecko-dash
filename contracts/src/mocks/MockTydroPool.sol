// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ITydroPool} from "../interfaces/ITydroPool.sol";
import {MockUSDC} from "./MockUSDC.sol";
import {MockAToken} from "./MockAToken.sol";

/// @title MockTydroPool
/// @notice Aave V3-compatible mock Tydro lending pool backed by MockUSDC and MockAToken with yield simulation.
contract MockTydroPool is ITydroPool {
    using SafeERC20 for IERC20;

    MockUSDC public immutable usdc;
    MockAToken public immutable aToken;

    error UnsupportedAsset();
    error ZeroAddress();
    error ZeroAmount();

    event Supply(address indexed asset, address indexed user, address indexed onBehalfOf, uint256 amount, uint16 referralCode);
    event Withdraw(address indexed asset, address indexed user, address indexed to, uint256 amount);
    event YieldSimulated(address indexed vault, uint256 amount);

    /// @param _usdc Address of the MockUSDC underlying token.
    /// @param _aToken Address of an existing MockAToken, or `address(0)` to deploy a new MockAToken bound to this pool.
    constructor(address _usdc, address _aToken) {
        if (_usdc == address(0)) revert ZeroAddress();
        usdc = MockUSDC(_usdc);
        if (_aToken == address(0)) {
            aToken = new MockAToken(address(this));
        } else {
            aToken = MockAToken(_aToken);
        }
    }

    /// @inheritdoc ITydroPool
    function supply(
        address asset,
        uint256 amount,
        address onBehalfOf,
        uint16 referralCode
    ) external override {
        if (asset != address(usdc)) revert UnsupportedAsset();
        if (amount == 0) revert ZeroAmount();
        if (onBehalfOf == address(0)) revert ZeroAddress();

        emit Supply(asset, msg.sender, onBehalfOf, amount, referralCode);

        IERC20(address(usdc)).safeTransferFrom(msg.sender, address(this), amount);
        aToken.mint(onBehalfOf, amount);
    }

    /// @inheritdoc ITydroPool
    function withdraw(
        address asset,
        uint256 amount,
        address to
    ) external override returns (uint256) {
        if (asset != address(usdc)) revert UnsupportedAsset();
        if (to == address(0)) revert ZeroAddress();

        uint256 userBalance = aToken.balanceOf(msg.sender);
        uint256 amountToWithdraw = amount == type(uint256).max ? userBalance : amount;
        if (amountToWithdraw == 0) revert ZeroAmount();

        emit Withdraw(asset, msg.sender, to, amountToWithdraw);

        aToken.burn(msg.sender, amountToWithdraw);
        IERC20(address(usdc)).safeTransfer(to, amountToWithdraw);

        return amountToWithdraw;
    }

    /// @notice Simulates yield accrual by minting `amount` of MockUSDC into the pool and `amount` of MockAToken to `vault`.
    /// @param vault The vault address receiving the yield-bearing aTokens.
    /// @param amount The simulated yield amount in 6-decimal USDC units.
    function simulateYield(address vault, uint256 amount) external {
        if (vault == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        emit YieldSimulated(vault, amount);

        usdc.mint(address(this), amount);
        aToken.mint(vault, amount);
    }
}
