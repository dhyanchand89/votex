import { useEffect, useState } from 'react';

export default function CountdownTimer({ target }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Math.max(0, new Date(target).getTime() - Date.now());
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(interval);
  }, [target]);

  return (
    <div className="status-pill">
      <span>Countdown:</span>
      <strong>{timeLeft || '0h 0m 0s'}</strong>
    </div>
  );
}
