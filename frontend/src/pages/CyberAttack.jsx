export default function CyberAttack() {
  const simulations = [
    { title: 'Duplicate Vote Attempt', status: 'Blocked', detail: 'hasNotVoted modifier rejects repeat votes.' },
    { title: 'Vote Tampering', status: 'Blocked', detail: 'SHA-3 hash mismatch reveals tampered ballot.' },
    { title: 'Unauthorized Voter', status: 'Blocked', detail: 'registerVoter + wallet signature verification required.' },
    { title: 'Replay Attack', status: 'Blocked', detail: 'Timestamped encrypted vote prevents replays.' }
  ];

  return (
    <div className="container section">
      <h2>Cyber Attack Simulation</h2>
      <div className="grid cols-3">
        {simulations.map((s) => (
          <div className="card" key={s.title}>
            <h3>{s.title}</h3>
            <div className="status-pill">{s.status}</div>
            <p style={{ color: '#94a3b8' }}>{s.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
