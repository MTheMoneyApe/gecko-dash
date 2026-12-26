// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ITydroPool} from "./interfaces/ITydroPool.sol";

/// @title BoosterVault
/// @notice Minimalist yield-bearing vault wrapping ITydroPool (Aave V3-compatible) on Ink.
///         Users deposit underlying assets to earn boost tiers. Principal is 100% protected:
///         standard withdrawals incur 0% fee after a cooldown, instant withdrawals incur an
///         express fee capped at 5%, and only surplus yield above `totalLiability` can be harvested.
contract BoosterVault is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @notice Maximum allowed express withdrawal fee in basis points (5%).
    uint256 public constant MAX_EXPRESS_FEE_BPS = 500;

    /// @notice Basis points denominator (100% = 10,000 bps).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Pending cooldown withdrawal request for a user.
    struct WithdrawRequest {
        uint256 amount;
        uint256 unlockTime;
    }

    /// @notice Underlying ERC-20 asset supplied into the Tydro pool (e.g., USDC).
    IERC20 public immutable asset;

    /// @notice Interest-bearing aToken corresponding to `asset` in the Tydro pool.
    IERC20 public immutable aToken;

    /// @notice Tydro lending pool contract.
    ITydroPool public immutable pool;

    /// @notice Treasury address receiving harvested yield and express withdrawal fees.
    address public treasury;

    /// @notice Maximum active deposit balance allowed per user.
    uint256 public maxDepositPerUser;

    /// @notice Cooldown duration (in seconds) required for 0%-fee withdrawals.
    uint256 public cooldownDuration;

    /// @notice Fee in basis points charged on instant withdrawals (max 500 = 5%).
    uint256 public expressFeeBps;

    /// @notice Total user principal owed (active deposits + pending cooldown withdrawals).
    uint256 public totalLiability;

    /// @notice Minimum active deposit balance required for Boost Tier 1.
    uint256 public tier1Min;

    /// @notice Minimum active deposit balance required for Boost Tier 2.
    uint256 public tier2Min;

    /// @notice Minimum active deposit balance required for Boost Tier 3.
    uint256 public tier3Min;

    /// @notice Active deposited principal per user.
    mapping(address => uint256) public balances;

    /// @notice Pending cooldown withdrawal request per user (at most one active at a time).
    mapping(address => WithdrawRequest) public withdrawRequests;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    error ZeroAddress();
    error ZeroAmount();
    error DepositCapExceeded(uint256 newBalance, uint256 maxDepositPerUser);
    error InsufficientBalance(uint256 requested, uint256 available);
    error PendingWithdrawExists();
    error NoPendingWithdraw();
    error CooldownNotElapsed(uint256 currentTime, uint256 unlockTime);
    error ExpressFeeTooHigh(uint256 feeBps, uint256 maxFeeBps);
    error InvalidTierThresholds(uint256 tier1, uint256 tier2, uint256 tier3);
    error NoYieldAvailable();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event Deposited(address indexed user, uint256 amount);
    event WithdrawRequested(address indexed user, uint256 amount, uint256 unlockTime);
    event WithdrawClaimed(address indexed user, uint256 amount);
    event InstantWithdrawn(address indexed user, uint256 amount, uint256 fee, uint256 netAmount);
    event YieldHarvested(address indexed treasury, uint256 amount);
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);
    event MaxDepositPerUserUpdated(uint256 oldCap, uint256 newCap);
    event CooldownDurationUpdated(uint256 oldDuration, uint256 newDuration);
    event ExpressFeeBpsUpdated(uint256 oldFeeBps, uint256 newFeeBps);
    event TierThresholdsUpdated(uint256 tier1Min, uint256 tier2Min, uint256 tier3Min);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(
        address _asset,
        address _aToken,
        address _pool,
        address _treasury,
        address _initialOwner,
        uint256 _maxDepositPerUser,
        uint256 _cooldownDuration,
        uint256 _expressFeeBps,
        uint256 _tier1Min,
        uint256 _tier2Min,
        uint256 _tier3Min
    ) Ownable(_initialOwner) {
        if (
            _asset == address(0) ||
            _aToken == address(0) ||
            _pool == address(0) ||
            _treasury == address(0)
        ) {
            revert ZeroAddress();
        }
        if (_expressFeeBps > MAX_EXPRESS_FEE_BPS) {
            revert ExpressFeeTooHigh(_expressFeeBps, MAX_EXPRESS_FEE_BPS);
        }
        if (_tier1Min > _tier2Min || _tier2Min > _tier3Min) {
            revert InvalidTierThresholds(_tier1Min, _tier2Min, _tier3Min);
        }

        asset = IERC20(_asset);
        aToken = IERC20(_aToken);
        pool = ITydroPool(_pool);
        treasury = _treasury;
        maxDepositPerUser = _maxDepositPerUser;
        cooldownDuration = _cooldownDuration;
        expressFeeBps = _expressFeeBps;
        tier1Min = _tier1Min;
        tier2Min = _tier2Min;
        tier3Min = _tier3Min;
    }

    // -------------------------------------------------------------------------
    // User Actions
    // -------------------------------------------------------------------------

    /// @notice Deposit `amount` of `asset` into the vault and supply it to Tydro.
    /// @param amount Amount of underlying `asset` to deposit.
    function deposit(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();

        uint256 newBalance = balances[msg.sender] + amount;
        if (newBalance > maxDepositPerUser) {
            revert DepositCapExceeded(newBalance, maxDepositPerUser);
        }

        balances[msg.sender] = newBalance;
        totalLiability += amount;

        asset.safeTransferFrom(msg.sender, address(this), amount);
        asset.forceApprove(address(pool), amount);
        pool.supply(address(asset), amount, address(this), 0);

        emit Deposited(msg.sender, amount);
    }

    /// @notice Initiate a 0%-fee withdrawal subject to `cooldownDuration`.
    ///         Decrements active balance immediately while keeping `totalLiability` intact
    ///         so harvested yield never touches pending user principal.
    /// @param amount Amount of underlying principal to request for withdrawal.
    function requestWithdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();

        uint256 userBal = balances[msg.sender];
        if (amount > userBal) revert InsufficientBalance(amount, userBal);
        if (withdrawRequests[msg.sender].amount > 0) revert PendingWithdrawExists();

        balances[msg.sender] = userBal - amount;
        uint256 unlockTime = block.timestamp + cooldownDuration;
        withdrawRequests[msg.sender] = WithdrawRequest({amount: amount, unlockTime: unlockTime});

        emit WithdrawRequested(msg.sender, amount, unlockTime);
    }

    /// @notice Claim a matured withdrawal request with 0% fee.
    function claimWithdraw() external nonReentrant {
        WithdrawRequest memory req = withdrawRequests[msg.sender];
        if (req.amount == 0) revert NoPendingWithdraw();
        if (block.timestamp < req.unlockTime) {
            revert CooldownNotElapsed(block.timestamp, req.unlockTime);
        }

        delete withdrawRequests[msg.sender];
        totalLiability -= req.amount;

        uint256 withdrawn = pool.withdraw(address(asset), req.amount, msg.sender);

        emit WithdrawClaimed(msg.sender, withdrawn);
    }

    /// @notice Withdraw `amount` immediately from active balance, paying `expressFeeBps` to treasury.
    /// @param amount Amount of underlying principal to withdraw immediately.
    function instantWithdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();

        uint256 userBal = balances[msg.sender];
        if (amount > userBal) revert InsufficientBalance(amount, userBal);

        balances[msg.sender] = userBal - amount;
        totalLiability -= amount;

        uint256 withdrawn = pool.withdraw(address(asset), amount, address(this));

        uint256 fee = (withdrawn * expressFeeBps) / BPS_DENOMINATOR;
        uint256 netAmount = withdrawn - fee;

        if (fee > 0) {
            asset.safeTransfer(treasury, fee);
        }
        asset.safeTransfer(msg.sender, netAmount);

        emit InstantWithdrawn(msg.sender, withdrawn, fee, netAmount);
    }

    // -------------------------------------------------------------------------
    // Yield Harvesting
    // -------------------------------------------------------------------------

    /// @notice Harvests accrued yield above `totalLiability` and sends it directly to `treasury`.
    ///         100% of user principal (active + pending cooldown) remains untouched in the pool.
    /// @return yieldAmount The amount of yield harvested and transferred to `treasury`.
    function harvestYield() external nonReentrant returns (uint256 yieldAmount) {
        uint256 aBal = aToken.balanceOf(address(this));
        if (aBal <= totalLiability) revert NoYieldAvailable();

        uint256 surplus = aBal - totalLiability;
        yieldAmount = pool.withdraw(address(asset), surplus, treasury);

        emit YieldHarvested(treasury, yieldAmount);
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    /// @notice Returns the boost tier (0, 1, 2, or 3) for `user` based on active deposit balance.
    /// @param user Address to query.
    /// @return tier Boost tier in range [0, 3].
    function getBoostTier(address user) external view returns (uint8) {
        uint256 bal = balances[user];
        if (bal >= tier3Min) return 3;
        if (bal >= tier2Min) return 2;
        if (bal >= tier1Min) return 1;
        return 0;
    }

    // -------------------------------------------------------------------------
    // Owner Configuration
    // -------------------------------------------------------------------------

    /// @notice Updates the treasury address.
    function setTreasury(address _treasury) external onlyOwner {
        if (_treasury == address(0)) revert ZeroAddress();
        address oldTreasury = treasury;
        treasury = _treasury;
        emit TreasuryUpdated(oldTreasury, _treasury);
    }

    /// @notice Updates the per-user maximum deposit cap.
    function setMaxDepositPerUser(uint256 _maxDepositPerUser) external onlyOwner {
        uint256 oldCap = maxDepositPerUser;
        maxDepositPerUser = _maxDepositPerUser;
        emit MaxDepositPerUserUpdated(oldCap, _maxDepositPerUser);
    }

    /// @notice Updates the cooldown duration for 0%-fee withdrawals.
    function setCooldownDuration(uint256 _cooldownDuration) external onlyOwner {
        uint256 oldDuration = cooldownDuration;
        cooldownDuration = _cooldownDuration;
        emit CooldownDurationUpdated(oldDuration, _cooldownDuration);
    }

    /// @notice Updates the express withdrawal fee in basis points (max 500 = 5%).
    function setExpressFeeBps(uint256 _expressFeeBps) external onlyOwner {
        if (_expressFeeBps > MAX_EXPRESS_FEE_BPS) {
            revert ExpressFeeTooHigh(_expressFeeBps, MAX_EXPRESS_FEE_BPS);
        }
        uint256 oldFeeBps = expressFeeBps;
        expressFeeBps = _expressFeeBps;
        emit ExpressFeeBpsUpdated(oldFeeBps, _expressFeeBps);
    }

    /// @notice Updates the minimum deposit thresholds for boost tiers 1, 2, and 3.
    function setTierThresholds(uint256 _tier1Min, uint256 _tier2Min, uint256 _tier3Min)
        external
        onlyOwner
    {
        if (_tier1Min > _tier2Min || _tier2Min > _tier3Min) {
            revert InvalidTierThresholds(_tier1Min, _tier2Min, _tier3Min);
        }
        tier1Min = _tier1Min;
        tier2Min = _tier2Min;
        tier3Min = _tier3Min;
        emit TierThresholdsUpdated(_tier1Min, _tier2Min, _tier3Min);
    }
}
