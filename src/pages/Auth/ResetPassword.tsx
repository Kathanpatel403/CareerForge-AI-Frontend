import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, CheckCircle, Clock } from 'lucide-react';
import { resetPassword } from '../../api/auth';
import './AuthStyle.css';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      const resp = await resetPassword({ token: token || '', new_password: password });
      if (resp.success) {
        setIsSuccess(true);
        setMessage('Your password has been reset successfully.');
      } else {
        setError(resp.message || 'Action failed.');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="auth-layout">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-logo" style={{ background: '#10b981', margin: '0 auto 1.5rem auto' }}>
            <CheckCircle size={28} color="white" />
          </div>
          <h1 className="auth-title" style={{ marginBottom: '1rem' }}>Password Reset</h1>
          <p className="auth-subtitle" style={{ marginBottom: '2rem' }}>{message}</p>
          <Link to="/login" className="auth-button" style={{ display: 'inline-block', textDecoration: 'none' }}>
            Return to Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Sparkles size={24} color="white" />
          </div>
          <h1 className="auth-title">Choose a new password</h1>
          <p className="auth-subtitle">Ensure your new password is at least 6 characters.</p>
        </div>

        <div className="cold-start-note">
          <Clock size={16} />
          <span>
            <b>Quick Tip:</b> Initial request may take a few seconds as our service wakes up
          </span>
        </div>

        {error && <div className="form-error">{error}</div>}

        {!token && (
          <div className="form-error">Invalid or missing reset token. Please check your link.</div>
        )}

        {token && (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <label htmlFor="password">New Password</label>
              <input
                id="password"
                type="password"
                className="auth-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <div className="input-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                className="auth-input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button type="submit" className="auth-button" disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
