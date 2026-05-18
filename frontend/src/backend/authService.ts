import { supabase } from '../lib/supabaseClient';

export const authService = {
  // 🔹 Реєстрація через email/password
  async signUp(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          name: cleanEmail.split('@')[0],
        },
      },
    });

    if (error) {
      const msg = error.message?.toLowerCase() ?? '';

      if (msg.includes('already registered') || msg.includes('already exists')) {
        throw new Error('Цей email вже зареєстрований. Спробуй увійти.');
      }

      if (msg.includes('weak') || msg.includes('password')) {
        throw new Error('Пароль занадто простий. Мінімум 6 символів.');
      }

      throw new Error(error.message || 'Помилка реєстрації. Спробуй ще раз.');
    }

    return data;
  },

  // 🔹 Перевірка email/password
  async signIn(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      const msg = error.message?.toLowerCase() ?? '';

      if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
        throw new Error('Невірний email або пароль. Перевір і спробуй ще раз.');
      }

      if (msg.includes('email not confirmed')) {
        throw new Error('Підтвердь свою електронну пошту перед входом.');
      }

      if (msg.includes('too many requests') || msg.includes('rate limit')) {
        throw new Error('Забагато спроб. Зачекай кілька хвилин.');
      }

      throw new Error(error.message || 'Помилка входу. Спробуй ще раз.');
    }

    return data;
  },

  // 🔐 Надсилання одноразового коду на пошту
  async sendEmailCode(email: string) {
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
      },
    });

    if (error) {
      const msg = error.message?.toLowerCase() ?? '';

      if (msg.includes('rate limit') || msg.includes('too many requests')) {
        throw new Error('Забагато спроб. Зачекай кілька хвилин і спробуй ще раз.');
      }

      throw new Error(error.message || 'Не вдалося надіслати код на пошту.');
    }

    return data;
  },

  // 🔐 Перевірка коду з пошти
 async verifyEmailCode(email: string, token: string) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim();

  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'email',
  });

  if (error) {
    const msg = error.message?.toLowerCase() ?? '';

    if (msg.includes('expired')) {
      throw new Error('Код підтвердження прострочений. Надішли новий код.');
    }

    if (msg.includes('invalid') || msg.includes('token')) {
      throw new Error('Невірний код підтвердження. Перевір і введи ще раз.');
    }

    throw new Error(error.message || 'Не вдалося підтвердити код.');
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(sessionError.message || 'Не вдалося отримати сесію.');
  }

  if (!sessionData.session) {
    throw new Error('Код підтверджено, але сесію не створено. Спробуй увійти ще раз.');
  }

  return data;
},

  // 🔥 Вхід через Google
  async signInWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      throw new Error(error.message || 'Не вдалося увійти через Google.');
    }

    return data;
  },

  // 🔹 Logout
  async signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(error.message || 'Не вдалося вийти з акаунта.');
    }
  },

  // 🔹 Поточний користувач
  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      throw new Error(error.message || 'Не вдалося отримати поточного користувача.');
    }

    return data.user;
  },

  // 🔹 Сесія
  async getSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw new Error(error.message || 'Не вдалося отримати сесію.');
    }

    return data.session;
  },

  // 🔹 Слухач авторизації
  onAuthChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  },
};