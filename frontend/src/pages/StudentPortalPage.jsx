import { useState, useEffect } from 'react';
import {
  UserPlus,
  LogIn,
  KeyRound,
  XCircle,
  CalendarCheck,
  History,
  LogOut,
  IdCard,
} from 'lucide-react';
import { api } from '../api/client';

export function StudentPortalPage({
  activeStudent,
  history,
  historyLoading,
  onRegisterStudent,
  onLoginStudent,
  onLogout,
  onCancelRegistration,
  onBrowseEvents,
  onNotifySuccess,
  onNotifyError,
}) {
  const [authView, setAuthView] = useState('register'); // 'register' | 'login' | 'forgot'

  // Register state
  const [firstName, setFirstName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot / Reset Password state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetCodePreview, setResetCodePreview] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState('request'); // 'request' | 'confirm'

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (!activeStudent) {
      setAuthView('register');
      setFormError('');
    }
  }, [activeStudent]);

  const switchView = (view) => {
    setFormError('');
    setAuthView(view);
    if (view === 'forgot') {
      setResetStep('request');
      setResetCode('');
      setResetCodePreview('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await onRegisterStudent({
        firstName: firstName.trim(),
        department: department.trim(),
        email: email.trim(),
        password,
        confirmPassword,
      });
      if (user) {
        setFirstName('');
        setDepartment('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const user = await onLoginStudent({
        identifier: identifier.trim(),
        password: loginPassword,
      });
      if (user) {
        setIdentifier('');
        setLoginPassword('');
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.forgotPassword({ identifier: resetIdentifier.trim() });
      setResetCodePreview(res.resetCodePreview || '');
      setResetStep('confirm');
      onNotifySuccess(res.message);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setFormError('');

    if (newPassword.length < 6) {
      setFormError('New Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFormError('New Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.resetPassword({
        identifier: resetIdentifier.trim(),
        resetCode: resetCode.trim(),
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      onNotifySuccess(res.message);
      setIdentifier(res.email || resetIdentifier.trim());
      switchView('login');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (registrationId) => {
    setCancellingId(registrationId);
    try {
      await onCancelRegistration(registrationId);
    } catch (err) {
      onNotifyError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  // Unauthenticated view: Register page shown FIRST with Sign In & Forgot Password options
  if (!activeStudent) {
    return (
      <section>
        <div className="auth-container">
          <div className="auth-card">
            {authView === 'register' && (
              <>
                <div style={{ marginBottom: '1.1rem' }}>
                  <h1 className="page-title" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <UserPlus size={20} />
                    Student Registration
                  </h1>
                  <p className="page-subtitle">
                    Create your student account to receive a unique User ID and register for campus events.
                  </p>
                </div>

                {formError && (
                  <div className="badge badge-cancelled" style={{ display: 'block', padding: '0.55rem 0.75rem', borderRadius: '8px', marginBottom: '0.9rem' }}>
                    {formError}
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit}>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-first-name">First Name *</label>
                      <input
                        id="reg-first-name"
                        className="input"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="e.g., Ananya"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-department">Department *</label>
                      <input
                        id="reg-department"
                        className="input"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g., CSE"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-email">Email *</label>
                    <input
                      id="reg-email"
                      type="email"
                      className="input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ananya@college.edu"
                      required
                    />
                  </div>

                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-password">Password *</label>
                      <input
                        id="reg-password"
                        type="password"
                        className="input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        minLength={6}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-confirm-password">Confirm Password *</label>
                      <input
                        id="reg-confirm-password"
                        type="password"
                        className="input"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        minLength={6}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                    {submitting ? 'Creating Account...' : 'Register'}
                  </button>
                </form>

                <div className="auth-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => switchView('login')}
                  >
                    <LogIn size={14} />
                    Sign In
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView('forgot')}
                  >
                    Forgot Password?
                  </button>
                </div>
              </>
            )}

            {authView === 'login' && (
              <>
                <div style={{ marginBottom: '1.1rem' }}>
                  <h1 className="page-title" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <LogIn size={20} />
                    Student Sign In
                  </h1>
                  <p className="page-subtitle">
                    Sign in using your unique User ID (e.g., <code>STU-0001</code>) or Email and password.
                  </p>
                </div>

                {formError && (
                  <div className="badge badge-cancelled" style={{ display: 'block', padding: '0.55rem 0.75rem', borderRadius: '8px', marginBottom: '0.9rem' }}>
                    {formError}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="login-identifier">User ID or Email *</label>
                    <input
                      id="login-identifier"
                      className="input"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Enter Student ID or Email"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="login-password">Password *</label>
                    <input
                      id="login-password"
                      type="password"
                      className="input"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>

                <div className="auth-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => switchView('register')}
                  >
                    <UserPlus size={14} />
                    Create Account
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView('forgot')}
                  >
                    Forgot Password?
                  </button>
                </div>
              </>
            )}

            {authView === 'forgot' && (
              <>
                <div style={{ marginBottom: '1.1rem' }}>
                  <h1 className="page-title" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <KeyRound size={20} />
                    Forgot Password
                  </h1>
                  <p className="page-subtitle">
                    {resetStep === 'request'
                      ? 'Enter your User ID or Email to generate a password reset code.'
                      : 'Enter the reset code and choose a new password.'}
                  </p>
                </div>

                {formError && (
                  <div className="badge badge-cancelled" style={{ display: 'block', padding: '0.55rem 0.75rem', borderRadius: '8px', marginBottom: '0.9rem' }}>
                    {formError}
                  </div>
                )}

                {resetStep === 'request' ? (
                  <form onSubmit={handleRequestReset}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reset-identifier">User ID or Email *</label>
                      <input
                        id="reset-identifier"
                        className="input"
                        value={resetIdentifier}
                        onChange={(e) => setResetIdentifier(e.target.value)}
                        placeholder="STU-0001 or ananya@college.edu"
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                      {submitting ? 'Sending Code...' : 'Get Reset Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword}>
                    {resetCodePreview && (
                      <div className="info-box">
                        Local Demo Reset Code: <strong>{resetCodePreview}</strong> (valid for 15 minutes)
                      </div>
                    )}
                    <div className="form-group">
                      <label className="form-label" htmlFor="reset-code">Reset Code *</label>
                      <input
                        id="reset-code"
                        className="input"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder="Enter 6-character code"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reset-new-password">New Password *</label>
                      <input
                        id="reset-new-password"
                        type="password"
                        className="input"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reset-confirm-password">Confirm New Password *</label>
                      <input
                        id="reset-confirm-password"
                        type="password"
                        className="input"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                      {submitting ? 'Updating Password...' : 'Reset Password'}
                    </button>
                  </form>
                )}

                <div className="auth-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => switchView('login')}
                  >
                    <LogIn size={14} />
                    Back to Sign In
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchView('register')}
                  >
                    Register New Account
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Authenticated Student Dashboard: Profile + Registered Events History
  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Portal</h1>
          <p className="page-subtitle">
            Welcome, <strong>{activeStudent.firstName}</strong>. View your unique User ID and manage your registered events.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={onBrowseEvents}>
            <CalendarCheck size={16} />
            Browse Events
          </button>
          <button type="button" className="btn btn-secondary" onClick={onLogout}>
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </div>

      <div className="banner" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flexWrap: 'wrap' }}>
          <IdCard size={20} />
          <span>
            <strong>Unique User ID:</strong> {activeStudent.userId} &nbsp;|&nbsp;{' '}
            <strong>First Name:</strong> {activeStudent.firstName} &nbsp;|&nbsp;{' '}
            <strong>Department:</strong> {activeStudent.department} &nbsp;|&nbsp;{' '}
            <strong>Email:</strong> {activeStudent.email}
          </span>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <History size={18} />
            My Registered Events ({history.length})
          </h2>
        </div>

        {historyLoading ? (
          <div className="empty-state">Loading registration history...</div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            You have not registered for any events yet. Click "Browse Events" to register!
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reg ID</th>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((reg) => (
                  <tr key={reg.registrationId}>
                    <td>#{reg.registrationId}</td>
                    <td>
                      <strong>{reg.event?.title || `Event #${reg.eventId}`}</strong>
                      {reg.event?.venue && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                          {reg.event.venue}
                        </div>
                      )}
                    </td>
                    <td>{reg.event?.date || '-'}</td>
                    <td>{reg.event?.category || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          reg.status === 'ACTIVE' ? 'badge-active' : 'badge-cancelled'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td>
                      {reg.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={cancellingId === reg.registrationId}
                          onClick={() => handleCancel(reg.registrationId)}
                        >
                          <XCircle size={14} />
                          {cancellingId === reg.registrationId ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
                          Cancelled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
