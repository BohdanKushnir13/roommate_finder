
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MyProfileData } from '../backend/appService';
import UserAvatar from './UserAvatar';
import '../styles/Topbar.css';

interface TopbarProps {
  view: string;
  isLoggedIn: boolean;
  myProfileData: MyProfileData;
  onGoHome: () => void;
  onSetView: (view: any) => void;
}

const Topbar: React.FC<TopbarProps> = ({
  view,
  isLoggedIn,
  myProfileData,
  onGoHome,
  onSetView,
}) => {
  const { t } = useTranslation();

  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar-brand-btn"
        onClick={onGoHome}
        aria-label="Go to home"
      >
        <div className="topbar-logo-wrap">
          <div className="topbar-logo-glow" />
          <div className="topbar-logo-core">
            <div className="topbar-logo-dot" />
          </div>
        </div>

        <div className="topbar-brand">
          <h1>RoomMate Finder</h1>
          <span>Smart roommate matching</span>
        </div>
      </button>

      <nav className="topbar-nav">
        <button
          type="button"
          className={`topbar-link ${view === 'landing' ? 'active' : ''}`}
          onClick={onGoHome}
        >
          {t('nav.home')}
        </button>

        {!isLoggedIn ? (
          <button
            type="button"
            className={`topbar-sign-btn ${view === 'login' ? 'active' : ''}`}
            onClick={() => onSetView('login')}
          >
            {t('auth.signIn')}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`topbar-link ${view === 'settings' ? 'active' : ''}`}
              onClick={() => onSetView('settings')}
            >
              {t('nav.settings')}
            </button>

            <button
              type="button"
              className={`topbar-link ${view === 'my-profile' ? 'active' : ''}`}
              onClick={() => onSetView('my-profile')}
            >
              {t('nav.profile')}
            </button>

            <div className="topbar-user">
              <UserAvatar 
                src={myProfileData.avatarUrl} 
                name={myProfileData.name} 
                className="topbar-user-avatar" 
              />

              <div className="topbar-user-info">
                <strong>{myProfileData.name}</strong>
                <span>Active account</span>
              </div>
            </div>
          </>
        )}
      </nav>
    </header>
  );
};

export default Topbar;
