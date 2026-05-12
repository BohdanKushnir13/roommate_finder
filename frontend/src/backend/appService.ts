import { supabase } from '../lib/supabaseClient';
import { ChatThread, UserProfile } from '../data/types';

export interface MyProfileData {
  name: string;
  age: number;
  bio: string;
  avatarUrl: string;
}

export interface ExtendedUserProfile extends UserProfile {
  profilePhotos?: string[];
  qualities?: string[];
  blockedTraits?: string[];
  housingStatus?: 'looking' | 'has_flat';
  petType?: string;
  petName?: string;
  petDescription?: string;
  petPhotoUrl?: string;
}

export interface AppData {
  currentAuthUserId: string | null;
  isLoggedIn: boolean;
  myProfileData: MyProfileData;
  myUserProfile?: ExtendedUserProfile | null;
  users: ExtendedUserProfile[];
  allUsers: ExtendedUserProfile[];
  chats: ChatThread[];
  matches: string[];
  chatIdsByUser: Record<string, string>;
  pendingLikesCount: number;
}

// Дефолтна аватарка — фото Богдана
export const DEFAULT_AVATAR = '/img/Bohdan.png';

const defaultProfile: MyProfileData = {
  name: 'User',
  age: 0,
  bio: '',
  avatarUrl: DEFAULT_AVATAR,
};

const DEFAULT_COMPATIBILITY = {
  schedule: 0,
  cleanliness: 0,
  noise: 0,
  social: 0,
};


const PROFILE_SELECT = `
  *,
  compatibility_settings(
    profile_id,
    schedule,
    cleanliness,
    noise,
    social
  ),
  profile_districts(district),
  profile_dealbreakers(dealbreaker),
  profile_qualities(quality),
  profile_blocked_traits(trait),
  profile_photos(
    id,
    profile_id,
    photo_url,
    storage_path,
    is_main,
    created_at
  ),
  profile_pet_photos(
    id,
    profile_id,
    photo_url,
    storage_path,
    created_at
  )
`;

const RESET_PASSWORD_PATH = '/reset-password';
const PASSWORD_CHANGE_TIMEOUT_MS = 15000;

const isValidEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const normalizeEmail = (email: string) => {
  return email.trim().toLowerCase();
};

const normalizePassword = (password: string) => {
  return password.trim();
};

const getResetPasswordRedirectUrl = () => {
  return `${window.location.origin}${RESET_PASSWORD_PATH}`;
};

const getFriendlyAuthError = (error: any) => {
  const message = String(error?.message || error || '').toLowerCase();

  if (
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('security purposes') ||
    message.includes('request this after')
  ) {
    return 'Забагато спроб. Зачекай кілька хвилин і спробуй ще раз.';
  }

  if (
    message.includes('invalid') ||
    message.includes('otp') ||
    message.includes('nonce') ||
    message.includes('token')
  ) {
    return 'Невірний код підтвердження. Перевір код і введи ще раз.';
  }

  if (message.includes('expired')) {
    return 'Код підтвердження прострочений. Надішли новий код.';
  }

  if (message.includes('same password')) {
    return 'Новий пароль має відрізнятися від поточного.';
  }

  if (message.includes('password')) {
    return 'Пароль занадто пройстий або некоректний. Мінімум 6 символів.';
  }

  if (message.includes('email')) {
    return 'Не вдалося виконати дію з email. Перевір адресу і спробуй ще раз.';
  }

  return error?.message || 'Сталася помилка. Спробуй ще раз.';
};

const withTimeout = async <T,>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> => {
  let timerId: number | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId) {
      window.clearTimeout(timerId);
    }
  }
};

const getSafeProfilePhotos = (profile: any): string[] => {
  const photos =
    (profile.profile_photos
      ?.slice()
      ?.sort((a: any, b: any) => Number(b.is_main) - Number(a.is_main))
      ?.map((photo: any) => photo.photo_url)
      ?.filter(Boolean) as string[]) ?? [];

  // Якщо фото порожні, повертаємо хоча б дефолтну, але краще фільтрувати Boolean
  return photos.length > 0 ? photos : [];
};

