import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { appService } from '../backend/appService';
import './ResetPassword.css';

interface ResetPasswordProps {
  onDone: () => void;
}

const ResetPassword: React.FC<ResetPasswordProps> = ({ onDone }) => {
  const [form, setForm] = useState({
    password: '',
    confirm: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);

  const handleSubmit = async () => {
    if (!form.password || !form.confirm) {
      setMessage({
        text: 'Заповни обидва поля.',
        ok: false,
      });
      return;
    }

    if (form.password.length < 6) {
      setMessage({
        text: 'Пароль має містити мінімум 6 символів.',
        ok: false,
      });
      return;
    }

    if (form.password !== form.confirm) {
      setMessage({
        text: 'Паролі не збігаються.',
        ok: false,
      });
      return;
    }

    try {
      setLoading(true);
      setMessage(null);

      await appService.completePasswordReset(form.password);

      setMessage({
        text: 'Пароль успішно оновлено. Тепер можеш увійти з новим паролем.',
        ok: true,
      });

      setForm({
        password: '',
        confirm: '',
      });

      setTimeout(() => {
        onDone();
      }, 1400);
    } catch (error: any) {
      setMessage({
        text:
          error?.message ||
          'Не вдалося оновити пароль. Спробуй перейти за посиланням з листа ще раз.',
        ok: false,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-page">
      <div className="reset-card">
        <div className="reset-icon">
          <KeyRound size={42} />
        </div>

        <span className="reset-kicker">
          SECURE PASSWORD RECOVERY
        </span>

        <h1>Set a new password</h1>

        <p className="reset-subtitle">
          Create a strong new password for your RoomMate account.
          After saving, you will be redirected to the login screen.
        </p>

        <div className="reset-security-note">
          <ShieldCheck size={18} />

          <span>
            This page is available only after opening the secure recovery link
            from your email.
          </span>
        </div>

        <div className="reset-form">
          <div className="reset-input-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="New password"
              value={form.password}
              onChange={event =>
                setForm({
                  ...form,
                  password: event.target.value,
                })
              }
              className="reset-input"
            />

            <button
              type="button"
              className="reset-eye-btn"
              onClick={() => setShowPassword(prev => !prev)}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          <div className="reset-input-wrap">
            <input
              type={showConfirm ? 'text' : 'password'}
              placeholder="Confirm new password"
              value={form.confirm}
              onChange={event =>
                setForm({
                  ...form,
                  confirm: event.target.value,
                })
              }
              className="reset-input"
            />

            <button
              type="button"
              className="reset-eye-btn"
              onClick={() => setShowConfirm(prev => !prev)}
            >
              {showConfirm ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {message && (
            <div className={`reset-message ${message.ok ? 'ok' : 'err'}`}>
              {message.ok && <CheckCircle2 size={18} />}
              <span>{message.text}</span>
            </div>
          )}

          <button
            type="button"
            className="reset-submit-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Updating password...' : 'Update Password'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;