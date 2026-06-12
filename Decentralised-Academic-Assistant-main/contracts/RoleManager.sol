// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RoleManager
 * @notice Manages on-chain roles and group membership for the academic platform.
 * Roles: ADMIN_ROLE, PROFESSOR_ROLE, STUDENT_ROLE
 * Groups: e.g. "MF1", "MF2" — used to filter announcements per class group
 */
contract RoleManager is AccessControl {

    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    bytes32 public constant STUDENT_ROLE   = keccak256("STUDENT_ROLE");

    // Maps each wallet address to a group name (e.g. "MF1")
    mapping(address => string) private _groups;

    event RoleAssigned(address indexed account, bytes32 indexed role);
    event GroupAssigned(address indexed account, string group);

    /**
     * @notice Deployer becomes the default admin — can assign all roles.
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @notice Assign a role to an account. Admin only.
     * @param account The wallet address to assign the role to
     * @param role    The role bytes32 (PROFESSOR_ROLE or STUDENT_ROLE)
     */
    function assignRole(address account, bytes32 role) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(role, account);
        emit RoleAssigned(account, role);
    }

    /**
     * @notice Assign a group to an account. Admin only.
     * @param account The wallet address
     * @param group   Group name string e.g. "MF1"
     */
    function assignGroup(address account, string calldata group) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _groups[account] = group;
        emit GroupAssigned(account, group);
    }

    /**
     * @notice Returns the group of a given account.
     */
    function getGroup(address account) external view returns (string memory) {
        return _groups[account];
    }

    /**
     * @notice Returns the highest role of an account as a readable string.
     */
    function getRole(address account) external view returns (string memory) {
        if (hasRole(DEFAULT_ADMIN_ROLE, account)) return "ADMIN";
        if (hasRole(PROFESSOR_ROLE, account))     return "PROFESSOR";
        if (hasRole(STUDENT_ROLE, account))       return "STUDENT";
        return "NONE";
    }
}