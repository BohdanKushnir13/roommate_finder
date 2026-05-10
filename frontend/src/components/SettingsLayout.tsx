
import React from 'react';
import {
  Info,
  ShieldCheck,
  HeartHandshake,
  Globe,
  SunMedium,
  MoonStar,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { MyProfileData } from '../backend/appService';
import UserAvatar from './UserAvatar';
import '../styles/SettingsPage.css';

interface SettingsLayoutProps {
  t: any;
  i18n: any;
  myProfileData: MyProfileData;
  isLight: boolean;
  changeLanguage: (lang: 'en' | 'ua') => void;
  setIsLight: React.Dispatch<React.SetStateAction<boolean>>;
  handleLogout: () => Promise<void>;
  setView: (view: any) => void;
  setShowMatchHistory: (show: boolean) => void;
}

const SettingsLayout: React.FC<SettingsLayoutProps> = ({
  t,
  i18n,
  myProfileData,
  isLight,
  changeLanguage,
  setIsLight,
  handleLogout,
  setView,
  setShowMatchHistory,
}) => {
  return (
    <div className="settings-pro-page">
      <section className="settings-pro-hero">
        <div className="settings-pro-user">
          <div className="settings-pro-avatar">
            <UserAvatar 
              src={myProfileData.avatarUrl} 
              name={myProfileData.name} 
              className="settings-pro-avatar-img"
              style={{ borderRadius: '25px' }}
            />
          </div>

          <div>
            <span className="settings-pro-kicker">
              {t('settings.kicker')}
            </span>

            <h1>{t('settings.title')}</h1>

            <p>{t('settings.heroSub')}</p>
          </div>
        </div>

        <div className="settings-pro-status">
          <span className="settings-pro-status-dot" />

          <div>
            <strong>{t('settings.activeProfile')}</strong>
            <small>{myProfileData.name}</small>
          </div>
        </div>
      </section>

      <section className="settings-pro-grid">
        <button
          type="button"
          className="settings-pro-card settings-pro-card-wide"
          onClick={() => setView('about')}
        >
          <div className="settings-pro-icon blue">
            <Info size={26} />
          </div>

          <div>
            <h3>{t('settings.about')}</h3>
            <p>{t('settings.aboutSub')}</p>
          </div>

          <span className="settings-pro-arrow">
            <ChevronRight size={22} />
          </span>
        </button>

        <button
          type="button"
          className="settings-pro-card"
          onClick={() => setView('security')}
        >
          <div className="settings-pro-icon red">
            <ShieldCheck size={26} />
          </div>

          <div>
            <h3>{t('settings.security')}</h3>
            <p>{t('settings.securitySub')}</p>
          </div>

          <span className="settings-pro-arrow">
            <ChevronRight size={22} />
          </span>
        </button>

        <button
          type="button"
          className="settings-pro-card"
          onClick={() => setShowMatchHistory(true)}
        >
          <div className="settings-pro-icon pink">
            <HeartHandshake size={26} />
          </div>

          <div>
            <h3>{t('settings.matchHistory')}</h3>
            <p>{t('settings.matchHistorySub')}</p>
          </div>

          <span className="settings-pro-arrow">
            <ChevronRight size={22} />
          </span>
        </button>

        <div className="settings-pro-card settings-pro-control-card">
          <div className="settings-pro-icon violet">
            <Globe size={26} />
          </div>

          <div className="settings-pro-control-content">
            <h3>{t('settings.language')}</h3>
            <p>{t('settings.languageSub')}</p>

            <div className="settings-pro-language">
              <button
                type="button"
                className={`settings-pro-chip ${
                  i18n.language === 'en' ? 'active' : ''
                }`}
                onClick={() => changeLanguage('en')}
              >
                EN
              </button>

              <button
                type="button"
                className={`settings-pro-chip ${
                  i18n.language === 'ua' ? 'active' : ''
                }`}
                onClick={() => changeLanguage('ua')}
              >
                UA
              </button>
            </div>
          </div>
        </div>

        <div className="settings-pro-card settings-pro-control-card">
          <div className="settings-pro-icon teal">
            {isLight ? (
              <MoonStar size={26} />
            ) : (
              <SunMedium size={26} />
            )}
          </div>

          <div className="settings-pro-control-content">
            <h3>
              {isLight
                ? t('settings.themeDark')
                : t('settings.themeLight')}
            </h3>

            <p>{t('settings.themeSub')}</p>

            <button
              type="button"
              className="settings-pro-primary-btn"
              onClick={() => setIsLight(prev => !prev)}
            >
              {isLight
                ? t('settings.switchToDark')
                : t('settings.switchToLight')}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="settings-pro-card settings-pro-danger"
          onClick={handleLogout}
        >
          <div className="settings-pro-icon danger">
            <LogOut size={26} />
          </div>

          <div>
            <h3>{t('settings.logout')}</h3>
            <p>{t('settings.logoutSub')}</p>
          </div>
        </button>
      </section>
    </div>
  );
};

export default SettingsLayout;
