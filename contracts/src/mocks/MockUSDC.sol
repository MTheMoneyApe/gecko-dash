// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockUSDC
/// @notice OpenZeppelin ERC-20 mock of 6-decimal USDC with public mint for local and testnet testing.
contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USD Coin", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /// @notice Mints `amount` of MockUSDC to `to`.
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
