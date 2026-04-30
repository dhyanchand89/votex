import { useEffect, useState } from 'react';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { apiGet } from '../utils/api.js';
import jsPDF from 'jspdf';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Results() {
  const [candidates, setCandidates] = useState([]);
  const [winner, setWinner] = useState(null);

  useEffect(() => {
    apiGet('/vote/results').then((res) => {
      setCandidates(res.candidates || []);
      setWinner(res.winner || null);
    });
  }, []);

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.text('VoteChain X Results', 10, 10);
    candidates.forEach((c, idx) => {
      doc.text(`${c.name}: ${c.voteCount}`, 10, 20 + idx * 8);
    });
    if (winner) doc.text(`Winner: ${winner.name}`, 10, 30 + candidates.length * 8);
    doc.save('votechain-results.pdf');
  };

  const data = {
    labels: candidates.map((c) => c.name),
    datasets: [
      {
        data: candidates.map((c) => Number(c.voteCount?.toString ? c.voteCount.toString() : c.voteCount || 0)),
        backgroundColor: ['#3bf0ff', '#00ff9d', '#00c2ff', '#7c3aed']
      }
    ]
  };

  return (
    <div className="container section">
      <h2>Results</h2>
      {winner && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>Winner: {winner.name}</h3>
        </div>
      )}
      <div className="grid cols-3">
        <div className="card">
          <h3>Vote Distribution</h3>
          <Pie data={data} />
        </div>
        <div className="card">
          <h3>Transparency Log</h3>
          <ul style={{ color: '#94a3b8' }}>
            {candidates.map((c) => (
              <li key={c.id}>{c.name} - {c.voteCount?.toString ? c.voteCount.toString() : c.voteCount} votes</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Export</h3>
          <button className="btn" onClick={exportPdf}>Export PDF</button>
          <p style={{ color: '#94a3b8' }}>Download signed results for audit submission.</p>
        </div>
      </div>
    </div>
  );
}
