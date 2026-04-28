import React, { useState } from 'react';
import BlueComet from '../components/BlueComet';
import { authService } from '../backend/authService';

interface LoginProps {
  onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isSignup) {
        await authService.signUp(email, password);

        setSuccess(
          'Акаунт створено. Тепер спробуй увійти або підтвердь пошту, якщо Supabase цього вимагає.'
        );
        setIsSignup(false);
      } else {
        await authService.signIn(email, password);
        onLogin();
      }
    } catch (err: any) {
      setError(err.message || 'Сталася помилка. Спробуй ще раз.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSuccess('');
    setGoogleLoading(true);

    try {
      await authService.signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Не вдалося увійти через Google.');
      setGoogleLoading(false);
    }
  };

  return (
    <>
      <BlueComet />

      <div className="auth-card">
        <div className="ellipse-5-shield"></div>
        <div className="glow-dot purple"></div>
        <div className="glow-dot green"></div>

        <div className="main-shield-container">
          <img src="/img/shield.png" alt="Shield" className="main-shield-img" />
        </div>

        <h2 className="login-title">
          {isSignup ? 'Create your account' : 'Find your perfect roommate safely'}
        </h2>

        <p className="login-description">
          Join the verified community of students and professionals in Lviv
        </p>

        <div className="verified-badge">
          <span className="check-icon">🛡️</span> 100% VERIFIED PROFILES
        </div>

        {error && (
          <p style={{ color: '#ef4444', fontSize: '0.8rem', marginBottom: '10px' }}>
            {error}
          </p>
        )}

        {success && (
          <p style={{ color: '#22c55e', fontSize: '0.8rem', marginBottom: '10px' }}>
            {success}
          </p>
        )}

        <button
          type="button"
          className="google-auth-btn"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
        >
          {googleLoading ? 'Connecting...' : 'Continue with Google'}
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <input
            type="email"
            placeholder="Email Address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit" className="cta-button" disabled={loading || googleLoading}>
            {loading ? 'Loading...' : isSignup ? 'Sign Up' : 'Enter'}
          </button>
        </form>

        <p className="auth-footer">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}

          <span
            style={{ cursor: 'pointer', marginLeft: '5px' }}
            onClick={() => {
              setIsSignup(!isSignup);
              setError('');
              setSuccess('');
            }}
          >
            {isSignup ? 'Login' : 'Sign up'}
          </span>
        </p>
      </div>
    </>
  );
};

export default Login;