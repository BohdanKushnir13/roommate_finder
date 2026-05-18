import React from 'react';
import { useTranslation } from 'react-i18next';
import './Sidebar.css';

// Додаємо 'map' у типи, щоб Sidebar розумів це значення, 
// але в масив items ми його не вносимо
type SidebarTab = 'swipe' | 'chats' | 'search' | 'matches' | 'map';

interface Props {
  active: SidebarTab;
  onChange: (tab: SidebarTab) => void;
  matchCount?: number;
  chatCount?: number;
}

const Icons: Record<Exclude<SidebarTab, 'map'>, React.ReactNode> = {
  swipe: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="15" width="20" height="3" rx="1.5"/>
      <rect x="4" y="10" width="16" height="3" rx="1.5"/>
      <rect x="6" y="5"  width="12" height="3" rx="1.5"/>
    </svg>
  ),
  chats: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  matches: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  ),
  search: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
};

const Sidebar: React.FC<Props> = ({ active, onChange, matchCount = 0, chatCount = 0 }) => {
  const { t } = useTranslation();

  // Тут ми НЕ додаємо 'map', тому кнопки в сайдбарі не буде
  const items: { tab: Exclude<SidebarTab, 'map'>; label: string; badge?: number }[] = [
    { tab: 'swipe',   label: t('nav.home') },
    { tab: 'chats',   label: t('nav.chats', 'Chats'),   badge: chatCount },
    { tab: 'matches', label: t('nav.matches', 'Matches'), badge: matchCount },
    { tab: 'search',  label: t('nav.search', 'Search') },
  ];

  return (
    <aside className="sidebar">
      {items.map(({ tab, label, badge }) => (
        <button
          key={tab}
          className={`sidebar-btn tab-${tab} ${active === tab ? 'active' : ''}`}
          onClick={() => onChange(tab)}
          title={label}
        >
          {/* @ts-ignore - ігноруємо map для іконок, бо його там нема */}
          <span className="sidebar-icon">{Icons[tab]}</span>
          {badge !== undefined && badge > 0 && (
            <span className="sidebar-badge">{badge}</span>
          )}
          <span className="sidebar-label">{label}</span>
        </button>
      ))}
    </aside>
  );
};

export default Sidebar;