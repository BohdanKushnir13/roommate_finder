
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

export interface CompatibilitySettings {
  schedule: number;
  cleanliness: number;
  noise: number;
  social: number;
}

const AVATARS_BUCKET = 'avatars';
const PETS_BUCKET = 'pets';

const MAX_IMAGE_SIZE_MB = 5;
const MAX_PROFILE_PHOTOS = 10;
const MAX_PET_PHOTOS = 3;

const DEFAULT_COMPATIBILITY_SETTINGS: CompatibilitySettings = {
  schedule: 50,
  cleanliness: 50,
  noise: 50,
  social: 50,
};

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

  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Фото "${file.name}" має бути менше ${MAX_IMAGE_SIZE_MB}MB`);
  }
};

const getFileExtension = (file: File) => {
  return file.name.split('.').pop()?.toLowerCase() || 'jpg';
};

const normalizeArray = (items: string[]) => {
  return Array.from(
    new Set(
      items
        .map(item => item.trim())
        .filter(Boolean)
    )
  );
};

const uploadImageToBucket = async (
  bucket: string,
  userId: string,
  file: File,
  folderName: string
) => {
  validateImageFile(file);

  const fileExt = getFileExtension(file);
  const filePath = `${userId}/${folderName}-${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath);

  return {
    publicUrl: data.publicUrl,
    storagePath: filePath,
  };
};

const removeStorageFile = async (bucket: string, storagePath?: string | null) => {
  if (!storagePath) return;

  const { error } = await supabase.storage
    .from(bucket)
    .remove([storagePath]);

  if (error) {
    console.warn('Storage delete warning:', error.message);
  }
};

