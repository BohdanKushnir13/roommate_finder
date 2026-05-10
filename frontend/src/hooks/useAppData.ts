
import { useState, useCallback } from 'react';
import { UserProfile, ChatThread } from '../data/types';
import { appService, MyProfileData } from '../backend/appService';
import { sortUsersByCompatibility } from '../backend/matchService';
import { supabase } from '../lib/supabaseClient';

const DEFAULT_PROFILE: MyProfileData = {
  name: 'User',
  age: 19,
  bio: '',
  avatarUrl: '/img/Bohdan.png',
};

export const useAppData = (t: any) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [chatIdsByUser, setChatIdsByUser] = useState<Record<string, string>>({});
  const [pendingLikesCount, setPendingLikesCount] = useState<number>(0);
  const [myProfileData, setMyProfileData] = useState<MyProfileData>(DEFAULT_PROFILE);
  const [myUserProfile, setMyUserProfile] = useState<UserProfile | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  const loadAppData = useCallback(async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) return null;

      const data = await appService.loadAppData();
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

      return data;
    } catch (error) {
      console.error('App data loading error:', error);
      throw error;
    }
  }, [t]);

  const resetData = useCallback(() => {
    setUsers([]);
    setAllUsers([]);
    setChats([]);
    setMatches([]);
    setChatIdsByUser({});
    setPendingLikesCount(0);
    setMyProfileData(DEFAULT_PROFILE);
    setMyUserProfile(null);
  }, []);

  return {
    users,
    setUsers,
    allUsers,
    setAllUsers,
    chats,
    setChats,
    matches,
    setMatches,
    chatIdsByUser,
    setChatIdsByUser,
    pendingLikesCount,
    setPendingLikesCount,
    myProfileData,
    setMyProfileData,
    myUserProfile,
    setMyUserProfile,
    onlineUsers,
    setOnlineUsers,
    loadAppData,
    resetData,
  };
};
