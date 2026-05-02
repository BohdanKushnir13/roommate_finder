// src/components/SecurityView.tsx
import React, { useState } from 'react';
import './SecurityView.css';
import { appService } from '../backend/appService';

interface SecurityViewProps {
  onBack: () => void;
}

const SecurityView: React.FC<SecurityViewProps> = ({ onBack }) => {
  const [section, setSection] = useState<null | 'password' | 'login' | 'delete'>(null);

  // Change password
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // Change login (email)
  const [loginForm, setLoginForm] = useState({ newEmail: '', password: '' });
  const [loginMsg, setLoginMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // Delete account
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteMsg, setDeleteMsg] = useState<{ text: string; ok: boolean } | null>(null);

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
      setPwMsg({ text: error.message || 'Failed to update password', ok: false });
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

      setLoginMsg({ text: 'Email update initiated. Please check your inbox (both old and new) to confirm.', ok: true });
      setLoginForm({ newEmail: '', password: '' });
    } catch (error: any) {
      setLoginMsg({ text: error.message || 'Failed to update email', ok: false });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      setDeleteMsg({ text: 'Type DELETE to confirm.', ok: false });
      return;
    }

    setDeleteMsg({ text: 'Deleting your account and all related data...', ok: true });

    try {
      await appService.deleteAccount();

      setDeleteConfirm('');

    } catch (error: any) {
      setDeleteMsg({ text: error.message || 'Failed to delete account', ok: false });
    }
  };

  const toggle = (s: typeof section) => setSection(prev => prev === s ? null : s);

  return (
    <div className="sec-wrap">
      <div className="glass-card sec-card">
        <div className="sec-header">
          <button className="sec-back-btn" onClick={onBack}>← Back</button>
          <h2 className="sec-title">Security &amp; Delete Account</h2>
        </div>

        <div className="settings-list">

          {/* Change Password */}
          <div className="settings-item" onClick={() => toggle('password')}>
            <span>Change Password</span>
            <span className="arrow">{section === 'password' ? '↑' : '↓'}</span>
          </div>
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
              {pwMsg && <p className={`sv-pw-msg ${pwMsg.ok ? 'ok' : 'err'}`}>{pwMsg.text}</p>}
              <button className="sv-pw-btn" onClick={handleChangePassword}>Save Password</button>
            </div>
          )}

          {/* Change Login */}
          <div className="settings-item" onClick={() => toggle('login')}>
            <span>Change Login (Email)</span>
            <span className="arrow">{section === 'login' ? '↑' : '↓'}</span>
          </div>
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
              {loginMsg && <p className={`sv-pw-msg ${loginMsg.ok ? 'ok' : 'err'}`}>{loginMsg.text}</p>}
              <button className="sv-pw-btn" onClick={handleChangeLogin}>Update Email</button>
            </div>
          )}

          {/* Delete Account */}
          <div className="settings-item sec-danger-item" onClick={() => toggle('delete')}>
            <span>Delete Account</span>
            <span className="arrow">{section === 'delete' ? '↑' : '↓'}</span>
          </div>
          {section === 'delete' && (
            <div className="sec-form sec-danger-form">
              <p className="sec-danger-warning">
                ⚠️ This action is <strong>irreversible</strong>. All your data, matches, and chats will be permanently deleted.
              </p>
              <input
                type="text"
                placeholder='Type "DELETE" to confirm'
                value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                className="sv-input"
              />
              {deleteMsg && <p className={`sv-pw-msg ${deleteMsg.ok ? 'ok' : 'err'}`}>{deleteMsg.text}</p>}
              <button className="sv-pw-btn sec-delete-btn" onClick={handleDeleteAccount}>
                Delete My Account
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default SecurityView;