// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title VoteChain X - Secure Election Contract
 * @notice Stores encrypted votes (off-chain encrypted) with hashes and prevents duplicate voting.
 * @dev Owner (admin) can register voters, add candidates, start/end election, and read encrypted votes for decryption off-chain.
 */
contract VoteChain is Ownable, ReentrancyGuard {
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount; // incremented when votes are cast (keeps tally without revealing choice content)
        string imageURI; // optional
    }

    struct EncryptedVote {
        bytes encryptedVote; // AES-256 ciphertext stored as bytes
        bytes32 voteHash; // keccak256 hash of plaintext vote + salt (for integrity checks)
        address voterAddress; // ECDSA signer address (from wallet)
        uint256 timestamp;
    }

    bool public electionStarted;
    bool public electionEnded;

    uint256 public candidateCount;

    mapping(uint256 => Candidate) public candidates;
    mapping(address => bool) public registeredVoters;
    mapping(address => bool) public hasVoted;

    EncryptedVote[] private encryptedVotes;

    // Events
    event VoterRegistered(address indexed voter);
    event CandidateAdded(uint256 indexed candidateId, string name);
    event ElectionStarted(uint256 timestamp);
    event ElectionEnded(uint256 timestamp);
    event VoteCast(address indexed voter, bytes32 voteHash, uint256 timestamp);
    event ResultRecorded(uint256 indexed candidateId, uint256 count);

    modifier electionActive() {
        require(electionStarted && !electionEnded, "Election is not active");
        _;
    }

    modifier hasNotVoted(address _voter) {
        require(!hasVoted[_voter], "Voter has already voted");
        _;
    }

    /**
     * @notice Register a voter (admin only).
     * @param _voter Address of the voter to register.
     */
    function registerVoter(address _voter) external onlyOwner {
        require(_voter != address(0), "Invalid address");
        require(!registeredVoters[_voter], "Already registered");
        registeredVoters[_voter] = true;
        emit VoterRegistered(_voter);
    }

    /**
     * @notice Add a candidate (admin only).
     * @param _name Candidate name.
     * @param _imageURI Optional image URI.
     */
    function addCandidate(string memory _name, string memory _imageURI) external onlyOwner {
        require(bytes(_name).length > 0, "Name required");
        candidateCount++;
        candidates[candidateCount] = Candidate({
            id: candidateCount,
            name: _name,
            voteCount: 0,
            imageURI: _imageURI
        });
        emit CandidateAdded(candidateCount, _name);
    }

    /**
     * @notice Start the election (admin only).
     */
    function startElection() external onlyOwner {
        require(!electionStarted, "Election already started");
        electionStarted = true;
        electionEnded = false;
        emit ElectionStarted(block.timestamp);
    }

    /**
     * @notice End the election (admin only).
     */
    function endElection() external onlyOwner {
        require(electionStarted, "Election not started");
        require(!electionEnded, "Election already ended");
        electionEnded = true;
        emit ElectionEnded(block.timestamp);
    }

    /**
     * @notice Cast an encrypted vote. Voter must be registered and not have voted before.
     * @param _encryptedVote AES-256 encrypted vote bytes (off-chain encryption)
     * @param _voteHash keccak256 hash of plaintext vote (for integrity)
     */
    function vote(bytes calldata _encryptedVote, bytes32 _voteHash)
        external
        nonReentrant
        electionActive
        hasNotVoted(msg.sender)
    {
        require(registeredVoters[msg.sender], "Not a registered voter");
        require(_encryptedVote.length > 0, "Encrypted vote required");

        // Mark voter as voted to prevent duplicates
        hasVoted[msg.sender] = true;

        // Store encrypted vote and hash for later decryption/audit by admin
        encryptedVotes.push(EncryptedVote({
            encryptedVote: _encryptedVote,
            voteHash: _voteHash,
            voterAddress: msg.sender,
            timestamp: block.timestamp
        }));

        emit VoteCast(msg.sender, _voteHash, block.timestamp);
    }

    /**
     * @notice Record final tally after election ends (admin only).
     * @dev Admin decrypts off-chain and writes aggregated counts on-chain without exposing individual votes.
     * @param _candidateId Candidate id to update.
     * @param _count Final count for candidate.
     */
    function recordResult(uint256 _candidateId, uint256 _count) external onlyOwner {
        require(electionEnded, "Election must be ended to record results");
        require(_candidateId > 0 && _candidateId <= candidateCount, "Invalid candidate");
        candidates[_candidateId].voteCount = _count;
        emit ResultRecorded(_candidateId, _count);
    }

    /**
     * @notice Get candidate details.
     * @param _id Candidate id.
     */
    function getCandidate(uint256 _id) external view returns (Candidate memory) {
        require(_id > 0 && _id <= candidateCount, "Invalid candidate id");
        return candidates[_id];
    }

    /**
     * @notice Get all candidates.
     */
    function getAllCandidates() external view returns (Candidate[] memory) {
        Candidate[] memory list = new Candidate[](candidateCount);
        for (uint256 i = 1; i <= candidateCount; i++) {
            list[i - 1] = candidates[i];
        }
        return list;
    }

    /**
     * @notice Retrieve encrypted votes. Only owner (admin) can call this to decrypt off-chain.
     */
    function getEncryptedVotes() external view onlyOwner returns (EncryptedVote[] memory) {
        return encryptedVotes;
    }

    /**
     * @notice Get winner by voteCount. Only callable after election end.
     */
    function getWinner() external view returns (Candidate memory winner) {
        require(electionEnded, "Election must be ended to get winner");
        uint256 highest = 0;
        uint256 winnerId = 0;
        for (uint256 i = 1; i <= candidateCount; i++) {
            if (candidates[i].voteCount > highest) {
                highest = candidates[i].voteCount;
                winnerId = i;
            }
        }
        require(winnerId != 0, "No winner");
        return candidates[winnerId];
    }

    /**
     * @notice Utility: get number of encrypted votes stored
     */
    function getEncryptedVoteCount() external view returns (uint256) {
        return encryptedVotes.length;
    }

    // Fallbacks
    receive() external payable {}
    fallback() external payable {}
}
