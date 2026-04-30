export default function Notification({ message, type = 'info' }) {
  if (!message) return null;
  const color = type === 'error' ? '#ff6b6b' : '#14f195';
  return (
    <div className="card" style={{ borderColor: color, marginBottom: 16 }}>
      <strong style={{ color }}>{message}</strong>
    </div>
  );
}
