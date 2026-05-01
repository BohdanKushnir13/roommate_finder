import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Preferences from './pages/Preferences';
import { SwipeCard } from './components/SwipeCard';
import SwipeButtons from './components/SwipeButtons';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import MatchesView from './components/MatchesView';
import MapPanel from './components/MapPanel';
import MobileNav from './components/MobileNav';
import About from './pages/About';
import { ChatThread, UserProfile } from './data/types';
import { appService, MyProfileData } from './backend/appService';
import './App.css';

type View =
  | 'landing'
  | 'login'
  | 'preferences'
  | 'app'
  | 'about'
  | 'my-profile'
  | 'settings';

type AppTab = 'swipe' | 'chats' | 'search' | 'matches' | 'map';

const DEFAULT_PROFILE: MyProfileData = {
  name: 'User',
  age: 19,
  bio: '',
  avatarUrl: '/img/Bohdan.png',
};

const getSavedView = (): View => {
  const saved = localStorage.getItem('roommate_view') as View | null;

  if (
    saved === 'landing' ||
    saved === 'login' ||
    saved === 'preferences' ||
    saved === 'app' ||
    saved === 'about' ||
    saved === 'my-profile' ||
    saved === 'settings'
  ) {
    return saved;
  }

  return 'landing';
};

const getSavedTab = (): AppTab => {
  const saved = localStorage.getItem('roommate_tab') as AppTab | null;

  if (
    saved === 'swipe' ||
    saved === 'chats' ||
    saved === 'search' ||
    saved === 'matches' ||
    saved === 'map'
  ) {
    return saved;
  }

  return 'swipe';
};

