import { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { ethers } from 'ethers';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { apiGet, apiPost } from '../utils/api.js';
import Notification from '../components/Notification.jsx';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function Admin() {
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const [candidateName, setCandidateName] = useState('');
  const [candidateImage, setCandidateImage] = useState('');
  const [results, setResults] = useState([]);
  const [counts, setCounts] = useState({});
  const [encVotes, setEncVotes] = useState([]);
  const [keyHex, setKeyHex] = useState('');
  const [decrypted, setDecrypted] = useState([]);
  const [voterWallet, setVoterWallet] = useState('');
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const adminWallet = import.meta.env.VITE_ADMIN_WALLET || '';
  const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD || 'Pass123';
  const [autoLoginDone, setAutoLoginDone] = useState(false);
  const [adminReady, setAdminReady] = useState(false);

  const refreshResults = async () => {
    const res = await apiGet('/vote/results');
    setResults(res.candidates || []);
  };

  useEffect(() => {
    refreshResults();
    if (demoMode && !autoLoginDone) {
      ensureAdminToken();
      setAutoLoginDone(true);
    }
  }, []);

  const ensureAdminToken = async () => {
    try {
      const token = localStorage.getItem('token');
      let user = null;
      try {
        user = JSON.parse(localStorage.getItem('user') || 'null');
      } catch {
        user = null;
      }

      if (!token || !user || user.role !== 'admin') {
        const res = await apiPost('/auth/login', { walletAddress: adminWallet, password: adminPassword });
        if (res.token) {
          localStorage.setItem('token', res.token);
          if (res.user) localStorage.setItem('user', JSON.stringify(res.user));
          setType('info');
          setMessage('Demo admin ready');
          setAdminReady(true);
          return true;
        }
        setType('error');
        setMessage(res.message || 'Demo admin login failed');
        setAdminReady(false);
        return false;
      }

      setAdminReady(true);
      return true;
    } catch (err) {
      console.error(err);
      setType('error');
      setMessage('Demo admin login failed');
      setAdminReady(false);
      return false;
    }
  };

  const resetDemoSession = async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('walletAddress');
    localStorage.removeItem('aesKey');
    setAdminReady(false);
    setType('info');
    setMessage('Demo session cleared');
    await ensureAdminToken();
  };

  const loginAdmin = async (e) => {
    e.preventDefault();
    const walletAddress = localStorage.getItem('walletAddress') || (demoMode ? adminWallet : '');
    const password = e.target.password.value;
    const res = await apiPost('/auth/login', { walletAddress, password });
    if (res.token) {
      localStorage.setItem('token', res.token);
      setType('info');
      setMessage('Admin logged in');
    } else {
      setType('error');
      setMessage(res.message || 'Admin login failed');
    }
  };

  const addCandidate = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiPost('/admin/candidates', { name: candidateName, imageURI: candidateImage }, true);
    if (res.message) setMessage(res.message);
    setCandidateName('');
    setCandidateImage('');
    refreshResults();
  };

  const removeCandidate = async (candidateId) => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiPost('/admin/candidates/remove', { id: candidateId }, true);
    setMessage(res.message || 'Candidate removed');
    refreshResults();
  };

  const registerVoter = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiPost('/admin/voters/register', { walletAddress: voterWallet }, true);
    setMessage(res.message || 'Voter registered');
    setVoterWallet('');
  };

  const startElection = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiPost('/admin/election/start', {}, true);
    setMessage(res.message || 'Election started');
  };

  const endElection = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiPost('/admin/election/end', {}, true);
    setMessage(res.message || 'Election ended');
  };

  const recordResults = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    for (const c of results) {
      const idValue = c.id?.toString ? c.id.toString() : c.id;
      const count = Number(counts[idValue]) || 0;
      await apiPost('/admin/results/record', { candidateId: Number(idValue), count }, true);
    }
    setMessage('Results recorded on-chain');
    refreshResults();
  };

  const fetchEncryptedVotes = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const res = await apiGet('/admin/encrypted-votes', true);
    setEncVotes(res.votes || []);
  };

  const decryptVotes = async () => {
    if (demoMode && !adminReady) {
      const ok = await ensureAdminToken();
      if (!ok) return;
    }
    const payload = encVotes.map((v) => ({ encryptedVote: ethersBytesToString(v.encryptedVote) }));
    const res = await apiPost('/vote/decrypt-votes', { keyHex, encryptedVotes: payload }, true);
    setDecrypted(res.results || []);
  };

  const chartData = {
    labels: results.map((c) => c.name),
    datasets: [
      {
        label: 'Votes',
        data: results.map((c) => Number(c.voteCount?.toString ? c.voteCount.toString() : c.voteCount || 0)),
        backgroundColor: 'rgba(59, 240, 255, 0.5)'
      }
    ]
  };

  return (
    <div className="container section">
      <h2>Admin Dashboard</h2>
      <Notification message={message} type={type} />

      <div className="grid cols-3">
        {!demoMode ? (
          <form className="card" onSubmit={loginAdmin}>
            <h3>Admin Login</h3>
            <label>Password</label>
            <input className="input" name="password" type="password" required />
            <button className="btn" style={{ marginTop: 12 }} type="submit">Login</button>
          </form>
        ) : (
          <div className="card">
            <h3>Demo Admin</h3>
            <p style={{ color: '#94a3b8' }}>Admin auto-login enabled for demo.</p>
            <button className="btn secondary" style={{ marginTop: 12 }} onClick={resetDemoSession}>Reset Demo Session</button>
          </div>
        )}

        <div className="card">
          <h3>Add Candidate</h3>
          <input className="input" placeholder="Name" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} />
          <input className="input" placeholder="Image URL" value={candidateImage} onChange={(e) => setCandidateImage(e.target.value)} style={{ marginTop: 8 }} />
          <button className="btn" style={{ marginTop: 12 }} onClick={addCandidate}>Add Candidate</button>
        </div>

        <div className="card">
          <h3>Register Voter On-Chain</h3>
          <input className="input" placeholder="Voter wallet" value={voterWallet} onChange={(e) => setVoterWallet(e.target.value)} />
          <button className="btn" style={{ marginTop: 12 }} onClick={registerVoter}>Register Voter</button>
        </div>

        <div className="card">
          <h3>Election Controls</h3>
          <button className="btn" onClick={startElection}>Start Election</button>
          <button className="btn secondary" style={{ marginTop: 10 }} onClick={endElection}>End Election</button>
        </div>
      </div>

      <div className="section">
        <div className="card">
          <h3>Results Recorder (post-decryption)</h3>
          {results.map((c) => {
            const idValue = c.id?.toString ? c.id.toString() : c.id;
            return (
            <div key={c.id} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'center' }}>
              <span style={{ width: 140 }}>{c.name}</span>
              <input className="input" style={{ maxWidth: 120 }} placeholder="Count" value={counts[idValue] || ''} onChange={(e) => setCounts({ ...counts, [idValue]: e.target.value })} />
              {demoMode && (
                <button className="btn secondary" onClick={() => removeCandidate(idValue)}>Remove</button>
              )}
            </div>
          );
          })}
          <button className="btn" onClick={recordResults}>Record Results On-Chain</button>
        </div>
      </div>

      <div className="section">
        <div className="grid cols-3">
          <div className="card">
            <h3>Encrypted Votes</h3>
            <button className="btn" onClick={fetchEncryptedVotes}>Fetch Encrypted Votes</button>
            <p style={{ color: '#94a3b8' }}>Total: {encVotes.length}</p>
          </div>
          <div className="card">
            <h3>Decrypt Votes</h3>
            <input className="input" placeholder="AES Key (64 hex)" value={keyHex} onChange={(e) => setKeyHex(e.target.value)} />
            <button className="btn" style={{ marginTop: 12 }} onClick={decryptVotes}>Decrypt</button>
          </div>
          <div className="card">
            <h3>Analytics</h3>
            <Bar data={chartData} />
          </div>
        </div>
        {decrypted.length > 0 && (
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Decrypted Votes (Admin Only)</h3>
            <ul style={{ color: '#94a3b8' }}>
              {decrypted.map((d, idx) => (
                <li key={idx}>{d.plainText}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function ethersBytesToString(bytesValue) {
  try {
    if (typeof bytesValue === 'string' && bytesValue.startsWith('0x')) {
      const arr = ethers.utils.arrayify(bytesValue);
      return new TextDecoder().decode(arr);
    }
    return new TextDecoder().decode(bytesValue);
  } catch (err) {
    return '';
  }
}
