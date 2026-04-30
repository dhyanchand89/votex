import { Link } from 'react-router-dom';
import WalletConnectButton from './WalletConnectButton.jsx';

export default function Navbar() {
  return (
    <div className="navbar">
      <div className="container navbar-inner">
        <div>
          <div className="glow" style={{ fontFamily: 'Orbitron, sans-serif', fontWeight: 700 }}>VoteChain X</div>
          <div style={{ color: '#94a3b8', fontSize: 12 }}>Securing Democracy Through Blockchain</div>
        </div>
        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/register">Register</Link>
          <Link to="/login">Login</Link>
          <Link to="/dashboard">Vote</Link>
          <Link to="/status">Live Status</Link>
          <Link to="/results">Results</Link>
          <Link to="/cyber">Attack Sim</Link>
          <Link to="/admin">Admin</Link>
        </div>
        <WalletConnectButton />
      </div>
    </div>
  );
}
