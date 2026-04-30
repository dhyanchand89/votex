const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ethers } = require('ethers');

const DEMO_MODE = String(process.env.DEMO_MODE || '').toLowerCase() === 'true';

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
  let user = await User.findOne({ walletAddress: safeWallet });
  if (user) return user;

  const profile = demoProfile(safeWallet);
  const adminWallet = (process.env.ADMIN_WALLET || '').toLowerCase();
  const role = safeWallet === adminWallet ? 'admin' : 'voter';
  user = new User({
    ...profile,
    walletAddress: safeWallet,
    password: null,
    role
  });
  await user.save();
  return user;
}

exports.register = async (req, res) => {
  try {
    const { name, studentID, email, walletAddress, password } = req.body;
    if (!walletAddress) {
      return res.status(400).json({ message: 'walletAddress required' });
    }

    const safeWallet = walletAddress.toLowerCase();
    const existing = await User.findOne({ walletAddress: safeWallet });
    if (existing) return res.status(400).json({ message: 'Wallet already registered' });

    let finalName = name;
    let finalStudentID = studentID;
    let finalEmail = email;

    if (DEMO_MODE) {
      const profile = demoProfile(safeWallet);
      finalName = name || profile.name;
      finalStudentID = studentID || profile.studentID;
      finalEmail = email || profile.email;
      const dup = await User.findOne({ $or: [{ studentID: finalStudentID }, { email: finalEmail }] });
      if (dup) {
        finalStudentID = profile.studentID;
        finalEmail = profile.email;
      }
    } else if (!finalName || !finalStudentID || !finalEmail) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (!DEMO_MODE) {
      const dup = await User.findOne({ $or: [{ studentID: finalStudentID }, { email: finalEmail }] });
      if (dup) return res.status(400).json({ message: 'Duplicate studentID or email detected' });
    }

    const hashed = password ? await bcrypt.hash(password, 10) : null;
    const adminWallet = (process.env.ADMIN_WALLET || '').toLowerCase();
    const role = safeWallet === adminWallet ? 'admin' : 'voter';
    const user = new User({
      name: finalName,
      studentID: finalStudentID,
      email: finalEmail,
      walletAddress: safeWallet,
      password: hashed,
      role
    });
    await user.save();
    return res.json({ message: 'Registered', userId: user._id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    let { walletAddress, password } = req.body;
    const adminWallet = (process.env.ADMIN_WALLET || '').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Pass123';

    const isAdminPass = password && adminPassword && password === adminPassword;
    if (isAdminPass && adminWallet) {
      if (!walletAddress || walletAddress.toLowerCase() !== adminWallet) {
        walletAddress = adminWallet;
      }
    }

    if (!walletAddress) return res.status(400).json({ message: 'walletAddress required' });
    const safeWallet = walletAddress.toLowerCase();
    let user = await User.findOne({ walletAddress: safeWallet });
    if (!user) {
      if (DEMO_MODE) {
        if (safeWallet === adminWallet) {
          const hashed = await bcrypt.hash(adminPassword, 10);
          const seed = safeWallet.replace('0x', '').slice(0, 8) || 'admin';
          user = new User({
            name: 'Admin',
            studentID: `ADMIN-${seed}`,
            email: `admin-${seed}@local.test`,
            walletAddress: safeWallet,
            password: hashed,
            role: 'admin'
          });
          await user.save();
        } else {
          user = await ensureDemoUser(safeWallet);
        }
      } else {
        return res.status(404).json({ message: 'User not found' });
      }
    }

    if (user.password) {
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id, walletAddress: user.walletAddress, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '8h' });
    return res.json({ token, user: { name: user.name, walletAddress: user.walletAddress, hasVoted: user.hasVoted, role: user.role } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.verifyVoter = async (req, res) => {
  try {
    const { walletAddress, message, signature } = req.body;
    if (!walletAddress) return res.status(400).json({ verified: false, reason: 'walletAddress required' });
    const safeWallet = walletAddress.toLowerCase();
    let user = await User.findOne({ walletAddress: safeWallet });
    if (!user) {
      if (DEMO_MODE) {
        user = await ensureDemoUser(safeWallet);
      } else {
        return res.status(404).json({ verified: false });
      }
    }
    if (message && signature) {
      const recovered = ethers.utils.verifyMessage(message, signature);
      if (recovered.toLowerCase() !== safeWallet) {
        return res.status(401).json({ verified: false, reason: 'Signature invalid' });
      }
    }
    return res.json({ verified: true, hasVoted: user.hasVoted });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ verified: false });
  }
};
