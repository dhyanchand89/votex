require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const authRoutes = require('./routes/auth');
const voteRoutes = require('./routes/vote');
const adminRoutes = require('./routes/admin');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/votechain_x';

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vote', voteRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => res.send('VoteChain X Backend running'));

async function ensureAdminUser() {
  const adminWallet = (process.env.ADMIN_WALLET || '').toLowerCase();
  if (!adminWallet) return;

  const adminPassword = process.env.ADMIN_PASSWORD || 'Pass123';
  const hashed = await bcrypt.hash(adminPassword, 10);
  const seed = adminWallet.replace('0x', '').slice(0, 8) || 'admin';

  const existing = await User.findOne({ walletAddress: adminWallet });
  if (!existing) {
    const user = new User({
      name: 'Admin',
      studentID: `ADMIN-${seed}`,
      email: `admin-${seed}@local.test`,
      walletAddress: adminWallet,
      password: hashed,
      role: 'admin'
    });
    await user.save();
    return;
  }

  existing.role = 'admin';
  existing.password = hashed;
  if (!existing.name) existing.name = 'Admin';
  if (!existing.studentID) existing.studentID = `ADMIN-${seed}`;
  if (!existing.email) existing.email = `admin-${seed}@local.test`;
  await existing.save();
}

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('Connected to MongoDB');
    await ensureAdminUser();
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection error', err);
  });
