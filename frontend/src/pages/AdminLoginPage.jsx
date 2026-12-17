import { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

export function AdminLoginPage({ onLoginAdmin }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onLoginAdmin({ identifier: identifier.trim(), password });
      setIdentifier('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="auth-container">
        <div className="auth-card">
          <div style={{ marginBottom: '1.1rem' }}>
            <h1 className="page-title" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={20} />
              Administrator Sign In
            </h1>
            <p className="page-subtitle">
              Restricted area. Only authorized administrators can access event management and reports.
            </p>
          </div>

          {error && (
            <div className="badge badge-cancelled" style={{ display: 'block', padding: '0.55rem 0.75rem', borderRadius: '8px', marginBottom: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-identifier">Admin User ID or Email *</label>
              <input
                id="admin-identifier"
                className="input"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter Admin ID or Email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="admin-password">Password *</label>
              <input
                id="admin-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              <Lock size={15} />
              {submitting ? 'Verifying Admin...' : 'Sign In as Admin'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
