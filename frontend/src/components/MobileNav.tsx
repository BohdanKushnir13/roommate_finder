import React from 'react';
import './MobileNav.css';

type AppTab = 'swipe' | 'chats' | 'search' | 'matches' | 'map';
type View = 'landing' | 'login' | 'preferences' | 'app' | 'about' | 'my-profile' | 'settings';

interface Props {
  active: AppTab;
  view: View; // Додано для відстеження активної сторінки профілю/налаштувань
  onChange: (tab: AppTab) => void;
  onProfileClick: () => void; // Функція переходу на профіль
  onSettingsClick: () => void; // Функція переходу на налаштування
  chatCount?: number;
  matchCount?: number;
}

const MobileNav: React.FC<Props> = ({ 
  active, 
  view, 
  onChange, 
  onProfileClick, 
  onSettingsClick, 
  chatCount = 0, 
  matchCount = 0 
}) => {
  return (
    <nav className="mobile-nav">

      {/* Swipe (Find) */}
      <button
        className={`mobile-nav-btn ${active === 'swipe' && view === 'app' ? 'active' : ''}`}
        onClick={() => onChange('swipe')}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2"/>
          <polyline points="2 17 12 22 22 17"/>
          <polyline points="2 12 12 17 22 12"/>
        </svg>
      </button>

      {/* My Profile */}
      <button
        className={`mobile-nav-btn ${view === 'my-profile' ? 'active' : ''}`}
        onClick={onProfileClick}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      </button>

      {/* Chats */}
      <button
        className={`mobile-nav-btn ${active === 'chats' && view === 'app' ? 'active' : ''}`}
        onClick={() => onChange('chats')}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        {chatCount > 0 && <span className="mobile-nav-badge">{chatCount}</span>}
      </button>

      {/* Map */}
      <button
        className={`mobile-nav-btn ${active === 'map' && view === 'app' ? 'active' : ''}`}
        onClick={() => onChange('map')}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/>
          <line x1="8" y1="2" x2="8" y2="18"/>
          <line x1="16" y1="6" x2="16" y2="22"/>
        </svg>
        {matchCount > 0 && <span className="mobile-nav-badge">{matchCount}</span>}
      </button>

      {/* Settings */}
      <button
        className={`mobile-nav-btn ${view === 'settings' ? 'active' : ''}`}
        onClick={onSettingsClick}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>

    </nav>
  );
};

export default MobileNav;