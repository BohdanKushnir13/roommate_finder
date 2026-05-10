
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { appService } from '../backend/appService';

export const PENDING_EMAIL_VERIFICATION_KEY = 'pending_email_verification';
export const PENDING_GOOGLE_VERIFICATION_KEY = 'pending_google_email_verification';
const BROWSER_SESSION_STARTED_KEY = 'roommate_browser_session_started';
const LAST_LOGIN_AT_KEY = 'roommate_last_login_at';
const AUTH_LIFETIME_MS = 3 * 24 * 60 * 60 * 1000;

export const isResetPasswordPath = () => window.location.pathname === '/reset-password';
export const isEmailChangeConfirmPath = () => window.location.pathname === '/email-change-confirm';

export const hasPendingEmailVerification = () => {
  return (
    localStorage.getItem(PENDING_EMAIL_VERIFICATION_KEY) === 'true' ||
    localStorage.getItem(PENDING_GOOGLE_VERIFICATION_KEY) === 'true'
  );
};

export const rememberSuccessfulLogin = () => {
  localStorage.setItem(LAST_LOGIN_AT_KEY, String(Date.now()));
};

export const clearAuthLifetime = () => {
  localStorage.removeItem(LAST_LOGIN_AT_KEY);
};

export const isAuthExpired = () => {
  const lastLoginAt = Number(localStorage.getItem(LAST_LOGIN_AT_KEY));
  if (!lastLoginAt) return false;
  return Date.now() - lastLoginAt > AUTH_LIFETIME_MS;
};

export const getSavedView = (isLoggedIn: boolean): any => {
  if (isResetPasswordPath()) return 'reset-password';
  if (isEmailChangeConfirmPath()) return 'email-change-confirm';
  if (hasPendingEmailVerification()) return 'login';

  const browserSessionStarted = sessionStorage.getItem(BROWSER_SESSION_STARTED_KEY) === 'true';
  if (!browserSessionStarted) {
    sessionStorage.setItem(BROWSER_SESSION_STARTED_KEY, 'true');
    return 'landing';
  }

  const saved = localStorage.getItem('roommate_view');
  if (saved === 'welcome') return 'app';
  if (saved === 'reset-password' && !isResetPasswordPath()) return 'login';
  if (saved === 'email-change-confirm' && !isEmailChangeConfirmPath()) return 'login';

  if (saved) return saved;
  return isLoggedIn ? 'app' : 'landing';
};

export const useAuth = (onAuthStateChanged: (userId: string | null) => void) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [currentAuthUserId, setCurrentAuthUserId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleLogout = async (resetCallback: () => void) => {
    try {
      await appService.signOut();
      clearAuthLifetime();
      localStorage.removeItem(PENDING_EMAIL_VERIFICATION_KEY);
      localStorage.removeItem(PENDING_GOOGLE_VERIFICATION_KEY);
      resetCallback();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleResetPasswordDone = async (resetCallback: () => void) => {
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
    resetCallback();
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const userId = session?.user?.id || null;
      setCurrentUserId(userId);
      setCurrentAuthUserId(userId);
      setIsLoggedIn(!!userId);
      
      if (event === 'SIGNED_IN') {
        rememberSuccessfulLogin();
      }
      
      if (event === 'SIGNED_OUT') {
        clearAuthLifetime();
      }

      onAuthStateChanged(userId);
      setAuthChecking(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    isLoggedIn,
    setIsLoggedIn,
    authChecking,
    setAuthChecking,
    currentAuthUserId,
    setCurrentAuthUserId,
    currentUserId,
    setCurrentUserId,
    isTransitioning,
    setIsTransitioning,
    handleLogout,
    handleResetPasswordDone,
  };
};
