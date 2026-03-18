import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BookOpen } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,marginBottom:6}}>
            <div style={{width:40,height:40,borderRadius:10,background:'var(--accent-light)',display:'flex',alignItems:'center',justifyContent:'center'}}>
              <BookOpen size={20} color="var(--accent)" />
            </div>
          </div>
          <div className="login-logo-name">LibraryMS</div>
          <div className="login-logo-sub">Library Management System</div>
        </div>

        <h2 style={{fontSize:18,fontWeight:600,marginBottom:6}}>Welcome back</h2>
        <p style={{fontSize:13,color:'var(--text-muted)',marginBottom:24}}>Sign in to your account to continue</p>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email address</label>
            <input className="form-input" type="email" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" value={password}
              onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          <button type="submit" className="btn btn-primary" style={{width:'100%',justifyContent:'center',padding:'11px',fontSize:14}} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div style={{marginTop:24,padding:'14px',background:'var(--surface-2)',borderRadius:'var(--radius)',fontSize:12.5,color:'var(--text-muted)'}}>
          <strong style={{color:'var(--text-secondary)'}}>Demo credentials</strong><br/>
          Admin: admin@library.com / admin123
        </div>
      </div>
    </div>
  );
};

export default Login;