const calculateAgeFromDate = (birthDate: string | null) => {
  if (!birthDate) return 0;
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const mapProfileToUser = (profile: any): ExtendedUserProfile => {
  const profilePhotos = getSafeProfilePhotos(profile);
  const petPhotoUrl = profile.profile_pet_photos?.[0]?.photo_url || '';
  
  const age = profile.age && profile.age > 0 
    ? profile.age 
    : (profile.birth_date ? calculateAgeFromDate(profile.birth_date) : 19);

  // Важливо: гарантуємо, що avatarUrl НІКОЛИ не порожній
  const avatarUrl = profilePhotos[0] || profile.avatar_url || DEFAULT_AVATAR;

  return {
    id: profile.id,
    name: profile.name ?? 'New User',
    age,
    avatarUrl,
    profilePhotos: profilePhotos.length > 0 ? profilePhotos : [avatarUrl],

    districts: (profile.profile_districts?.map((item: any) => item.district) ?? []) as any,

    budget: {
      min: profile.budget_min ?? 5000,
      max: profile.budget_max ?? 15000,
    },

    dealbreakers:
      profile.profile_dealbreakers?.map((item: any) => item.dealbreaker) ?? [],

    qualities:
      profile.profile_qualities?.map((item: any) => item.quality) ?? [],

    blockedTraits:
      profile.profile_blocked_traits?.map((item: any) => item.trait) ?? [],

    hasPet: profile.has_pet ?? false,
    petType: profile.pet_type ?? '',
    petName: profile.pet_name ?? '',
    petDescription: profile.pet_description ?? '',
    petPhotoUrl,

    housingStatus: profile.housing_status ?? 'looking',
    bio: profile.bio ?? '',

    compatibility: profile.compatibility_settings?.[0] ?? DEFAULT_COMPATIBILITY,
  };
};

const loadMatchesAndChats = async (myId: string) => {
  const { data: matchRows, error: matchError } = await supabase
    .from('matches')
    .select('*')
    .or(`user1_id.eq.${myId},user2_id.eq.${myId}`);

  if (matchError) throw matchError;

  const safeMatches = matchRows ?? [];

  const matchedUserIds = safeMatches.map((match: any) =>
    match.user1_id === myId ? match.user2_id : match.user1_id
  );

  if (safeMatches.length === 0) {
    return {
      matches: matchedUserIds,
      chats: [],
      chatIdsByUser: {},
    };
  }

  const matchIds = safeMatches.map((match: any) => match.id);

  const { data: chatRows, error: chatError } = await supabase
    .from('chats')
    .select('*')
    .in('match_id', matchIds);

  if (chatError) throw chatError;

  const safeChats = chatRows ?? [];
  const chatIdsByUser: Record<string, string> = {};
  const threads: ChatThread[] = [];

  for (const chat of safeChats) {
    const match = safeMatches.find((item: any) => item.id === chat.match_id);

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
      messages: (messageRows ?? []).map((message: any) => ({
        id: message.id,
        senderId: message.sender_id === myId ? 'me' : otherUserId,
        text: message.text,
        timestamp: new Date(
          message.created_at?.includes('Z')
            ? message.created_at
            : `${message.created_at}Z`
        ),
        isRead: message.is_read,
      })),
    });
  }

  return {
    matches: matchedUserIds,
    chats: threads,
    chatIdsByUser,
  };
};

export const getAvatarColor = (name: string) => {
  const colors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#14b8a6', '#6366f1'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export const getInitials = (name: string) => {
  return (name || 'U').trim().charAt(0).toUpperCase();
};

