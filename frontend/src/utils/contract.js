import { ethers } from 'ethers';

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';
export const EXPLORER_BASE = import.meta.env.VITE_EXPLORER_BASE || 'https://sepolia.etherscan.io';

export const votechainAbi = [
  'function registerVoter(address _voter)',
  'function addCandidate(string _name, string _imageURI)',
  'function startElection()',
  'function endElection()',
  'function vote(bytes _encryptedVote, bytes32 _voteHash)',
  'function recordResult(uint256 _candidateId, uint256 _count)',
  'function getCandidate(uint256 _id) view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI))',
  'function getAllCandidates() view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI)[])',
  'function getWinner() view returns (tuple(uint256 id, string name, uint256 voteCount, string imageURI))',
  'function getEncryptedVotes() view returns (tuple(bytes encryptedVote, bytes32 voteHash, address voterAddress, uint256 timestamp)[])'
];

export function getProvider() {
  if (window.ethereum) {
    return new ethers.providers.Web3Provider(window.ethereum);
  }
  const rpc = import.meta.env.VITE_RPC_URL;
  return new ethers.providers.JsonRpcProvider(rpc);
}

export function getContract(signerOrProvider) {
  if (!CONTRACT_ADDRESS) throw new Error('Contract address not configured');
  return new ethers.Contract(CONTRACT_ADDRESS, votechainAbi, signerOrProvider);
}
