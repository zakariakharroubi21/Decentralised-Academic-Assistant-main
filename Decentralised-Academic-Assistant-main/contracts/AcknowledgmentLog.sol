// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AcknowledgmentLog
 * @notice Records on-chain proof that a student has read an announcement.
 * The student's wallet signs the transaction — creating non-repudiable,
 * timestamped evidence of awareness. Solves the "I didn't know" problem.
 */
contract AcknowledgmentLog is AccessControl {

    bytes32 public constant STUDENT_ROLE = keccak256("STUDENT_ROLE");

    struct Acknowledgment {
        address student;
        uint256 announcementId;
        uint256 timestamp;
    }

    // announcementId => student address => acknowledged
    mapping(uint256 => mapping(address => bool)) private _acknowledged;

    // announcementId => list of acknowledging students
    mapping(uint256 => address[]) private _acknowledgers;

    // student => list of acknowledged announcement ids
    mapping(address => uint256[]) private _studentAcks;

    event Acknowledged(
        uint256 indexed announcementId,
        address indexed student,
        uint256 timestamp
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @notice Student acknowledges having read an announcement.
     * Can only be called once per student per announcement.
     * @param announcementId The id of the announcement being acknowledged
     */
    function acknowledge(uint256 announcementId) external onlyRole(STUDENT_ROLE) {
        require(!_acknowledged[announcementId][msg.sender], "Already acknowledged");

        _acknowledged[announcementId][msg.sender] = true;
        _acknowledgers[announcementId].push(msg.sender);
        _studentAcks[msg.sender].push(announcementId);

        emit Acknowledged(announcementId, msg.sender, block.timestamp);
    }

    /**
     * @notice Check if a specific student acknowledged a specific announcement.
     */
    function hasAcknowledged(uint256 announcementId, address student) external view returns (bool) {
        return _acknowledged[announcementId][student];
    }

    /**
     * @notice Get all students who acknowledged a given announcement.
     * Useful for the professor dashboard acknowledgment tracker.
     */
    function getAcknowledgers(uint256 announcementId) external view returns (address[] memory) {
        return _acknowledgers[announcementId];
    }

    /**
     * @notice Get all announcement ids acknowledged by a given student.
     */
    function getStudentAcknowledgments(address student) external view returns (uint256[] memory) {
        return _studentAcks[student];
    }

    /**
     * @notice Returns how many students acknowledged a given announcement.
     */
    function getAcknowledgmentCount(uint256 announcementId) external view returns (uint256) {
        return _acknowledgers[announcementId].length;
    }
}