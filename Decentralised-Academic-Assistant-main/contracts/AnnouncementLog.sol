// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./RoleManager.sol";

/**
 * @title AnnouncementLog
 * @notice Records academic announcements on-chain with content hash,
 * category, target group, timestamp, and publisher address.
 * Only accounts with PROFESSOR_ROLE can publish.
 */
contract AnnouncementLog is AccessControl {

    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");

    struct Announcement {
        uint256 id;
        address publisher;
        bytes32 contentHash;   // keccak256 of the announcement text
        string  category;      // e.g. "exam", "homework", "schedule"
        string  targetGroup;   // e.g. "MF1", "MF2", "all"
        uint256 timestamp;
        bool    exists;
    }

    uint256 private _counter;

    // id => Announcement
    mapping(uint256 => Announcement) private _announcements;

    event AnnouncementPublished(
        uint256 indexed id,
        address indexed publisher,
        bytes32 indexed contentHash,
        string  category,
        string  targetGroup,
        uint256 timestamp
    );

    constructor(address roleManager) {
        // Grant admin role to deployer
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        // Grant professor role management to the RoleManager contract deployer
        _grantRole(DEFAULT_ADMIN_ROLE, roleManager);
    }

    /**
     * @notice Publish a new announcement. Professor only.
     * @param contentHash  keccak256 hash of the announcement content
     * @param category     Category string e.g. "exam"
     * @param targetGroup  Target group e.g. "MF1" or "all"
     */
    function publish(
        bytes32 contentHash,
        string calldata category,
        string calldata targetGroup
    ) external onlyRole(PROFESSOR_ROLE) returns (uint256) {
        _counter++;
        uint256 id = _counter;

        _announcements[id] = Announcement({
            id:          id,
            publisher:   msg.sender,
            contentHash: contentHash,
            category:    category,
            targetGroup: targetGroup,
            timestamp:   block.timestamp,
            exists:      true
        });

        emit AnnouncementPublished(id, msg.sender, contentHash, category, targetGroup, block.timestamp);
        return id;
    }

    /**
     * @notice Verify an announcement's integrity.
     * @param id          The announcement id
     * @param contentHash The hash to verify against the on-chain record
     * @return true if the hash matches
     */
    function verify(uint256 id, bytes32 contentHash) external view returns (bool) {
        require(_announcements[id].exists, "Announcement does not exist");
        return _announcements[id].contentHash == contentHash;
    }

    /**
     * @notice Get full announcement data by id.
     */
    function getAnnouncement(uint256 id) external view returns (Announcement memory) {
        require(_announcements[id].exists, "Announcement does not exist");
        return _announcements[id];
    }

    /**
     * @notice Returns total number of announcements published.
     */
    function getCount() external view returns (uint256) {
        return _counter;
    }
}