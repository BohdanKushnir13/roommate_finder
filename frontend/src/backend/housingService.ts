import { supabase } from '../lib/supabaseClient';

export type HousingStatus = 'looking' | 'has_flat';

export type HousingType = 'apartment' | 'house' | 'room' | 'studio';

export interface HousingListingInput {
  title?: string;
  type: HousingType;
  district: string;

  area?: number;
  rooms?: number;
  floor?: number;

  price?: number;
  utilities?: number;

  approximate_address?: string;
  exact_address?: string;
  is_exact_address_visible?: boolean;

  description?: string;
  rules?: string;
}

export interface HousingListing extends HousingListingInput {
  id: string;
  user_id: string;
  created_at: string;
}

export interface HousingPhoto {
  id: string;
  apartment_id: string;
  url: string;
  created_at: string;
}

export interface HousingDetails {
  listing: HousingListing;
  photos: HousingPhoto[];
  canViewExactAddress: boolean;
}

const BUCKET_NAME = 'housing-photos';
const MAX_HOUSING_PHOTOS = 10;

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

const getStoragePathFromPublicUrl = (url: string) => {
  const marker = `/object/public/${BUCKET_NAME}/`;
  const index = url.indexOf(marker);

  if (index === -1) return null;

  return decodeURIComponent(url.slice(index + marker.length));
};

const checkMatchWithUser = async (otherUserId: string) => {
  const user = await getCurrentUser();

  if (user.id === otherUserId) return true;

  const { data, error } = await supabase
    .from('matches')
    .select('id')
    .or(
      `and(user1_id.eq.${user.id},user2_id.eq.${otherUserId}),and(user1_id.eq.${otherUserId},user2_id.eq.${user.id})`
    )
    .maybeSingle();

  if (error) throw error;

  return Boolean(data);
};

const normalizeListingInput = (listingData: HousingListingInput) => {
  return {
    title: listingData.title ?? '',
    type: listingData.type,
    district: listingData.district,

    area: listingData.area ?? null,
    rooms: listingData.rooms ?? null,
    floor: listingData.floor ?? null,

    price: listingData.price ?? null,
    utilities: listingData.utilities ?? null,

    approximate_address: listingData.approximate_address ?? '',
    exact_address: listingData.exact_address ?? '',
    is_exact_address_visible: listingData.is_exact_address_visible ?? false,

    description: listingData.description ?? '',
    rules: listingData.rules ?? '',
  };
};

