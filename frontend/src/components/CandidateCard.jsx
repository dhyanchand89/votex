export default function CandidateCard({ candidate, onVote }) {
  const idValue = candidate.id?.toString ? candidate.id.toString() : candidate.id;
  return (
    <div className="card">
      <div className="tag">Candidate #{idValue}</div>
      <h3 style={{ marginTop: 12 }}>{candidate.name}</h3>
      {candidate.imageURI && (
        <img src={candidate.imageURI} alt={candidate.name} style={{ width: '100%', borderRadius: 12, marginTop: 10 }} />
      )}
      <p style={{ color: '#94a3b8' }}>Vote securely with AES-256 encryption and ECDSA verification.</p>
      <button className="btn" onClick={() => onVote({ ...candidate, id: idValue })}>Vote</button>
    </div>
  );
}
