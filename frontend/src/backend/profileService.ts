import { supabase } from '../lib/supabaseClient';

export interface ProfilePhoto {
  id: string;
  profile_id: string;
  photo_url: string;
  storage_path: string;
  is_main?: boolean;
  created_at: string;
}

export interface PetPhoto {
  id: string;
  profile_id: string;
  photo_url: string;
  storage_path: string;
  created_at: string;
}

const AVATARS_BUCKET = 'avatars';
const MAX_PET_PHOTOS = 3;

const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) throw new Error('Користувач не авторизований');

  return data.user;
};

const validateImageFile = (file: File) => {
  if (!file.type.startsWith('image/')) {
    throw new Error(`Файл "${file.name}" не є зображенням`);
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(`Фото "${file.name}" має бути менше 5MB`);
  }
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
        profile_qualities(quality),
        profile_blocked_traits(trait),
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
        districts.map(district => ({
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
        dealbreakers.map(dealbreaker => ({
          profile_id: user.id,
          dealbreaker,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateQualities(qualities: string[]) {
    const user = await getCurrentUser();

    const { error: deleteError } = await supabase
      .from('profile_qualities')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (qualities.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_qualities')
      .insert(
        qualities.map(quality => ({
          profile_id: user.id,
          quality,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateBlockedTraits(blockedTraits: string[]) {
    const user = await getCurrentUser();

    const { error: deleteError } = await supabase
      .from('profile_blocked_traits')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (blockedTraits.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_blocked_traits')
      .insert(
        blockedTraits.map(trait => ({
          profile_id: user.id,
          trait,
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

    validateImageFile(file);

    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `${user.id}/avatar-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATARS_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(AVATARS_BUCKET)
      .getPublicUrl(filePath);

    const publicUrl = data.publicUrl;

    await this.updateProfile({
      avatar_url: publicUrl,
    });

    return publicUrl;
  },

  async getMyProfilePhotos(): Promise<ProfilePhoto[]> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('profile_photos')
      .select('*')
      .eq('profile_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as ProfilePhoto[];
  },

  async uploadProfilePhotos(files: File[]): Promise<ProfilePhoto[]> {
    const user = await getCurrentUser();

    const uploadedPhotos: ProfilePhoto[] = [];

    for (const file of files) {
      validateImageFile(file);

      const fileExt = file.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/profile-${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATARS_BUCKET)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from(AVATARS_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      const { data: photoRow, error: insertError } = await supabase
        .from('profile_photos')
        .insert({
          profile_id: user.id,
          photo_url: publicUrl,
          storage_path: filePath,
          is_main: false,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      uploadedPhotos.push(photoRow as ProfilePhoto);
    }

    return uploadedPhotos;
  },

  async deleteProfilePhoto(photoId: string, storagePath: string) {
    const user = await getCurrentUser();

    const { data: photo, error: photoError } = await supabase
      .from('profile_photos')
      .select('photo_url')
      .eq('id', photoId)
      .eq('profile_id', user.id)
      .single();

    if (photoError) throw photoError;

    // Видаляємо з storage тільки якщо є шлях — не кидаємо помилку якщо файл вже не існує
    if (storagePath) {
      await supabase.storage
        .from(AVATARS_BUCKET)
        .remove([storagePath]);
    }

    const { error: deleteError } = await supabase
      .from('profile_photos')
      .delete()
      .eq('id', photoId)
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .single();

    if (profileError) throw profileError;

    if (profileData?.avatar_url === photo.photo_url) {
      await this.updateProfile({
        avatar_url: null,
      });
    }
  },

  async setMainProfilePhoto(photoId: string, photoUrl: string) {
    const user = await getCurrentUser();

    const { error: resetError } = await supabase
      .from('profile_photos')
      .update({ is_main: false })
      .eq('profile_id', user.id);

    if (resetError) throw resetError;

    const { error: mainError } = await supabase
      .from('profile_photos')
      .update({ is_main: true })
      .eq('id', photoId)
      .eq('profile_id', user.id);

    if (mainError) throw mainError;

    await this.updateProfile({
      avatar_url: photoUrl,
    });

    return photoUrl;
  },

  async getMyPetPhotos(): Promise<PetPhoto[]> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('profile_pet_photos')
      .select('*')
      .eq('profile_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as PetPhoto[];
  },

  async uploadPetPhotos(files: File[]): Promise<PetPhoto[]> {
    const user = await getCurrentUser();

    const existingPhotos = await this.getMyPetPhotos();

    if (existingPhotos.length + files.length > MAX_PET_PHOTOS) {
      throw new Error('Можна додати максимум 3 фото тваринки');
    }

    const uploadedPhotos: PetPhoto[] = [];

    for (const file of files) {
      validateImageFile(file);

      const fileExt = file.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/pet-${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATARS_BUCKET)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from(AVATARS_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      const { data: photoRow, error: insertError } = await supabase
        .from('profile_pet_photos')
        .insert({
          profile_id: user.id,
          photo_url: publicUrl,
          storage_path: filePath,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      uploadedPhotos.push(photoRow as PetPhoto);
    }

    return uploadedPhotos;
  },

  async deletePetPhoto(photoId: string, storagePath: string) {
    const user = await getCurrentUser();

    const { error: storageError } = await supabase.storage
      .from(AVATARS_BUCKET)
      .remove([storagePath]);

    if (storageError) throw storageError;

    const { error: deleteError } = await supabase
      .from('profile_pet_photos')
      .delete()
      .eq('id', photoId)
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;
  },
};

export default profileService;