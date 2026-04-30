module.exports = [
  'function registerVoter(address _voter)',
  'function addCandidate(string _name, string _imageURI)',
  'function startElection()',
  'function endElection()',
  'function vote(bytes _encryptedVote, bytes32 _voteHash)',
  'function recordResult(uint256 _candidateId, uint256 _count)',
  'function getCandidate(uint256 _id) view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI))',
  'function getAllCandidates() view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI)[])',
  'function getWinner() view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI))',
  'function getEncryptedVotes() view returns (tuple(bytes encryptedVote, bytes32 voteHash, address voterAddress, uint256 timestamp)[])',
  'function electionStarted() view returns (bool)',
  'function electionEnded() view returns (bool)',
  'function candidateCount() view returns (uint256)',
  'function hasVoted(address) view returns (bool)',
  'function registeredVoters(address) view returns (bool)'
];
