/* App.tsx */

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  RefreshCw,
  Sparkles,
  Users,
  ShieldCheck,
  HeartHandshake,
  Globe,
  SunMedium,
  MoonStar,
  LogOut,
  ChevronRight,
  Info,
} from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import EmailChangeConfirm from './components/EmailChangeConfirm';

import Landing from './pages/Landing';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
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
import { appService, MyProfileData, DEFAULT_AVATAR, getAvatarColor, getInitials } from './backend/appService';
import PublicProfileView from './components/PublicProfileView';
import { housingService, HousingDetails } from './backend/housingService';
import MatchHistoryView from './components/MatchHistoryView';
import { supabase } from './lib/supabaseClient';
import { calculateCompatibility, CompatibilityDetails, sortUsersByCompatibility } from './backend/matchService';
import './App.css';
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

const DEFAULT_PROFILE: MyProfileData = {
  name: 'User',
  age: 0,
  bio: '',
  avatarUrl: DEFAULT_AVATAR,
};

const PENDING_EMAIL_VERIFICATION_KEY = 'pending_email_verification';
const PENDING_GOOGLE_VERIFICATION_KEY = 'pending_google_email_verification';

const BROWSER_SESSION_STARTED_KEY = 'roommate_browser_session_started';
const LAST_LOGIN_AT_KEY = 'roommate_last_login_at';
const AUTH_LIFETIME_MS = 3 * 24 * 60 * 60 * 1000;

const isResetPasswordPath = () => {
  return window.location.pathname === '/reset-password';
};

const isEmailChangeConfirmPath = () => {
  return window.location.pathname === '/email-change-confirm';
};

const hasPendingEmailVerification = () => {
  return (
    localStorage.getItem(PENDING_EMAIL_VERIFICATION_KEY) === 'true' ||
    localStorage.getItem(PENDING_GOOGLE_VERIFICATION_KEY) === 'true'
  );
};

const rememberSuccessfulLogin = () => {
  localStorage.setItem(LAST_LOGIN_AT_KEY, String(Date.now()));
};

const clearAuthLifetime = () => {
  localStorage.removeItem(LAST_LOGIN_AT_KEY);
};

const isAuthExpired = () => {
  const lastLoginAt = Number(localStorage.getItem(LAST_LOGIN_AT_KEY));

  if (!lastLoginAt) return false;

  return Date.now() - lastLoginAt > AUTH_LIFETIME_MS;
};

