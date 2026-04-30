import { useState } from 'react';
import { apiPost } from '../utils/api.js';
import Notification from '../components/Notification.jsx';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    studentID: '',
    email: '',
    walletAddress: localStorage.getItem('walletAddress') || '',
    password: ''
  });
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const res = await apiPost('/auth/register', form);
    if (res.message === 'Registered') {
      setType('info');
      setMessage('Registration successful. Please login.');
    } else {
      setType('error');
      setMessage(res.message || 'Registration failed');
    }
  };

  return (
    <div className="container section">
      <h2>Voter Registration</h2>
      <Notification message={message} type={type} />
      <form className="card" onSubmit={submit} style={{ maxWidth: 600 }}>
        <label>Name</label>
        <input className="input" name="name" value={form.name} onChange={update} required={!demoMode} />
        <label>Student ID</label>
        <input className="input" name="studentID" value={form.studentID} onChange={update} required={!demoMode} />
        <label>Email</label>
        <input className="input" name="email" value={form.email} onChange={update} required={!demoMode} />
        <label>Wallet Address</label>
        <input className="input" name="walletAddress" value={form.walletAddress} onChange={update} required />
        <label>Password (optional)</label>
        <input className="input" name="password" type="password" value={form.password} onChange={update} />
        <button className="btn" style={{ marginTop: 16 }} type="submit">Register</button>
      </form>
    </div>
  );
}
