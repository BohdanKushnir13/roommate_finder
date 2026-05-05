/* App.tsx */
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
import SecurityView from './components/SecurityView';
import { ChatThread, UserProfile } from './data/types';
import { appService, MyProfileData } from './backend/appService';
import PublicProfileView from './components/PublicProfileView';
import { housingService, HousingDetails } from './backend/housingService';
import MatchHistoryView from './components/MatchHistoryView';
import { supabase } from './lib/supabaseClient';
import './App.css';

type View =
  | 'landing'
  | 'login'
  | 'preferences'
  | 'app'
  | 'about'
  | 'my-profile'
  | 'settings'
  | 'security';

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
    saved === 'settings' ||
    saved === 'security'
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
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [chatIdsByUser, setChatIdsByUser] = useState<Record<string, string>>({});
  const [pendingLikesCount, setPendingLikesCount] = useState<number>(0);
  const [selectedUserForProfile, setSelectedUserForProfile] = useState<UserProfile | null>(null);
  const [selectedUserHousing, setSelectedUserHousing] = useState<HousingDetails | null>(null);
  const [showMatchHistory, setShowMatchHistory] = useState(false);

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
    setPendingLikesCount(0);
    setMyProfileData(DEFAULT_PROFILE);
    setIsEditingBase(false);
    setSelectedUserForProfile(null);
    setSelectedUserHousing(null);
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
      setPendingLikesCount(data.pendingLikesCount);

      if (data.isLoggedIn) {
        if (options?.afterLogin) {
          setView('app');
          setTab('swipe');
          setIsTransitioning(false);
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

  const handleOpenPublicProfile = async (user: UserProfile) => {
    setSelectedUserForProfile(user);
    try {
      const housing = await housingService.getHousingDetailsIfMatched(user.id);
      setSelectedUserHousing(housing);
    } catch (error) {
      console.error('Помилка завантаження житла:', error);
      setSelectedUserHousing(null);
    }
  };

  const currentUser = users[0];

  const unreadChatsCount = chats.filter(chat =>
    chat.messages.some(msg => !msg.isRead && msg.senderId !== 'me')
  ).length;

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
        {isTransitioning && (
          <div className="login-transition-overlay">
            <div className="login-transition-spinner">🏠</div>
          </div>
        )}
        {isLoggedIn && (
          <Sidebar
            active={tab}
            onChange={(newTab) => {
              setTab(newTab);
              setView('app');
            }}
            chatCount={unreadChatsCount}
            matchCount={pendingLikesCount}
          />
        )}

        <main className={`main-content ${isLoggedIn ? 'with-sidebar' : ''}`}>

          {/* ВІКНО ПУБЛІЧНОГО ПРОФІЛЮ */}
          {selectedUserForProfile && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 100, overflowY: 'auto', backgroundColor: 'var(--bg-color)' }}>
                <PublicProfileView
                    user={selectedUserForProfile}
                    housingDetails={selectedUserHousing}
                    onClose={() => setSelectedUserForProfile(null)}

                    // Передаємо функцію onLike ТІЛЬКИ якщо між вами ще немає відкритого чату (метчу)
                    onLike={chatIdsByUser[selectedUserForProfile.id] ? undefined : async () => {
                      if (currentAuthUserId) {
                        await appService.likeUser(currentAuthUserId, selectedUserForProfile.id);
                        await loadAppData(); // Оновлюємо дані (щоб з'явився чат, якщо лайк взаємний)
                        setSelectedUserForProfile(null); // Закриваємо вікно після лайку
                      }
                    }}
                />
              </div>
          )}

          {/* ВІКНО ІСТОРІЇ МЕТЧІВ */}
          {showMatchHistory && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 100, overflowY: 'auto', backgroundColor: isLight ? '#f8f9fa' : '#0f172a' }}>
                <MatchHistoryView
                    matchedUserIds={matches}
                    allUsers={allUsers}
                    onClose={() => setShowMatchHistory(false)}
                    onOpenChat={(userId) => {
                      setShowMatchHistory(false);
                      setView('app');
                      setTab('chats');
                      // Опціонально: тут можна було б одразу робити цей чат активним, але перехід на вкладку вже працює
                    }}
                    onUnmatch={async (userId) => {
                      try {
                        // Викликаємо нашу SQL функцію
                        await supabase.rpc('cancel_match', { target_user_id: userId });
                        // Оновлюємо дані, щоб зник чат і метч
                        await loadAppData();
                      } catch (error) {
                        console.error('Помилка при видаленні метчу:', error);
                      }
                    }}
                />
              </div>
          )}

          {view === 'about' && <About onBack={() => setView('settings')} />}

          {view === 'security' && (
            <SecurityView onBack={() => setView('settings')} />
          )}

          {view === 'landing' && (
            <Landing onStart={() => setView('login')} />
          )}

          {view === 'login' && (
            <Login
              onLoginStart={() => setIsTransitioning(true)}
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
            </div>
          )}

          {view === 'settings' && (
            <div className="settings-pro-page">
              <section className="settings-pro-hero">
                <div className="settings-pro-user">
                  <div className="settings-pro-avatar">
                    <img
                      src={myProfileData.avatarUrl || '/img/Bohdan.png'}
                      alt={myProfileData.name}
                    />
                  </div>

                  <div>
                    <span className="settings-pro-kicker">{t('settings.kicker')}</span>
                    <h1>{t('settings.title')}</h1>
                    <p>
                      {t('settings.heroSub')}
                    </p>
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
                  <div className="settings-pro-icon blue">👥</div>
                  <div>
                    <h3>{t('settings.about')}</h3>
                    <p>{t('settings.aboutSub')}</p>
                  </div>
                  <span className="settings-pro-arrow">→</span>
                </button>

                <button
                  type="button"
                  className="settings-pro-card"
                  onClick={() => setView('security')}
                >
                  <div className="settings-pro-icon red">🔐</div>
                  <div>
                    <h3>{t('settings.security')}</h3>
                    <p>{t('settings.securitySub')}</p>
                  </div>
                  <span className="settings-pro-arrow">→</span>
                </button>

                <button type="button" className="settings-pro-card" onClick={() => setShowMatchHistory(true)}>
                  <div className="settings-pro-icon pink">💘</div>
                  <div>
                    <h3>{t('settings.matchHistory')}</h3>
                    <p>{t('settings.matchHistorySub')}</p>
                  </div>
                  <span className="settings-pro-arrow">→</span>
                </button>

                <div className="settings-pro-card settings-pro-control-card">
                  <div className="settings-pro-icon violet">🌐</div>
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
                    {isLight ? '🌙' : '☀️'}
                  </div>

                  <div className="settings-pro-control-content">
                    <h3>
                      {isLight ? t('settings.themeDark') : t('settings.themeLight')}
                    </h3>
                    <p>
                      {t('settings.themeSub')}
                    </p>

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
                  <div className="settings-pro-icon danger">🚪</div>
                  <div>
                    <h3>{t('settings.logout')}</h3>
                    <p>{t('settings.logoutSub')}</p>
                  </div>
                </button>
              </section>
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
                        onClick={() => handleOpenPublicProfile(currentUser)}
                    >
                      👤 Переглянути профіль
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
              onOpenProfile={handleOpenPublicProfile}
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
                  currentUserId={currentAuthUserId!}
                  allUsers={allUsers}
                  onOpenProfile={handleOpenPublicProfile}

                  onAccept={async (userId) => {
                    if (currentAuthUserId) {
                      await appService.likeUser(currentAuthUserId, userId); // Це створить взаємний метч і чат
                      await loadAppData();
                    }
                  }}

                  onReject={async (userId) => {
                    if (currentAuthUserId) {
                      // Видаляємо лайк цієї людини, щоб вона зникла зі списку
                      await supabase
                          .from('likes')
                          .delete()
                          .match({ liker_id: userId, liked_id: currentAuthUserId });
                      await loadAppData();
                    }
                  }}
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
                    <div key={user.id} className="search-result-item" onClick={() => handleOpenPublicProfile(user)} style={{ cursor: 'pointer' }}>                    <img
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
          chatCount={unreadChatsCount}
          matchCount={pendingLikesCount}
        />
      )}
    </div>
  );
}

export default App;