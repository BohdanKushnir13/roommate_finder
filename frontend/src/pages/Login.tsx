

import React, { useEffect, useState } from 'react';
import './Auth.css';
import BlueComet from '../components/BlueComet';
import { authService } from '../backend/authService';
import { supabase } from '../lib/supabaseClient';

interface LoginProps {
  onLogin: () => void;
  onLoginStart: () => void;
}

type AuthStep = 'credentials' | 'google-wait' | 'code';

const PENDING_EMAIL_VERIFICATION_KEY = 'pending_email_verification';
const PENDING_GOOGLE_VERIFICATION_KEY = 'pending_google_email_verification';

const CODE_RESEND_COOLDOWN_SECONDS = 45;

const getErrorMessage = (error: any) => {
  const message = String(error?.message || error || '').toLowerCase();

  if (
    message.includes('security purposes') ||
    message.includes('request this after') ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'Забагато спроб. Зачекай трохи перед повторним надсиланням коду.';
  }

  if (message.includes('invalid') || message.includes('token')) {
    return 'Невірний код підтвердження. Перевір код і спробуй ще раз.';
  }

  if (message.includes('expired')) {
    return 'Код підтвердження прострочений. Надішли новий код.';
  }

  if (message.includes('invalid login credentials')) {
    return 'Невірний email або пароль.';
  }

  if (message.includes('email not confirmed')) {
    return 'Підтвердь електронну пошту перед входом.';
  }

  return error?.message || 'Сталася помилка. Спробуй ще раз.';
};

