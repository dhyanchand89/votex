const { ethers } = require('ethers');
const abi = require('../contract/votechainAbi');

function getProvider() {
  const url = process.env.RPC_URL;
  if (!url) return null;
  return new ethers.providers.JsonRpcProvider(url);
}

function getReadContract() {
  const address = process.env.CONTRACT_ADDRESS;
  const provider = getProvider();
  if (!address || !provider) return null;
  return new ethers.Contract(address, abi, provider);
}

function getWriteContract() {
  const address = process.env.CONTRACT_ADDRESS;
  const provider = getProvider();
  const key = process.env.ADMIN_PRIVATE_KEY;
  if (!address || !provider || !key) return null;
  const wallet = new ethers.Wallet(key, provider);
  return new ethers.Contract(address, abi, wallet);
}

module.exports = { getProvider, getReadContract, getWriteContract };