function App() {
  const { t, i18n } = useTranslation();

  const [view, setView] = useState<View>(() => getSavedView());
  const [tab, setTab] = useState<AppTab>(() => getSavedTab());
  const [authChecking, setAuthChecking] = useState(true);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [chatIdsByUser, setChatIdsByUser] = useState<Record<string, string>>({});

  const [currentAuthUserId, setCurrentAuthUserId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [isLight, setIsLight] = useState<boolean>(() => {
    return localStorage.getItem('roommate_theme') === 'light';
  });

  const [isEditingBase, setIsEditingBase] = useState(false);

  const [myProfileData, setMyProfileData] = useState<MyProfileData>(DEFAULT_PROFILE);

  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const changeLanguage = (lang: 'en' | 'ua') => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  useEffect(() => {
    localStorage.setItem('roommate_view', view);
  }, [view]);

  useEffect(() => {
    localStorage.setItem('roommate_tab', tab);
  }, [tab]);

  useEffect(() => {
    localStorage.setItem('roommate_theme', isLight ? 'light' : 'dark');
    document.body.classList.toggle('light', isLight);
  }, [isLight]);

  const resetAppState = () => {
    localStorage.removeItem('roommate_view');
    localStorage.removeItem('roommate_tab');

    setIsLoggedIn(false);
    setCurrentAuthUserId(null);
    setView('landing');
    setTab('swipe');
    setUsers([]);
    setAllUsers([]);
    setChats([]);
    setMatches([]);
    setChatIdsByUser({});
    setMyProfileData(DEFAULT_PROFILE);
    setIsEditingBase(false);
  };

  const loadAppData = async (options?: { afterLogin?: boolean }) => {
    try {
      const data = await appService.loadAppData();

      setIsLoggedIn(data.isLoggedIn);
      setCurrentAuthUserId(data.currentAuthUserId);
      setMyProfileData(data.myProfileData);
      setUsers(data.users);
      setAllUsers(data.allUsers);
      setChats(data.chats);
      setMatches(data.matches);
      setChatIdsByUser(data.chatIdsByUser);

      if (data.isLoggedIn) {
        if (options?.afterLogin) {
          setView('preferences');
          setTab('swipe');
        } else {
          const savedView = getSavedView();
          const savedTab = getSavedTab();

          if (savedView === 'landing' || savedView === 'login') {
            setView('app');
          } else {
            setView(savedView);
          }

          setTab(savedTab);
        }
      } else {
        setView('landing');
        setTab('swipe');
      }
    } catch (error) {
      console.error('App data loading error:', error);
    } finally {
      setAuthChecking(false);
    }
  };

  useEffect(() => {
    let unsubscribeMessages: (() => void) | undefined;
    let unsubscribePresence: (() => void) | undefined;

    const subscription = appService.onAuthStateChange(
        (userId) => {
          setCurrentUserId(userId);
          loadAppData();

          if (unsubscribeMessages) unsubscribeMessages();
          if (unsubscribePresence) unsubscribePresence();

          unsubscribeMessages = appService.subscribeToMessages(() => {
            loadAppData();
          });

          unsubscribePresence = appService.subscribeToPresence(
              userId,
              (onlineIds) => setOnlineUsers(onlineIds)
          );
        },
        () => {
          setCurrentUserId(null);
          resetAppState();
          setAuthChecking(false);

          if (unsubscribeMessages) {
            unsubscribeMessages();
            unsubscribeMessages = undefined;
          }
          if (unsubscribePresence) {
            unsubscribePresence();
            unsubscribePresence = undefined;
          }
        }
    );

    loadAppData();

    return () => {
      subscription.unsubscribe();
      if (unsubscribeMessages) unsubscribeMessages();
      if (unsubscribePresence) unsubscribePresence();
    };
  }, []);

  const goHome = () => {
    if (isLoggedIn) {
      setView('app');
      setTab('swipe');
    } else {
      setView('landing');
    }
  };

  const handleLogout = async () => {
    try {
      await appService.signOut();
      resetAppState();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSwipe = async (dir?: 'left' | 'right') => {
    if (!currentAuthUserId || users.length === 0) return;

    const swipedUser = users[0];

    if (dir === 'right') {
      try {
        const result = await appService.likeUser(currentAuthUserId, swipedUser.id);

        await loadAppData();

        if (result?.isMatch) {
          setTab('chats');
          setView('app');
        }
      } catch (error) {
        console.error('Like error:', error);
      }
    } else {
      setUsers(prev => prev.slice(1));
    }
  };

  const handleSendMessage = async (userId: string, text: string) => {
    if (!currentAuthUserId) return;

    const chatId = chatIdsByUser[userId];

    if (!chatId) {
      alert('Чат ще не створений. Він зʼявиться після взаємного лайку.');
      return;
    }

    try {
      await appService.sendMessage(chatId, currentAuthUserId, text);
      await loadAppData();
    } catch (error) {
      console.error('Message error:', error);
    }
  };

  const saveProfileInfo = async () => {
    if (!currentAuthUserId) return;

    try {
      await appService.updateBasicProfile(currentAuthUserId, myProfileData);
      setIsEditingBase(false);
      await loadAppData();
    } catch (error) {
      console.error('Profile update error:', error);
    }
  };

  const handleOpenChatWith = (_userId: string) => {
    setTab('chats');
    setView('app');
  };

  const currentUser = users[0];

  if (authChecking) {
    return (
      <div className="app-container">
        <main className="main-content">
          <div className="glass-card">Loading RoomMate...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="logo" onClick={goHome}>
          🏠 <span>RoomMate</span>
        </div>

        <nav>
          <button
            className={`nav-link ${
              view === 'landing' || (view === 'app' && tab === 'swipe')
                ? 'active'
                : ''
            }`}
            onClick={goHome}
          >
            {t('nav.home')}
          </button>

          {!isLoggedIn ? (
            <button
              className={`login-btn-small ${view === 'login' ? 'active' : ''}`}
              onClick={() => setView('login')}
            >
              {t('auth.signIn')}
            </button>
          ) : (
            <div className="user-nav-group">
              <button
                className={`nav-link ${view === 'settings' ? 'active' : ''}`}
                onClick={() => setView('settings')}
              >
                {t('nav.settings')}
              </button>

              <button
                className={`nav-link ${view === 'my-profile' ? 'active' : ''}`}
                onClick={() => setView('my-profile')}
              >
                {t('nav.profile')}
              </button>

              <span className="user-badge">{myProfileData.name}</span>
            </div>
          )}
        </nav>
      </header>

      <div className="app-body">
        {isLoggedIn && (
          <Sidebar
            active={tab}
            onChange={(newTab) => {
              setTab(newTab);
              setView('app');
            }}
            chatCount={chats.length}
            matchCount={matches.length}
          />
        )}

        <main className={`main-content ${isLoggedIn ? 'with-sidebar' : ''}`}>
          {view === 'about' && <About onBack={() => setView('settings')} />}

          {view === 'landing' && (
            <Landing onStart={() => setView('login')} />
          )}

          {view === 'login' && (
            <Login
              onLogin={() => {
                setIsLoggedIn(true);
                loadAppData({ afterLogin: true });
              }}
            />
          )}

          {view === 'preferences' && (
            <Preferences
              onSave={() => {
                loadAppData();
                setView('app');
              }}
            />
          )}

          {view === 'my-profile' && (
            <div className="my-profile-layout reverse-layout">
              <div className="profile-preferences-area expanded">
                <Preferences
                  onSave={() => {
                    loadAppData();
                    setView('app');
                  }}
                />
              </div>

              <div className="profile-base-info compact">
                <div className="glass-card profile-info-card expanded-card">
                  <div className="profile-photo-center-wrap">
                    <div className="photo-ring large center">
                      <img
                        src={myProfileData.avatarUrl}
                        alt="Me"
                        className="team-photo-img"
                      />
                    </div>
                  </div>

                  {!isEditingBase ? (
                    <div className="profile-info-static full-width-info">
                      <h2 className="profile-panel-name center-text">
                        {myProfileData.name}, {myProfileData.age}
                      </h2>

                      <p
                        className="profile-panel-bio center-text"
                        style={{ margin: '15px 0' }}
                      >
                        {myProfileData.bio || 'Опис профілю ще не заповнений.'}
                      </p>

                      <div className="profile-actions-row">
                        <button
                          className="cta-button"
                          onClick={() => setIsEditingBase(true)}
                        >
                          Change Info
                        </button>

                        <button className="cta-button">
                          Change photo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="profile-info-edit">
                      <input
                        type="text"
                        value={myProfileData.name}
                        onChange={(e) =>
                          setMyProfileData({
                            ...myProfileData,
                            name: e.target.value,
                          })
                        }
                        className="search-big-input"
                        placeholder="Name"
                      />

                      <input
                        type="number"
                        value={myProfileData.age}
                        onChange={(e) =>
                          setMyProfileData({
                            ...myProfileData,
                            age: Number(e.target.value),
                          })
                        }
                        className="search-big-input"
                        placeholder="Age"
                      />

                      <textarea
                        value={myProfileData.bio}
                        onChange={(e) =>
                          setMyProfileData({
                            ...myProfileData,
                            bio: e.target.value,
                          })
                        }
                        className="search-big-input"
                        style={{ minHeight: '100px' }}
                        placeholder="Bio"
                      />

                      <button
                        className="cta-button save-btn"
                        onClick={saveProfileInfo}
                      >
                        Save Info
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'settings' && (
            <div className="settings-simple-view">
              <div className="glass-card settings-card">
                <h2>{t('settings.title')}</h2>

                <div className="settings-list">
                  <div
                    className="settings-item"
                    onClick={() => setView('about')}
                  >
                    <span>{t('settings.about')}</span>
                    <span className="arrow">→</span>
                  </div>

                  <div className="settings-item">
                    <span>{t('settings.matchHistory')}</span>
                    <span className="arrow">→</span>
                  </div>

                  <div
                    className="settings-item"
                    onClick={() => setView('my-profile')}
                  >
                    <span>{t('settings.accountData')}</span>
                    <span className="arrow">→</span>
                  </div>

                  <div className="settings-item settings-lang-row">
                    <span>{t('settings.language')}</span>

                    <div className="language-switcher">
                      <button
                        type="button"
                        className={`lang-btn ${i18n.language === 'en' ? 'active' : ''}`}
                        onClick={() => changeLanguage('en')}
                      >
                        EN
                      </button>

                      <button
                        type="button"
                        className={`lang-btn ${i18n.language === 'ua' ? 'active' : ''}`}
                        onClick={() => changeLanguage('ua')}
                      >
                        UA
                      </button>
                    </div>
                  </div>

                  <div className="settings-item settings-theme-row">
                    <span>
                      {isLight ? t('settings.themeDark') : t('settings.themeLight')}
                    </span>

                    <button
                      className="theme-toggle-btn"
                      onClick={() => setIsLight(prev => !prev)}
                    >
                      {isLight
                        ? t('settings.switchToDark')
                        : t('settings.switchToLight')}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="settings-item logout-item"
                    onClick={handleLogout}
                  >
                    <span>{t('settings.logout')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'app' && tab === 'swipe' && (
            <div className="swipe-layout">
              {users.length > 0 && currentUser ? (
                <>
                  <div className="swipe-profile-panel">
                    <div className="profile-panel-header">
                      <div className="profile-avatar-ring">
                        <img
                          src={currentUser.avatarUrl}
                          alt={currentUser.name}
                          className="profile-avatar-thumb"
                        />
                      </div>

                      <div>
                        <h2 className="profile-panel-name">
                          {currentUser.name}, {currentUser.age}
                        </h2>
                        <p className="profile-panel-sub">
                          🎓 Student · Lviv
                        </p>
                      </div>
                    </div>

                    <div className="profile-section">
                      <h3 className="profile-section-title">About</h3>
                      <p className="profile-panel-bio">
                        {currentUser.bio}
                      </p>
                    </div>

                    <div className="profile-section">
                      <h3 className="profile-section-title">Districts</h3>

                      <div className="profile-tags">
                        {currentUser.districts.map((district) => (
                          <span key={district} className="profile-tag">
                            {district}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      className="message-btn"
                      onClick={() => setTab('chats')}
                    >
                      ✉ Send Message
                    </button>
                  </div>

                  <div className="swipe-center-col">
                    <div className="card-stack">
                      <SwipeCard
                        key={currentUser.id}
                        user={currentUser}
                        onSwipe={handleSwipe}
                      />
                    </div>

                    <SwipeButtons
                      onSwipeLeft={() => handleSwipe('left')}
                      onSwipeRight={() => handleSwipe('right')}
                      onOpenChat={() => setTab('chats')}
                      onOpenMap={() => setTab('map')}
                    />
                  </div>

                  <div className="swipe-map-col">
                    <MapPanel
                      mode="looking"
                      selectedDistricts={currentUser.districts}
                    />
                  </div>
                </>
              ) : (
                <div className="end-screen">
                  <h3>No more roommates! 😅</h3>

                  <button className="cta-button" onClick={() => loadAppData()}>
                    Refresh
                  </button>
                </div>
              )}
            </div>
          )}

          {view === 'app' && tab === 'chats' && (
            <ChatView
              threads={chats}
              users={allUsers}
              swipeUsers={users}
              onSwipe={handleSwipe}
              onSendMessage={handleSendMessage}
              onlineUsers={onlineUsers}
              onReadMessages={(partnerUserId) => {
                if (currentUserId) {
                  const realChatId = chatIdsByUser[partnerUserId];

                  if (realChatId) {
                    appService.markMessagesAsRead(realChatId, currentUserId);
                  }
                }
              }}
              onDeleteMessage={(msgId) => {
                appService.deleteMessage(msgId);
              }}
            />
          )}

          {view === 'app' && tab === 'matches' && (
            <MatchesView
              matchedUserIds={matches}
              allUsers={allUsers}
              onOpenChat={handleOpenChatWith}
            />
          )}

          {view === 'app' && tab === 'search' && (
            <div className="search-view">
              <input
                className="search-big-input"
                placeholder="🔍 Пошук за іменем..."
              />

              <div className="search-results">
                {allUsers.map((user) => (
                  <div key={user.id} className="search-result-item">
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="search-avatar"
                    />

                    <div>
                      <div className="search-name">
                        {user.name}, {user.age}
                      </div>

                      <div className="search-district">
                        {user.districts[0]}
                      </div>
                    </div>

                    <button
                      className="search-msg-btn"
                      onClick={() => setTab('chats')}
                    >
                      💬
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'app' && tab === 'map' && (
            <div className="map-fullscreen">
              <MapPanel
                mode="looking"
                selectedDistricts={currentUser?.districts ?? []}
              />
            </div>
          )}
        </main>
      </div>

      {isLoggedIn && (
        <MobileNav
          active={tab}
          view={view}
          onChange={(newTab) => {
            setTab(newTab);
            setView('app');
          }}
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