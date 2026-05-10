
/* App.tsx */

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import WelcomeScreen from './components/WelcomeScreen';
import EmailChangeConfirm from './components/EmailChangeConfirm';
import Topbar from './components/Topbar';

import Landing from './pages/Landing';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import Preferences from './pages/Preferences';
import Sidebar from './components/Sidebar';
import SettingsLayout from './components/SettingsLayout';
import SearchLayout from './components/SearchLayout';
import LoadingLayout from './components/LoadingLayout';
import AppModals from './components/AppModals';
import ChatView from './components/ChatView';
import MatchesView from './components/MatchesView';
import MapPanel from './components/MapPanel';
import MobileNav from './components/MobileNav';
import SwipeLayout from './components/SwipeLayout';
import About from './pages/About';
import SecurityView from './components/SecurityView';
import { UserProfile } from './data/types';
import { appService } from './backend/appService';
import { housingService, HousingDetails } from './backend/housingService';
import { supabase } from './lib/supabaseClient';
import { 
  calculateCompatibility, 
  CompatibilityDetails, 
} from './backend/matchService';

import { useAuth, getSavedView, rememberSuccessfulLogin, isAuthExpired, isResetPasswordPath, isEmailChangeConfirmPath, hasPendingEmailVerification } from './hooks/useAuth';
import { useAppData } from './hooks/useAppData';

import './App.css';
import './styles/SwipePage.css';
import './styles/Topbar.css';
import './styles/SearchView.css';
import './styles/SettingsPage.css';
import './styles/Overlays.css';
import './styles/welcome.css';

type View =
  | 'landing'
  | 'login'
  | 'welcome'
  | 'preferences'
  | 'app'
  | 'about'
  | 'my-profile'
  | 'settings'
  | 'security'
  | 'reset-password'
  | 'email-change-confirm';

type AppTab = 'swipe' | 'chats' | 'search' | 'matches' | 'map';

const getSavedTab = (): AppTab => {
  const saved = localStorage.getItem('roommate_tab') as AppTab | null;
  const validTabs: AppTab[] = ['swipe', 'chats', 'search', 'matches', 'map'];
  return (saved && validTabs.includes(saved)) ? saved : 'swipe';
};

const getMatchLevelText = (score: number, t: any) => {
  if (score >= 85) return t('matches.levels.veryStrong');
  if (score >= 70) return t('matches.levels.good');
  if (score >= 50) return t('matches.levels.medium');
  return t('matches.levels.needCheck');
};

const getDefaultMatchDetails = (user: UserProfile, t: any): CompatibilityDetails => {
  const baseScore = user.compatibilityScore ?? 0;
  const lifestyleAverage = Math.round(
    ((user.compatibility?.schedule ?? 50) +
      (user.compatibility?.cleanliness ?? 50) +
      (user.compatibility?.noise ?? 50) +
      (user.compatibility?.social ?? 50)) / 4
  );

  return {
    totalScore: baseScore,
    districtScore: 50, budgetScore: 50, lifestyleScore: lifestyleAverage, dealbreakerScore: 50, petScore: 50,
    reasons: [t('matches.descriptions.lifestyleAverage', { diff: lifestyleAverage })],
    warnings: [],
    breakdown: [],
  };
};

const getMatchDetails = (myProfile: UserProfile | null, otherProfile: UserProfile | null, t: any) => {
  if (!otherProfile) return null;
  if (!myProfile) return getDefaultMatchDetails(otherProfile, t);
  try {
    return calculateCompatibility(myProfile, otherProfile, t);
  } catch (error) {
    console.error('Compatibility calculation error:', error);
    return getDefaultMatchDetails(otherProfile, t);
  }
};

