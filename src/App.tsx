import React, { useState, useEffect } from 'react';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Preferences from './pages/Preferences';
import { SwipeCard } from './components/SwipeCard';
import { MOCK_USERS } from './data/mockUsers';
import { MOCK_CHATS, MOCK_MATCHES } from './data/mockChats';
import SwipeButtons from './components/SwipeButtons';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import MatchesView from './components/MatchesView';
import MapPanel from './components/MapPanel';
import { ChatThread } from './data/types';
import MobileNav from './components/MobileNav';
import About from './pages/About';
import './App.css';

type View = 'landing' | 'login' | 'preferences' | 'app' | 'about' | 'my-profile' | 'settings';
type AppTab = 'swipe' | 'chats' | 'search' | 'matches' | 'map';

function App() {
  const [view, setView]     = useState<View>('landing');
  const [tab, setTab]       = useState<AppTab>('swipe');
  const [users, setUsers]   = useState(MOCK_USERS);
  const [chats, setChats]   = useState<ChatThread[]>(MOCK_CHATS);
  const [matches]           = useState<string[]>(MOCK_MATCHES);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('light', isLight);
  }, [isLight]);

  // Дані адміна (тебе)
  const [myProfileData, setMyProfileData] = useState({
    name: 'Bohdan',
    age: 19,
    bio: 'Frontend engineer in love with React. Looking for a chill roommate in Lviv. I enjoy cooking, gaming, and late-night talks about life. Always down for a coffee or a movie night!',
    avatarUrl: '/img/Bohdan.png',
  });

  const [isEditingBase, setIsEditingBase] = useState(false);

  const isAuthenticated = isLoggedIn;
  const showFooter = view === 'landing';
  const isMobileSwipe = tab === 'swipe' && view === 'app';

  const goHome = () => {
    if (isLoggedIn) {
      setView('app');
      setTab('swipe');
    } else {
      setView('landing');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setView('landing');
    setUsers(MOCK_USERS);
    setTab('swipe');
  };

  const handleSwipe = (dir?: 'left' | 'right') => {
    setUsers(prev => prev.slice(1));
  };

  const handleSendMessage = (userId: string, text: string) => {
    setChats(prev => prev.map(thread => {
      if (thread.userId !== userId) return thread;
      return {
        ...thread,
        messages: [
          ...thread.messages,
          { id: Date.now().toString(), senderId: 'me', text, timestamp: new Date() }
        ]
      };
    }));
  };

  const handleOpenChatWith = (_userId: string) => setTab('chats');

  const currentUser = users[0];

  return (
    <div className="app-container">
      {/* NAVBAR */}
      <header className="navbar">
        <div className="logo" onClick={goHome}>🏠 <span>RoomMate</span></div>
        <nav>
          <button className={`nav-link ${(view === 'landing' || (view === 'app' && tab === 'swipe')) ? 'active' : ''}`} onClick={goHome}>Home</button>
          
          {!isAuthenticated ? (
            <button className={`login-btn-small ${view === 'login' ? 'active' : ''}`} onClick={() => setView('login')}>Sign In</button>
          ) : (
            <div className="user-nav-group">
              <button className={`nav-link ${view === 'settings' ? 'active' : ''}`} onClick={() => setView('settings')}>Settings</button>
              <button className={`nav-link ${view === 'my-profile' ? 'active' : ''}`} onClick={() => setView('my-profile')}>Profile</button>
              <span className="user-badge">Admin</span>
            </div>
          )}
        </nav>
      </header>

      <div className="app-body">
        {isAuthenticated && (
          <Sidebar
            active={tab}
            onChange={(newTab) => { setTab(newTab); setView('app'); }}
            chatCount={chats.length}
            matchCount={matches.length}
          />
        )}

        <main className={`main-content ${isAuthenticated ? 'with-sidebar' : ''}`}>

          {view === 'about' && <About onBack={() => setView('settings')} />}
          {view === 'landing' && <Landing onStart={() => setView('login')} />}
          {view === 'login' && <Login onLogin={() => { setIsLoggedIn(true); setView('preferences'); }} />}
          {view === 'preferences' && <Preferences onSave={() => setView('app')} />}

          {/* ===== MY PROFILE VIEW - ОНОВЛЕНО ===== */}
          {view === 'my-profile' && (
            <div className="my-profile-layout reverse-layout">
              {/* Лівіше: Преференції */}
              <div className="profile-preferences-area expanded">
                <Preferences onSave={() => setView('app')} />
              </div>

              {/* З самого права: Основна інфо */}
              <div className="profile-base-info compact">
                <div className="glass-card profile-info-card expanded-card">
                  {/* Контейнер для фотоцентрування */}
                  <div className="profile-photo-center-wrap">
                    <div className="photo-ring large center">
                      <img src={myProfileData.avatarUrl} alt="Me" className="team-photo-img" />
                    </div>
                  </div>
                  
                  {!isEditingBase ? (
                    <div className="profile-info-static full-width-info">
                      <h2 className="profile-panel-name center-text">{myProfileData.name}, 20</h2>
                      <p className="profile-panel-bio center-text" style={{margin: '15px 0'}}>{myProfileData.bio}</p>
                      
                      {/* КНОПКИ В ОДИН РЯД */}
                      <div className="profile-actions-row">
                        <button className="cta-button" onClick={() => setIsEditingBase(true)}>Change Info</button>
                        <button className="cta-button">Change photo</button>
                      </div>
                    </div>
                  ) : (
                    <div className="profile-info-edit">
                      <input 
                        type="text" 
                        value={myProfileData.name} 
                        onChange={(e) => setMyProfileData({...myProfileData, name: e.target.value})} 
                        className="search-big-input" 
                      />
                      <textarea 
                        value={myProfileData.bio} 
                        onChange={(e) => setMyProfileData({...myProfileData, bio: e.target.value})} 
                        className="search-big-input" 
                        style={{minHeight: '100px'}} 
                      />
                      <button className="cta-button save-btn" onClick={() => setIsEditingBase(false)}>Save Info</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ===== SETTINGS VIEW ===== */}
          {view === 'settings' && (
            <div className="settings-simple-view">
               <div className="glass-card settings-card">
                  <h2>Settings</h2>
                  <div className="settings-list">
                     <div className="settings-item" onClick={() => setView('about')}>
                        <span>About Project &amp; Team</span>
                        <span className="arrow">→</span>
                     </div>
                     <div className="settings-item">
                        <span>Match History</span>
                        <span className="arrow">→</span>
                     </div>
                     <div className="settings-item">
                        <span>Change Password</span>
                        <span className="arrow">→</span>
                     </div>
                     <div className="settings-item">
                        <span>Language</span>
                        <span>English (UA)</span>
                     </div>
                     <div className="settings-item settings-theme-row">
                        <span>{isLight ? '🌙 Dark theme' : '☀️ Light theme'}</span>
                        <button className="theme-toggle-btn" onClick={() => setIsLight(p => !p)}>
                          {isLight ? 'Switch to Dark' : 'Switch to Light'}
                        </button>
                     </div>
                     <div className="settings-item logout-item" onClick={handleLogout}>
                        <span>Log Out</span>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {/* ===== APP TABS (Swipe, Chats, etc) ===== */}
          {view === 'app' && tab === 'swipe' && (
            <div className="swipe-layout">
              {users.length > 0 && currentUser ? (
                <>
                  <div className="swipe-profile-panel">
                    <div className="profile-panel-header">
                      <div className="profile-avatar-ring">
                        <img src={currentUser.avatarUrl} alt={currentUser.name} className="profile-avatar-thumb" />
                      </div>
                      <div>
                        <h2 className="profile-panel-name">{currentUser.name}, {currentUser.age}</h2>
                        <p className="profile-panel-sub">🎓 Student · Lviv</p>
                      </div>
                    </div>
                    <div className="profile-section">
                      <h3 className="profile-section-title">About</h3>
                      <p className="profile-panel-bio">{currentUser.bio}</p>
                    </div>
                    <div className="profile-section">
                      <h3 className="profile-section-title">Districts</h3>
                      <div className="profile-tags">
                        {currentUser.districts.map(d => (<span key={d} className="profile-tag">{d}</span>))}
                      </div>
                    </div>
                    <div className="profile-section">
                      <h3 className="profile-section-title">Lifestyle</h3>
                      <div className="profile-stats">
                        <div className="stat-item"><span className="stat-icon">🌙</span><span className="stat-label">Night owl</span></div>
                        <div className="stat-item"><span className="stat-icon">🐾</span><span className="stat-label">Pet friendly</span></div>
                        <div className="stat-item"><span className="stat-icon">🚭</span><span className="stat-label">Non-smoker</span></div>
                        <div className="stat-item"><span className="stat-icon">🎮</span><span className="stat-label">Gamer</span></div>
                      </div>
                    </div>
                    
                    <div className="profile-section">
                        <h3 className="profile-section-title">Compatibility</h3>
                        <div className="compat-bar-wrap">
                          <div className="compat-label"><span>Schedule</span><span>82%</span></div>
                          <div className="compat-bar"><div className="compat-fill" style={{width:'82%'}} /></div>
                        </div>
                        <div className="compat-bar-wrap">
                          <div className="compat-label"><span>Cleanliness</span><span>91%</span></div>
                          <div className="compat-bar"><div className="compat-fill" style={{width:'91%'}} /></div>
                        </div>
                        <div className="compat-bar-wrap">
                          <div className="compat-label"><span>Noise level</span><span>60%</span></div>
                          <div className="compat-bar"><div className="compat-fill" style={{width:'60%'}} /></div>
                        </div>
                        <div className="compat-bar-wrap">
                          <div className="compat-label"><span>Social life</span><span>50%</span></div>
                          <div className="compat-bar"><div className="compat-fill" style={{width:'50%'}} /></div>
                        </div>
                        
                        <div className="overall-match-section" style={{marginTop: '20px', paddingTop: '15px', borderTop: '1px solid rgba(128,128,128,0.15)'}}>
                          <div className="compat-label overall-match-label" style={{fontWeight: '700'}}>
                            <span>OVERALL MATCH PRIORITY</span>
                            <span>66%</span>
                          </div>
                          <div className="compat-bar" style={{height: '8px'}}>
                            <div className="compat-fill overall-match-fill" style={{width:'66%'}} />
                          </div>
                        </div>
                    </div>
                    <button className="message-btn" onClick={() => setTab('chats')}>✉ Send Message</button>
                  </div>

                  <div className="swipe-center-col">
                    <div className="card-stack">
                      <SwipeCard key={currentUser.id} user={currentUser} onSwipe={handleSwipe} />
                    </div>
                    <SwipeButtons onSwipeLeft={handleSwipe} onSwipeRight={handleSwipe} onOpenChat={() => setTab('chats')} onOpenMap={() => setTab('map')} />
                  </div>
                  <div className="swipe-map-col"><MapPanel mode="looking" selectedDistricts={currentUser.districts} /></div>
                </>
              ) : (
                <div className="end-screen"><h3>No more roommates! 😅</h3><button className="cta-button" onClick={() => setUsers(MOCK_USERS)}>Restart</button></div>
              )}
            </div>
          )}

          {view === 'app' && tab === 'chats' && <ChatView threads={chats} users={MOCK_USERS} swipeUsers={users} onSwipe={handleSwipe} onSendMessage={handleSendMessage} />}
          {view === 'app' && tab === 'matches' && <MatchesView matchedUserIds={matches} allUsers={MOCK_USERS} onOpenChat={handleOpenChatWith} />}
          {view === 'app' && tab === 'search' && (
            <div className="search-view">
              <input className="search-big-input" placeholder="🔍 Пошук за іменем..." />
              <div className="search-results">
                {MOCK_USERS.map(u => (
                  <div key={u.id} className="search-result-item">
                    <img src={u.avatarUrl} alt={u.name} className="search-avatar" />
                    <div><div className="search-name">{u.name}, {u.age}</div><div className="search-district">{u.districts[0]}</div></div>
                    <button className="search-msg-btn" onClick={() => setTab('chats')}>💬</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {view === 'app' && tab === 'map' && <div className="map-fullscreen"><MapPanel mode="looking" selectedDistricts={currentUser?.districts ?? []} /></div>}

        </main>
      </div>

      {isAuthenticated && (
        <MobileNav
          active={tab}
          view={view}
          onChange={(newTab) => { setTab(newTab); setView('app'); }}
          onProfileClick={() => setView('my-profile')}
          onSettingsClick={() => setView('settings')}
          chatCount={chats.length}
          matchCount={matches.length}
        />
      )}
    </div>
  );
}

export default App;