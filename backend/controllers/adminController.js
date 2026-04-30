const Candidate = require('../models/Candidate');
const User = require('../models/User');
const { ethers } = require('ethers');
const { getWriteContract, getReadContract } = require('../services/contractService');
const { setDemoElectionActive } = require('../services/demoState');

const DEMO_MODE = String(process.env.DEMO_MODE || '').toLowerCase() === 'true';

function toNumber(value) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  if (value.toString) return Number(value.toString());
  return Number(value);
}

exports.addCandidate = async (req, res) => {
  try {
    const { name, imageURI } = req.body;
    if (!name) return res.status(400).json({ message: 'name required' });
    if (DEMO_MODE) {
      const candidate = new Candidate({ name, imageURI: imageURI || '' });
      await candidate.save();
      return res.json({ message: 'Candidate added', id: candidate._id });
    }

    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });

    const tx = await contract.addCandidate(name, imageURI || '');
    await tx.wait();

    const read = getReadContract();
    let onChainId = null;
    if (read) {
      const count = await read.candidateCount();
      onChainId = count.toNumber();
    }

    const candidate = new Candidate({ name, imageURI: imageURI || '', onChainId });
    await candidate.save();

    return res.json({ message: 'Candidate added', txHash: tx.hash, onChainId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to add candidate' });
  }
};

exports.removeCandidate = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ message: 'id required' });
    if (!DEMO_MODE) {
      return res.status(400).json({ message: 'Candidate removal is available only in demo mode' });
    }
    const removed = await Candidate.findByIdAndDelete(id);
    if (!removed) return res.status(404).json({ message: 'Candidate not found' });
    return res.json({ message: 'Candidate removed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to remove candidate' });
  }
};

exports.startElection = async (req, res) => {
  try {
    if (DEMO_MODE) {
      setDemoElectionActive(true);
      return res.json({ message: 'Demo mode: election started' });
    }
    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });
    const tx = await contract.startElection();
    await tx.wait();
    return res.json({ message: 'Election started', txHash: tx.hash });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to start election' });
  }
};

exports.endElection = async (req, res) => {
  try {
    if (DEMO_MODE) {
      setDemoElectionActive(false);
      return res.json({ message: 'Demo mode: election ended' });
    }
    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });
    const tx = await contract.endElection();
    await tx.wait();
    return res.json({ message: 'Election ended', txHash: tx.hash });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to end election' });
  }
};

exports.recordResult = async (req, res) => {
  try {
    if (DEMO_MODE) {
      return res.json({ message: 'Demo mode: record results not required' });
    }
    const { candidateId, count } = req.body;
    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });
    const tx = await contract.recordResult(candidateId, count);
    await tx.wait();
    return res.json({ message: 'Result recorded', txHash: tx.hash });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to record result' });
  }
};

exports.getEncryptedVotes = async (req, res) => {
  try {
    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });
    const votes = await contract.getEncryptedVotes();
    const formatted = votes.map((v) => {
      const encryptedVote = v.encryptedVote ?? v[0];
      const voteHash = v.voteHash ?? v[1] ?? '';
      const voterAddress = v.voterAddress ?? v[2] ?? '';
      const timestamp = v.timestamp ?? v[3];
      let encryptedHex = encryptedVote;
      try {
        encryptedHex = ethers.utils.hexlify(encryptedVote);
      } catch (err) {
        // keep original if hexlify fails
      }
      return {
        encryptedVote: encryptedHex,
        voteHash,
        voterAddress,
        timestamp: toNumber(timestamp)
      };
    });
    return res.json({ votes: formatted });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to fetch encrypted votes' });
  }
};

exports.registerVoterOnChain = async (req, res) => {
  try {
    const { walletAddress } = req.body;
    if (!walletAddress) return res.status(400).json({ message: 'walletAddress required' });
    if (!ethers.utils.isAddress(walletAddress)) {
      return res.status(400).json({ message: 'walletAddress must be a valid address' });
    }
    const contract = getWriteContract();
    if (!contract) return res.status(500).json({ message: 'Contract not configured' });
    const tx = await contract.registerVoter(walletAddress);
    await tx.wait();
    return res.json({ message: 'Voter registered on-chain', txHash: tx.hash });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to register voter on-chain' });
  }
};

exports.listVoters = async (req, res) => {
  try {
    const voters = await User.find().sort({ createdAt: -1 });
    return res.json({ voters });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to list voters' });
  }
};