const getSavedView = (): View => {
  if (isResetPasswordPath()) {
    return 'reset-password';
  }

  if (isEmailChangeConfirmPath()) {
    return 'email-change-confirm';
  }

  if (hasPendingEmailVerification()) {
    return 'login';
  }

  const browserSessionStarted =
    sessionStorage.getItem(BROWSER_SESSION_STARTED_KEY) === 'true';

  if (!browserSessionStarted) {
    sessionStorage.setItem(BROWSER_SESSION_STARTED_KEY, 'true');
    return 'landing';
  }

  const saved = localStorage.getItem('roommate_view') as View | null;

  if (
    saved === 'landing' ||
    saved === 'login' ||
    saved === 'welcome' ||
    saved === 'preferences' ||
    saved === 'app' ||
    saved === 'about' ||
    saved === 'my-profile' ||
    saved === 'settings' ||
    saved === 'security' ||
    saved === 'reset-password' ||
    saved === 'email-change-confirm'
  ) {
    if (saved === 'reset-password' && !isResetPasswordPath()) {
      return 'login';
    }

    if (saved === 'email-change-confirm' && !isEmailChangeConfirmPath()) {
      return 'login';
    }

    if (saved === 'welcome') {
      return 'app';
    }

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

const getMatchLevelText = (score: number, t: any) => {
  if (score >= 85) return t('matches.levels.veryStrong');
  if (score >= 70) return t('matches.levels.good');
  if (score >= 50) return t('matches.levels.medium');

  return t('matches.levels.needCheck');
};

const getDefaultMatchDetails = (user: UserProfile, t: any): CompatibilityDetails => {
  const baseScore = user.compatibilityScore ?? 0;

  const lifestyleScore = Math.round(
    ((user.compatibility?.schedule ?? 50) +
      (user.compatibility?.cleanliness ?? 50) +
      (user.compatibility?.noise ?? 50) +
      (user.compatibility?.social ?? 50)) /
      4
  );

  const districtScore = user.districts.length > 0 ? Math.max(60, baseScore) : 35;
  const budgetScore = user.budget?.min && user.budget?.max ? Math.max(55, baseScore) : 45;
  const dealbreakerScore = user.dealbreakers.length > 0 ? 75 : 100;
  const petScore = user.hasPet ? 75 : 100;

  return {
    totalScore: baseScore,
    districtScore,
    budgetScore,
    lifestyleScore,
    dealbreakerScore,
    petScore,
    reasons: [
      user.districts.length > 0
        ? t('matches.reasons.commonDistricts', { districts: user.districts.slice(0, 2).join(', ') })
        : t('matches.descriptions.noDistrictsOne'),
      user.budget?.min && user.budget?.max
        ? t('matches.descriptions.budgetOverlap', {
            start: user.budget.min.toLocaleString(),
            end: user.budget.max.toLocaleString(),
            currency: t('common.currency', 'грн')
          })
        : t('matches.descriptions.incompleteBudget'),
      t('matches.descriptions.lifestyleAverage', { diff: 100 - lifestyleScore }),
      user.dealbreakers.length > 0
        ? t('matches.descriptions.conflictOne', { conflict: user.dealbreakers.slice(0, 2).join(', ') })
        : t('matches.reasons.noRedFlags'),
    ],
    warnings: user.hasPet
      ? [t('matches.warnings.petDiscussion', 'Користувач має тварину — це краще додатково обговорити перед поселенням.')]
      : [],
    breakdown: [
      {
        key: 'district',
        label: t('common.districts'),
        score: districtScore,
        weight: 0.25,
        description: user.districts.length > 0
          ? t('matches.descriptions.commonDistricts', { districts: user.districts.join(', ') })
          : t('matches.descriptions.noDistrictsOne'),
      },
      {
        key: 'budget',
        label: t('common.budget'),
        score: budgetScore,
        weight: 0.25,
        description: user.budget?.min && user.budget?.max
          ? t('matches.descriptions.budgetOverlap', {
              start: user.budget.min.toLocaleString(),
              end: user.budget.max.toLocaleString(),
              currency: t('common.currency', 'грн')
            })
          : t('matches.descriptions.incompleteBudget'),
      },
      {
        key: 'lifestyle',
        label: t('common.lifestyle'),
        score: lifestyleScore,
        weight: 0.25,
        description: t('profile.compatibilitySub'),
      },
      {
        key: 'dealbreakers',
        label: t('common.redFlags'),
        score: dealbreakerScore,
        weight: 0.15,
        description: user.dealbreakers.length > 0
          ? t('matches.descriptions.conflictMany', { conflicts: user.dealbreakers.join(', ') })
          : t('matches.reasons.noRedFlags'),
      },
      {
        key: 'pets',
        label: t('common.pets'),
        score: petScore,
        weight: 0.10,
        description: user.hasPet
          ? t('profile.hasPetInfo', 'Користувач має тварину.')
          : t('profile.noPetInfo', 'Користувач не вказав наявність тварини.'),
      },
    ],
  };
};

const getMatchDetails = (
  myProfile: UserProfile | null,
  otherProfile: UserProfile | null,
  t: any
) => {
  if (!otherProfile) return null;

  if (!myProfile) {
    return getDefaultMatchDetails(otherProfile, t);
  }

  try {
    return calculateCompatibility(myProfile, otherProfile, t);
  } catch (error) {
    console.error('Compatibility calculation error:', error);
    return getDefaultMatchDetails(otherProfile, t);
  }
};

function App() {
  const { t, i18n } = useTranslation();
  

  const [view, setView] = useState<View>(() => getSavedView());
  const [tab, setTab] = useState<AppTab>(() => getSavedTab());
  const [authChecking, setAuthChecking] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
const [likedUsers, setLikedUsers] = useState<UserProfile[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [initialChatUserId, setInitialChatUserId] = useState<string | null>(null);
  const [chatIdsByUser, setChatIdsByUser] = useState<Record<string, string>>({});
  const [pendingLikesCount, setPendingLikesCount] = useState<number>(0);

  const [selectedUserForProfile, setSelectedUserForProfile] =
    useState<UserProfile | null>(null);

  const [selectedUserHousing, setSelectedUserHousing] =
    useState<HousingDetails | null>(null);

  const [showMatchHistory, setShowMatchHistory] = useState(false);

  const [currentAuthUserId, setCurrentAuthUserId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [isLight, setIsLight] = useState<boolean>(() => {
    return localStorage.getItem('roommate_theme') === 'light';
  });

  const [isEditingBase, setIsEditingBase] = useState(false);
  const [myProfileData, setMyProfileData] =
    useState<MyProfileData>(DEFAULT_PROFILE);

  const [myUserProfile, setMyUserProfile] = useState<UserProfile | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const isProfileIncomplete = useMemo(() => {
    if (authChecking || !isLoggedIn || !myUserProfile) return false;
    
    const hasAge = (myUserProfile.age && myUserProfile.age > 0);
    const hasDistricts = myUserProfile.districts && myUserProfile.districts.length > 0;
    const hasCompatibility = !!myUserProfile.compatibility;

    return !hasAge || !hasDistricts || !hasCompatibility;
  }, [myUserProfile, authChecking, isLoggedIn]);

  const showAppLayout =
    isLoggedIn &&
    view !== 'landing' &&
    view !== 'login' &&
    view !== 'welcome' &&
    view !== 'reset-password' &&
    view !== 'email-change-confirm';

  const changeLanguage = (lang: 'en' | 'ua') => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  useEffect(() => {
    const path = window.location.pathname;

    if (path === '/email-change-confirm') {
      setView('email-change-confirm');
    }
  }, []);

  useEffect(() => {
    if (view === 'reset-password') {
      localStorage.setItem('roommate_view', 'reset-password');
      return;
    }

    if (view === 'email-change-confirm') {
      localStorage.setItem('roommate_view', 'email-change-confirm');
      return;
    }

    if (view === 'welcome') {
      localStorage.setItem('roommate_view', 'app');
      return;
    }

    localStorage.setItem('roommate_view', view);
  }, [view]);

  useEffect(() => {
    localStorage.setItem('roommate_tab', tab);
  }, [tab]);

  useEffect(() => {
    localStorage.setItem('roommate_theme', isLight ? 'light' : 'dark');
    document.body.classList.toggle('light', isLight);
    document.body.setAttribute('data-theme', isLight ? 'light' : 'dark');
  }, [isLight]);

  // Set data-theme on initial load
  useEffect(() => {
    const saved = localStorage.getItem('roommate_theme') || 'dark';
    document.body.setAttribute('data-theme', saved);
    document.body.classList.toggle('light', saved === 'light');
  }, []);


  useEffect(() => {
  const loadLikedUsers = async () => {
    if (!currentAuthUserId) return;

    const { data, error } = await supabase
      .from('likes')
      .select(`
        liked_id,
        profiles:liked_id (
          id,
          name,
          age,
          avatarUrl,
          bio,
          districts
        )
      `)
      .eq('liker_id', currentAuthUserId);

    if (!error) {
      setLikedUsers(data?.map((x: any) => x.profiles) || []);
    }
  };

  loadLikedUsers();
}, [currentAuthUserId]);






  useEffect(() => {
    const handlePopState = () => {
      if (isResetPasswordPath()) {
        setView('reset-password');
        return;
      }

      if (isEmailChangeConfirmPath()) {
        setView('email-change-confirm');
        return;
      }

      setView(prev => {
        if (prev === 'reset-password') {
          return isLoggedIn ? 'app' : 'login';
        }

        if (prev === 'email-change-confirm') {
          return isLoggedIn ? 'app' : 'login';
        }

        return prev;
      });
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isLoggedIn]);

  const resetAppState = (options?: { keepLoginView?: boolean }) => {
    localStorage.removeItem('roommate_view');
    localStorage.removeItem('roommate_tab');

    setIsLoggedIn(false);
    setCurrentAuthUserId(null);
    setCurrentUserId(null);
    setTab('swipe');
    setUsers([]);
    setAllUsers([]);
    setChats([]);
    setMatches([]);
    setChatIdsByUser({});
    setPendingLikesCount(0);
    setMyProfileData(DEFAULT_PROFILE);
    setMyUserProfile(null);
    setIsEditingBase(false);
    setSelectedUserForProfile(null);
    setSelectedUserHousing(null);
    setShowMatchHistory(false);
    setIsTransitioning(false);

    setView(options?.keepLoginView ? 'login' : 'landing');
  };

  const blockAppUntilOtp = () => {
    setIsLoggedIn(false);
    setCurrentAuthUserId(null);
    setCurrentUserId(null);
    setUsers([]);
    setAllUsers([]);
    setChats([]);
    setMatches([]);
    setChatIdsByUser({});
    setPendingLikesCount(0);
    setMyProfileData(DEFAULT_PROFILE);
    setMyUserProfile(null);
    setSelectedUserForProfile(null);
    setSelectedUserHousing(null);
    setShowMatchHistory(false);
    setView('login');
    setTab('swipe');
    setIsTransitioning(false);
  };

  const forceLogoutBecauseExpired = async () => {
    try {
      await appService.signOut();
    } catch (error) {
      console.error('Expired session logout error:', error);
    } finally {
      clearAuthLifetime();
      localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
      localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);
      resetAppState();
    }
  };

  const loadAppData = async (options?: { afterLogin?: boolean }) => {
  try {
    if (isResetPasswordPath()) {
      setAuthChecking(false);
      setView('reset-password');
      return;
    }

    if (isEmailChangeConfirmPath()) {
      setAuthChecking(false);
      setView('email-change-confirm');
      return;
    }

    if (hasPendingEmailVerification()) {
      blockAppUntilOtp();
      setAuthChecking(false);
      return;
    }

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session check error:', sessionError);
    }

    const session = sessionData?.session;

    if (!session) {
      setIsLoggedIn(false);
      setCurrentAuthUserId(null);
      setCurrentUserId(null);
      setUsers([]);
      setAllUsers([]);
      setChats([]);
      setMatches([]);
      setChatIdsByUser({});
      setPendingLikesCount(0);
      setMyProfileData(DEFAULT_PROFILE);
      setMyUserProfile(null);
      clearAuthLifetime();

      setView(prevView => {
        if (prevView === 'login') return 'login';
        if (prevView === 'reset-password') return 'reset-password';
        if (prevView === 'email-change-confirm') return 'email-change-confirm';
        return 'landing';
      });

      setTab('swipe');
      setAuthChecking(false);
      return;
    }

    const data = await appService.loadAppData();

    if (data.isLoggedIn && isAuthExpired()) {
      await forceLogoutBecauseExpired();
      return;
    }

    setIsLoggedIn(data.isLoggedIn);
    setCurrentAuthUserId(data.currentAuthUserId);
    setMyProfileData(data.myProfileData);

    const myProfile = (data as any).myUserProfile ?? (data as any).myProfile ?? null;
    setMyUserProfile(myProfile);

    let finalUsers = data.users;
    let finalAllUsers = data.allUsers;

    if (myProfile) {
      finalUsers = sortUsersByCompatibility(myProfile, data.users, t);
      finalAllUsers = sortUsersByCompatibility(myProfile, data.allUsers, t);
    }

    setUsers(finalUsers);
    setAllUsers(finalAllUsers);

    setChats(data.chats);
    setMatches(data.matches);
    setChatIdsByUser(data.chatIdsByUser);
    setPendingLikesCount(data.pendingLikesCount);

    const isIncomplete = (() => {
      if (!myProfile) return true;
      const hasAge = (myProfile.age && myProfile.age > 0);
      const hasDistricts = myProfile.districts && myProfile.districts.length > 0;
      const hasCompatibility = !!myProfile.compatibility;
      return !hasAge || !hasDistricts || !hasCompatibility;
    })();

    if (options?.afterLogin) {
      rememberSuccessfulLogin();
      if (isIncomplete) {
        setView('my-profile');
      } else {
        setView('welcome');
      }
      setTab('swipe');
      setIsTransitioning(false);
      return;
    }

    const savedView = getSavedView();
    const savedTab = getSavedTab();

    if (data.isLoggedIn) {
      if (isIncomplete) {
        if (view !== 'my-profile' && view !== 'settings' && view !== 'security' && view !== 'about') {
           setView('my-profile');
        }
      } else {
        if (savedView === 'landing' || savedView === 'login') {
          setView('app');
          setTab(savedTab);
        } else if (view === 'my-profile' && (options as any)?.isManualSave) {
          setView('app');
        } else {
          if (view === 'landing') setView(savedView);
        }
      }
    } else {
      setView(savedView);
      setTab(savedTab);
    }
  } catch (error) {
    console.error('App data loading error:', error);

    setIsLoggedIn(false);
    setIsTransitioning(false);

    setView(prevView => {
      if (prevView === 'login') return 'login';
      if (prevView === 'reset-password') return 'reset-password';
      if (prevView === 'email-change-confirm') return 'email-change-confirm';
      return 'landing';
    });
  } finally {
    setAuthChecking(false);
  }
};

  const refreshAppDataWithoutRedirect = async () => {
    await loadAppData();
  };

  useEffect(() => {
    let unsubscribeMessages: (() => void) | undefined;
    let unsubscribePresence: (() => void) | undefined;

    const subscription = appService.onAuthStateChange(
      (userId) => {
        if (isResetPasswordPath()) {
          setCurrentUserId(userId);
          setAuthChecking(false);
          setView('reset-password');
          return;
        }

        if (isEmailChangeConfirmPath()) {
          setCurrentUserId(userId);
          setAuthChecking(false);
          setView('email-change-confirm');
          return;
        }

        if (hasPendingEmailVerification()) {
          blockAppUntilOtp();
          setAuthChecking(false);
          return;
        }

        setCurrentUserId(userId);

        loadAppData();

        if (unsubscribeMessages) unsubscribeMessages();
        if (unsubscribePresence) unsubscribePresence();

        if (userId) {
          unsubscribeMessages = appService.subscribeToMessages(() => {
            loadAppData();
          });

          unsubscribePresence = appService.subscribeToPresence(
            userId,
            (onlineIds) => setOnlineUsers(onlineIds)
          );
        }
      },
      () => {
        if (isResetPasswordPath()) {
          setAuthChecking(false);
          setView('reset-password');
          return;
        }

        if (isEmailChangeConfirmPath()) {
          setAuthChecking(false);
          setView('email-change-confirm');
          return;
        }

        const pendingVerification = hasPendingEmailVerification();

        if (pendingVerification) {
          resetAppState({ keepLoginView: true });
        } else {
          clearAuthLifetime();
          resetAppState();
        }

        setAuthChecking(false);
        setIsTransitioning(false);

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
    setShowMatchHistory(false);

    if (hasPendingEmailVerification()) {
      setView('login');
      return;
    }

    if (isProfileIncomplete && isLoggedIn) {
      alert('Будь ласка, заповніть профіль, щоб отримати доступ до головної сторінки.');
      setView('my-profile');
      return;
    }

    if (isLoggedIn) {
      setView('app');
      setTab('swipe');
      localStorage.setItem('roommate_view', 'app');
      localStorage.setItem('roommate_tab', 'swipe');
      return;
    }

    setView('landing');
  };

  const handleLogout = async () => {
    try {
      await appService.signOut();

      clearAuthLifetime();

      localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
      localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

      resetAppState();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleResetPasswordDone = async () => {
    try {
      await appService.signOut();
    } catch (error) {
      console.error('Reset password sign out error:', error);
    }

    clearAuthLifetime();

    localStorage.removeItem('roommate_view');
    localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
    localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

    window.history.replaceState({}, '', '/');

    setIsLoggedIn(false);
    setCurrentAuthUserId(null);
    setCurrentUserId(null);
    setView('login');
    setTab('swipe');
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

  const [searchTerm, setSearchTerm] = useState('');

  const filteredSearchUsers = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return allUsers;
    return allUsers.filter(u => 
      u.name.toLowerCase().includes(query) || 
      (u.bio || '').toLowerCase().includes(query)
    );
  }, [allUsers, searchTerm]);

  const currentUser = users[0];
  const currentMatchDetails = getMatchDetails(myUserProfile, currentUser ?? null, t);

  const unreadChatsCount = chats.filter(chat =>
    chat.messages.some(msg => !msg.isRead && msg.senderId !== 'me')
  ).length;

  const welcomeName =
    myProfileData.name && myProfileData.name !== 'User'
      ? myProfileData.name
      : 'друже';

  if (authChecking) {
    return (
      <div className="app-container">
        <main className="app-loading-page">
          <div className="app-loading-card">
            <div className="app-loading-logo">
              <div className="app-loading-orbit" />
              <div className="app-loading-core" />
            </div>

            <div className="app-loading-spinner" />

            <h1>RoomMate</h1>

            <p>Завантажуємо ваш профіль та рекомендації...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      {view !== 'reset-password' && view !== 'email-change-confirm' && (
        <header className="topbar">
          <button
            type="button"
            className="topbar-brand-btn"
            onClick={goHome}
            aria-label="Go to home"
          >
            <div className="topbar-logo-wrap">
              <div className="topbar-logo-glow" />

              <div className="topbar-logo-core">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" fill="white" fillOpacity="0.9"/>
                  <path d="M9 21V12h6v9" fill="white" fillOpacity="0.6"/>
                </svg>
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
              onClick={goHome}
            >
              {t('nav.home')}
            </button>

            {!isLoggedIn ? (
              <button
                type="button"
                className={`topbar-sign-btn ${view === 'login' ? 'active' : ''}`}
                onClick={() => setView('login')}
              >
                {t('auth.signIn')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`topbar-link ${view === 'settings' ? 'active' : ''}`}
                  onClick={() => setView('settings')}
                >
                  {t('nav.settings')}
                </button>

                <button
                  type="button"
                  className={`topbar-link ${view === 'my-profile' ? 'active' : ''}`}
                  onClick={() => setView('my-profile')}
                >
                  {t('nav.profile')}
                </button>

                <div className="topbar-user">
                  <img 
                    src={myProfileData.avatarUrl} 
                    alt={myProfileData.name} 
                    className="topbar-user-avatar" 
                    style={{ width: '36px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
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
      )}

      <div className="app-body">
        {isTransitioning && (
          <div className="login-transition-overlay">
            <div className="login-transition-spinner">
              <div className="login-transition-orbit" />
              <div className="login-transition-core" />
            </div>
          </div>
        )}

        {showAppLayout && !isProfileIncomplete && (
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
        {view === 'welcome' && (
          <WelcomeScreen
            name={myProfileData?.name || 'User'}
            matchCount={matches?.length || 0}
            profileCount={allUsers?.length || 0}
            likesCount={pendingLikesCount || 0}
           onComplete={() => {
            localStorage.setItem('roommate_view', 'app');
            localStorage.setItem('roommate_tab', 'swipe');

            setView('app');
            setTab('swipe');
            setIsTransitioning(false);

            window.history.replaceState({}, '', '/');
          }}
          />
        )}

        <main className={`main-content ${showAppLayout ? 'with-sidebar' : ''}`}>
          {view === 'reset-password' && (
            <ResetPassword onDone={handleResetPasswordDone} />
          )}

          {view === 'email-change-confirm' && (
            <EmailChangeConfirm />
          )}

          {selectedUserForProfile && view !== 'reset-password' && view !== 'welcome' && view !== 'email-change-confirm' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 100,
                overflowY: 'auto',
                backgroundColor: 'var(--bg-base)',
              }}
            >
              <PublicProfileView
                user={selectedUserForProfile}
                housingDetails={selectedUserHousing}
                onClose={() => setSelectedUserForProfile(null)}
                onLike={
                  chatIdsByUser[selectedUserForProfile.id]
                    ? undefined
                    : async () => {
                        if (currentAuthUserId) {
                          await appService.likeUser(
                            currentAuthUserId,
                            selectedUserForProfile.id
                          );

                          await loadAppData();
                          setSelectedUserForProfile(null);
                        }
                      }
                }
              />
            </div>
          )}

          {showMatchHistory && view !== 'reset-password' && view !== 'welcome' && view !== 'email-change-confirm' && (
            <div
              style={{
                position: 'fixed',
                top: 88,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 100,
                overflowY: 'auto',
                backgroundColor: isLight ? '#f8f9fa' : '#0f172a',
              }}
            >
              <MatchHistoryView
                matchedUserIds={matches}
                allUsers={allUsers}
                onClose={() => setShowMatchHistory(false)}
                onOpenChat={(userId) => {
                  setShowMatchHistory(false);
                  setView('app');
                  setInitialChatUserId(userId);
                  setTab('chats');
                  handleOpenChatWith(userId);
                }}
                onUnmatch={async (userId) => {
                  try {
                    await supabase.rpc('cancel_match', {
                      target_user_id: userId,
                    });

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
                localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
                localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);

                rememberSuccessfulLogin();

                setIsLoggedIn(true);
                loadAppData({ afterLogin: true });
              }}
            />
          )}

          {view === 'preferences' && (
            <Preferences
              allUsers={allUsers}
              onSave={() => {
                refreshAppDataWithoutRedirect();
              }}
            />
          )}

          {view === 'my-profile' && (
            <div className="my-profile-layout reverse-layout">
              <div className="profile-preferences-area expanded">
                <Preferences
                  allUsers={allUsers}
                  onSave={() => {
                    refreshAppDataWithoutRedirect();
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
                      src={myProfileData.avatarUrl || DEFAULT_AVATAR}
                      alt={myProfileData.name}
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
                  className="settings-pro-card settings-pro-card-wide settings-pro-danger"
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
          )}

          {view === 'app' && tab === 'swipe' && (
            <div className="swipe-layout">
              {users.length > 0 && currentUser ? (
                <>
                  <div className="swipe-profile-panel">
                    <div className="profile-panel-header">
                      <div className="profile-avatar-ring">
                        <img
                          src={currentUser.avatarUrl || DEFAULT_AVATAR}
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
                      <h3 className="profile-section-title">{t('profile.aboutMe')}</h3>

                      <p className="profile-panel-bio">
                        {currentUser.bio || t('common.noDescription')}
                      </p>
                    </div>

                    <div className="profile-section">
                      <h3 className="profile-section-title">{t('profile.districtsTitle')}</h3>

                      <div className="profile-tags">
                        {currentUser.districts.length > 0 ? (
                          currentUser.districts.map((district) => (
                            <span key={district} className="profile-tag">
                              {district}
                            </span>
                          ))
                        ) : (
                          <span className="profile-tag">{t('common.districtNotSpecified')}</span>
                        )}
                      </div>
                    </div>

                    {currentMatchDetails && (
                      <div className="profile-section match-explain-section">
                        <div className="match-explain-head">
                          <div>
                            <h3 className="profile-section-title">{t('profile.whyMatchTitle')}</h3>

                            <p className="match-explain-sub">
                              {getMatchLevelText(currentMatchDetails.totalScore, t)} {t('profile.goodMatchWith').split(' ').slice(-1)[0] === 'з' ? 'з' : 'with'} {currentUser.name}.
                            </p>
                          </div>

                          <div className="match-mini-score">
                            <strong>{currentMatchDetails.totalScore}%</strong>
                            <span>MATCH</span>
                          </div>
                        </div>

                        <div className="match-breakdown-list">
                          {currentMatchDetails.breakdown.map((item) => (
                            <div key={item.key} className="match-breakdown-item">
                              <div className="match-breakdown-top">
                                <span>{item.label}</span>
                                <strong>{item.score}%</strong>
                              </div>

                              <div className="match-breakdown-bar">
                                <div
                                  className="match-breakdown-fill"
                                  style={{ width: `${item.score}%` }}
                                />
                              </div>

                              <p className="match-breakdown-description">
                                {item.description}
                              </p>
                            </div>
                          ))}
                        </div>

                        {currentMatchDetails.reasons.length > 0 && (
                          <div className="match-reason-box match-reason-box-good">
                            <h4>{t('matches.breakdown.whatMatches')}</h4>

                            {currentMatchDetails.reasons.slice(0, 4).map((reason) => (
                              <p key={reason}>✓ {reason}</p>
                            ))}
                          </div>
                        )}

                        {currentMatchDetails.warnings.length > 0 && (
                          <div className="match-reason-box match-reason-box-warning">
                            <h4>{t('matches.breakdown.whatMightNotFit')}</h4>

                            {currentMatchDetails.warnings.slice(0, 3).map((warning) => (
                              <p key={warning}>⚠ {warning}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      className="message-btn pro-profile-btn"
                      onClick={() => handleOpenPublicProfile(currentUser)}
                    >
                      {t('matches.breakdown.learnMore', { name: currentUser.name })}
                    </button>
                  </div>

                  <div className="swipe-center-col">
                    <div className="card-stack">
                      <SwipeCard
                        key={currentUser.id}
                        user={currentUser}
                        onViewProfile={() => handleOpenPublicProfile(currentUser)}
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
                <div className="empty-state-container">
                  <div className="empty-state-card">
                    <div className="empty-state-icon">
                      <Users size={52} strokeWidth={2.2} />
                    </div>

                    <span className="empty-state-kicker">
                      ROOMMATE DISCOVERY
                    </span>

                    <h2>No more roommate suggestions right now</h2>

                    <p>
                      You've viewed all currently available roommate profiles.
                      New recommendations will appear automatically when more
                      compatible users join or update their profiles.
                    </p>

                    <div className="empty-state-info-grid">
                      <div className="empty-state-info-card">
                        <strong>{matches.length}</strong>
                        <span>Current Matches</span>
                      </div>

                      <div className="empty-state-info-card">
                        <strong>{allUsers.length}</strong>
                        <span>Total Profiles</span>
                      </div>

                      <div className="empty-state-info-card">
                        <strong>{pendingLikesCount}</strong>
                        <span>Pending Likes</span>
                      </div>
                    </div>

                    <div className="empty-state-actions">
                      <button
                        className="empty-state-button primary"
                        onClick={() => window.location.reload()}
                      >
                        <RefreshCw size={18} />
                        <span>Refresh Recommendations</span>
                      </button>

                      <button
                        className="empty-state-button secondary"
                        onClick={() => setView('my-profile')}
                      >
                        <Sparkles size={18} />
                        <span>Improve My Profile</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {view === 'app' && tab === 'chats' && (
            <ChatView
              key={initialChatUserId ?? 'default'}
              threads={chats}
              users={allUsers}
              initialUserId={initialChatUserId}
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
              onOpenChat={(userId) => {
                setInitialChatUserId(userId);
                setTab('chats');
              }}
              onAccept={async (userId) => {
                if (currentAuthUserId) {
                  await appService.likeUser(currentAuthUserId, userId);
                  await loadAppData();
                }
              }}
              onReject={async (userId) => {
                if (currentAuthUserId) {
                  await supabase
                    .from('likes')
                    .delete()
                    .match({
                      liker_id: userId,
                      liked_id: currentAuthUserId,
                    });

                  await loadAppData();
                }
              }}
            />
          )}

          {view === 'app' && tab === 'search' && (
  <div className="search-view">
    <input
      className="search-big-input"
      placeholder={t('search.placeholder')}
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />

    <div className="search-results">
      {filteredSearchUsers?.length > 0 ? (
        filteredSearchUsers.map((user) => {
          const isMatched = matches?.includes(user.id);

          const handleChatClick = (e: React.MouseEvent) => {
            e.stopPropagation();

            if (!isMatched) {
              alert(t('search.notMatched'));
              return;
            }

            setInitialChatUserId(user.id);
            setTab('chats');
            setView('app');
          };

          const handleProfileClick = () => {
            handleOpenPublicProfile(user);
          };

          return (
              <div
                key={user.id}
                className="search-result-item"
                onClick={handleProfileClick}
                style={{ cursor: 'pointer' }}
              >
                <img
                  src={user.avatarUrl || DEFAULT_AVATAR}
                  alt={user.name}
                  className="search-avatar"
                />

                <div className="search-info">
                <div className="search-name">
                  {user.name}, {user.age}
                </div>

                <div className="search-district">
                  {user.districts?.length > 0
                    ? user.districts[0]
                    : t('common.districtNotSpecified')}
                </div>
              </div>

              <button
                type="button"
                className={`search-msg-btn ${isMatched ? 'matched' : ''}`}
                onClick={handleChatClick}
                title={
                  isMatched
                    ? t('search.goToChat')
                    : t('search.notMatched')
                }
              >
                💬
              </button>
            </div>
          );
        })
      ) : (
        <div className="search-empty">
          {t('search.noResults', 'No users found')}
        </div>
      )}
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

      {showAppLayout && (
        <MobileNav
          active={tab}
          view={view}
          onChange={(newTab) => {
            if (isProfileIncomplete) {
              alert('Будь ласка, заповніть профіль, щоб отримати доступ до цього розділу.');
              setView('my-profile');
              return;
            }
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