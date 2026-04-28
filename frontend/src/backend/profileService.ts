import { supabase } from '../lib/supabaseClient';

const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) throw new Error('Користувач не авторизований');

  return data.user;
};

export const profileService = {
  async getMyProfile() {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        profile_districts(district),
        profile_dealbreakers(dealbreaker),
        compatibility_settings(schedule, cleanliness, noise, social)
      `)
      .eq('id', user.id)
      .single();

    if (error) throw error;

    return data;
  },

  async updateProfile(profileData: any) {
    const user = await getCurrentUser();

    const { error } = await supabase
      .from('profiles')
      .update(profileData)
      .eq('id', user.id);

    if (error) throw error;
  },

  async updateDistricts(districts: string[]) {
    const user = await getCurrentUser();

    const { error: deleteError } = await supabase
      .from('profile_districts')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (districts.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_districts')
      .insert(
        districts.map((district) => ({
          profile_id: user.id,
          district,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateDealbreakers(dealbreakers: string[]) {
    const user = await getCurrentUser();

    const { error: deleteError } = await supabase
      .from('profile_dealbreakers')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (dealbreakers.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_dealbreakers')
      .insert(
        dealbreakers.map((dealbreaker) => ({
          profile_id: user.id,
          dealbreaker,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateCompatibility(settings: {
    schedule: number;
    cleanliness: number;
    noise: number;
    social: number;
  }) {
    const user = await getCurrentUser();

    const { error } = await supabase
      .from('compatibility_settings')
      .upsert(
        {
          profile_id: user.id,
          ...settings,
        },
        {
          onConflict: 'profile_id',
        }
      );

    if (error) throw error;
  },

  async uploadAvatar(file: File) {
    const user = await getCurrentUser();

    if (!file.type.startsWith('image/')) {
      throw new Error('Можна завантажувати тільки зображення');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Фото має бути менше 5MB');
    }

    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `${user.id}/avatar-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const publicUrl = data.publicUrl;

    await this.updateProfile({
      avatar_url: publicUrl,
    });

    return publicUrl;
  },
};

export default profileService;