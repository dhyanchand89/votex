import { motion } from 'framer-motion';
import CountdownTimer from '../components/CountdownTimer.jsx';

export default function Landing() {
  return (
    <div className="container">
      <section className="hero">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glow">
            VoteChain X
          </motion.h1>
          <p style={{ color: '#94a3b8', fontSize: 18 }}>
            Military-grade decentralized voting with AES-256 encryption, SHA-3 integrity, and ECDSA authentication.
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
            <a className="btn" href="/dashboard">Launch Voting</a>
            <a className="btn secondary" href="/register">Register as Voter</a>
          </div>
          <div style={{ marginTop: 20 }}>
            <CountdownTimer target={new Date(Date.now() + 4 * 3600 * 1000)} />
          </div>
        </div>
        <div className="card">
          <h3>Security Layers</h3>
          <ul style={{ color: '#94a3b8' }}>
            <li>AES-256 encryption for ballot confidentiality</li>
            <li>SHA-3 hashing for tamper detection</li>
            <li>ECDSA signatures for voter authenticity</li>
            <li>Blockchain immutability for audit trail</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="grid cols-3">
          {[
            { title: 'Transparent', text: 'Every vote is logged on Sepolia with immutable timestamps.' },
            { title: 'Private', text: 'Encrypted votes are stored on-chain without exposing choices.' },
            { title: 'Authenticated', text: 'Wallet-based signatures verify voter identity.' }
          ].map((item) => (
            <div className="card" key={item.title}>
              <h3>{item.title}</h3>
              <p style={{ color: '#94a3b8' }}>{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
