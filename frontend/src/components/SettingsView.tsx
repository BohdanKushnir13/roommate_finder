/* SettingsView.tsx */

import React, { useState } from 'react';
import './SettingsView.css';

type Theme = 'dark' | 'light';

interface SettingsViewProps {
  onAbout: () => void;
  onLogout: () => void;
  onSecurity?: () => void;
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}

type SettingsSection = null | 'history';

const SettingsView: React.FC<SettingsViewProps> = ({
  onAbout,
  onLogout,
  onSecurity,
  theme,
  onThemeChange,
}) => {
  const [section, setSection] = useState<SettingsSection>(null);

  const history = [
    {
      name: 'Olena K.',
      date: '21 Apr 2025',
      compat: '91%',
      avatar: 'https://i.pravatar.cc/40?img=47',
    },
    {
      name: 'Maksym R.',
      date: '18 Apr 2025',
      compat: '84%',
      avatar: 'https://i.pravatar.cc/40?img=12',
    },
    {
      name: 'Daryna S.',
      date: '14 Apr 2025',
      compat: '78%',
      avatar: 'https://i.pravatar.cc/40?img=32',
    },
    {
      name: 'Ivan P.',
      date: '10 Apr 2025',
      compat: '72%',
      avatar: 'https://i.pravatar.cc/40?img=15',
    },
  ];

  const toggleSection = (target: SettingsSection) => {
    setSection(prev => (prev === target ? null : target));
  };

  const handleSecurityClick = () => {
    if (onSecurity) {
      onSecurity();
      return;
    }

    console.warn(
      'SettingsView: onSecurity prop is not provided. Add onSecurity={() => setView("security")} in App.tsx.'
    );
  };

  return (
    <div className="sv-wrap">
      <div className="glass-card sv-card">
        <div className="sv-header">
          <div>
            <span className="sv-kicker">RoomMate</span>
            <h2 className="sv-title">Settings</h2>
            <p className="sv-subtitle">
              Manage your account, theme, profile settings and app preferences.
            </p>
          </div>
        </div>

        <div className="settings-list">
          <button
            type="button"
            className="settings-item"
            onClick={onAbout}
          >
            <span>About Project &amp; Team</span>
            <span className="arrow">→</span>
          </button>

          <div className="settings-item sv-no-hover">
            <span>Theme</span>

            <div className="sv-theme-toggle">
              <button
                type="button"
                className={`sv-theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => onThemeChange('dark')}
              >
                🌙 Dark
              </button>

              <button
                type="button"
                className={`sv-theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => onThemeChange('light')}
              >
                ☀️ Light
              </button>
            </div>
          </div>

          <button
            type="button"
            className="settings-item"
            onClick={handleSecurityClick}
          >
            <div className="sv-item-text">
              <span>Security &amp; Account</span>
              <small>Change password, change login email or delete account</small>
            </div>

            <span className="arrow">→</span>
          </button>

          <button
            type="button"
            className="settings-item"
            onClick={() => toggleSection('history')}
          >
            <span>Match History</span>
            <span className="arrow">{section === 'history' ? '↑' : '↓'}</span>
          </button>

          {section === 'history' && (
            <div className="sv-history">
              {history.map((item, index) => (
                <div className="sv-history-item" key={`${item.name}-${index}`}>
                  <img
                    src={item.avatar}
                    alt={item.name}
                    className="sv-history-avatar"
                  />

                  <div className="sv-history-info">
                    <span className="sv-history-name">{item.name}</span>
                    <span className="sv-history-date">{item.date}</span>
                  </div>

                  <span className="sv-history-compat">{item.compat}</span>
                </div>
              ))}
            </div>
          )}

          <div className="settings-item sv-no-hover">
            <span>Language</span>
            <span>English / UA</span>
          </div>

          <button
            type="button"
            className="settings-item logout-item"
            onClick={onLogout}
          >
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;