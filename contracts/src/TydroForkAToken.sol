// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Minimal pool view interface used by TydroForkAToken to read the live liquidity index.
interface ITydroForkPoolIndex {
    function getReserveNormalizedIncome(address asset) external view returns (uint256);
}

/// @title TydroForkAToken
/// @notice Aave V3-faithful rebasing aToken (`aInkUSDC`, 6 decimals) using RAY (`1e27`) scaled balances.
///         Balances dynamically accrue interest via `pool.getReserveNormalizedIncome(UNDERLYING_ASSET)`.
contract TydroForkAToken is IERC20Metadata {
    using SafeERC20 for IERC20;

    /// @notice RAY precision unit (1e27).
    uint256 public constant RAY = 1e27;

    /// @notice Half RAY for half-up rounding.
    uint256 internal constant HALF_RAY = 0.5e27;

    /// @notice Address of the TydroForkPool that controls minting, burning, and underlying transfers.
    address public immutable POOL;

    /// @notice Address of the underlying ERC-20 asset (USDC).
    address public immutable UNDERLYING_ASSET;

    /// @notice Scaled balance per user (principal divided by liquidity index at mint/transfer time).
    mapping(address => uint256) public scaledBalanceOf;

    /// @notice Total scaled supply across all holders.
    uint256 public totalScaledSupply;

    /// @notice Standard ERC-20 allowances.
    mapping(address => mapping(address => uint256)) private _allowances;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    error OnlyPool();
    error ZeroAddress();
    error InvalidMintAmount();
    error InvalidBurnAmount();
    error InsufficientBalance(uint256 requestedScaled, uint256 availableScaled);
    error InsufficientAllowance(uint256 requested, uint256 available);
    error DivisionByZero();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event Mint(address indexed caller, address indexed onBehalfOf, uint256 value, uint256 index);
    event Burn(
        address indexed from,
        address indexed receiverOfUnderlying,
        uint256 value,
        uint256 index
    );

    // -------------------------------------------------------------------------
    // Modifiers
    // -------------------------------------------------------------------------

    modifier onlyPool() {
        if (msg.sender != POOL) revert OnlyPool();
        _;
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address pool_, address underlyingAsset_) {
        if (pool_ == address(0) || underlyingAsset_ == address(0)) revert ZeroAddress();
        POOL = pool_;
        UNDERLYING_ASSET = underlyingAsset_;
    }

    // -------------------------------------------------------------------------
    // ERC-20 Metadata
    // -------------------------------------------------------------------------

    function name() external pure override returns (string memory) {
        return "Tydro Fork Ink USDC";
    }

    function symbol() external pure override returns (string memory) {
        return "aInkUSDC";
    }

    function decimals() external pure override returns (uint8) {
        return 6;
    }

    // -------------------------------------------------------------------------
    // ERC-20 Views (Dynamic Rebasing via RAY Math)
    // -------------------------------------------------------------------------

    /// @notice Returns the dynamic interest-bearing balance of `user`.
    function balanceOf(address user) public view override returns (uint256) {
        return _rayMul(scaledBalanceOf[user], ITydroForkPoolIndex(POOL).getReserveNormalizedIncome(UNDERLYING_ASSET));
    }

    /// @notice Returns the dynamic total supply including accrued interest.
    function totalSupply() public view override returns (uint256) {
        return _rayMul(totalScaledSupply, ITydroForkPoolIndex(POOL).getReserveNormalizedIncome(UNDERLYING_ASSET));
    }

    function allowance(address owner, address spender) external view override returns (uint256) {
        return _allowances[owner][spender];
    }

    // -------------------------------------------------------------------------
    // ERC-20 Mutations
    // -------------------------------------------------------------------------

    function approve(address spender, uint256 amount) external override returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        _allowances[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external override returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external override returns (bool) {
        uint256 currentAllowance = _allowances[from][msg.sender];
        if (currentAllowance != type(uint256).max) {
            if (currentAllowance < amount) revert InsufficientAllowance(amount, currentAllowance);
            unchecked {
                _allowances[from][msg.sender] = currentAllowance - amount;
            }
            emit Approval(from, msg.sender, _allowances[from][msg.sender]);
        }

        _transfer(from, to, amount);
        return true;
    }

    // -------------------------------------------------------------------------
    // Pool-Only Operations
    // -------------------------------------------------------------------------

    /// @notice Mints `amount` of aTokens to `user` scaled by `index`.
    /// @param user Recipient of the newly minted aTokens.
    /// @param amount Underlying amount supplied.
    /// @param index Current liquidity index in RAY.
    /// @return isFirstMint True if `user` previously held zero scaled balance.
    function mint(address user, uint256 amount, uint256 index) external onlyPool returns (bool isFirstMint) {
        if (user == address(0)) revert ZeroAddress();
        uint256 amountScaled = _rayDiv(amount, index);
        if (amountScaled == 0) revert InvalidMintAmount();

        uint256 prevScaled = scaledBalanceOf[user];
        isFirstMint = prevScaled == 0;

        scaledBalanceOf[user] = prevScaled + amountScaled;
        totalScaledSupply += amountScaled;

        emit Transfer(address(0), user, amount);
        emit Mint(msg.sender, user, amount, index);
    }

    /// @notice Burns `amount` of aTokens from `from` scaled by `index` and transfers underlying to `receiverOfUnderlying`.
    /// @param from Address whose aTokens are burned.
    /// @param receiverOfUnderlying Address receiving the underlying asset.
    /// @param amount Underlying amount being withdrawn.
    /// @param index Current liquidity index in RAY.
    function burn(
        address from,
        address receiverOfUnderlying,
        uint256 amount,
        uint256 index
    ) external onlyPool {
        if (from == address(0) || receiverOfUnderlying == address(0)) revert ZeroAddress();
        uint256 amountScaled = _rayDiv(amount, index);
        if (amountScaled == 0) revert InvalidBurnAmount();

        uint256 prevScaled = scaledBalanceOf[from];
        if (amountScaled > prevScaled) revert InsufficientBalance(amountScaled, prevScaled);

        scaledBalanceOf[from] = prevScaled - amountScaled;
        totalScaledSupply -= amountScaled;

        if (receiverOfUnderlying != address(this)) {
            IERC20(UNDERLYING_ASSET).safeTransfer(receiverOfUnderlying, amount);
        }

        emit Transfer(from, address(0), amount);
        emit Burn(from, receiverOfUnderlying, amount, index);
    }

    /// @notice Transfers underlying liquidity held by this aToken to `target` (used on borrows).
    function transferUnderlyingTo(address target, uint256 amount) external onlyPool {
        if (target == address(0)) revert ZeroAddress();
        IERC20(UNDERLYING_ASSET).safeTransfer(target, amount);
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    function _transfer(address from, address to, uint256 amount) internal {
        if (from == address(0) || to == address(0)) revert ZeroAddress();

        uint256 index = ITydroForkPoolIndex(POOL).getReserveNormalizedIncome(UNDERLYING_ASSET);
        uint256 amountScaled = _rayDiv(amount, index);

        uint256 fromScaled = scaledBalanceOf[from];
        if (amountScaled > fromScaled) revert InsufficientBalance(amountScaled, fromScaled);

        scaledBalanceOf[from] = fromScaled - amountScaled;
        scaledBalanceOf[to] += amountScaled;

        emit Transfer(from, to, amount);
    }

    function _rayMul(uint256 a, uint256 b) internal pure returns (uint256) {
        if (a == 0 || b == 0) return 0;
        return (a * b + HALF_RAY) / RAY;
    }

    function _rayDiv(uint256 a, uint256 b) internal pure returns (uint256) {
        if (b == 0) revert DivisionByZero();
        if (a == 0) return 0;
        return (a * RAY + b / 2) / b;
    }
}
