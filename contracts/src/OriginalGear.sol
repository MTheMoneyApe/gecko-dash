// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

/// @title OriginalGear
/// @notice ERC-1155 cosmetic/gear NFTs minted via EIP-712 signed vouchers with per-token
///         supply caps and single-use nonces.
contract OriginalGear is ERC1155, EIP712, Ownable {
    /// @notice EIP-712 typehash for `MintVoucher`.
    bytes32 public constant MINT_VOUCHER_TYPEHASH = keccak256(
        "MintVoucher(address to,uint256 tokenId,uint256 amount,uint256 nonce,uint256 deadline)"
    );

    /// @notice Off-chain signed voucher authorizing an ERC-1155 mint.
    struct MintVoucher {
        address to;
        uint256 tokenId;
        uint256 amount;
        uint256 nonce;
        uint256 deadline;
    }

    /// @notice Authorized backend signer address for mint vouchers.
    address public signer;

    /// @notice Maximum mintable supply per `tokenId` (0 means minting is disabled).
    mapping(uint256 => uint256) public maxSupply;

    /// @notice Total minted supply per `tokenId`.
    mapping(uint256 => uint256) public totalSupply;

    /// @notice Tracks consumed voucher nonces to prevent replay attacks.
    mapping(uint256 => bool) public usedNonces;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    error ZeroAddress();
    error ZeroAmount();
    error VoucherExpired(uint256 currentTime, uint256 deadline);
    error NonceAlreadyUsed(uint256 nonce);
    error MaxSupplyNotSet(uint256 tokenId);
    error MaxSupplyExceeded(uint256 tokenId, uint256 requestedTotal, uint256 maxSupply);
    error MaxSupplyBelowTotalSupply(
        uint256 tokenId, uint256 newMaxSupply, uint256 currentTotalSupply
    );
    error InvalidSignature();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event GearMinted(
        address indexed to, uint256 indexed tokenId, uint256 amount, uint256 nonce
    );
    event SignerUpdated(address indexed oldSigner, address indexed newSigner);
    event MaxSupplyUpdated(uint256 indexed tokenId, uint256 oldMaxSupply, uint256 newMaxSupply);
    event URIUpdated(string newUri);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(string memory initialUri, address initialSigner, address initialOwner)
        ERC1155(initialUri)
        EIP712("OriginalGear", "1")
        Ownable(initialOwner)
    {
        if (initialSigner == address(0)) revert ZeroAddress();
        signer = initialSigner;
    }

    // -------------------------------------------------------------------------
    // Minting
    // -------------------------------------------------------------------------

    /// @notice Mints ERC-1155 gear tokens using an EIP-712 voucher signed by `signer`.
    /// @param voucher The signed mint voucher parameters.
    /// @param signature The 65-byte ECDSA signature over `hashVoucher(voucher)`.
    function mintWithVoucher(MintVoucher calldata voucher, bytes calldata signature) external {
        if (voucher.to == address(0)) revert ZeroAddress();
        if (voucher.amount == 0) revert ZeroAmount();
        if (block.timestamp > voucher.deadline) {
            revert VoucherExpired(block.timestamp, voucher.deadline);
        }
        if (usedNonces[voucher.nonce]) revert NonceAlreadyUsed(voucher.nonce);

        uint256 cap = maxSupply[voucher.tokenId];
        if (cap == 0) revert MaxSupplyNotSet(voucher.tokenId);

        uint256 newTotal = totalSupply[voucher.tokenId] + voucher.amount;
        if (newTotal > cap) {
            revert MaxSupplyExceeded(voucher.tokenId, newTotal, cap);
        }

        bytes32 digest = hashVoucher(voucher);
        address recovered = ECDSA.recover(digest, signature);
        if (recovered != signer) revert InvalidSignature();

        usedNonces[voucher.nonce] = true;
        totalSupply[voucher.tokenId] = newTotal;

        _mint(voucher.to, voucher.tokenId, voucher.amount, "");

        emit GearMinted(voucher.to, voucher.tokenId, voucher.amount, voucher.nonce);
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    /// @notice Computes the EIP-712 typed data digest for `voucher`.
    /// @param voucher Voucher struct to hash.
    /// @return The EIP-712 digest ready for ECDSA signing/verification.
    function hashVoucher(MintVoucher calldata voucher) public view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                MINT_VOUCHER_TYPEHASH,
                voucher.to,
                voucher.tokenId,
                voucher.amount,
                voucher.nonce,
                voucher.deadline
            )
        );
        return _hashTypedDataV4(structHash);
    }

    // -------------------------------------------------------------------------
    // Owner Configuration
    // -------------------------------------------------------------------------

    /// @notice Updates the authorized voucher signer address.
    function setSigner(address newSigner) external onlyOwner {
        if (newSigner == address(0)) revert ZeroAddress();
        address oldSigner = signer;
        signer = newSigner;
        emit SignerUpdated(oldSigner, newSigner);
    }

    /// @notice Sets the maximum mintable supply for `tokenId` (must be >= current `totalSupply`).
    function setMaxSupply(uint256 tokenId, uint256 supply) external onlyOwner {
        uint256 currentTotal = totalSupply[tokenId];
        if (supply < currentTotal) {
            revert MaxSupplyBelowTotalSupply(tokenId, supply, currentTotal);
        }
        uint256 oldMaxSupply = maxSupply[tokenId];
        maxSupply[tokenId] = supply;
        emit MaxSupplyUpdated(tokenId, oldMaxSupply, supply);
    }

    /// @notice Updates the ERC-1155 metadata URI.
    function setURI(string memory newUri) external onlyOwner {
        _setURI(newUri);
        emit URIUpdated(newUri);
    }
}
