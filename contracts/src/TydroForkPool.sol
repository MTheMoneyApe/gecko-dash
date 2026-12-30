// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ITydroPool} from "./interfaces/ITydroPool.sol";
import {TydroForkAToken} from "./TydroForkAToken.sol";

/// @title TydroForkPool
/// @notice Faithful Aave V3 / Tydro USDC single-reserve lending pool fork using RAY (`1e27`) math.
///         Implements `ITydroPool` (`supply`, `withdraw`), authorized variable-rate `borrow` / `repay`,
///         a kinked interest rate curve (80% optimal utilization, ~7.11% supply APY / ~10.94% borrow APY at 65% util),
///         and live projected view metrics.
contract TydroForkPool is ITydroPool, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // -------------------------------------------------------------------------
    // Constants (RAY = 1e27)
    // -------------------------------------------------------------------------

    uint256 public constant RAY = 1e27;
    uint256 internal constant HALF_RAY = 0.5e27;
    uint256 public constant SECONDS_PER_YEAR = 31_536_000;
    uint256 public constant VARIABLE_INTEREST_RATE_MODE = 2;

    /// @notice Kinked interest rate curve parameters (in RAY).
    ///         At 65% utilization:
    ///           borrowRate = 0.02 + 0.11 * (0.65 / 0.80) = 0.109375 (10.9375%)
    ///           supplyRate = 0.109375 * 0.65             = 0.07109375 (7.109375%)
    uint256 public constant OPTIMAL_UTILIZATION = 0.80e27;
    uint256 public constant BASE_VARIABLE_BORROW_RATE = 0.02e27;
    uint256 public constant VARIABLE_RATE_SLOPE1 = 0.11e27;
    uint256 public constant VARIABLE_RATE_SLOPE2 = 0.75e27;

    // -------------------------------------------------------------------------
    // Immutables
    // -------------------------------------------------------------------------

    /// @notice Underlying ERC-20 reserve asset (USDC).
    IERC20 public immutable underlyingAsset;

    /// @notice Interest-bearing aToken (`aInkUSDC`) deployed and controlled by this pool.
    TydroForkAToken public immutable aToken;

    // -------------------------------------------------------------------------
    // Reserve State
    // -------------------------------------------------------------------------

    /// @notice Cumulative liquidity index in RAY (starts at 1e27).
    uint128 public liquidityIndex;

    /// @notice Cumulative variable borrow index in RAY (starts at 1e27).
    uint128 public variableBorrowIndex;

    /// @notice Current annualized liquidity (supply) rate in RAY.
    uint128 public currentLiquidityRate;

    /// @notice Current annualized variable borrow rate in RAY.
    uint128 public currentVariableBorrowRate;

    /// @notice Timestamp of the last reserve state update.
    uint40 public lastUpdateTimestamp;

    /// @notice Total scaled variable debt across all borrowers.
    uint256 public totalScaledVariableDebt;

    /// @notice Scaled variable debt per borrower.
    mapping(address => uint256) public scaledVariableDebt;

    /// @notice Addresses authorized to call `borrow` (owner is authorized by default).
    mapping(address => bool) public authorizedBorrowers;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    error ZeroAddress();
    error ZeroAmount();
    error UnsupportedAsset(address asset);
    error InvalidInterestRateMode(uint256 mode);
    error UnauthorizedBorrower(address caller);
    error InsufficientBalance(uint256 requested, uint256 available);
    error InsufficientLiquidity(uint256 requested, uint256 available);
    error NoDebtToRepay();
    error DivisionByZero();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event Supply(
        address indexed reserve,
        address user,
        address indexed onBehalfOf,
        uint256 amount,
        uint16 indexed referralCode
    );
    event Withdraw(address indexed reserve, address indexed user, address indexed to, uint256 amount);
    event Borrow(
        address indexed reserve,
        address user,
        address indexed onBehalfOf,
        uint256 amount,
        uint256 interestRateMode,
        uint256 borrowRate,
        uint16 indexed referralCode
    );
    event Repay(
        address indexed reserve,
        address indexed user,
        address indexed repayer,
        uint256 amount
    );
    event ReserveDataUpdated(
        address indexed reserve,
        uint256 liquidityRate,
        uint256 variableBorrowRate,
        uint256 liquidityIndex,
        uint256 variableBorrowIndex
    );
    event AuthorizedBorrowerUpdated(address indexed borrower, bool authorized);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address underlyingAsset_, address initialOwner_) Ownable(initialOwner_) {
        if (underlyingAsset_ == address(0)) revert ZeroAddress();

        underlyingAsset = IERC20(underlyingAsset_);
        aToken = new TydroForkAToken(address(this), underlyingAsset_);

        liquidityIndex = uint128(RAY);
        variableBorrowIndex = uint128(RAY);
        currentLiquidityRate = 0;
        currentVariableBorrowRate = uint128(BASE_VARIABLE_BORROW_RATE);
        lastUpdateTimestamp = uint40(block.timestamp);

        authorizedBorrowers[initialOwner_] = true;
        emit AuthorizedBorrowerUpdated(initialOwner_, true);
    }

    // -------------------------------------------------------------------------
    // ITydroPool Implementation
    // -------------------------------------------------------------------------

    /// @inheritdoc ITydroPool
    function supply(
        address asset,
        uint256 amount,
        address onBehalfOf,
        uint16 referralCode
    ) external override nonReentrant {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        if (amount == 0) revert ZeroAmount();
        if (onBehalfOf == address(0)) revert ZeroAddress();

        _updateState();

        underlyingAsset.safeTransferFrom(msg.sender, address(aToken), amount);
        aToken.mint(onBehalfOf, amount, liquidityIndex);

        _updateInterestRates();

        emit Supply(asset, msg.sender, onBehalfOf, amount, referralCode);
    }

    /// @inheritdoc ITydroPool
    function withdraw(
        address asset,
        uint256 amount,
        address to
    ) external override nonReentrant returns (uint256) {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        if (amount == 0) revert ZeroAmount();
        if (to == address(0)) revert ZeroAddress();

        _updateState();

        uint256 userBalance = _rayMul(aToken.scaledBalanceOf(msg.sender), liquidityIndex);
        uint256 amountToWithdraw = amount == type(uint256).max ? userBalance : amount;
        if (amountToWithdraw == 0) revert ZeroAmount();
        if (amountToWithdraw > userBalance) revert InsufficientBalance(amountToWithdraw, userBalance);

        uint256 availableLiquidity = underlyingAsset.balanceOf(address(aToken));
        if (amountToWithdraw > availableLiquidity) {
            revert InsufficientLiquidity(amountToWithdraw, availableLiquidity);
        }

        aToken.burn(msg.sender, to, amountToWithdraw, liquidityIndex);

        _updateInterestRates();

        emit Withdraw(asset, msg.sender, to, amountToWithdraw);
        return amountToWithdraw;
    }

    // -------------------------------------------------------------------------
    // Borrowing & Repayment (Aave V3-Compatible)
    // -------------------------------------------------------------------------

    /// @notice Borrows `amount` of underlying `asset` at variable rate (mode 2).
    ///         Restricted to owner or addresses enabled via `setAuthorizedBorrower`.
    function borrow(
        address asset,
        uint256 amount,
        uint256 interestRateMode,
        uint16 referralCode,
        address onBehalfOf
    ) external nonReentrant {
        if (!authorizedBorrowers[msg.sender] && msg.sender != owner()) {
            revert UnauthorizedBorrower(msg.sender);
        }
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        if (amount == 0) revert ZeroAmount();
        if (interestRateMode != VARIABLE_INTEREST_RATE_MODE) {
            revert InvalidInterestRateMode(interestRateMode);
        }
        if (onBehalfOf == address(0)) revert ZeroAddress();

        _updateState();

        uint256 availableLiquidity = underlyingAsset.balanceOf(address(aToken));
        if (amount > availableLiquidity) revert InsufficientLiquidity(amount, availableLiquidity);

        uint256 amountScaled = _rayDiv(amount, variableBorrowIndex);
        if (amountScaled == 0) revert ZeroAmount();

        scaledVariableDebt[onBehalfOf] += amountScaled;
        totalScaledVariableDebt += amountScaled;

        aToken.transferUnderlyingTo(msg.sender, amount);

        _updateInterestRates();

        emit Borrow(
            asset,
            msg.sender,
            onBehalfOf,
            amount,
            interestRateMode,
            currentVariableBorrowRate,
            referralCode
        );
    }

    /// @notice Repays `amount` of variable debt for `onBehalfOf` (supports `type(uint256).max`).
    /// @return paybackAmount The actual underlying amount repaid.
    function repay(
        address asset,
        uint256 amount,
        uint256 interestRateMode,
        address onBehalfOf
    ) external nonReentrant returns (uint256 paybackAmount) {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        if (amount == 0) revert ZeroAmount();
        if (interestRateMode != VARIABLE_INTEREST_RATE_MODE) {
            revert InvalidInterestRateMode(interestRateMode);
        }
        if (onBehalfOf == address(0)) revert ZeroAddress();

        _updateState();

        uint256 userDebt = _rayMul(scaledVariableDebt[onBehalfOf], variableBorrowIndex);
        if (userDebt == 0) revert NoDebtToRepay();

        paybackAmount = (amount == type(uint256).max || amount > userDebt) ? userDebt : amount;

        uint256 debtScaledToBurn = paybackAmount == userDebt
            ? scaledVariableDebt[onBehalfOf]
            : _rayDiv(paybackAmount, variableBorrowIndex);
        if (debtScaledToBurn > scaledVariableDebt[onBehalfOf]) {
            debtScaledToBurn = scaledVariableDebt[onBehalfOf];
        }

        scaledVariableDebt[onBehalfOf] -= debtScaledToBurn;
        totalScaledVariableDebt -= debtScaledToBurn;

        underlyingAsset.safeTransferFrom(msg.sender, address(aToken), paybackAmount);

        _updateInterestRates();

        emit Repay(asset, onBehalfOf, msg.sender, paybackAmount);
    }

    // -------------------------------------------------------------------------
    // Owner Administration
    // -------------------------------------------------------------------------

    /// @notice Grants or revokes borrow authorization for `borrower`.
    function setAuthorizedBorrower(address borrower, bool authorized) external onlyOwner {
        if (borrower == address(0)) revert ZeroAddress();
        authorizedBorrowers[borrower] = authorized;
        emit AuthorizedBorrowerUpdated(borrower, authorized);
    }

    // -------------------------------------------------------------------------
    // Standard & Metric Views
    // -------------------------------------------------------------------------

    /// @notice Projects `liquidityIndex` to the current `block.timestamp` without writing state.
    function getReserveNormalizedIncome(address asset) external view returns (uint256) {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        return _getNormalizedIncome();
    }

    /// @notice Projects `variableBorrowIndex` to the current `block.timestamp` without writing state.
    function getReserveNormalizedVariableDebt(address asset) external view returns (uint256) {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        return _getNormalizedVariableDebt();
    }

    /// @notice Returns the live variable debt of `user` including accrued interest.
    function getUserVariableDebt(address user) external view returns (uint256) {
        return _rayMul(scaledVariableDebt[user], _getNormalizedVariableDebt());
    }

    /// @notice Returns Aave V3-style reserve configuration and rate snapshot for `asset`.
    function getReserveData(address asset)
        external
        view
        returns (
            uint256 _currentLiquidityRate,
            uint256 _currentVariableBorrowRate,
            uint256 _liquidityIndex,
            address aTokenAddress,
            uint40 _lastUpdateTimestamp
        )
    {
        if (asset != address(underlyingAsset)) revert UnsupportedAsset(asset);
        return (
            currentLiquidityRate,
            currentVariableBorrowRate,
            liquidityIndex,
            address(aToken),
            lastUpdateTimestamp
        );
    }

    /// @notice Returns live pool metrics using projected `block.timestamp` indices.
    function getPoolMetrics()
        external
        view
        returns (
            uint256 totalSupplied,
            uint256 totalBorrowed,
            uint256 availableLiquidity,
            uint256 utilizationBps,
            uint256 supplyApyRay,
            uint256 borrowApyRay
        )
    {
        uint256 normalizedIncome = _getNormalizedIncome();
        uint256 normalizedDebt = _getNormalizedVariableDebt();

        totalSupplied = _rayMul(aToken.totalScaledSupply(), normalizedIncome);
        totalBorrowed = _rayMul(totalScaledVariableDebt, normalizedDebt);
        availableLiquidity = underlyingAsset.balanceOf(address(aToken));

        uint256 utilizationRay = 0;
        if (totalSupplied > 0) {
            utilizationRay = _rayDiv(totalBorrowed, totalSupplied);
            if (utilizationRay > RAY) {
                utilizationRay = RAY;
            }
            utilizationBps = (totalBorrowed >= totalSupplied)
                ? 10_000
                : (totalBorrowed * 10_000) / totalSupplied;
        }

        (borrowApyRay, supplyApyRay) = _calculateInterestRates(utilizationRay);
    }

    // -------------------------------------------------------------------------
    // Internal Accrual & Interest Rate Logic
    // -------------------------------------------------------------------------

    function _updateState() internal {
        uint40 timestamp = lastUpdateTimestamp;
        if (block.timestamp == timestamp) return;

        liquidityIndex = uint128(_getNormalizedIncome());
        variableBorrowIndex = uint128(_getNormalizedVariableDebt());
        lastUpdateTimestamp = uint40(block.timestamp);
    }

    function _updateInterestRates() internal {
        uint256 totalSupplied = _rayMul(aToken.totalScaledSupply(), liquidityIndex);
        uint256 totalBorrowed = _rayMul(totalScaledVariableDebt, variableBorrowIndex);

        uint256 utilizationRay = 0;
        if (totalSupplied > 0) {
            utilizationRay = _rayDiv(totalBorrowed, totalSupplied);
            if (utilizationRay > RAY) {
                utilizationRay = RAY;
            }
        }

        (uint256 nextBorrowRate, uint256 nextLiquidityRate) = _calculateInterestRates(utilizationRay);
        currentVariableBorrowRate = uint128(nextBorrowRate);
        currentLiquidityRate = uint128(nextLiquidityRate);

        emit ReserveDataUpdated(
            address(underlyingAsset),
            nextLiquidityRate,
            nextBorrowRate,
            liquidityIndex,
            variableBorrowIndex
        );
    }

    function _calculateInterestRates(uint256 utilizationRay)
        internal
        pure
        returns (uint256 borrowRate, uint256 liquidityRate)
    {
        if (utilizationRay <= OPTIMAL_UTILIZATION) {
            borrowRate = BASE_VARIABLE_BORROW_RATE +
                _rayMul(VARIABLE_RATE_SLOPE1, _rayDiv(utilizationRay, OPTIMAL_UTILIZATION));
        } else {
            uint256 excessUtilizationRatio = _rayDiv(
                utilizationRay - OPTIMAL_UTILIZATION,
                RAY - OPTIMAL_UTILIZATION
            );
            borrowRate = BASE_VARIABLE_BORROW_RATE +
                VARIABLE_RATE_SLOPE1 +
                _rayMul(VARIABLE_RATE_SLOPE2, excessUtilizationRatio);
        }

        liquidityRate = _rayMul(borrowRate, utilizationRay);
    }

    function _getNormalizedIncome() internal view returns (uint256) {
        uint40 timestamp = lastUpdateTimestamp;
        if (block.timestamp == timestamp) {
            return liquidityIndex;
        }
        uint256 cumulated = _calculateLinearInterest(currentLiquidityRate, timestamp);
        return _rayMul(cumulated, liquidityIndex);
    }

    function _getNormalizedVariableDebt() internal view returns (uint256) {
        uint40 timestamp = lastUpdateTimestamp;
        if (block.timestamp == timestamp) {
            return variableBorrowIndex;
        }
        uint256 cumulated = _calculateCompoundedInterest(currentVariableBorrowRate, timestamp);
        return _rayMul(cumulated, variableBorrowIndex);
    }

    /// @dev Aave V3 linear interest: `RAY + (rate * dt) / SECONDS_PER_YEAR`.
    function _calculateLinearInterest(uint256 rate, uint40 lastTimestamp)
        internal
        view
        returns (uint256)
    {
        uint256 dt = block.timestamp - uint256(lastTimestamp);
        return RAY + (rate * dt) / SECONDS_PER_YEAR;
    }

    /// @dev Aave V3 3-term binomial approximation of per-second compounded interest.
    function _calculateCompoundedInterest(uint256 rate, uint40 lastTimestamp)
        internal
        view
        returns (uint256)
    {
        uint256 exp = block.timestamp - uint256(lastTimestamp);
        if (exp == 0) return RAY;

        uint256 expMinusOne = exp - 1;
        uint256 expMinusTwo = exp > 2 ? exp - 2 : 0;

        uint256 basePowerTwo = _rayMul(rate, rate) / (SECONDS_PER_YEAR * SECONDS_PER_YEAR);
        uint256 basePowerThree = _rayMul(basePowerTwo, rate) / SECONDS_PER_YEAR;

        uint256 secondTerm = (exp * expMinusOne * basePowerTwo) / 2;
        uint256 thirdTerm = (exp * expMinusOne * expMinusTwo * basePowerThree) / 6;

        return RAY + (rate * exp) / SECONDS_PER_YEAR + secondTerm + thirdTerm;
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
