const { encryptAES, decryptAES, sha3Hash } = require('../encryption/crypto');
const VoteReceipt = require('../models/VoteReceipt');
const User = require('../models/User');
const Candidate = require('../models/Candidate');
const { ethers } = require('ethers');
const abi = require('../contract/votechainAbi');
const { getReadContract, getWriteContract, getProvider } = require('../services/contractService');
const { getDemoElectionActive, setDemoElectionActive } = require('../services/demoState');

const DEMO_MODE = String(process.env.DEMO_MODE || '').toLowerCase() === 'true';
const DEMO_CANDIDATES = [
  { name: 'Alex Carter', imageURI: '' },
  { name: 'Riya Sharma', imageURI: '' },
  { name: 'Dev Patel', imageURI: '' }
];
const DEMO_VOTER_KEYS = (process.env.DEMO_VOTER_KEYS || '')
  .split(',')
  .map((key) => key.trim())
  .filter(Boolean);
let demoCandidateSeedPromise = null;
let adminWriteQueue = Promise.resolve();

function toNumber(value) {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  if (value.toString) return Number(value.toString());
  return Number(value);
}

function formatCandidate(candidate) {
  const idValue = candidate?.id ?? candidate?.[0];
  const name = candidate?.name ?? candidate?.[1] ?? '';
  const voteCountValue = candidate?.voteCount ?? candidate?.[2];
  const imageURI = candidate?.imageURI ?? candidate?.[3] ?? '';
  return {
    id: toNumber(idValue),
    name,
    voteCount: toNumber(voteCountValue),
    imageURI
  };
}

function formatDbCandidate(candidate, voteCount = 0) {
  return {
    id: candidate._id.toString(),
    name: candidate.name,
    voteCount,
    imageURI: candidate.imageURI || ''
  };
}

async function ensureDemoCandidatesInDb() {
  const existing = await Candidate.find().sort({ createdAt: 1 });
  if (existing.length > 0) return existing;
  const created = await Candidate.insertMany(DEMO_CANDIDATES.map((c) => ({
    name: c.name,
    imageURI: c.imageURI || ''
  })));
  return created;
}

function normalizeEncryptedVote(rawValue) {
  if (!rawValue) return '';
  let data = rawValue;
  if (typeof data === 'string' && data.startsWith('0x')) {
    data = Buffer.from(data.slice(2), 'hex').toString('utf8');
  }
  return data;
}

async function getDemoResults() {
  const candidates = await ensureDemoCandidatesInDb();
  const idMap = new Map();
  candidates.forEach((c) => {
    const id = c._id.toString();
    idMap.set(id, id);
    if (c.onChainId !== undefined && c.onChainId !== null) {
      idMap.set(String(c.onChainId), id);
    }
  });

  const counts = new Map();
  candidates.forEach((c) => counts.set(c._id.toString(), 0));

  const keyHex = process.env.AES_MASTER_KEY;
  if (!keyHex || keyHex.length !== 64) {
    const formatted = candidates.map((c) => formatDbCandidate(c, 0));
    return { candidates: formatted, winner: null };
  }

  const receipts = await VoteReceipt.find();
  for (const receipt of receipts) {
    try {
      const data = normalizeEncryptedVote(receipt.encryptedVote || '');
      const [iv, ciphertext] = data.split(':');
      if (!iv || !ciphertext) continue;
      const plain = decryptAES(ciphertext, iv, keyHex);
      const parsed = JSON.parse(plain);
      const candidateId = parsed?.candidateId;
      if (!candidateId) continue;
      const key = idMap.get(String(candidateId));
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    } catch (err) {
      // ignore malformed receipts in demo
    }
  }

  const formatted = candidates.map((c) => formatDbCandidate(c, counts.get(c._id.toString()) || 0));
  let winner = null;
  formatted.forEach((c) => {
    const current = winner ? winner.voteCount : 0;
    if (!winner || c.voteCount > current) winner = c;
  });
  return { candidates: formatted, winner };
}

