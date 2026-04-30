import { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { apiPost } from '../utils/api.js';
import Notification from '../components/Notification.jsx';

export default function Login() {
  const [walletAddress, setWalletAddress] = useState(localStorage.getItem('walletAddress') || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');

  const login = async (e) => {
    e.preventDefault();
    const res = await apiPost('/auth/login', { walletAddress, password });
    if (res.token) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      setType('info');
      setMessage('Login successful');
    } else {
      setType('error');
      setMessage(res.message || 'Login failed');
    }
  };

  return (
    <div className="container section">
      <h2>Voter Login</h2>
      <Notification message={message} type={type} />
      <div className="grid cols-3">
        <form className="card" onSubmit={login}>
          <label>Wallet Address</label>
          <input className="input" value={walletAddress} onChange={(e) => setWalletAddress(e.target.value)} />
          <label>Password (if set)</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn" style={{ marginTop: 16 }} type="submit">Login</button>
        </form>
        <div className="card">
          <h3>QR-based Login</h3>
          <QRCodeCanvas value={walletAddress || 'wallet_not_set'} size={140} />
          <p style={{ color: '#94a3b8' }}>Scan this QR to auto-fill wallet address.</p>
        </div>
        <div className="card">
          <h3>Face Verification</h3>
          <div style={{ height: 160, border: '1px dashed #3bf0ff', borderRadius: 12, display: 'grid', placeItems: 'center' }}>
            Camera Placeholder
          </div>
          <p style={{ color: '#94a3b8' }}>Optional biometric verification for higher integrity.</p>
        </div>
      </div>
    </div>
  );
}
