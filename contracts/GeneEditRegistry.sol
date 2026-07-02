// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract GeneEditRegistry is ERC721, Ownable {
    // ─── State ────────────────────────────────────────────────────────────────
    uint256 private _tokenIdCounter;

    struct GeneEdit {
        string ipfsCID;
        bytes32 sequenceHash;
        string licenseType;
        string metadata;
        uint256 timestamp;
        address author;
        bool isActive;
    }

    struct LicenseRequest {
        address requester;
        uint256 requestTime;
        string purpose;
        bool isPending;
    }

    mapping(uint256 => GeneEdit) private _geneEdits;
    mapping(uint256 => LicenseRequest[]) private _licenseRequests;
    mapping(uint256 => address[]) private _approvedLicensees;
    mapping(address => uint256[]) private _userTokenIds;
    mapping(bytes32 => bool) public hashExists;

    uint256[] private _allTokenIds;

    // ─── Events ───────────────────────────────────────────────────────────────
    event EditRegistered(
        uint256 indexed tokenId,
        address indexed author,
        bytes32 hash,
        string licenseType,
        uint256 timestamp
    );
    event LicenseRequested(
        uint256 indexed tokenId,
        address indexed requester,
        string purpose
    );
    event LicenseApproved(uint256 indexed tokenId, address indexed requester);
    event LicenseRejected(uint256 indexed tokenId, address indexed requester);
    event EditDeactivated(uint256 indexed tokenId);

    // ─── Constructor ──────────────────────────────────────────────────────────
    constructor() ERC721("GeneEditRegistry", "GER") Ownable(msg.sender) {
        _tokenIdCounter = 0;
    }

    // ─── Core Functions ───────────────────────────────────────────────────────

    /**
     * @notice Register a new gene edit as an NFT.
     * @param ipfsCID   IPFS CID of the encrypted sequence file.
     * @param seqHash   keccak256 hash of the raw sequence (for duplicate detection).
     * @param licenseType  License type string (e.g. "CC-BY").
     * @param metadata  JSON string with title, description, organism, loci.
     */
    function registerEdit(
        string calldata ipfsCID,
        bytes32 seqHash,
        string calldata licenseType,
        string calldata metadata
    ) external returns (uint256) {
        return _registerEditFor(msg.sender, ipfsCID, seqHash, licenseType, metadata);
    }

    /**
     * @notice Academic prototype relayer mint. The contract owner submits gas,
     * while NFT ownership and authorship are assigned to the DID-linked wallet.
     */
    function mintGeneEditFor(
        address recipient,
        string calldata ipfsCID,
        bytes32 seqHash,
        string calldata licenseType,
        string calldata metadata
    ) external onlyOwner returns (uint256) {
        require(recipient != address(0), "Recipient cannot be zero address");
        return _registerEditFor(recipient, ipfsCID, seqHash, licenseType, metadata);
    }

    function _registerEditFor(
        address recipient,
        string calldata ipfsCID,
        bytes32 seqHash,
        string calldata licenseType,
        string calldata metadata
    ) internal returns (uint256) {
        require(!hashExists[seqHash], "Duplicate sequence: hash already registered");
        require(bytes(ipfsCID).length > 0, "IPFS CID cannot be empty");
        require(bytes(licenseType).length > 0, "License type cannot be empty");

        _tokenIdCounter += 1;
        uint256 newTokenId = _tokenIdCounter;

        _safeMint(recipient, newTokenId);

        _geneEdits[newTokenId] = GeneEdit({
            ipfsCID: ipfsCID,
            sequenceHash: seqHash,
            licenseType: licenseType,
            metadata: metadata,
            timestamp: block.timestamp,
            author: recipient,
            isActive: true
        });

        hashExists[seqHash] = true;
        _userTokenIds[recipient].push(newTokenId);
        _allTokenIds.push(newTokenId);

        emit EditRegistered(newTokenId, recipient, seqHash, licenseType, block.timestamp);

        return newTokenId;
    }

    /**
     * @notice Request a license for a gene edit you don't own.
     */
    function requestLicense(uint256 tokenId, string calldata purpose) external {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(_geneEdits[tokenId].isActive, "Gene edit is not active");
        require(ownerOf(tokenId) != msg.sender, "Owner cannot request license for own token");
        require(bytes(purpose).length > 0, "Purpose cannot be empty");

        _licenseRequests[tokenId].push(LicenseRequest({
            requester: msg.sender,
            requestTime: block.timestamp,
            purpose: purpose,
            isPending: true
        }));

        emit LicenseRequested(tokenId, msg.sender, purpose);
    }

    /**
     * @notice Approve a pending license request. Only token owner can call.
     */
    function approveLicense(uint256 tokenId, address requester) external {
        require(ownerOf(tokenId) == msg.sender, "Only token owner can approve licenses");
        _approveLicense(tokenId, requester);
    }

    function approveLicenseFor(address tokenOwner, uint256 tokenId, address requester) external onlyOwner {
        require(ownerOf(tokenId) == tokenOwner, "DID wallet is not token owner");
        _approveLicense(tokenId, requester);
    }

    function _approveLicense(uint256 tokenId, address requester) internal {
        bool found = false;
        LicenseRequest[] storage requests = _licenseRequests[tokenId];
        for (uint256 i = 0; i < requests.length; i++) {
            if (requests[i].requester == requester && requests[i].isPending) {
                requests[i].isPending = false;
                found = true;
                break;
            }
        }
        require(found, "No pending request found for this requester");

        // Avoid duplicates in approvedLicensees
        bool alreadyApproved = false;
        address[] storage licensees = _approvedLicensees[tokenId];
        for (uint256 i = 0; i < licensees.length; i++) {
            if (licensees[i] == requester) {
                alreadyApproved = true;
                break;
            }
        }
        if (!alreadyApproved) {
            _approvedLicensees[tokenId].push(requester);
        }

        emit LicenseApproved(tokenId, requester);
    }

    /**
     * @notice Reject a pending license request. Only token owner can call.
     */
    function rejectLicense(uint256 tokenId, address requester) external {
        require(ownerOf(tokenId) == msg.sender, "Only token owner can reject licenses");
        _rejectLicense(tokenId, requester);
    }

    function rejectLicenseFor(address tokenOwner, uint256 tokenId, address requester) external onlyOwner {
        require(ownerOf(tokenId) == tokenOwner, "DID wallet is not token owner");
        _rejectLicense(tokenId, requester);
    }

    function _rejectLicense(uint256 tokenId, address requester) internal {
        bool found = false;
        LicenseRequest[] storage requests = _licenseRequests[tokenId];
        for (uint256 i = 0; i < requests.length; i++) {
            if (requests[i].requester == requester && requests[i].isPending) {
                requests[i].isPending = false;
                found = true;
                break;
            }
        }
        require(found, "No pending request found for this requester");

        emit LicenseRejected(tokenId, requester);
    }

    /**
     * @notice Deactivate a gene edit (soft delete). Only token owner can call.
     */
    function deactivateEdit(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender, "Only token owner can deactivate");
        require(_geneEdits[tokenId].isActive, "Edit already deactivated");

        _geneEdits[tokenId].isActive = false;

        emit EditDeactivated(tokenId);
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    /**
     * @notice Check if a user is licensed to use a gene edit.
     */
    function isLicensed(uint256 tokenId, address user) external view returns (bool) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");

        if (ownerOf(tokenId) == user) return true;

        address[] storage licensees = _approvedLicensees[tokenId];
        for (uint256 i = 0; i < licensees.length; i++) {
            if (licensees[i] == user) return true;
        }
        return false;
    }

    /**
     * @notice Get full details of a gene edit.
     */
    function getEditDetails(uint256 tokenId) external view returns (GeneEdit memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _geneEdits[tokenId];
    }

    /**
     * @notice Get all pending license requests for a token.
     */
    function getPendingRequests(uint256 tokenId) external view returns (LicenseRequest[] memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");

        LicenseRequest[] storage all = _licenseRequests[tokenId];
        uint256 pendingCount = 0;
        for (uint256 i = 0; i < all.length; i++) {
            if (all[i].isPending) pendingCount++;
        }

        LicenseRequest[] memory pending = new LicenseRequest[](pendingCount);
        uint256 idx = 0;
        for (uint256 i = 0; i < all.length; i++) {
            if (all[i].isPending) {
                pending[idx] = all[i];
                idx++;
            }
        }
        return pending;
    }

    /**
     * @notice Get all license requests (pending and resolved) for a token.
     */
    function getAllLicenseRequests(uint256 tokenId) external view returns (LicenseRequest[] memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _licenseRequests[tokenId];
    }

    /**
     * @notice Get approved licensees for a token.
     */
    function getApprovedLicensees(uint256 tokenId) external view returns (address[] memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _approvedLicensees[tokenId];
    }

    /**
     * @notice Get all token IDs owned by a user.
     */
    function getUserTokenIds(address user) external view returns (uint256[] memory) {
        return _userTokenIds[user];
    }

    /**
     * @notice Get all minted token IDs.
     */
    function getAllTokenIds() external view returns (uint256[] memory) {
        return _allTokenIds;
    }

    /**
     * @notice Get total number of registered gene edits.
     */
    function getTotalRegistrations() external view returns (uint256) {
        return _tokenIdCounter;
    }

    /**
     * @notice Override tokenURI to return IPFS CID.
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return string(abi.encodePacked("ipfs://", _geneEdits[tokenId].ipfsCID));
    }
}