const Login: React.FC<LoginProps> = ({ onLogin, onLoginStart }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [code, setCode] = useState('');
  const [authStep, setAuthStep] = useState<AuthStep>('credentials');

  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  const resetMessages = () => {
    setError('');
    setSuccess('');
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCooldown(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const sendCodeToEmail = async (
    targetEmail: string,
    options?: { isResend?: boolean }
  ) => {
    const normalizedEmail = targetEmail.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error('Вкажи email для надсилання коду.');
    }

    if (options?.isResend && resendCooldown > 0) {
      throw new Error(`Повторно надіслати код можна через ${resendCooldown} секунд.`);
    }

    localStorage.setItem(PENDING_EMAIL_VERIFICATION_KEY, 'true');

    await authService.sendEmailCode(normalizedEmail);

    setEmail(normalizedEmail);
    setCode('');
    setAuthStep('code');
    setResendCooldown(CODE_RESEND_COOLDOWN_SECONDS);
    setSuccess(
      'Ми надіслали код підтвердження на твою пошту. Введи його нижче, щоб завершити вхід.'
    );
  };

  useEffect(() => {
    const handleGoogleRedirect = async () => {
      const pendingGoogleVerification =
        localStorage.getItem(PENDING_GOOGLE_VERIFICATION_KEY) === 'true';

      if (!pendingGoogleVerification) return;

      setAuthStep('google-wait');
      setSuccess('Google підтверджено. Зараз надішлемо код на твою пошту.');
      setLoading(true);
      setGoogleLoading(true);

      try {
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        const googleEmail = data.session?.user?.email?.toLowerCase();

        if (!googleEmail) {
          throw new Error('Не вдалося отримати email після входу через Google.');
        }

        await authService.signOut();

        localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

        await sendCodeToEmail(googleEmail);
      } catch (err: any) {
        localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);
        localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);

        setAuthStep('credentials');
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setGoogleLoading(false);
      }
    };

    handleGoogleRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    resetMessages();

    if (!cleanEmail) {
      setError('Введи email.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Пароль має містити мінімум 6 символів.');
      return;
    }

    setLoading(true);

    try {
      localStorage.setItem(PENDING_EMAIL_VERIFICATION_KEY, 'true');

      if (isSignup) {
        await authService.signUp(cleanEmail, password);
        await authService.signOut();
        await sendCodeToEmail(cleanEmail);
      } else {
        await authService.signIn(cleanEmail, password);
        await authService.signOut();
        await sendCodeToEmail(cleanEmail);
      }
    } catch (err: any) {
      localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
      setError(getErrorMessage(err));
      setAuthStep('credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();

    resetMessages();

    if (!cleanEmail) {
      setError('Email не знайдено. Повернись назад і введи email ще раз.');
      return;
    }

    if (!code.trim()) {
      setError('Введи код підтвердження.');
      return;
    }

    setLoading(true);

    try {
      await authService.verifyEmailCode(cleanEmail, code.trim());

      localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
      localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

      setSuccess('Пошту підтверджено. Вхід виконано успішно.');
      setResendCooldown(0);
      onLoginStart();
      onLogin();
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    resetMessages();

    if (!cleanEmail) {
      setError('Email не знайдено. Повернись назад і введи email ще раз.');
      return;
    }

    if (resendCooldown > 0) {
      setError(`Повторно надіслати код можна через ${resendCooldown} секунд.`);
      return;
    }

    setResendLoading(true);

    try {
      await sendCodeToEmail(cleanEmail, { isResend: true });
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setResendLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    resetMessages();
    setGoogleLoading(true);
    setAuthStep('google-wait');

    try {
      localStorage.setItem(PENDING_GOOGLE_VERIFICATION_KEY, 'true');

      setSuccess(
        'Зараз відкриється Google. Підтвердь свій акаунт, а після повернення ми надішлемо код на пошту.'
      );

      await authService.signInWithGoogle();
    } catch (err: any) {
      localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

      setAuthStep('credentials');
      setError(getErrorMessage(err));
      setGoogleLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsSignup(prev => !prev);
    resetMessages();
    setPassword('');
    setCode('');
    setAuthStep('credentials');
    setResendCooldown(0);
  };

  const backToCredentials = async () => {
    localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
    localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

    try {
      await authService.signOut();
    } catch {
      // нічого не робимо, бо користувач може бути вже не в сесії
    }

    resetMessages();
    setCode('');
    setPassword('');
    setAuthStep('credentials');
    setLoading(false);
    setGoogleLoading(false);
    setResendLoading(false);
    setResendCooldown(0);
  };

  return (
    <>
      <div className="auth-bg-light" />
      <BlueComet />

      <div className="auth-card">
        <div className="ellipse-5-shield" />
        <div className="glow-dot purple" />
        <div className="glow-dot green" />

        <div className="main-shield-container">
          <img
            src="/img/shield.png"
            alt="Shield"
            className="main-shield-img"
          />
        </div>

        <h2 className="login-title">
          {authStep === 'google-wait'
            ? 'Confirm with Google'
            : authStep === 'code'
              ? 'Confirm your email'
              : isSignup
                ? 'Create your account'
                : 'Find your perfect roommate safely'}
        </h2>

        <p className="login-description">
          {authStep === 'google-wait'
            ? 'Please confirm your Google account. After that, we will send a verification code to your email.'
            : authStep === 'code'
              ? `Enter the verification code sent to ${cleanEmail}`
              : 'Join the verified community of students and professionals in Lviv'}
        </p>

        <div className="verified-badge">
          <span className="check-icon">🛡️</span>
          <span>100% VERIFIED PROFILES</span>
        </div>

        {error && <p className="auth-message auth-message-error">{error}</p>}
        {success && <p className="auth-message auth-message-success">{success}</p>}

        {authStep === 'credentials' && (
          <>
            <button
              type="button"
              className="google-auth-btn"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
            >
              {googleLoading ? 'Opening Google...' : 'Continue with Google'}
            </button>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              <input
                type="email"
                placeholder="Email Address"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="auth-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  required
                  minLength={6}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  className="auth-eye-btn"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(prev => !prev)}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>

              <button
                type="submit"
                className="cta-button"
                disabled={loading || googleLoading}
              >
                {loading ? 'Loading...' : isSignup ? 'Sign Up' : 'Enter'}
              </button>
            </form>

            <p className="auth-footer">
              <span>
                {isSignup ? 'Already have an account?' : "Don't have an account?"}
              </span>

              <button
                type="button"
                className="auth-switch-btn"
                onClick={toggleAuthMode}
                disabled={loading || googleLoading}
              >
                {isSignup ? 'Login' : 'Sign up'}
              </button>
            </p>
          </>
        )}

        {authStep === 'google-wait' && (
          <div className="login-form">
            <button
              type="button"
              className="cta-button"
              disabled
            >
              {loading || googleLoading ? 'Waiting for Google...' : 'Processing...'}
            </button>

            <p className="auth-footer">
              Після підтвердження Google повернись сюди — ми надішлемо код на пошту.
            </p>

            <p className="auth-footer">
              <button
                type="button"
                className="auth-switch-btn"
                onClick={backToCredentials}
              >
                ← Back to email login
              </button>
            </p>
          </div>
        )}

        {authStep === 'code' && (
          <>
            <form onSubmit={handleVerifyCode} className="login-form">
              <input
                type="text"
                placeholder="Verification code"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />

              <button
                type="submit"
                className="cta-button"
                disabled={loading || resendLoading}
              >
                {loading ? 'Checking...' : 'Verify code'}
              </button>
            </form>

            <p className="auth-footer">
              <button
                type="button"
                className="auth-switch-btn"
                onClick={handleResendCode}
                disabled={resendLoading || loading || resendCooldown > 0}
              >
                {resendLoading
                  ? 'Sending...'
                  : resendCooldown > 0
                    ? `Send code again in ${resendCooldown}s`
                    : 'Send code again'}
              </button>
            </p>

            <p className="auth-footer">
              <button
                type="button"
                className="auth-switch-btn"
                onClick={backToCredentials}
                disabled={loading || resendLoading}
              >
                ← Change email or password
              </button>
            </p>
          </>
        )}
      </div>
    </>
  );
};

export default Login;