export const housingService = {
  async updateHousingStatus(status: HousingStatus) {
    const user = await getCurrentUser();

    const { error } = await supabase
      .from('profiles')
      .update({
        housing_status: status,
      })
      .eq('id', user.id);

    if (error) throw error;
  },

  async getMyActiveHousingListing(): Promise<HousingListing | null> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('apartments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return data as HousingListing | null;
  },

  async getMyLatestHousingListing(): Promise<HousingListing | null> {
    return this.getMyActiveHousingListing();
  },

  async getMyHousingListing(): Promise<HousingListing | null> {
    return this.getMyActiveHousingListing();
  },

  async switchToLooking() {
    await this.updateHousingStatus('looking');

    return {
      status: 'looking' as HousingStatus,
      listingHidden: true,
    };
  },

  async switchToHasFlat() {
    await this.updateHousingStatus('has_flat');

    const listing = await this.getMyActiveHousingListing();

    return {
      status: 'has_flat' as HousingStatus,
      restoredListing: listing,
    };
  },

  async createOrUpdateMyHousingListing(
    listingData: HousingListingInput
  ): Promise<HousingListing> {
    const user = await getCurrentUser();

    await this.updateHousingStatus('has_flat');

    const existingListing = await this.getMyActiveHousingListing();
    const normalizedData = normalizeListingInput(listingData);

    if (existingListing) {
      const { data, error } = await supabase
        .from('apartments')
        .update(normalizedData)
        .eq('id', existingListing.id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      return data as HousingListing;
    }

    const { data, error } = await supabase
      .from('apartments')
      .insert({
        user_id: user.id,
        ...normalizedData,
      })
      .select()
      .single();

    if (error) throw error;

    return data as HousingListing;
  },

  async deactivateMyHousingListing() {
    return this.switchToLooking();
  },

  async getMyHousingPhotos(apartmentId: string): Promise<HousingPhoto[]> {
    const user = await getCurrentUser();

    const { data: apartment, error: apartmentError } = await supabase
      .from('apartments')
      .select('id, user_id')
      .eq('id', apartmentId)
      .eq('user_id', user.id)
      .single();

    if (apartmentError) throw apartmentError;
    if (!apartment) throw new Error('Житло не знайдено або воно не належить вам');

    const { data, error } = await supabase
      .from('apartment_photos')
      .select('*')
      .eq('apartment_id', apartmentId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data ?? []) as HousingPhoto[];
  },

  async uploadHousingPhotos(apartmentId: string, files: File[]) {
    const user = await getCurrentUser();

    if (!files.length) return [];

    const { data: apartment, error: apartmentError } = await supabase
      .from('apartments')
      .select('id, user_id')
      .eq('id', apartmentId)
      .eq('user_id', user.id)
      .single();

    if (apartmentError) throw apartmentError;
    if (!apartment) throw new Error('Житло не знайдено або воно не належить вам');

    const existingPhotos = await this.getMyHousingPhotos(apartmentId);

    if (existingPhotos.length + files.length > MAX_HOUSING_PHOTOS) {
      throw new Error(`Можна додати максимум ${MAX_HOUSING_PHOTOS} фото житла`);
    }

    const uploadedPhotos: HousingPhoto[] = [];

    for (const file of files) {
      validateImageFile(file);

      const fileExt = file.name.split('.').pop() || 'jpg';
      const storagePath = `${user.id}/${apartmentId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(storagePath);

      const { data: photoRow, error: dbError } = await supabase
        .from('apartment_photos')
        .insert({
          apartment_id: apartmentId,
          url: publicUrlData.publicUrl,
        })
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
        throw dbError;
      }

      uploadedPhotos.push(photoRow as HousingPhoto);
    }

    return uploadedPhotos;
  },

  async deleteHousingPhoto(photoId: string) {
    const user = await getCurrentUser();

    const { data: photo, error: findError } = await supabase
      .from('apartment_photos')
      .select(`
        id,
        apartment_id,
        url,
        apartments!inner(user_id)
      `)
      .eq('id', photoId)
      .eq('apartments.user_id', user.id)
      .single();

    if (findError) throw findError;
    if (!photo) throw new Error('Фото не знайдено або воно не належить вам');

    const storagePath = getStoragePathFromPublicUrl(photo.url);

    if (storagePath) {
      await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
    }

    const { error: dbError } = await supabase
      .from('apartment_photos')
      .delete()
      .eq('id', photoId);

    if (dbError) throw dbError;
  },

  async getHousingPreviewByOwner(ownerId: string) {
    const { data, error } = await supabase
      .from('apartments')
      .select(`
        id,
        user_id,
        title,
        type,
        district,
        area,
        rooms,
        floor,
        price,
        utilities,
        approximate_address,
        description,
        rules,
        created_at
      `)
      .eq('user_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return data;
  },

  async getHousingPhotosByApartment(apartmentId: string): Promise<HousingPhoto[]> {
    const { data, error } = await supabase
      .from('apartment_photos')
      .select('*')
      .eq('apartment_id', apartmentId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data ?? []) as HousingPhoto[];
  },

  async getHousingDetailsIfMatched(ownerId: string): Promise<HousingDetails | null> {
    const canViewExactAddress = await checkMatchWithUser(ownerId);

    const { data: listing, error: listingError } = await supabase
      .from('apartments')
      .select('*')
      .eq('user_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (listingError) throw listingError;
    if (!listing) return null;

    const photos = await this.getHousingPhotosByApartment(listing.id);

    const safeListing = {
      ...listing,
      exact_address:
        canViewExactAddress && listing.is_exact_address_visible
          ? listing.exact_address
          : '',
    } as HousingListing;

    return {
      listing: safeListing,
      photos,
      canViewExactAddress: canViewExactAddress && listing.is_exact_address_visible,
    };
  },
};

export default housingService;