function demoProfile(walletAddress) {
  const seed = walletAddress.replace('0x', '').slice(0, 8) || 'demo';
  return {
    name: `Demo Voter ${seed}`,
    studentID: `DEMO-${seed}`,
    email: `demo-${seed}@local.test`
  };
}

async function ensureDemoUser(walletAddress) {
  const safeWallet = walletAddress.toLowerCase();
  const existing = await User.findOne({ walletAddress: safeWallet });
  if (existing) return existing;
  const profile = demoProfile(safeWallet);
  const user = new User({
    ...profile,
    walletAddress: safeWallet,
    password: null,
    role: 'voter'
  });
  await user.save();
  return user;
}

function getDemoVoterAddress() {
  if (DEMO_VOTER_KEYS.length) {
    try {
      return new ethers.Wallet(DEMO_VOTER_KEYS[0]).address.toLowerCase();
    } catch (err) {
      // ignore invalid key
    }
  }
  const adminWallet = (process.env.ADMIN_WALLET || '').toLowerCase();
  if (adminWallet) return adminWallet;
  return ethers.Wallet.createRandom().address.toLowerCase();
}

async function seedDemoCandidates(write, read) {
  if (demoCandidateSeedPromise) return demoCandidateSeedPromise;
  demoCandidateSeedPromise = (async () => {
    const count = read && typeof read.candidateCount === 'function'
      ? Number((await read.candidateCount()).toString())
      : 0;
    if (count > 0) return;
    const signer = write && write.signer;
    let nonce = signer && typeof signer.getTransactionCount === 'function'
      ? await signer.getTransactionCount('pending')
      : null;
    for (const c of DEMO_CANDIDATES) {
      const tx = await write.addCandidate(
        c.name,
        c.imageURI,
        nonce !== null ? { nonce: nonce++ } : {}
      );
      await tx.wait();
    }
  })();

  try {
    await demoCandidateSeedPromise;
  } finally {
    demoCandidateSeedPromise = null;
  }
}

function enqueueAdminWrite(task) {
  const run = () => Promise.resolve().then(task);
  const result = adminWriteQueue.then(run, run);
  adminWriteQueue = result.catch(() => {});
  return result;
}

