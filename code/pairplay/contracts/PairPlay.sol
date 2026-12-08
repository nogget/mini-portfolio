// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PairPlay {

    // ==================== ENUMS ====================

    enum Role { Viewer, Creator, Moderator, Admin }
    
    enum VideoStatus { Pending, Approved, Rejected, Removed }

    // ==================== STRUCTS ====================

    struct Video {
        uint id;
        address creator;
        string ipfsHash;        // for retrieving video from IPFS
        bytes32 contentHash;    // keccak256 hash for duplicate detection
        string title;
        VideoStatus status;
        uint tipBalance;
        uint reportCount;
    }

    struct CreatorProfile {
        address wallet;
        bool isRegistered;
        uint totalEarned;
    }

    // ==================== STATE VARIABLES ====================

    address public admin;
    uint public videoCount;

    // mappings
    mapping(address => Role) public roles;
    mapping(address => CreatorProfile) public creators;
    mapping(uint => Video) public videos;
    mapping(bytes32 => bool) public contentExists;  // duplicate detection
    mapping(uint => address[]) public videoReporters; // track who reported

    // ==================== EVENTS ====================

    event CreatorRegistered(address indexed creator);
    event VideoUploaded(uint indexed videoId, address indexed creator, string title);
    event VideoApproved(uint indexed videoId, address indexed moderator);
    event VideoRejected(uint indexed videoId, address indexed moderator);
    event VideoRemoved(uint indexed videoId);
    event VideoReported(uint indexed videoId, address indexed reporter);
    event TipSent(uint indexed videoId, address indexed from, uint amount);
    event TipsWithdrawn(address indexed creator, uint amount);
    event RoleAssigned(address indexed user, Role role);

    // ==================== MODIFIERS ====================

    modifier onlyAdmin() {
        require(roles[msg.sender] == Role.Admin, "Only admin can do this");
        _;
    }

    modifier onlyModerator() {
        require(
            roles[msg.sender] == Role.Moderator || roles[msg.sender] == Role.Admin,
            "Only moderator or admin can do this"
        );
        _;
    }

    modifier onlyRegisteredCreator() {
        require(creators[msg.sender].isRegistered, "You must be a registered creator");
        _;
    }

    modifier videoExists(uint videoId) {
        require(videoId > 0 && videoId <= videoCount, "Video does not exist");
        _;
    }

    // ==================== CONSTRUCTOR ====================

    constructor() {
        admin = msg.sender;
        roles[msg.sender] = Role.Admin;
    }

    // ==================== FUNCTIONS ====================

    // Register as a creator
    function registerCreator() public {
        require(!creators[msg.sender].isRegistered, "Already registered");
        creators[msg.sender] = CreatorProfile({
            wallet: msg.sender,
            isRegistered: true,
            totalEarned: 0
        });
        if (roles[msg.sender] == Role.Viewer) {
    roles[msg.sender] = Role.Creator;
}
        emit CreatorRegistered(msg.sender);
    }

    // Upload a video with keccak duplicate detection
    function uploadVideo(string memory title, string memory ipfsHash) 
        public 
        onlyRegisteredCreator 
    {
        // generate content hash for duplicate detection
        bytes32 contentHash = keccak256(abi.encodePacked(ipfsHash));
        require(!contentExists[contentHash], "Duplicate content detected");

        videoCount++;
        contentExists[contentHash] = true;

        videos[videoCount] = Video({
            id: videoCount,
            creator: msg.sender,
            ipfsHash: ipfsHash,
            contentHash: contentHash,
            title: title,
            status: VideoStatus.Pending,
            tipBalance: 0,
            reportCount: 0
        });

        emit VideoUploaded(videoCount, msg.sender, title);
    }

    // Moderator approves a video
    function approveContent(uint videoId) 
        public 
        onlyModerator 
        videoExists(videoId) 
    {
        require(videos[videoId].status == VideoStatus.Pending, "Video is not pending");
        videos[videoId].status = VideoStatus.Approved;
        emit VideoApproved(videoId, msg.sender);
    }

    // Moderator rejects a video
    function rejectContent(uint videoId) 
        public 
        onlyModerator 
        videoExists(videoId) 
    {
        require(videos[videoId].status == VideoStatus.Pending, "Video is not pending");
        videos[videoId].status = VideoStatus.Rejected;
        emit VideoRejected(videoId, msg.sender);
    }

    // Anyone can report a video
    function reportVideo(uint videoId) 
        public 
        videoExists(videoId) 
    {
        require(videos[videoId].status == VideoStatus.Approved, "Can only report approved videos");
        videos[videoId].reportCount++;
        videoReporters[videoId].push(msg.sender);
        emit VideoReported(videoId, msg.sender);
    }

    // Moderator/Admin removes a video
    function removeVideo(uint videoId) 
        public 
        onlyModerator 
        videoExists(videoId) 
    {
        require(videos[videoId].status != VideoStatus.Removed, "Already removed");
        videos[videoId].status = VideoStatus.Removed;
        emit VideoRemoved(videoId);
    }

    // Tip a creator for a specific video
    function tipCreator(uint videoId) 
        public 
        payable 
        videoExists(videoId) 
    {
        require(videos[videoId].status == VideoStatus.Approved, "Can only tip approved videos");
        require(msg.value > 0, "Tip must be greater than 0");

        address creator = videos[videoId].creator;
        videos[videoId].tipBalance += msg.value;
        creators[creator].totalEarned += msg.value;

        emit TipSent(videoId, msg.sender, msg.value);
    }

    // Creator withdraws their tips
    function withdrawTips() 
        public 
        onlyRegisteredCreator 
    {
        uint amount = creators[msg.sender].totalEarned;
        require(amount > 0, "Nothing to withdraw");

        creators[msg.sender].totalEarned = 0;
        payable(msg.sender).transfer(amount);

        emit TipsWithdrawn(msg.sender, amount);
    }

    // Admin assigns roles
    function assignRole(address user, Role role) 
        public 
        onlyAdmin 
    {
        require(role != Role.Admin, "Cannot assign admin role");
        roles[user] = role;
        emit RoleAssigned(user, role);
    }

    // ==================== VIEW FUNCTIONS ====================

    function getVideoInfo(uint videoId) 
        public 
        view 
        videoExists(videoId) 
        returns (Video memory) 
    {
        return videos[videoId];
    }

    function getReportedVideos() 
        public 
        view 
        onlyModerator 
        returns (uint[] memory) 
    {
        uint[] memory reported = new uint[](videoCount);
        uint count = 0;
        for (uint i = 1; i <= videoCount; i++) {
            if (videos[i].reportCount > 0) {
                reported[count] = i;
                count++;
            }
        }
        // resize array to actual count
        uint[] memory result = new uint[](count);
        for (uint i = 0; i < count; i++) {
            result[i] = reported[i];
        }
        return result;
    }

    function getMyProfile() 
        public 
        view 
        returns (CreatorProfile memory) 
    {
        return creators[msg.sender];
    }
}