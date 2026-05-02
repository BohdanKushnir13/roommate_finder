// src/components/SecurityView.tsx
import React, { useState } from 'react';
import './SecurityView.css';
import { appService } from '../backend/appService';

interface SecurityViewProps {
  onBack: () => void;
}

type SecuritySection = null | 'password' | 'login' | 'delete';

const SecurityView: React.FC<SecurityViewProps> = ({ onBack }) => {
  const [section, setSection] = useState<SecuritySection>(null);

  const [pwForm, setPwForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [loginForm, setLoginForm] = useState({
    newEmail: '',
    password: '',
  });

  const [loginMsg, setLoginMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteMsg, setDeleteMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const toggle = (targetSection: SecuritySection) => {
    setSection(prev => (prev === targetSection ? null : targetSection));
  };

  const handleChangePassword = async () => {
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) {
      setPwMsg({ text: 'Fill in all fields.', ok: false });
      return;
    }

    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ text: 'New passwords do not match.', ok: false });
      return;
    }

    if (pwForm.next.length < 6) {
      setPwMsg({ text: 'Password must be at least 6 characters.', ok: false });
      return;
    }

    setPwMsg({ text: 'Updating...', ok: true });

    try {
      await appService.updatePassword(pwForm.current, pwForm.next);

      setPwMsg({ text: 'Password changed successfully!', ok: true });
      setPwForm({ current: '', next: '', confirm: '' });
    } catch (error: any) {
      setPwMsg({
        text: error.message || 'Failed to update password',
        ok: false,
      });
    }
  };

  const handleChangeLogin = async () => {
    if (!loginForm.newEmail || !loginForm.password) {
      setLoginMsg({ text: 'Fill in all fields.', ok: false });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(loginForm.newEmail)) {
      setLoginMsg({ text: 'Enter a valid email address.', ok: false });
      return;
    }

    setLoginMsg({ text: 'Updating...', ok: true });

    try {
      await appService.updateEmail(loginForm.password, loginForm.newEmail);

      setLoginMsg({
        text: 'Email update initiated. Please check your inbox to confirm.',
        ok: true,
      });

      setLoginForm({ newEmail: '', password: '' });
    } catch (error: any) {
      setLoginMsg({
        text: error.message || 'Failed to update email',
        ok: false,
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      setDeleteMsg({ text: 'Type DELETE to confirm.', ok: false });
      return;
    }

    setDeleteMsg({
      text: 'Deleting your account and all related data...',
      ok: true,
    });

    try {
      await appService.deleteAccount();
      setDeleteConfirm('');
    } catch (error: any) {
      setDeleteMsg({
        text: error.message || 'Failed to delete account',
        ok: false,
      });
    }
  };

  return (
    <div className="sec-page">
      <section className="sec-hero">
        <button type="button" className="sec-back-btn" onClick={onBack}>
          ← Back
        </button>

        <div className="sec-hero-content">
          <span className="sec-kicker">Account Protection</span>
          <h1>Security &amp; Delete Account</h1>
          <p>
            Manage your password, login email and account deletion settings in a
            safe place.
          </p>
        </div>

        <div className="sec-status-card">
          <span className="sec-status-dot" />
          <div>
            <strong>Protected</strong>
            <small>Security settings active</small>
          </div>
        </div>
      </section>

      <section className="sec-grid">
        <article className={`sec-action-card ${section === 'password' ? 'open' : ''}`}>
          <button
            type="button"
            className="sec-action-head"
            onClick={() => toggle('password')}
          >
            <div className="sec-action-left">
              <span className="sec-icon violet">🔑</span>
              <div>
                <h3>Change Password</h3>
                <p>Update your password to keep your account secure.</p>
              </div>
            </div>

            <span className="sec-arrow">{section === 'password' ? '↑' : '↓'}</span>
          </button>

          {section === 'password' && (
            <div className="sec-form">
              <input
                type="password"
                placeholder="Current password"
                value={pwForm.current}
                onChange={e => setPwForm({ ...pwForm, current: e.target.value })}
                className="sv-input"
              />

              <input
                type="password"
                placeholder="New password"
                value={pwForm.next}
                onChange={e => setPwForm({ ...pwForm, next: e.target.value })}
                className="sv-input"
              />

              <input
                type="password"
                placeholder="Confirm new password"
                value={pwForm.confirm}
                onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                className="sv-input"
              />

              {pwMsg && (
                <p className={`sv-pw-msg ${pwMsg.ok ? 'ok' : 'err'}`}>
                  {pwMsg.text}
                </p>
              )}

              <button type="button" className="sv-pw-btn" onClick={handleChangePassword}>
                Save Password
              </button>
            </div>
          )}
        </article>

        <article className={`sec-action-card ${section === 'login' ? 'open' : ''}`}>
          <button
            type="button"
            className="sec-action-head"
            onClick={() => toggle('login')}
          >
            <div className="sec-action-left">
              <span className="sec-icon blue">✉️</span>
              <div>
                <h3>Change Login Email</h3>
                <p>Use a new email address for signing in.</p>
              </div>
            </div>

            <span className="sec-arrow">{section === 'login' ? '↑' : '↓'}</span>
          </button>

          {section === 'login' && (
            <div className="sec-form">
              <input
                type="email"
                placeholder="New email address"
                value={loginForm.newEmail}
                onChange={e => setLoginForm({ ...loginForm, newEmail: e.target.value })}
                className="sv-input"
              />

              <input
                type="password"
                placeholder="Confirm with your password"
                value={loginForm.password}
                onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                className="sv-input"
              />

              {loginMsg && (
                <p className={`sv-pw-msg ${loginMsg.ok ? 'ok' : 'err'}`}>
                  {loginMsg.text}
                </p>
              )}

              <button type="button" className="sv-pw-btn" onClick={handleChangeLogin}>
                Update Email
              </button>
            </div>
          )}
        </article>

        <article className={`sec-action-card sec-danger-card ${section === 'delete' ? 'open' : ''}`}>
          <button
            type="button"
            className="sec-action-head"
            onClick={() => toggle('delete')}
          >
            <div className="sec-action-left">
              <span className="sec-icon danger">🗑️</span>
              <div>
                <h3>Delete Account</h3>
                <p>Permanently remove your profile, matches and chats.</p>
              </div>
            </div>

            <span className="sec-arrow danger">{section === 'delete' ? '↑' : '↓'}</span>
          </button>

          {section === 'delete' && (
            <div className="sec-form sec-danger-form">
              <p className="sec-danger-warning">
                ⚠️ This action is <strong>irreversible</strong>. All your data,
                matches and chats will be permanently deleted.
              </p>

              <input
                type="text"
                placeholder='Type "DELETE" to confirm'
                value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                className="sv-input"
              />

              {deleteMsg && (
                <p className={`sv-pw-msg ${deleteMsg.ok ? 'ok' : 'err'}`}>
                  {deleteMsg.text}
                </p>
              )}

              <button
                type="button"
                className="sv-pw-btn sec-delete-btn"
                onClick={handleDeleteAccount}
              >
                Delete My Account
              </button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
};

export default SecurityView;