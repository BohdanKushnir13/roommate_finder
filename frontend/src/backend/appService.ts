import { supabase } from '../lib/supabaseClient';
import { ChatThread, UserProfile } from '../data/types';

export interface MyProfileData {
  name: string;
  age: number;
  bio: string;
  avatarUrl: string;
}

export interface AppData {
  currentAuthUserId: string | null;
  isLoggedIn: boolean;
  myProfileData: MyProfileData;
  users: UserProfile[];
  allUsers: UserProfile[];
  chats: ChatThread[];
  matches: string[];
  chatIdsByUser: Record<string, string>;
  pendingLikesCount: number;
}

const defaultProfile: MyProfileData = {
  name: 'User',
  age: 19,
  bio: '',
  avatarUrl: '/img/Bohdan.png',
};

const mapProfileToUser = (profile: any): UserProfile => ({
  id: profile.id,
  name: profile.name ?? 'New User',
  age: profile.age ?? 18,
  avatarUrl: profile.avatar_url || '/img/Bohdan.png',
  districts: (profile.profile_districts?.map((d: any) => d.district) ?? [
    'Frankivsky',
  ]) as any,
  budget: {
    min: profile.budget_min ?? 5000,
    max: profile.budget_max ?? 15000,
  },
  dealbreakers:
    profile.profile_dealbreakers?.map((d: any) => d.dealbreaker) ?? [],
  hasPet: profile.has_pet ?? false,
  bio: profile.bio ?? 'Профіль користувача RoomMate.',
});

const loadMatchesAndChats = async (myId: string) => {
  const { data: matchRows, error: matchError } = await supabase
    .from('matches')
    .select('*')
    .or(`user1_id.eq.${myId},user2_id.eq.${myId}`);

  if (matchError) throw matchError;

  const safeMatches = matchRows ?? [];

  const matchedUserIds = safeMatches.map((m: any) =>
    m.user1_id === myId ? m.user2_id : m.user1_id
  );

  if (safeMatches.length === 0) {
    return {
      matches: matchedUserIds,
      chats: [],
      chatIdsByUser: {},
    };
  }

  const matchIds = safeMatches.map((m: any) => m.id);

  const { data: chatRows, error: chatError } = await supabase
    .from('chats')
    .select('*')
    .in('match_id', matchIds);

  if (chatError) throw chatError;

  const safeChats = chatRows ?? [];
  const chatIdsByUser: Record<string, string> = {};
  const threads: ChatThread[] = [];

  for (const chat of safeChats) {
    const match = safeMatches.find((m: any) => m.id === chat.match_id);
    if (!match) continue;

    const otherUserId =
      match.user1_id === myId ? match.user2_id : match.user1_id;

    chatIdsByUser[otherUserId] = chat.id;

    const { data: messageRows, error: messageError } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chat.id)
      .order('created_at', { ascending: true });

    if (messageError) throw messageError;

    threads.push({
      userId: otherUserId,
      lastSeen: new Date(),
      messages: (messageRows ?? []).map((msg: any) => ({
        id: msg.id,
        senderId: msg.sender_id === myId ? 'me' : otherUserId,
        text: msg.text,
        timestamp: new Date(msg.created_at.includes('Z') ? msg.created_at : `${msg.created_at}Z`),
        isRead: msg.is_read
      })),
    });
  }

  return {
    matches: matchedUserIds,
    chats: threads,
    chatIdsByUser,
  };
};

