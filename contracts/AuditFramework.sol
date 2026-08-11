// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AuditFramework {

    // ── ROLES ────────────────────────────────────────────────────────
    uint8 public constant ROLE_USER     = 0;
    uint8 public constant ROLE_OFFICER  = 1;
    uint8 public constant ROLE_APPROVER = 2;

    address public owner;

    struct Participant {
        bool registered;
        uint8 role;
    }

    mapping(address => Participant) public participants;
    address[] public approverList;

    // ── AUDIT LOG HASHES ─────────────────────────────────────────────
    struct LogProof {
        string  logId;
        string  sha256Hash;
        address submittedBy;
        uint256 timestamp;
        bool    exists;
    }

    mapping(string => LogProof) private logProofs;
    string[] public logIds;

    // ── NOTIFICATIONS ────────────────────────────────────────────────
    struct Notification {
        uint256 id;
        string  eventType;
        string  message;
        address recipient;
        uint256 timestamp;
    }

    Notification[] public notifications;
    uint256 public notificationCount;

    event NotificationLogged(
        uint256 indexed notifId,
        address indexed recipient,
        string  eventType,
        string  message,
        uint256 timestamp
    );

    // ── CONSENT REQUESTS ─────────────────────────────────────────────
    enum ConsentStatus { Pending, Approved, Rejected, Executed }

    struct ConsentRequest {
        uint256       id;
        string        actionType;
        string        targetRecordId;
        address       requestedBy;
        uint256       approvalsCount;
        uint256       rejectionsCount;
        ConsentStatus status;
        uint256       timestamp;
    }

    mapping(uint256 => ConsentRequest) public consentRequests;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    uint256 public consentRequestCount;

    event ConsentRequestRaised(uint256 indexed requestId, string actionType, string targetRecordId);
    event ConsentVoteCast(uint256 indexed requestId, address voter, bool approved);
    event ConsentResolved(uint256 indexed requestId, ConsentStatus status);
    event ActionExecuted(uint256 indexed requestId, string actionType);

    // ── CONSTRUCTOR ───────────────────────────────────────────────────
    constructor() {
        owner = msg.sender;
        participants[owner] = Participant({ registered: true, role: ROLE_OFFICER });
    }

    // ── MODIFIERS ─────────────────────────────────────────────────────
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier onlyOfficer() {
        require(
            participants[msg.sender].registered &&
            participants[msg.sender].role == ROLE_OFFICER,
            "Not an Audit Officer"
        );
        _;
    }

    modifier onlyApprover() {
        require(
            participants[msg.sender].registered &&
            participants[msg.sender].role == ROLE_APPROVER,
            "Not a Senior Approver"
        );
        _;
    }

    // ── PARTICIPANT REGISTRY ──────────────────────────────────────────
    function registerParticipant(address participant, uint8 role) external onlyOwner {
        require(role <= 2, "Invalid role");
        bool wasApprover = participants[participant].registered &&
                           participants[participant].role == ROLE_APPROVER;

        participants[participant] = Participant({ registered: true, role: role });

        if (role == ROLE_APPROVER && !wasApprover) {
            approverList.push(participant);
        }
    }

    function getRole(address participant) external view returns (uint8) {
        require(participants[participant].registered, "Not registered");
        return participants[participant].role;
    }

    function getTotalApprovers() public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 0; i < approverList.length; i++) {
            if (participants[approverList[i]].role == ROLE_APPROVER) {
                count++;
            }
        }
        return count;
    }

    // ── AUDIT LOG ANCHORING ───────────────────────────────────────────
    function anchorHash(string calldata logId, string calldata sha256Hash) external {
        require(participants[msg.sender].registered, "Not a registered participant");
        require(!logProofs[logId].exists, "Log already anchored");

        logProofs[logId] = LogProof({
            logId:       logId,
            sha256Hash:  sha256Hash,
            submittedBy: msg.sender,
            timestamp:   block.timestamp,
            exists:      true
        });

        logIds.push(logId);
    }

    function getStoredHash(string calldata logId) external view returns (string memory) {
        require(logProofs[logId].exists, "Log not found");
        return logProofs[logId].sha256Hash;
    }

    function logExists(string calldata logId) external view returns (bool) {
        return logProofs[logId].exists;
    }

    // ── NOTIFICATIONS ─────────────────────────────────────────────────
    function emitNotification(
        address recipient,
        string calldata eventType,
        string calldata message
    ) external {
        require(participants[msg.sender].registered, "Not registered");

        uint256 id = notificationCount++;
        notifications.push(Notification({
            id:        id,
            eventType: eventType,
            message:   message,
            recipient: recipient,
            timestamp: block.timestamp
        }));

        emit NotificationLogged(id, recipient, eventType, message, block.timestamp);
    }

    // ── CONSENT AND APPROVAL ──────────────────────────────────────────
    function raiseConsentRequest(
        string calldata actionType,
        string calldata targetRecordId
    ) external onlyOfficer returns (uint256) {
        uint256 id = consentRequestCount++;

        consentRequests[id] = ConsentRequest({
            id:               id,
            actionType:       actionType,
            targetRecordId:   targetRecordId,
            requestedBy:      msg.sender,
            approvalsCount:   0,
            rejectionsCount:  0,
            status:           ConsentStatus.Pending,
            timestamp:        block.timestamp
        });

        emit ConsentRequestRaised(id, actionType, targetRecordId);
        return id;
    }

    function castApproval(uint256 requestId, bool approve) external onlyApprover {
        ConsentRequest storage req = consentRequests[requestId];
        require(req.status == ConsentStatus.Pending, "Request not pending");
        require(!hasVoted[requestId][msg.sender], "Already voted");

        hasVoted[requestId][msg.sender] = true;

        if (approve) {
            req.approvalsCount++;
        } else {
            req.rejectionsCount++;
        }

        emit ConsentVoteCast(requestId, msg.sender, approve);

        uint256 total = getTotalApprovers();
        if (total > 0) {
            uint256 approvalPct = (req.approvalsCount * 100) / total;
            uint256 rejectionPct = (req.rejectionsCount * 100) / total;

            if (approvalPct >= 80) {
                req.status = ConsentStatus.Approved;
                emit ConsentResolved(requestId, ConsentStatus.Approved);
            } else if (rejectionPct > 20) {
                req.status = ConsentStatus.Rejected;
                emit ConsentResolved(requestId, ConsentStatus.Rejected);
            }
        }
    }

    function executeApprovedAction(uint256 requestId) external onlyOfficer {
        ConsentRequest storage req = consentRequests[requestId];
        require(req.status == ConsentStatus.Approved, "Not approved");

        req.status = ConsentStatus.Executed;
        emit ActionExecuted(requestId, req.actionType);
    }

    function getConsentRequest(uint256 requestId) external view returns (
        uint256 id,
        string memory actionType,
        string memory targetRecordId,
        address requestedBy,
        uint256 approvalsCount,
        uint256 rejectionsCount,
        uint8   status,
        uint256 timestamp
    ) {
        ConsentRequest storage req = consentRequests[requestId];
        return (
            req.id,
            req.actionType,
            req.targetRecordId,
            req.requestedBy,
            req.approvalsCount,
            req.rejectionsCount,
            uint8(req.status),
            req.timestamp
        );
    }
}