exports.demoPrepare = async (req, res) => {
  try {
    if (!DEMO_MODE) return res.status(403).json({ message: 'Demo mode disabled' });
    await ensureDemoCandidatesInDb();
    if (!getDemoElectionActive()) {
      return res.json({ message: 'Demo election ended. Start election in Admin.', electionStarted: false });
    }
    if (!getDemoElectionActive()) {
      setDemoElectionActive(true);
    }
    return res.json({ message: 'Demo prepared', electionStarted: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Demo prepare failed' });
  }
};

exports.demoVote = async (req, res) => {
  try {
    if (!DEMO_MODE) return res.status(403).json({ message: 'Demo mode disabled' });
    const { candidateId, anonymous } = req.body;
    const candidateValue = candidateId !== undefined && candidateId !== null ? String(candidateId) : '';
    if (!candidateValue) return res.status(400).json({ message: 'candidateId required' });
    if (!getDemoElectionActive()) {
      return res.status(400).json({ message: 'Demo election ended. Start election in Admin.' });
    }

    await ensureDemoCandidatesInDb();
    const voterAddress = getDemoVoterAddress();

    const keyHex = process.env.AES_MASTER_KEY;
    if (!keyHex || keyHex.length !== 64) {
      return res.status(500).json({ message: 'AES key (64 hex chars) required' });
    }

    const payload = JSON.stringify({ candidateId: candidateValue, anonymous: !!anonymous, demo: true });
    const voteSalt = require('crypto').randomBytes(16).toString('hex');
    const { iv, ciphertext } = encryptAES(payload, keyHex);
    const voteHash = sha3Hash(`${payload}:${voteSalt}`);
    const encryptedVote = `${iv}:${ciphertext}`;

    await ensureDemoUser(voterAddress);
    const receipt = new VoteReceipt({
      walletAddress: voterAddress,
      encryptedVote,
      voteHash,
      txHash: 'DEMO',
      signature: 'DEMO'
    });
    await receipt.save();
    await User.updateOne({ walletAddress: voterAddress }, { $set: { hasVoted: true } });

    return res.json({ message: 'Demo vote submitted', txHash: 'DEMO', walletAddress: voterAddress });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Demo vote failed' });
  }
};

exports.encryptVote = async (req, res) => {
  try {
    const { voteChoice, keyHex, salt } = req.body;
    if (!voteChoice) return res.status(400).json({ message: 'voteChoice required' });

    const key = keyHex || process.env.AES_MASTER_KEY;
    if (!key || key.length !== 64) {
      return res.status(400).json({ message: 'AES key (64 hex chars) required' });
    }

    const voteSalt = salt || require('crypto').randomBytes(16).toString('hex');
    const { iv, ciphertext } = encryptAES(String(voteChoice), key);
    const voteHash = sha3Hash(`${voteChoice}:${voteSalt}`);

    return res.json({
      encryptedVote: `${iv}:${ciphertext}`,
      iv,
      ciphertext,
      voteHash,
      salt: voteSalt
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Encryption failed' });
  }
};

exports.decryptVotes = async (req, res) => {
  try {
    const { keyHex, encryptedVotes } = req.body;
    if (!Array.isArray(encryptedVotes)) return res.status(400).json({ message: 'encryptedVotes must be array' });
    if (!keyHex || keyHex.length !== 64) return res.status(400).json({ message: 'AES key (64 hex chars) required' });

    const results = encryptedVotes.map((v) => {
      let data = v.encryptedVote || '';
      if (typeof data === 'string' && data.startsWith('0x')) {
        data = Buffer.from(data.slice(2), 'hex').toString('utf8');
      }
      const [iv, ciphertext] = data.split(':');
      const plain = decryptAES(ciphertext, iv, keyHex);
      return { ...v, plainText: plain };
    });

    return res.json({ results });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Decryption failed' });
  }
};

exports.getCandidates = async (req, res) => {
  try {
    if (DEMO_MODE) {
      const demoCandidates = await ensureDemoCandidatesInDb();
      const formatted = demoCandidates.map((c) => formatDbCandidate(c, 0));
      return res.json({ source: 'demo-db', candidates: formatted });
    }
    const contract = getReadContract();
    if (contract) {
      const candidates = await contract.getAllCandidates();
      const formatted = candidates.map(formatCandidate);
      return res.json({ source: 'chain', candidates: formatted });
    }
    const candidates = await Candidate.find().sort({ createdAt: 1 });
    return res.json({ source: 'db', candidates });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to fetch candidates' });
  }
};

exports.getResults = async (req, res) => {
  try {
    if (DEMO_MODE) {
      const result = await getDemoResults();
      return res.json(result);
    }
    const contract = getReadContract();
    if (contract) {
      const candidates = await contract.getAllCandidates();
      const formatted = candidates.map(formatCandidate);
      let winner = null;
      formatted.forEach((c) => {
        const current = winner ? winner.voteCount : 0;
        if (!winner || c.voteCount > current) winner = c;
      });
      return res.json({ candidates: formatted, winner });
    }
    return res.json({ candidates: [], winner: null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to fetch results' });
  }
};

exports.saveReceipt = async (req, res) => {
  try {
    const { walletAddress, encryptedVote, voteHash, txHash, signature } = req.body;
    if (!walletAddress || !encryptedVote || !voteHash) {
      return res.status(400).json({ message: 'Missing fields' });
    }
    const receipt = new VoteReceipt({ walletAddress, encryptedVote, voteHash, txHash, signature });
    await receipt.save();
    await User.updateOne({ walletAddress }, { $set: { hasVoted: true } });
    return res.json({ message: 'Receipt saved', id: receipt._id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to save receipt' });
  }
};

exports.auditTrail = async (req, res) => {
  try {
    const items = await VoteReceipt.find().sort({ createdAt: -1 }).limit(50);
    return res.json({ items });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to fetch audit trail' });
  }
};
