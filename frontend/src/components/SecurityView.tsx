// src/components/SecurityView.tsx
import React, { useState } from 'react';
import './SecurityView.css';
import { appService } from '../backend/appService';
import { useTranslation } from 'react-i18next';

interface SecurityViewProps {
  onBack: () => void;
}

type SecuritySection = null | 'password' | 'login' | 'delete';

const SecurityView: React.FC<SecurityViewProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const [section, setSection] = useState<SecuritySection>(null);

  const [pwForm, setPwForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false, loginPw: false });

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
      setPwMsg({ text: t('security.errFillAll'), ok: false });
      return;
    }

    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ text: t('security.errPasswordMatch'), ok: false });
      return;
    }

    if (pwForm.next.length < 6) {
      setPwMsg({ text: t('security.errPasswordShort'), ok: false });
      return;
    }

    setPwMsg({ text: t('security.msgUpdating'), ok: true });

    try {
      await appService.updatePassword(pwForm.current, pwForm.next);
      setPwMsg({ text: t('security.msgPasswordOk'), ok: true });
      setPwForm({ current: '', next: '', confirm: '' });
    } catch (error: any) {
      setPwMsg({ text: error.message || t('security.errFillAll'), ok: false });
    }
  };

  const handleChangeLogin = async () => {
    if (!loginForm.newEmail || !loginForm.password) {
      setLoginMsg({ text: t('security.errFillAll'), ok: false });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(loginForm.newEmail)) {
      setLoginMsg({ text: t('security.errInvalidEmail'), ok: false });
      return;
    }

    setLoginMsg({ text: t('security.msgUpdating'), ok: true });

    try {
      await appService.updateEmail(loginForm.password, loginForm.newEmail);
      setLoginMsg({ text: t('security.msgEmailOk'), ok: true });
      setLoginForm({ newEmail: '', password: '' });
    } catch (error: any) {
      setLoginMsg({ text: error.message || t('security.errFillAll'), ok: false });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE' && deleteConfirm !== 'ВИДАЛИТИ') {
      setDeleteMsg({ text: t('security.errTypeDelete'), ok: false });
      return;
    }

    setDeleteMsg({ text: t('security.msgDeleting'), ok: true });

    try {
      await appService.deleteAccount();
      setDeleteConfirm('');
    } catch (error: any) {
      setDeleteMsg({ text: error.message || t('security.errFillAll'), ok: false });
    }
  };

  return (
    <div className="sec-page">
      <section className="sec-hero">
        <button type="button" className="sec-back-btn" onClick={onBack}>
          {t('security.back')}
        </button>

        <div className="sec-hero-content">
          <span className="sec-kicker">{t('security.kicker')}</span>
          <h1>{t('security.title')}</h1>
          <p>{t('security.subtitle')}</p>
        </div>

        <div className="sec-status-card">
          <span className="sec-status-dot" />
          <div>
            <strong>{t('security.protected')}</strong>
            <small>{t('security.protectedSub')}</small>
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
                <h3>{t('security.changePassword')}</h3>
                <p>{t('security.changePasswordSub')}</p>
              </div>
            </div>
            <span className="sec-arrow">{section === 'password' ? '↑' : '↓'}</span>
          </button>

          {section === 'password' && (
            <div className="sec-form">
              <div className="sv-input-wrap">
                <input
                  type={showPw.current ? 'text' : 'password'}
                  placeholder={t('security.currentPassword')}
                  value={pwForm.current}
                  onChange={e => setPwForm({ ...pwForm, current: e.target.value })}
                  className="sv-input"
                />
                <button type="button" className="sv-eye-btn" onClick={() => setShowPw(p => ({ ...p, current: !p.current }))} tabIndex={-1}>
                  {showPw.current ? '🙈' : '👁'}
                </button>
              </div>
              <div className="sv-input-wrap">
                <input
                  type={showPw.next ? 'text' : 'password'}
                  placeholder={t('security.newPassword')}
                  value={pwForm.next}
                  onChange={e => setPwForm({ ...pwForm, next: e.target.value })}
                  className="sv-input"
                />
                <button type="button" className="sv-eye-btn" onClick={() => setShowPw(p => ({ ...p, next: !p.next }))} tabIndex={-1}>
                  {showPw.next ? '🙈' : '👁'}
                </button>
              </div>
              <div className="sv-input-wrap">
                <input
                  type={showPw.confirm ? 'text' : 'password'}
                  placeholder={t('security.confirmPassword')}
                  value={pwForm.confirm}
                  onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                  className="sv-input"
                />
                <button type="button" className="sv-eye-btn" onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))} tabIndex={-1}>
                  {showPw.confirm ? '🙈' : '👁'}
                </button>
              </div>
              {pwMsg && (
                <p className={`sv-pw-msg ${pwMsg.ok ? 'ok' : 'err'}`}>
                  {pwMsg.text}
                </p>
              )}
              <button type="button" className="sv-pw-btn" onClick={handleChangePassword}>
                {t('security.savePassword')}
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
                <h3>{t('security.changeEmail')}</h3>
                <p>{t('security.changeEmailSub')}</p>
              </div>
            </div>
            <span className="sec-arrow">{section === 'login' ? '↑' : '↓'}</span>
          </button>

          {section === 'login' && (
            <div className="sec-form">
              <input
                type="email"
                placeholder={t('security.newEmail')}
                value={loginForm.newEmail}
                onChange={e => setLoginForm({ ...loginForm, newEmail: e.target.value })}
                className="sv-input"
              />
              <input
                  type="password"
                  placeholder={t('security.confirmWithPassword')}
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
                {t('security.updateEmail')}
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
                <h3>{t('security.deleteAccount')}</h3>
                <p>{t('security.deleteAccountSub')}</p>
              </div>
            </div>
            <span className="sec-arrow danger">{section === 'delete' ? '↑' : '↓'}</span>
          </button>

          {section === 'delete' && (
            <div className="sec-form sec-danger-form">
              <p className="sec-danger-warning">
                {t('security.deleteWarning')}
              </p>
              <input
                type="text"
                placeholder={t('security.typeDelete')}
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
                {t('security.deleteBtn')}
              </button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
};

export default SecurityView;