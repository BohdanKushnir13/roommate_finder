/* SettingsView.tsx */
import React, { useState } from 'react';
import './SettingsView.css';

type Theme = 'dark' | 'light';

interface SettingsViewProps {
  onAbout: () => void;
  onLogout: () => void;
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onAbout, onLogout, theme, onThemeChange }) => {
  const [section, setSection] = useState<null | 'password' | 'history'>(null);

  // Change password
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const handleChangePassword = () => {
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
    setPwMsg({ text: 'Password changed successfully!', ok: true });
    setPwForm({ current: '', next: '', confirm: '' });
  };

  // Mock match history
  const history = [
    { name: 'Olena K.',  date: '21 Apr 2025', compat: '91%', avatar: 'https://i.pravatar.cc/40?img=47' },
    { name: 'Maksym R.', date: '18 Apr 2025', compat: '84%', avatar: 'https://i.pravatar.cc/40?img=12' },
    { name: 'Daryna S.', date: '14 Apr 2025', compat: '78%', avatar: 'https://i.pravatar.cc/40?img=32' },
    { name: 'Ivan P.',   date: '10 Apr 2025', compat: '72%', avatar: 'https://i.pravatar.cc/40?img=15' },
  ];

  return (
    <div className="sv-wrap">
      <div className="glass-card sv-card">
        <h2 className="sv-title">Settings</h2>

        <div className="settings-list">

          {/* About */}
          <div className="settings-item" onClick={onAbout}>
            <span>About Project &amp; Team</span>
            <span className="arrow">→</span>
          </div>

          {/* Theme */}
          <div className="settings-item sv-no-hover">
            <span>Theme</span>
            <div className="sv-theme-toggle">
              <button
                className={`sv-theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => onThemeChange('dark')}
              >🌙 Dark</button>
              <button
                className={`sv-theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => onThemeChange('light')}
              >☀️ Light</button>
            </div>
          </div>

          {/* Match history */}
          <div className="settings-item" onClick={() => setSection(section === 'history' ? null : 'history')}>
            <span>Match History</span>
            <span className="arrow">{section === 'history' ? '↑' : '↓'}</span>
          </div>
          {section === 'history' && (
            <div className="sv-history">
              {history.map((h, i) => (
                <div className="sv-history-item" key={i}>
                  <img src={h.avatar} alt={h.name} className="sv-history-avatar" />
                  <div className="sv-history-info">
                    <span className="sv-history-name">{h.name}</span>
                    <span className="sv-history-date">{h.date}</span>
                  </div>
                  <span className="sv-history-compat">{h.compat}</span>
                </div>
              ))}
            </div>
          )}

          {/* Change password */}
          <div className="settings-item" onClick={() => setSection(section === 'password' ? null : 'password')}>
            <span>Change Password</span>
            <span className="arrow">{section === 'password' ? '↑' : '↓'}</span>
          </div>
          {section === 'password' && (
            <div className="sv-pw-form">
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
                <p className={`sv-pw-msg ${pwMsg.ok ? 'ok' : 'err'}`}>{pwMsg.text}</p>
              )}
              <button className="sv-pw-btn" onClick={handleChangePassword}>Save Password</button>
            </div>
          )}

          {/* Language */}
          <div className="settings-item">
            <span>Language</span>
            <span>English (UA)</span>
          </div>

          {/* Logout */}
          <div className="settings-item logout-item" onClick={onLogout}>
            <span>Log Out</span>
          </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsView;