// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title DocumentRegistry
 * @notice Stores SHA-256 hashes of uploaded documents on-chain.
 * The backend computes the hash before calling register().
 * Anyone can later verify a document by recomputing its hash and comparing.
 */
contract DocumentRegistry is AccessControl {

    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");

    struct Document {
        uint256 id;
        address uploader;
        bytes32 fileHash;      // SHA-256 hash of the file content
        string  fileName;
        string  targetGroup;   // e.g. "MF1" or "all"
        uint256 timestamp;
        bool    exists;
    }

    uint256 private _counter;

    // id => Document
    mapping(uint256 => Document) private _documents;

    // fileHash => id (to detect duplicate uploads)
    mapping(bytes32 => uint256) private _hashToId;

    event DocumentRegistered(
        uint256 indexed id,
        address indexed uploader,
        bytes32 indexed fileHash,
        string  fileName,
        string  targetGroup,
        uint256 timestamp
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @notice Register a document hash on-chain. Professor only.
     * @param fileHash     SHA-256 hash of the file (bytes32)
     * @param fileName     Original file name e.g. "exam1.pdf"
     * @param targetGroup  Target group e.g. "MF1" or "all"
     */
    function register(
        bytes32 fileHash,
        string calldata fileName,
        string calldata targetGroup
    ) external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        require(_hashToId[fileHash] == 0, "Document already registered");

        _counter++;
        uint256 id = _counter;

        _documents[id] = Document({
            id:          id,
            uploader:    msg.sender,
            fileHash:    fileHash,
            fileName:    fileName,
            targetGroup: targetGroup,
            timestamp:   block.timestamp,
            exists:      true
        });

        _hashToId[fileHash] = id;

        emit DocumentRegistered(id, msg.sender, fileHash, fileName, targetGroup, block.timestamp);
        return id;
    }

    /**
     * @notice Verify a document by comparing its hash with the on-chain record.
     * @param id       The document id
     * @param fileHash The hash to verify
     * @return true if hash matches the stored record
     */
    function verifyDocument(uint256 id, bytes32 fileHash) external view returns (bool) {
        require(_documents[id].exists, "Document does not exist");
        return _documents[id].fileHash == fileHash;
    }

    /**
     * @notice Look up a document id by its hash.
     * @return 0 if not found, otherwise the document id
     */
    function getIdByHash(bytes32 fileHash) external view returns (uint256) {
        return _hashToId[fileHash];
    }

    /**
     * @notice Get full document data by id.
     */
    function getDocument(uint256 id) external view returns (Document memory) {
        require(_documents[id].exists, "Document does not exist");
        return _documents[id];
    }

    /**
     * @notice Returns total number of documents registered.
     */
    function getCount() external view returns (uint256) {
        return _counter;
    }
}