export const appService = {
  async loadAppData(): Promise<AppData> {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;

    if (!user) {
      return {
        currentAuthUserId: null,
        isLoggedIn: false,
        myProfileData: defaultProfile,
        myUserProfile: null,
        users: [],
        allUsers: [],
        chats: [],
        matches: [],
        chatIdsByUser: {},
        pendingLikesCount: 0,
      };
    }

    const { data: myProfile, error: myProfileError } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT)
      .eq('id', user.id)
      .maybeSingle();

    if (myProfileError) throw myProfileError;

    const myProfileData: MyProfileData = myProfile
      ? {
          name: myProfile.name ?? 'User',
          age: myProfile.age ?? 19,
          bio: myProfile.bio ?? '',
          avatarUrl:
            getSafeProfilePhotos(myProfile)[0] ||
            myProfile.avatar_url ||
            DEFAULT_AVATAR,
        }
      : defaultProfile;

    const myUserProfile = myProfile ? mapProfileToUser(myProfile) : null;

    const { data: profiles, error: usersError } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT)
      .neq('id', user.id);

    if (usersError) throw usersError;

    const { data: myLikes, error: myLikesError } = await supabase
      .from('likes')
      .select('liked_id')
      .eq('liker_id', user.id);

    if (myLikesError) throw myLikesError;

    const likedIds = new Set((myLikes ?? []).map((like: any) => like.liked_id));

    const { data: receivedLikes, error: receivedLikesError } = await supabase
      .from('likes')
      .select('liker_id')
      .eq('liked_id', user.id);

    if (receivedLikesError) throw receivedLikesError;

    const pendingLikesCount = (receivedLikes ?? []).filter(
      (like: any) => !likedIds.has(like.liker_id)
    ).length;

    const mappedUsers = (profiles ?? []).map(mapProfileToUser);
    const matchData = await loadMatchesAndChats(user.id);

    return {
      currentAuthUserId: user.id,
      isLoggedIn: true,
      myProfileData,
      myUserProfile,
      allUsers: mappedUsers,
      users: mappedUsers.filter(item => !likedIds.has(item.id)),
      chats: matchData.chats,
      matches: matchData.matches,
      chatIdsByUser: matchData.chatIdsByUser,
      pendingLikesCount,
    };
  },

  async getCurrentAuthUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    return data.user;
  },

  async getCurrentEmail() {
    const user = await this.getCurrentAuthUser();

    return user?.email ?? '';
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  },

  async likeUser(likerId: string, likedId: string) {
    const { error } = await supabase
      .from('likes')
      .insert({
        liker_id: likerId,
        liked_id: likedId,
      });

    if (error) throw error;

    const { data: mutualLike, error: mutualLikeError } = await supabase
      .from('likes')
      .select('id')
      .eq('liker_id', likedId)
      .eq('liked_id', likerId)
      .maybeSingle();

    if (mutualLikeError) throw mutualLikeError;

    return {
      isMatch: Boolean(mutualLike),
    };
  },

  async sendMessage(chatId: string, senderId: string, text: string) {
    const cleanText = text.trim();

    if (!cleanText) {
      throw new Error('Повідомлення не може бути порожнім');
    }

    const { error } = await supabase
      .from('messages')
      .insert({
        chat_id: chatId,
        sender_id: senderId,
        text: cleanText,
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

  async sendPasswordResetEmail(email?: string) {
    const currentEmail = await this.getCurrentEmail();
    const cleanEmail = normalizeEmail(email || currentEmail);

    if (!cleanEmail) {
      throw new Error('Не вдалося визначити email акаунта. Введи email вручну.');
    }

    if (!isValidEmail(cleanEmail)) {
      throw new Error('Введи коректний email.');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: getResetPasswordRedirectUrl(),
    });

    if (error) {
      throw new Error(getFriendlyAuthError(error));
    }

    return cleanEmail;
  },

  async sendPasswordChangeCode() {
    const currentEmail = await this.getCurrentEmail();

    if (!currentEmail) {
      throw new Error('Не вдалося визначити email поточного акаунта.');
    }

    const { error } = await withTimeout(
      supabase.auth.reauthenticate(),
      PASSWORD_CHANGE_TIMEOUT_MS,
      'Надсилання коду триває занадто довго. Перевір інтернет і спробуй ще раз.'
    );

    if (error) {
      throw new Error(getFriendlyAuthError(error));
    }

    return currentEmail;
  },

  async changePasswordWithCode(code: string, newPassword: string) {
    const cleanCode = code.trim();
    const cleanPassword = normalizePassword(newPassword);

    if (!cleanCode) {
      throw new Error('Введи код підтвердження з пошти.');
    }

    if (cleanCode.length < 6) {
      throw new Error('Код підтвердження має містити 6 цифр.');
    }

    if (!cleanPassword) {
      throw new Error('Введи новий пароль.');
    }

    if (cleanPassword.length < 6) {
      throw new Error('Пароль має містити мінімум 6 символів.');
    }

    const { data, error } = await withTimeout(
      supabase.auth.updateUser({
        password: cleanPassword,
        nonce: cleanCode,
      }),
      PASSWORD_CHANGE_TIMEOUT_MS,
      'Збереження пароля триває занадто довго. Надішли новий код і спробуй ще раз.'
    );

    if (error) {
      throw new Error(getFriendlyAuthError(error));
    }

    if (!data.user) {
      throw new Error('Пароль змінено, але не вдалося оновити дані користувача. Перезайди в акаунт.');
    }

    return data.user;
  },

  async sendEmailChangeConfirmation(newEmail: string) {
    const cleanEmail = normalizeEmail(newEmail);

    if (!cleanEmail) {
      throw new Error('Введи новий email для входу.');
    }

    if (!isValidEmail(cleanEmail)) {
      throw new Error('Введи коректний email.');
    }

    const currentEmail = await this.getCurrentEmail();

    if (currentEmail && normalizeEmail(currentEmail) === cleanEmail) {
      throw new Error('Новий email має відрізнятися від поточного.');
    }

    const { error } = await supabase.auth.updateUser({
      email: cleanEmail,
    });

    if (error) {
      throw new Error(getFriendlyAuthError(error));
    }

    return cleanEmail;
  },

  async completePasswordReset(newPassword: string) {
    const cleanPassword = normalizePassword(newPassword);

    if (!cleanPassword) {
      throw new Error('Введи новий пароль.');
    }

    if (cleanPassword.length < 6) {
      throw new Error('Пароль має містити мінімум 6 символів.');
    }

    const { data, error } = await withTimeout(
      supabase.auth.updateUser({
        password: cleanPassword,
      }),
      PASSWORD_CHANGE_TIMEOUT_MS,
      'Збереження пароля триває занадто довго. Перевір інтернет і спробуй ще раз.'
    );

    if (error) {
      throw new Error(getFriendlyAuthError(error));
    }

    if (!data.user) {
      throw new Error('Пароль змінено, але не вдалося оновити дані користувача. Перезайди в акаунт.');
    }

    return data.user;
  },

  async verifyCurrentPassword(password: string): Promise<boolean> {
    const currentEmail = await this.getCurrentEmail();

    if (!currentEmail) return false;

    const { error } = await supabase.auth.signInWithPassword({
      email: currentEmail,
      password,
    });

    return !error;
  },

  async updatePassword(currentPassword: string, newPassword: string) {
    const isPasswordValid = await this.verifyCurrentPassword(currentPassword);

    if (!isPasswordValid) {
      throw new Error('Неправильний поточний пароль');
    }

    return this.completePasswordReset(newPassword);
  },

  async updateEmail(currentPassword: string, newEmail: string) {
    const isPasswordValid = await this.verifyCurrentPassword(currentPassword);

    if (!isPasswordValid) {
      throw new Error('Неправильний пароль');
    }

    return this.sendEmailChangeConfirmation(newEmail);
  },

  async deleteAccount() {
    const { error } = await supabase.rpc('delete_user_account');

    if (error) throw error;

    await this.signOut();
  },

  onAuthStateChange(callback: (userId: string) => void, onLogout: () => void) {
  const { data: listener } = supabase.auth.onAuthStateChange(
    (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        return;
      }

      if (event === 'USER_UPDATED' && session?.user?.email) {
        window.setTimeout(() => {
          supabase
            .from('profiles')
            .update({ email: session.user.email })
            .eq('id', session.user.id)
            .then(({ error }) => {
              if (error) {
                console.error('Помилка оновлення email у profiles:', error);
              }
            });
        }, 0);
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
    const channel = supabase
      .channel('messages_insert_channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => {
          callback();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToPresence(
    currentUserId: string,
    onUpdate: (onlineUserIds: string[]) => void
  ) {
    const channel = supabase.channel('global_online_users', {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const newState = channel.presenceState();
        const onlineIds = Object.keys(newState);
        onUpdate(onlineIds);
      })
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ is_online: true });
        }
      });

    return () => {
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

    if (error) {
      console.error('Помилка оновлення статусу повідомлень:', error);
    }
  },

  async deleteMessage(messageId: string) {
    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('id', messageId);

    if (error) {
      console.error('Помилка видалення повідомлення:', error);
      throw error;
    }
  },
};