// src/components/SecurityView.tsx

import React, { useMemo, useState } from 'react';
import './SecurityView.css';
import { appService } from '../backend/appService';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface SecurityViewProps {
  onBack: () => void;
}

type SecuritySection = null | 'password' | 'login' | 'delete';
type PasswordStep = 'send-code' | 'enter-code' | 'new-password' | 'success';
type EmailStep = 'enter-email' | 'sent-confirmation';

type StatusMessage = {
  text: string;
  ok: boolean;
} | null;

const PASSWORD_CODE_COOLDOWN_SECONDS = 45;
const EMAIL_COOLDOWN_SECONDS = 45;

const isValidEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const cleanBackText = (value: string) => {
  return value.replace('←', '').trim() || 'Назад';
};

const SecurityView: React.FC<SecurityViewProps> = ({ onBack }) => {
  const { t } = useTranslation();

  const [section, setSection] = useState<SecuritySection>(null);

  const [passwordStep, setPasswordStep] = useState<PasswordStep>('send-code');
  const [passwordCode, setPasswordCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNewPasswordConfirm, setShowNewPasswordConfirm] = useState(false);
  const [passwordCooldown, setPasswordCooldown] = useState(0);

  const [newLoginEmail, setNewLoginEmail] = useState('');
  const [emailStep, setEmailStep] = useState<EmailStep>('enter-email');
  const [emailCooldown, setEmailCooldown] = useState(0);

  const [deleteConfirm, setDeleteConfirm] = useState('');

  const [passwordMsg, setPasswordMsg] = useState<StatusMessage>(null);
  const [emailMsg, setEmailMsg] = useState<StatusMessage>(null);
  const [deleteMsg, setDeleteMsg] = useState<StatusMessage>(null);

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const backText = useMemo(() => {
    return cleanBackText(t('security.back'));
  }, [t]);

  React.useEffect(() => {
    const hasAuthError =
      window.location.search.includes('error=') ||
      window.location.hash.includes('error=');

    if (hasAuthError) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  React.useEffect(() => {
    if (passwordCooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setPasswordCooldown(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [passwordCooldown]);

  React.useEffect(() => {
    if (emailCooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setEmailCooldown(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [emailCooldown]);

  const toggle = (targetSection: SecuritySection) => {
    setSection(prev => (prev === targetSection ? null : targetSection));
  };

  const resetPasswordFlow = () => {
    setPasswordStep('send-code');
    setPasswordCode('');
    setNewPassword('');
    setNewPasswordConfirm('');
    setShowNewPassword(false);
    setShowNewPasswordConfirm(false);
    setPasswordMsg(null);
  };

  const handleSendPasswordCode = async () => {
    if (passwordCooldown > 0) {
      setPasswordMsg({
        text: `Повторно надіслати код можна через ${passwordCooldown} секунд.`,
        ok: false,
      });
      return;
    }

    try {
      setPasswordLoading(true);
      setPasswordMsg(null);

      const email = await appService.sendPasswordChangeCode();

      setPasswordCode('');
      setNewPassword('');
      setNewPasswordConfirm('');
      setPasswordStep('enter-code');
      setPasswordCooldown(PASSWORD_CODE_COOLDOWN_SECONDS);

      setPasswordMsg({
        text: `Код підтвердження надіслано на пошту ${email}. Введи його нижче.`,
        ok: true,
      });
    } catch (error: any) {
      setPasswordMsg({
        text: error?.message || 'Не вдалося надіслати код підтвердження.',
        ok: false,
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleConfirmPasswordCode = () => {
    const cleanCode = passwordCode.trim();

    if (!cleanCode) {
      setPasswordMsg({
        text: 'Введи код підтвердження з пошти.',
        ok: false,
      });
      return;
    }

    if (cleanCode.length < 6) {
      setPasswordMsg({
        text: 'Код підтвердження має містити 6 цифр.',
        ok: false,
      });
      return;
    }

    setPasswordStep('new-password');
    setPasswordMsg({
      text: 'Код введено. Тепер задай новий пароль.',
      ok: true,
    });
  };

  const handleChangePassword = async (event?: React.FormEvent) => {
    event?.preventDefault();

    const cleanCode = passwordCode.trim();
    const cleanPassword = newPassword.trim();
    const cleanConfirm = newPasswordConfirm.trim();

    if (!cleanCode) {
      setPasswordStep('enter-code');
      setPasswordMsg({
        text: 'Спочатку введи код підтвердження з пошти.',
        ok: false,
      });
      return;
    }

    if (!cleanPassword || !cleanConfirm) {
      setPasswordMsg({
        text: 'Заповни обидва поля з новим паролем.',
        ok: false,
      });
      return;
    }

    if (cleanPassword.length < 6) {
      setPasswordMsg({
        text: 'Пароль має містити мінімум 6 символів.',
        ok: false,
      });
      return;
    }

    if (cleanPassword !== cleanConfirm) {
      setPasswordMsg({
        text: 'Паролі не збігаються.',
        ok: false,
      });
      return;
    }

    try {
      setPasswordLoading(true);
      setPasswordMsg(null);

      await appService.changePasswordWithCode(cleanCode, cleanPassword);

      setPasswordCode('');
      setNewPassword('');
      setNewPasswordConfirm('');
      setShowNewPassword(false);
      setShowNewPasswordConfirm(false);
      setPasswordStep('success');

      setPasswordMsg({
        text: 'Пароль успішно змінено. Наступного разу входь уже з новим паролем.',
        ok: true,
      });
    } catch (error: any) {
      setPasswordMsg({
        text:
          error?.message ||
          'Не вдалося змінити пароль. Надішли новий код і спробуй ще раз.',
        ok: false,
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSendEmailChangeConfirmation = async () => {
    const cleanEmail = newLoginEmail.trim().toLowerCase();

    if (emailCooldown > 0) {
      setEmailMsg({
        text: `Повторно надіслати підтвердження можна через ${emailCooldown} секунд.`,
        ok: false,
      });
      return;
    }

    if (!cleanEmail) {
      setEmailMsg({
        text: 'Введи новий email для входу.',
        ok: false,
      });
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      setEmailMsg({
        text: 'Введи коректний email.',
        ok: false,
      });
      return;
    }

    try {
      setEmailLoading(true);
      setEmailMsg(null);

      await appService.sendEmailChangeConfirmation(cleanEmail);

      setEmailStep('sent-confirmation');
      setEmailCooldown(EMAIL_COOLDOWN_SECONDS);

      setEmailMsg({
        text:
          'Підтвердження надіслано. Перевір нову пошту. Якщо в Supabase увімкнена Secure email change, лист також прийде на стару пошту.',
        ok: true,
      });
    } catch (error: any) {
      setEmailMsg({
        text: error?.message || 'Не вдалося надіслати підтвердження.',
        ok: false,
      });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const cleanConfirm = deleteConfirm.trim();

    if (cleanConfirm !== 'DELETE' && cleanConfirm !== 'ВИДАЛИТИ') {
      setDeleteMsg({
        text: t('security.errTypeDelete'),
        ok: false,
      });
      return;
    }

    const confirmed = window.confirm(
      'Точно видалити акаунт? Цю дію неможливо скасувати. Будуть видалені профіль, метчі та чати.'
    );

    if (!confirmed) return;

    try {
      setDeleteLoading(true);
      setDeleteMsg({
        text: t('security.msgDeleting'),
        ok: true,
      });

      await appService.deleteAccount();

      setDeleteConfirm('');
      setDeleteMsg({
        text: 'Акаунт видалено.',
        ok: true,
      });
    } catch (error: any) {
      setDeleteMsg({
        text: error?.message || 'Не вдалося видалити акаунт. Спробуй ще раз.',
        ok: false,
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="sec-page">
      <section className="sec-hero">
        <button type="button" className="sec-back-btn" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>{backText}</span>
        </button>

        <div className="sec-hero-content">
          <span className="sec-kicker">{t('security.kicker')}</span>
          <h1>{t('security.title')}</h1>
          <p>{t('security.subtitle')}</p>
        </div>

        <div className="sec-status-card">
          <div className="sec-status-icon">
            <ShieldCheck size={22} />
          </div>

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
              <div className="sec-icon violet">
                <KeyRound size={28} />
              </div>

              <div>
                <h3>{t('security.changePassword')}</h3>
                <p>Надішлемо код підтвердження на пошту, а потім дозволимо змінити пароль.</p>
              </div>
            </div>

            <span className="sec-arrow">
              {section === 'password' ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </span>
          </button>

          {section === 'password' && (
            <form className="sec-form" onSubmit={handleChangePassword}>
              {passwordStep !== 'success' && (
                <div className="sec-info-note">
                  <Info size={18} />
                  <span>
                    Для безпеки спочатку підтвердь дію кодом з пошти. Після правильного коду
                    можна буде задати новий пароль.
                  </span>
                </div>
              )}

              {passwordStep === 'send-code' && (
                <button
                  type="button"
                  className="sv-pw-btn"
                  onClick={handleSendPasswordCode}
                  disabled={passwordLoading || passwordCooldown > 0}
                >
                  {passwordLoading
                    ? 'Надсилання...'
                    : passwordCooldown > 0
                      ? `Надіслати повторно через ${passwordCooldown} с`
                      : 'Надіслати код підтвердження'}
                </button>
              )}

              {(passwordStep === 'enter-code' || passwordStep === 'new-password') && (
                <>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Код підтвердження з пошти"
                    value={passwordCode}
                    onChange={event => {
                      const value = event.target.value.replace(/\D/g, '').slice(0, 6);
                      setPasswordCode(value);
                    }}
                    className="sv-input"
                  />

                  <div className="sec-inline-actions">
                    <button
                      type="button"
                      className="sv-secondary-btn"
                      onClick={handleSendPasswordCode}
                      disabled={passwordLoading || passwordCooldown > 0}
                    >
                      {passwordCooldown > 0
                        ? `Повторно через ${passwordCooldown} с`
                        : 'Надіслати код ще раз'}
                    </button>

                    {passwordStep === 'enter-code' && (
                      <button
                        type="button"
                        className="sv-pw-btn"
                        onClick={handleConfirmPasswordCode}
                        disabled={passwordLoading}
                      >
                        Підтвердити код
                      </button>
                    )}
                  </div>
                </>
              )}

              {passwordStep === 'new-password' && (
                <>
                  <div className="sec-password-wrap">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      name="new-password"
                      placeholder="Новий пароль"
                      value={newPassword}
                      onChange={event => setNewPassword(event.target.value)}
                      onInput={event =>
                        setNewPassword((event.target as HTMLInputElement).value)
                      }
                      className="sv-input"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      className="sec-eye-btn"
                      onClick={() => setShowNewPassword(prev => !prev)}
                      aria-label="Показати або приховати пароль"
                    >
                      {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  <div className="sec-password-wrap">
                    <input
                      type={showNewPasswordConfirm ? 'text' : 'password'}
                      name="confirm-new-password"
                      placeholder="Повтори новий пароль"
                      value={newPasswordConfirm}
                      onChange={event => setNewPasswordConfirm(event.target.value)}
                      onInput={event =>
                        setNewPasswordConfirm((event.target as HTMLInputElement).value)
                      }
                      className="sv-input"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      className="sec-eye-btn"
                      onClick={() => setShowNewPasswordConfirm(prev => !prev)}
                      aria-label="Показати або приховати пароль"
                    >
                      {showNewPasswordConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="sv-pw-btn"
                    disabled={passwordLoading}
                  >
                    {passwordLoading ? 'Збереження...' : 'Змінити пароль'}
                  </button>
                </>
              )}

              {passwordStep === 'success' && (
                <div className="sec-success-box">
                  <CheckCircle2 size={34} />
                  <h4>Пароль змінено</h4>
                  <p>
                    Новий пароль успішно збережено. Наступного разу використовуй його для входу.
                  </p>

                  <button
                    type="button"
                    className="sv-pw-btn"
                    onClick={resetPasswordFlow}
                  >
                    Змінити пароль ще раз
                  </button>
                </div>
              )}

              {passwordMsg && (
                <p className={`sv-pw-msg ${passwordMsg.ok ? 'ok' : 'err'}`}>
                  {passwordMsg.text}
                </p>
              )}
            </form>
          )}
        </article>

        <article className={`sec-action-card ${section === 'login' ? 'open' : ''}`}>
          <button
            type="button"
            className="sec-action-head"
            onClick={() => toggle('login')}
          >
            <div className="sec-action-left">
              <div className="sec-icon blue">
                <Mail size={28} />
              </div>

              <div>
                <h3>{t('security.changeEmail')}</h3>
                <p>Надішлемо підтвердження для зміни пошти для входу.</p>
              </div>
            </div>

            <span className="sec-arrow">
              {section === 'login' ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </span>
          </button>

          {section === 'login' && (
            <div className="sec-form">
              <div className="sec-info-note">
                <CheckCircle2 size={18} />
                <span>
                  Введи новий email. Supabase надішле підтвердження на нову пошту.
                  Якщо ввімкнено secure email change, стару пошту теж треба буде підтвердити.
                </span>
              </div>

              <input
                type="email"
                placeholder={t('security.newEmail')}
                value={newLoginEmail}
                onChange={event => {
                  setNewLoginEmail(event.target.value);
                  setEmailStep('enter-email');
                }}
                className="sv-input"
                autoComplete="email"
              />

              {emailMsg && (
                <p className={`sv-pw-msg ${emailMsg.ok ? 'ok' : 'err'}`}>
                  {emailMsg.text}
                </p>
              )}

              <button
                type="button"
                className="sv-pw-btn"
                onClick={handleSendEmailChangeConfirmation}
                disabled={emailLoading || emailCooldown > 0}
              >
                {emailLoading
                  ? 'Надсилання...'
                  : emailCooldown > 0
                    ? `Повторно через ${emailCooldown} с`
                    : emailStep === 'sent-confirmation'
                      ? 'Надіслати підтвердження ще раз'
                      : 'Надіслати підтвердження email'}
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
              <div className="sec-icon danger">
                <Trash2 size={28} />
              </div>

              <div>
                <h3>{t('security.deleteAccount')}</h3>
                <p>{t('security.deleteAccountSub')}</p>
              </div>
            </div>

            <span className="sec-arrow danger">
              {section === 'delete' ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </span>
          </button>

          {section === 'delete' && (
            <div className="sec-form sec-danger-form">
              <p className="sec-danger-warning">{t('security.deleteWarning')}</p>

              <div className="sec-delete-rules">
                <p>Щоб підтвердити видалення, введи:</p>
                <strong>DELETE</strong>
                <span>або</span>
                <strong>ВИДАЛИТИ</strong>
              </div>

              <input
                type="text"
                placeholder={t('security.typeDelete')}
                value={deleteConfirm}
                onChange={event => setDeleteConfirm(event.target.value)}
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
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Видалення...' : t('security.deleteBtn')}
              </button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
};

export default SecurityView;