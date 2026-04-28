import { supabase } from '../lib/supabaseClient';

export const authService = {
  // 🔹 Реєстрація
  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: email.split('@')[0],
        },
      },
    });

    if (error) throw error;

    return data;
  },

  // 🔹 Вхід через email/password
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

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

    if (error) throw error;

    return data;
  },

  // 🔹 Logout
  async signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  },

  // 🔹 Поточний користувач
  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    return data.user;
  },

  // 🔹 Сесія (важливо для автологіну)
  async getSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    return data.session;
  },

  // 🔹 Слухач авторизації (щоб App сам реагував)
  onAuthChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  },
};