function App() {
  const { t, i18n } = useTranslation();
  
  const {
    isLoggedIn, setIsLoggedIn, authChecking, setAuthChecking,
    currentAuthUserId, currentUserId, setCurrentUserId,
    isTransitioning, setIsTransitioning, handleLogout, handleResetPasswordDone
  } = useAuth((userId) => {
    if (userId) {
      setIsLoggedIn(true);
      loadAppData();
      // If we are on landing/login and just got a userId (Google login), go to app
      setView(prev => (prev === 'landing' || prev === 'login') ? 'app' : prev);
    } else {
      resetAppState();
    }
  });

  const {
    users, setUsers, allUsers, chats, matches, chatIdsByUser, pendingLikesCount,
    myProfileData, myUserProfile, onlineUsers, setOnlineUsers, loadAppData, resetData
  } = useAppData(t);

  const [view, setView] = useState<View>(() => getSavedView(false));
  const [tab, setTab] = useState<AppTab>(() => getSavedTab());
  const [selectedUserForProfile, setSelectedUserForProfile] = useState<UserProfile | null>(null);
  const [selectedUserHousing, setSelectedUserHousing] = useState<HousingDetails | null>(null);
  const [showMatchHistory, setShowMatchHistory] = useState(false);
  const [isLight, setIsLight] = useState<boolean>(() => localStorage.getItem('roommate_theme') === 'light');

  const showAppLayout = isLoggedIn && !['landing', 'login', 'welcome', 'reset-password', 'email-change-confirm'].includes(view);

  const changeLanguage = (lang: 'en' | 'ua') => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  useEffect(() => {
    localStorage.setItem('roommate_view', view === 'welcome' ? 'app' : view);
  }, [view]);

  useEffect(() => {
    localStorage.setItem('roommate_tab', tab);
  }, [tab]);

  useEffect(() => {
    localStorage.setItem('roommate_theme', isLight ? 'light' : 'dark');
    document.body.classList.toggle('light', isLight);
  }, [isLight]);

  const resetAppState = useCallback((options?: { keepLoginView?: boolean }) => {
    resetData();
    setIsLoggedIn(false);
    setTab('swipe');
    setView(options?.keepLoginView ? 'login' : 'landing');
  }, [resetData, setIsLoggedIn]);

  const refreshAppDataWithoutRedirect = async () => {
    const currentView = view;
    const currentTab = tab;
    await loadAppData();
    setView(currentView);
    setTab(currentTab);
  };

  useEffect(() => {
    let unsubscribeMessages: (() => void) | undefined;
    let unsubscribePresence: (() => void) | undefined;

    if (currentUserId) {
      unsubscribeMessages = appService.subscribeToMessages(() => loadAppData());
      unsubscribePresence = appService.subscribeToPresence(currentUserId, (ids) => setOnlineUsers(ids));
    }

    return () => {
      if (unsubscribeMessages) unsubscribeMessages();
      if (unsubscribePresence) unsubscribePresence();
    };
  }, [currentUserId, loadAppData, setOnlineUsers]);

  const goHome = () => {
    if (hasPendingEmailVerification()) return setView('login');
    if (isLoggedIn) {
      setView('app');
      setTab('swipe');
      return;
    }
    setView('landing');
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

  const handleOpenPublicProfile = async (user: UserProfile) => {
    setSelectedUserForProfile(user);
    try {
      const housing = await housingService.getHousingDetailsIfMatched(user.id);
      setSelectedUserHousing(housing);
    } catch (error) {
      console.error('Housing load error:', error);
      setSelectedUserHousing(null);
    }
  };

  const currentUser = users[0];
  const currentMatchDetails = getMatchDetails(myUserProfile, currentUser ?? null, t);
  const unreadChatsCount = chats.filter(chat => chat.messages.some(msg => !msg.isRead && msg.senderId !== 'me')).length;

  if (authChecking) return <LoadingLayout />;

  return (
    <div className="app-container">
      {!['reset-password', 'email-change-confirm'].includes(view) && (
        <Topbar view={view} isLoggedIn={isLoggedIn} myProfileData={myProfileData} onGoHome={goHome} onSetView={setView} />
      )}

      <div className="app-body">
        {isTransitioning && (
          <div className="login-transition-overlay">
            <div className="login-transition-spinner">
              <div className="login-transition-orbit" /><div className="login-transition-core" />
            </div>
          </div>
        )}

        {showAppLayout && (
          <Sidebar active={tab} onChange={(newTab) => { setTab(newTab); setView('app'); }} chatCount={unreadChatsCount} matchCount={pendingLikesCount} />
        )}

        {view === 'welcome' && (
          <WelcomeScreen
            name={myProfileData?.name || 'User'}
            matchCount={matches?.length || 0}
            profileCount={allUsers?.length || 0}
            likesCount={pendingLikesCount || 0}
            onComplete={() => {
              setView('app');
              setTab('swipe');
              setIsTransitioning(false);
            }}
          />
        )}

        <main className={`main-content ${showAppLayout ? 'with-sidebar' : ''}`}>
          {view === 'reset-password' && <ResetPassword onDone={() => handleResetPasswordDone(resetAppState)} />}
          {view === 'email-change-confirm' && <EmailChangeConfirm />}

          <AppModals
            view={view}
            selectedUserForProfile={selectedUserForProfile}
            selectedUserHousing={selectedUserHousing}
            showMatchHistory={showMatchHistory}
            matches={matches}
            allUsers={allUsers}
            isLight={isLight}
            chatIdsByUser={chatIdsByUser}
            onCloseProfile={() => setSelectedUserForProfile(null)}
            onCloseHistory={() => setShowMatchHistory(false)}
            onLike={async (userId) => {
              if (currentAuthUserId) {
                await appService.likeUser(currentAuthUserId, userId);
                await loadAppData();
                setSelectedUserForProfile(null);
              }
            }}
            onOpenChat={(userId) => {
              setShowMatchHistory(false); setView('app'); setTab('chats');
            }}
            onUnmatch={async (userId) => {
              try {
                await supabase.rpc('cancel_match', { target_user_id: userId });
                await loadAppData();
              } catch (error) {
                console.error('Unmatch error:', error);
              }
            }}
          />

          {view === 'about' && <About onBack={() => setView('settings')} />}
          {view === 'security' && <SecurityView onBack={() => setView('settings')} />}
          {view === 'landing' && <Landing onStart={() => setView('login')} />}
          {view === 'login' && (
            <Login
              onLoginStart={() => setIsTransitioning(true)}
              onLogin={() => {
                rememberSuccessfulLogin();
                setIsLoggedIn(true);
                loadAppData();
              }}
            />
          )}
          {view === 'preferences' && <Preferences allUsers={allUsers} onSave={() => refreshAppDataWithoutRedirect()} />}
          {view === 'my-profile' && (
            <div className="my-profile-layout reverse-layout">
              <div className="profile-preferences-area expanded">
                <Preferences allUsers={allUsers} onSave={() => refreshAppDataWithoutRedirect()} />
              </div>
            </div>
          )}
          {view === 'settings' && (
            <SettingsLayout
              t={t} i18n={i18n} myProfileData={myProfileData} isLight={isLight}
              changeLanguage={changeLanguage} setIsLight={setIsLight}
              handleLogout={() => handleLogout(resetAppState)} setView={setView} setShowMatchHistory={setShowMatchHistory}
            />
          )}

          {view === 'app' && tab === 'swipe' && (
            <SwipeLayout
              users={users} currentUser={currentUser} currentMatchDetails={currentMatchDetails}
              t={t} getMatchLevelText={getMatchLevelText} matches={matches} allUsers={allUsers}
              pendingLikesCount={pendingLikesCount} handleSwipe={handleSwipe} setTab={setTab} setView={setView}
              handleOpenPublicProfile={handleOpenPublicProfile}
            />
          )}

          {view === 'app' && tab === 'chats' && (
            <ChatView
              threads={chats} users={allUsers} swipeUsers={users} onSwipe={handleSwipe}
              onSendMessage={async (userId, text) => {
                const chatId = chatIdsByUser[userId];
                if (!chatId) return;
                await appService.sendMessage(chatId, currentAuthUserId!, text);
                await loadAppData();
              }}
              onlineUsers={onlineUsers} onOpenProfile={handleOpenPublicProfile}
              onReadMessages={(partnerId) => {
                const chatId = chatIdsByUser[partnerId];
                if (chatId && currentUserId) appService.markMessagesAsRead(chatId, currentUserId);
              }}
              onDeleteMessage={(msgId) => appService.deleteMessage(msgId)}
            />
          )}

          {view === 'app' && tab === 'matches' && (
            <MatchesView
              currentUserId={currentAuthUserId!} allUsers={allUsers} onOpenProfile={handleOpenPublicProfile}
              onAccept={async (id) => { await appService.likeUser(currentAuthUserId!, id); await loadAppData(); }}
              onReject={async (id) => { await supabase.from('likes').delete().match({ liker_id: id, liked_id: currentAuthUserId }); await loadAppData(); }}
            />
          )}

          {view === 'app' && tab === 'search' && (
            <SearchLayout t={t} allUsers={allUsers} onOpenProfile={handleOpenPublicProfile} onOpenChat={() => setTab('chats')} />
          )}

          {view === 'app' && tab === 'map' && (
            <div className="map-fullscreen">
              <MapPanel mode="looking" selectedDistricts={currentUser?.districts ?? []} />
            </div>
          )}
        </main>
      </div>

      {showAppLayout && (
        <MobileNav
          active={tab} view={view} chatCount={unreadChatsCount} matchCount={pendingLikesCount}
          onChange={(newTab) => { setTab(newTab); setView('app'); }}
          onProfileClick={() => setView('my-profile')} onSettingsClick={() => setView('settings')}
        />
      )}
    </div>
  );
}

export default App;
