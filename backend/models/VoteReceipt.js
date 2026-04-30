const mongoose = require('mongoose');

const VoteReceiptSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true },
  encryptedVote: { type: String, required: true },
  voteHash: { type: String, required: true },
  txHash: { type: String },
  signature: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('VoteReceipt', VoteReceiptSchema);