export const appService = {
  async loadAppData(): Promise<AppData> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        currentAuthUserId: null,
        isLoggedIn: false,
        myProfileData: defaultProfile,
        users: [],
        allUsers: [],
        chats: [],
        matches: [],
        chatIdsByUser: {},
        pendingLikesCount: 0,
      };
    }

    const { data: myProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    const myProfileData: MyProfileData = myProfile
      ? {
          name: myProfile.name ?? 'User',
          age: myProfile.age ?? 19,
          bio: myProfile.bio ?? '',
          avatarUrl: myProfile.avatar_url || '/img/Bohdan.png',
        }
      : defaultProfile;

    const { data: profiles, error: usersError } = await supabase
      .from('profiles')
      .select(`
        *,
        profile_districts(district),
        profile_dealbreakers(dealbreaker)
      `)
      .neq('id', user.id);

    if (usersError) throw usersError;

    const { data: myLikes } = await supabase
      .from('likes')
      .select('liked_id')
      .eq('liker_id', user.id);

    const likedIds = new Set((myLikes ?? []).map((l: any) => l.liked_id));

    const { data: receivedLikes } = await supabase
        .from('likes')
        .select('liker_id')
        .eq('liked_id', user.id);

    const pendingLikesCount = (receivedLikes ?? []).filter(
        (l: any) => !likedIds.has(l.liker_id)
    ).length;

    const mappedUsers = (profiles ?? []).map(mapProfileToUser);

    const matchData = await loadMatchesAndChats(user.id);

    return {
      currentAuthUserId: user.id,
      isLoggedIn: true,
      myProfileData,
      allUsers: mappedUsers,
      users: mappedUsers.filter((u) => !likedIds.has(u.id)),
      chats: matchData.chats,
      matches: matchData.matches,
      chatIdsByUser: matchData.chatIdsByUser,
      pendingLikesCount,
    };
  },

  async signOut() {
    await supabase.auth.signOut();
  },

  async likeUser(likerId: string, likedId: string) {
  const { error } = await supabase.from('likes').insert({
    liker_id: likerId,
    liked_id: likedId,
  });

  if (error) throw error;

  // Перевіряємо чи є взаємний лайк
  const { data } = await supabase
    .from('likes')
    .select('id')
    .eq('liker_id', likedId)
    .eq('liked_id', likerId)
    .maybeSingle();

  return { isMatch: !!data };
},

  async sendMessage(chatId: string, senderId: string, text: string) {
    const { error } = await supabase.from('messages').insert({
      chat_id: chatId,
      sender_id: senderId,
      text,
    });

    if (error) throw error;
  },

  async updateBasicProfile(userId: string, profileData: MyProfileData) {
    const { error } = await supabase
      .from('profiles')
      .update({
        name: profileData.name,
        age: profileData.age,
        bio: profileData.bio,
        avatar_url: profileData.avatarUrl,
      })
      .eq('id', userId);

    if (error) throw error;
  },

  async verifyCurrentPassword(password: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !user.email) return false;

    const { error } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: password,
    });

    return !error;
  },

  async updatePassword(currentPassword: string, newPassword: string) {
    const isPasswordValid = await this.verifyCurrentPassword(currentPassword);
    if (!isPasswordValid) {
      throw new Error('Неправильний поточний пароль');
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;
  },

  async updateEmail(currentPassword: string, newEmail: string) {
    const isPasswordValid = await this.verifyCurrentPassword(currentPassword);
    if (!isPasswordValid) {
      throw new Error('Неправильний пароль');
    }

    const { error } = await supabase.auth.updateUser({
      email: newEmail
    });

    if (error) throw error;

  },

  async deleteAccount() {
    const { error } = await supabase.rpc('delete_user_account');

    if (error) {
      throw error;
    }

    await this.signOut();
  },

  onAuthStateChange(callback: (userId: string) => void, onLogout: () => void) {
    const { data: listener } = supabase.auth.onAuthStateChange(
        async (event, session) => {

          if (event === 'USER_UPDATED') {
            if (session?.user?.email) {
              await supabase
                  .from('profiles')
                  .update({ email: session.user.email })
                  .eq('id', session.user.id);
            }
          }

          if (session?.user) {
            supabase.realtime.setAuth(session.access_token);
            callback(session.user.id);
          } else {
            onLogout();
          }
        }
    );

    return listener.subscription;
  },

  subscribeToMessages(callback: () => void) {
    console.log('📡 [Realtime] Підключення каналу...');

    const channel = supabase
        .channel('messages_insert_channel')
        // @ts-ignore
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
          console.log('🔥 [Realtime] Нове повідомлення отримано:', payload);
          callback();
        })
        .subscribe((status) => {
          console.log('🔄 [Realtime] Статус:', status);
        });

    return () => {
      // @ts-ignore
      supabase.removeChannel(channel);
    };
  },

  subscribeToPresence(currentUserId: string, onUpdate: (onlineUserIds: string[]) => void) {
    console.log('📡 [Presence] Підключення до трекінгу онлайну...');

    const channel = supabase.channel('global_online_users', {
      config: { presence: { key: currentUserId } },
    });

    channel
        .on('presence', { event: 'sync' }, () => {
          // Отримуємо поточний стан (хто в онлайні)
          const newState = channel.presenceState();
          // Витягуємо лише ключі (це і є ID користувачів)
          const onlineIds = Object.keys(newState);
          onUpdate(onlineIds);
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            // Як тільки підключились, кажемо: "Я тут!"
            await channel.track({ is_online: true });
          }
        });

    return () => {
      // @ts-ignore
      supabase.removeChannel(channel);
    };
  },

  async markMessagesAsRead(chatId: string, currentUserId: string) {
    const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('chat_id', chatId)
        .neq('sender_id', currentUserId)
        .eq('is_read', false);

    if (error) console.error('Помилка оновлення статусу:', error);
  },

  async deleteMessage(messageId: string) {
    const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

    if (error) {
      console.error('Помилка видалення повідомлення:', error);
    }
  },

};