export const profileService = {
  async getMyProfile() {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('profiles')
      .select(`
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
      `)
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const fallbackName =
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'User';

      const { data: createdProfile, error: createError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          name: fallbackName,
          email: user.email ?? null,
          age: null,
          bio: '',
          avatar_url: null,
          has_pet: false,
          budget_min: 8000,
          budget_max: 15000,
          housing_status: 'looking',
          preferred_gender: 'any',
          preferred_age_min: 18,
          preferred_age_max: 30,
          preferred_lifestyle: 'calm',
          allow_pets: true,
          allow_smoking: false,
          allow_parties: false,
          allow_work_from_home: true,
        })
        .select(`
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
        `)
        .single();

      if (createError) throw createError;

      await this.updateCompatibility(DEFAULT_COMPATIBILITY_SETTINGS);

      return {
        ...createdProfile,
        compatibility_settings: [DEFAULT_COMPATIBILITY_SETTINGS],
      };
    }

    const compatibilityRows = Array.isArray(data.compatibility_settings)
      ? data.compatibility_settings
      : data.compatibility_settings
        ? [data.compatibility_settings]
        : [];

    if (compatibilityRows.length === 0) {
      await this.updateCompatibility(DEFAULT_COMPATIBILITY_SETTINGS);

      return {
        ...data,
        compatibility_settings: [DEFAULT_COMPATIBILITY_SETTINGS],
      };
    }

    return data;
  },

  async updateProfile(profileData: any) {
    const user = await getCurrentUser();

    const { error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          ...profileData,
        },
        {
          onConflict: 'id',
        }
      );

    if (error) throw error;
  },

  async updateDistricts(districts: string[]) {
    const user = await getCurrentUser();
    const cleanDistricts = normalizeArray(districts);

    const { error: deleteError } = await supabase
      .from('profile_districts')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (cleanDistricts.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_districts')
      .insert(
        cleanDistricts.map(district => ({
          profile_id: user.id,
          district,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateQualities(qualities: string[]) {
    const user = await getCurrentUser();
    const cleanQualities = normalizeArray(qualities);

    const { error: deleteError } = await supabase
      .from('profile_qualities')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (cleanQualities.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_qualities')
      .insert(
        cleanQualities.map(quality => ({
          profile_id: user.id,
          quality,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateDealbreakers(dealbreakers: string[]) {
    const user = await getCurrentUser();
    const cleanDealbreakers = normalizeArray(dealbreakers);

    const { error: deleteError } = await supabase
      .from('profile_dealbreakers')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (cleanDealbreakers.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_dealbreakers')
      .insert(
        cleanDealbreakers.map(dealbreaker => ({
          profile_id: user.id,
          dealbreaker,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateBlockedTraits(blockedTraits: string[]) {
    const user = await getCurrentUser();
    const cleanBlockedTraits = normalizeArray(blockedTraits);

    const { error: deleteError } = await supabase
      .from('profile_blocked_traits')
      .delete()
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    if (cleanBlockedTraits.length === 0) return;

    const { error: insertError } = await supabase
      .from('profile_blocked_traits')
      .insert(
        cleanBlockedTraits.map(trait => ({
          profile_id: user.id,
          trait,
        }))
      );

    if (insertError) throw insertError;
  },

  async updateCompatibility(settings: CompatibilitySettings) {
    const user = await getCurrentUser();

    const { error } = await supabase
      .from('compatibility_settings')
      .upsert(
        {
          profile_id: user.id,
          schedule: settings.schedule,
          cleanliness: settings.cleanliness,
          noise: settings.noise,
          social: settings.social,
        },
        {
          onConflict: 'profile_id',
        }
      );

    if (error) throw error;
  },

  async getMyCompatibility(): Promise<CompatibilitySettings> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('compatibility_settings')
      .select('schedule, cleanliness, noise, social')
      .eq('profile_id', user.id)
      .maybeSingle();

    if (error) throw error;

    return {
      schedule: data?.schedule ?? DEFAULT_COMPATIBILITY_SETTINGS.schedule,
      cleanliness: data?.cleanliness ?? DEFAULT_COMPATIBILITY_SETTINGS.cleanliness,
      noise: data?.noise ?? DEFAULT_COMPATIBILITY_SETTINGS.noise,
      social: data?.social ?? DEFAULT_COMPATIBILITY_SETTINGS.social,
    };
  },

  async getMyProfilePhotos(): Promise<ProfilePhoto[]> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('profile_photos')
      .select('*')
      .eq('profile_id', user.id)
      .order('is_main', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as ProfilePhoto[];
  },

  async uploadAvatar(file: File) {
    const uploadedPhotos = await this.uploadProfilePhotos([file]);

    if (!uploadedPhotos[0]) {
      throw new Error('Не вдалося завантажити фото');
    }

    await this.setMainProfilePhoto(
      uploadedPhotos[0].id,
      uploadedPhotos[0].photo_url
    );

    return uploadedPhotos[0].photo_url;
  },

  async uploadProfilePhotos(files: File[]): Promise<ProfilePhoto[]> {
    const user = await getCurrentUser();

    const cleanFiles = files.filter(Boolean);

    if (cleanFiles.length === 0) return [];

    const existingPhotos = await this.getMyProfilePhotos();

    if (existingPhotos.length + cleanFiles.length > MAX_PROFILE_PHOTOS) {
      throw new Error(`Можна додати максимум ${MAX_PROFILE_PHOTOS} фото профілю`);
    }

    const uploadedPhotos: ProfilePhoto[] = [];

    for (const file of cleanFiles) {
      const { publicUrl, storagePath } = await uploadImageToBucket(
        AVATARS_BUCKET,
        user.id,
        file,
        'profile'
      );

      const shouldBeMain =
        existingPhotos.length === 0 && uploadedPhotos.length === 0;

      const { data: photoRow, error: insertError } = await supabase
        .from('profile_photos')
        .insert({
          profile_id: user.id,
          photo_url: publicUrl,
          storage_path: storagePath,
          is_main: shouldBeMain,
        })
        .select()
        .single();

      if (insertError) {
        await removeStorageFile(AVATARS_BUCKET, storagePath);
        throw insertError;
      }

      uploadedPhotos.push(photoRow as ProfilePhoto);

      if (shouldBeMain) {
        await this.updateProfile({
          avatar_url: publicUrl,
        });
      }
    }

    return uploadedPhotos;
  },

  async setMainProfilePhoto(photoId: string, photoUrl: string) {
    const user = await getCurrentUser();

    const { data: targetPhoto, error: targetError } = await supabase
      .from('profile_photos')
      .select('id, photo_url')
      .eq('id', photoId)
      .eq('profile_id', user.id)
      .single();

    if (targetError) throw targetError;
    if (!targetPhoto) throw new Error('Фото не знайдено');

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
      avatar_url: photoUrl || targetPhoto.photo_url,
    });

    return photoUrl || targetPhoto.photo_url;
  },

  async deleteProfilePhoto(photoId: string, storagePath: string) {
    const user = await getCurrentUser();

    const { data: photo, error: photoError } = await supabase
      .from('profile_photos')
      .select('id, photo_url, storage_path, is_main')
      .eq('id', photoId)
      .eq('profile_id', user.id)
      .single();

    if (photoError) throw photoError;

    await removeStorageFile(AVATARS_BUCKET, storagePath || photo.storage_path);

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

    const deletedWasMain =
      photo.is_main || profileData?.avatar_url === photo.photo_url;

    if (!deletedWasMain) return;

    const { data: nextPhoto, error: nextPhotoError } = await supabase
      .from('profile_photos')
      .select('*')
      .eq('profile_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (nextPhotoError) throw nextPhotoError;

    if (nextPhoto) {
      await this.setMainProfilePhoto(nextPhoto.id, nextPhoto.photo_url);
    } else {
      await this.updateProfile({
        avatar_url: null,
      });
    }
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

    const cleanFiles = files.filter(Boolean);

    if (cleanFiles.length === 0) return [];

    const existingPhotos = await this.getMyPetPhotos();

    if (existingPhotos.length + cleanFiles.length > MAX_PET_PHOTOS) {
      throw new Error(`Можна додати максимум ${MAX_PET_PHOTOS} фото тваринки`);
    }

    const uploadedPhotos: PetPhoto[] = [];

    for (const file of cleanFiles) {
      const { publicUrl, storagePath } = await uploadImageToBucket(
        PETS_BUCKET,
        user.id,
        file,
        'pet'
      );

      const { data: photoRow, error: insertError } = await supabase
        .from('profile_pet_photos')
        .insert({
          profile_id: user.id,
          photo_url: publicUrl,
          storage_path: storagePath,
        })
        .select()
        .single();

      if (insertError) {
        await removeStorageFile(PETS_BUCKET, storagePath);
        throw insertError;
      }

      uploadedPhotos.push(photoRow as PetPhoto);
    }

    if (uploadedPhotos[0]) {
      await this.updateProfile({
        pet_photo_url: uploadedPhotos[0].photo_url,
      });
    }

    return uploadedPhotos;
  },

  async deletePetPhoto(photoId: string, storagePath: string) {
    const user = await getCurrentUser();

    const { data: photo, error: photoError } = await supabase
      .from('profile_pet_photos')
      .select('id, photo_url, storage_path')
      .eq('id', photoId)
      .eq('profile_id', user.id)
      .single();

    if (photoError) throw photoError;

    await removeStorageFile(PETS_BUCKET, storagePath || photo.storage_path);

    const { error: deleteError } = await supabase
      .from('profile_pet_photos')
      .delete()
      .eq('id', photoId)
      .eq('profile_id', user.id);

    if (deleteError) throw deleteError;

    const { data: nextPhoto, error: nextPhotoError } = await supabase
      .from('profile_pet_photos')
      .select('*')
      .eq('profile_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (nextPhotoError) throw nextPhotoError;

    await this.updateProfile({
      pet_photo_url: nextPhoto?.photo_url ?? null,
    });
  },
};

export default profileService;

