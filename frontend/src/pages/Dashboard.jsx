import { useEffect, useState } from 'react';
import { ethers } from 'ethers';
import CandidateCard from '../components/CandidateCard.jsx';
import Notification from '../components/Notification.jsx';
import { apiGet, apiPost } from '../utils/api.js';
import { getContract, getProvider, EXPLORER_BASE } from '../utils/contract.js';

function generateKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function Dashboard() {
  const [candidates, setCandidates] = useState([]);
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const [txHash, setTxHash] = useState('');
  const [gasEstimate, setGasEstimate] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const demoWallet = import.meta.env.VITE_DEMO_WALLET || '';

  useEffect(() => {
    const init = async () => {
      try {
        if (demoMode) {
          const demoAddress = localStorage.getItem('walletAddress') || demoWallet;
          await apiPost('/vote/demo-prepare', demoAddress ? { walletAddress: demoAddress } : {});
        }
        const res = await apiGet('/vote/candidates');
        setCandidates(res.candidates || []);
      } catch (err) {
        console.error(err);
      }
    };
    init();
  }, []);

  const handleVote = async (candidate) => {
    try {
      const confirmed = window.confirm(`Confirm vote for ${candidate.name}?`);
      if (!confirmed) return;

      const hasMetaMask = typeof window !== 'undefined' && window.ethereum;
      if (!hasMetaMask) {
        if (demoMode) {
          const demoAddress = localStorage.getItem('walletAddress') || demoWallet;
          if (demoAddress) localStorage.setItem('walletAddress', demoAddress);
          const demoRes = await apiPost('/vote/demo-vote', { candidateId: candidate.id, anonymous });
          if (!demoRes.txHash) throw new Error(demoRes.message || 'Demo vote failed');
          setTxHash(demoRes.txHash);
          setGasEstimate('');
          setType('info');
          setMessage('Demo vote submitted (no MetaMask required)');
          return;
        }
        throw new Error('MetaMask not found');
      }

      const provider = getProvider();
      await provider.send('eth_requestAccounts', []);
      const signer = provider.getSigner();
      const wallet = await signer.getAddress();

      if (demoMode) {
        await apiPost('/vote/demo-prepare', { walletAddress: wallet });
      }

      const keyHex = localStorage.getItem('aesKey') || generateKey();
      localStorage.setItem('aesKey', keyHex);

      const encryptRes = await apiPost('/vote/encrypt-vote', {
        voteChoice: JSON.stringify({ candidateId: candidate.id, anonymous }),
        keyHex
      });

      if (!encryptRes.encryptedVote) throw new Error('Encryption failed');

      const signature = await signer.signMessage(encryptRes.voteHash);
      const verify = await apiPost('/auth/verify-voter', {
        walletAddress: wallet,
        message: encryptRes.voteHash,
        signature
      });
      if (!verify.verified) throw new Error('Voter verification failed');

      const contract = getContract(signer);
      const payload = ethers.utils.toUtf8Bytes(encryptRes.encryptedVote);

      const gas = await contract.estimateGas.vote(payload, encryptRes.voteHash);
      setGasEstimate(gas.toString());

      const tx = await contract.vote(payload, encryptRes.voteHash);
      setTxHash(tx.hash);
      await tx.wait();

      await apiPost('/vote/receipt', {
        walletAddress: wallet,
        encryptedVote: encryptRes.encryptedVote,
        voteHash: encryptRes.voteHash,
        txHash: tx.hash,
        signature
      });

      setType('info');
      setMessage('Vote submitted and secured on-chain');
    } catch (err) {
      console.error(err);
      setType('error');
      setMessage(err.message || 'Vote failed');
    }
  };

  return (
    <div className="container section">
      <h2>Voting Dashboard</h2>
      <Notification message={message} type={type} />
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <label className="status-pill">
          <input type="checkbox" checked={anonymous} onChange={() => setAnonymous(!anonymous)} />
          Anonymous Ballot Mode
        </label>
      </div>
      <div className="grid cols-3">
        {candidates.map((c) => (
          <CandidateCard key={c.id || c._id} candidate={c} onVote={handleVote} />
        ))}
      </div>
      {txHash && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3>Transaction Receipt</h3>
          <p>Tx Hash: {txHash}</p>
          <p>Explorer: <a href={`${EXPLORER_BASE}/tx/${txHash}`} target="_blank">View on Etherscan</a></p>
          {gasEstimate && <p>Estimated Gas: {gasEstimate}</p>}
        </div>
      )}
    </div>
  );
}
