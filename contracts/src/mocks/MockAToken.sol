// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockAToken
/// @notice OpenZeppelin ERC-20 mock of a 6-decimal Tydro/Aave aToken whose supply is controlled by `pool`.
contract MockAToken is ERC20 {
    address public pool;
    address public immutable deployer;

    error OnlyPool();
    error OnlyDeployer();
    error PoolAlreadySet();
    error ZeroAddress();

    event PoolSet(address indexed pool);

    modifier onlyPool() {
        if (msg.sender != pool) revert OnlyPool();
        _;
    }

    /// @param _pool Address of the MockTydroPool allowed to mint/burn. May be `address(0)` and set once via `setPool`.
    constructor(address _pool) ERC20("Tydro Mock USDC", "aTydroUSDC") {
        deployer = msg.sender;
        if (_pool != address(0)) {
            pool = _pool;
            emit PoolSet(_pool);
        }
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /// @notice One-time setter for `pool` when constructed with `address(0)`.
    function setPool(address _pool) external {
        if (msg.sender != deployer) revert OnlyDeployer();
        if (pool != address(0)) revert PoolAlreadySet();
        if (_pool == address(0)) revert ZeroAddress();
        pool = _pool;
        emit PoolSet(_pool);
    }

    /// @notice Mints `amount` of aTokens to `to`. Restricted to `pool`.
    function mint(address to, uint256 amount) external onlyPool {
        _mint(to, amount);
    }

    /// @notice Burns `amount` of aTokens from `from`. Restricted to `pool`.
    function burn(address from, uint256 amount) external onlyPool {
        _burn(from, amount);
    }
}
