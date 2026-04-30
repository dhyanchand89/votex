import { useEffect, useState } from 'react';
import { ethers } from 'ethers';

const TARGET_CHAIN_ID = import.meta.env.VITE_CHAIN_ID || '0xaa36a7';
const RPC_URL = import.meta.env.VITE_RPC_URL || '';
const CHAIN_NAME = import.meta.env.VITE_CHAIN_NAME || (TARGET_CHAIN_ID === '0x7a69' ? 'Hardhat Local' : 'Sepolia');
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
const DEMO_WALLET = import.meta.env.VITE_DEMO_WALLET || '';
const NATIVE_CURRENCY = { name: 'Ether', symbol: 'ETH', decimals: 18 };

export default function WalletConnectButton() {
  const [account, setAccount] = useState(localStorage.getItem('walletAddress') || '');
  const [networkOk, setNetworkOk] = useState(true);

  useEffect(() => {
    if (window.ethereum && account) {
      window.ethereum.request({ method: 'eth_chainId' }).then((chainId) => {
        setNetworkOk(chainId === TARGET_CHAIN_ID);
      });
    }
  }, [account]);

  const ensureNetwork = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: TARGET_CHAIN_ID }]
      });
      setNetworkOk(true);
    } catch (err) {
      if (err?.code === 4902 && RPC_URL) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: TARGET_CHAIN_ID,
              chainName: CHAIN_NAME,
              rpcUrls: [RPC_URL],
              nativeCurrency: NATIVE_CURRENCY
            }]
          });
          setNetworkOk(true);
        } catch (addErr) {
          console.error(addErr);
        }
      } else {
        console.error(err);
      }
    }
  };

  const connect = async () => {
    if (!window.ethereum) {
      if (DEMO_MODE && DEMO_WALLET) {
        setAccount(DEMO_WALLET);
        localStorage.setItem('walletAddress', DEMO_WALLET);
        setNetworkOk(true);
        return;
      }
      alert('MetaMask not found');
      return;
    }
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const accounts = await provider.send('eth_requestAccounts', []);
    const addr = accounts[0];
    setAccount(addr);
    localStorage.setItem('walletAddress', addr);

    const chainId = await provider.send('eth_chainId', []);
    if (chainId !== TARGET_CHAIN_ID) {
      setNetworkOk(false);
      await ensureNetwork();
    }
  };

  const display = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : (DEMO_MODE && !window.ethereum ? 'Use Demo Wallet' : 'Connect Wallet');
  return (
    <button className="btn secondary" onClick={connect}>
      {networkOk ? display : 'Switch to Sepolia'}
    </button>
  );
}
