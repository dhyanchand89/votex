import { useEffect, useState } from 'react';
import { apiPost } from '../utils/api.js';
import { getProvider } from '../utils/contract.js';

export default function Status() {
  const [wallet, setWallet] = useState(localStorage.getItem('walletAddress') || '');
  const [hasVoted, setHasVoted] = useState(false);
  const [blockHash, setBlockHash] = useState('');

  useEffect(() => {
    if (!wallet) return;
    apiPost('/auth/verify-voter', { walletAddress: wallet }).then((res) => {
      setHasVoted(!!res.hasVoted);
    });
    const provider = getProvider();
    provider.getBlock('latest').then((b) => setBlockHash(b.hash));
  }, [wallet]);

  return (
    <div className="container section">
      <h2>Live Blockchain Status</h2>
      <div className="grid cols-3">
        <div className="card">
          <h3>Wallet Address</h3>
          <p style={{ color: '#94a3b8' }}>{wallet || 'Not connected'}</p>
        </div>
        <div className="card">
          <h3>Vote Status</h3>
          <p style={{ color: '#94a3b8' }}>{hasVoted ? 'Voted' : 'Not Voted'}</p>
        </div>
        <div className="card">
          <h3>Latest Block Hash</h3>
          <p style={{ color: '#94a3b8', wordBreak: 'break-all' }}>{blockHash}</p>
        </div>
      </div>
    </div>
  );
}
