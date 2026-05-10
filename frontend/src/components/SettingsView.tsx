/* SettingsView.tsx */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t, i18n } = useTranslation();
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

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem('language', lng);
  };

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
            <span className="sv-kicker">{t('settings.kicker')}</span>
            <h2 className="sv-title">{t('settings.title')}</h2>
            <p className="sv-subtitle">{t('settings.heroSub')}</p>
          </div>
        </div>

        <div className="settings-list">
          <button
            type="button"
            className="settings-item"
            onClick={onAbout}
          >
            <span>{t('settings.about')}</span>
            <span className="arrow">→</span>
          </button>

          <div className="settings-item sv-no-hover">
            <span>{t('settings.themeLight')} / {t('settings.themeDark')}</span>

            <div className="sv-theme-toggle">
              <button
                type="button"
                className={`sv-theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => onThemeChange('dark')}
              >
                🌙 {t('settings.themeDark').split(' ')[0]}
              </button>

              <button
                type="button"
                className={`sv-theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => onThemeChange('light')}
              >
                ☀️ {t('settings.themeLight').split(' ')[0]}
              </button>
            </div>
          </div>

          <button
            type="button"
            className="settings-item"
            onClick={handleSecurityClick}
          >
            <div className="sv-item-text">
              <span>{t('settings.security')}</span>
              <small>{t('settings.securitySub')}</small>
            </div>

            <span className="arrow">→</span>
          </button>

          <button
            type="button"
            className="settings-item"
            onClick={() => toggleSection('history')}
          >
            <span>{t('settings.matchHistory')}</span>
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
            <span>{t('settings.language')}</span>
            <div className="sv-theme-toggle">
              <button
                type="button"
                className={`sv-theme-btn ${i18n.language === 'en' ? 'active' : ''}`}
                onClick={() => changeLanguage('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`sv-theme-btn ${i18n.language === 'ua' ? 'active' : ''}`}
                onClick={() => changeLanguage('ua')}
              >
                UA
              </button>
            </div>
          </div>

          <button
            type="button"
            className="settings-item logout-item"
            onClick={onLogout}
          >
            <span>{t('settings.logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;

export default SettingsView;