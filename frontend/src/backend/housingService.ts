import { supabase } from '../lib/supabaseClient';

export type HousingStatus = 'looking' | 'has_flat';

export type HousingType = 'apartment' | 'house' | 'room' | 'studio';

export interface HousingListingInput {
  housing_type: HousingType;
  district: string;
  approx_location?: string;
  exact_address?: string;
  area_m2?: number;
  rooms_count?: number;
  floor?: number;
  price_month?: number;
  utilities_price?: number;
  description?: string;
  rules?: string;
  pets_allowed?: boolean;
  is_active?: boolean;
}

export interface HousingListing extends HousingListingInput {
  id: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface HousingPhoto {
  id: string;
  listing_id: string;
  owner_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
  signedUrl?: string;
}

export interface HousingDetails {
  listing: HousingListing;
  photos: HousingPhoto[];
}

const BUCKET_NAME = 'housing-photos';

const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) throw new Error('Користувач не авторизований');

  return data.user;
};

const createSignedUrl = async (storagePath: string) => {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, 60 * 10);

  if (error) throw error;

  return data.signedUrl;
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
    housing_type: listingData.housing_type,
    district: listingData.district,
    approx_location: listingData.approx_location ?? '',
    exact_address: listingData.exact_address ?? '',
    area_m2: listingData.area_m2 ?? null,
    rooms_count: listingData.rooms_count ?? null,
    floor: listingData.floor ?? null,
    price_month: listingData.price_month ?? null,
    utilities_price: listingData.utilities_price ?? null,
    description: listingData.description ?? '',
    rules: listingData.rules ?? '',
    pets_allowed: listingData.pets_allowed ?? false,
    is_active: listingData.is_active ?? true,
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
      .from('housing_listings')
      .select('*')
      .eq('owner_id', user.id)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return data;
  },

  async getMyLatestHousingListing(): Promise<HousingListing | null> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('housing_listings')
      .select('*')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return data;
  },

  async getMyHousingListing(): Promise<HousingListing | null> {
    return this.getMyLatestHousingListing();
  },

  async switchToLooking() {
    const user = await getCurrentUser();

    const { error: listingError } = await supabase
      .from('housing_listings')
      .update({
        is_active: false,
      })
      .eq('owner_id', user.id);

    if (listingError) throw listingError;

    await this.updateHousingStatus('looking');

    return {
      status: 'looking' as HousingStatus,
      listingHidden: true,
    };
  },

  async switchToHasFlat() {
    const user = await getCurrentUser();

    await this.updateHousingStatus('has_flat');

    const latestListing = await this.getMyLatestHousingListing();

    if (!latestListing) {
      return {
        status: 'has_flat' as HousingStatus,
        restoredListing: null,
      };
    }

    const { data, error } = await supabase
      .from('housing_listings')
      .update({
        is_active: true,
      })
      .eq('id', latestListing.id)
      .eq('owner_id', user.id)
      .select()
      .single();

    if (error) throw error;

    return {
      status: 'has_flat' as HousingStatus,
      restoredListing: data as HousingListing,
    };
  },

  async createOrUpdateMyHousingListing(
    listingData: HousingListingInput
  ): Promise<HousingListing> {
    const user = await getCurrentUser();

    await this.updateHousingStatus('has_flat');

    const existingListing = await this.getMyLatestHousingListing();
    const normalizedData = normalizeListingInput({
      ...listingData,
      is_active: true,
    });

    if (existingListing) {
      const { data, error } = await supabase
        .from('housing_listings')
        .update(normalizedData)
        .eq('id', existingListing.id)
        .eq('owner_id', user.id)
        .select()
        .single();

      if (error) throw error;

      return data;
    }

    const { data, error } = await supabase
      .from('housing_listings')
      .insert({
        owner_id: user.id,
        ...normalizedData,
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  async deactivateMyHousingListing() {
    return this.switchToLooking();
  },

  async uploadHousingPhotos(listingId: string, files: File[]) {
    const user = await getCurrentUser();

    if (!files.length) return [];

    const uploadedPhotos: HousingPhoto[] = [];

    const { data: listing, error: listingError } = await supabase
      .from('housing_listings')
      .select('id, owner_id')
      .eq('id', listingId)
      .eq('owner_id', user.id)
      .single();

    if (listingError) throw listingError;
    if (!listing) throw new Error('Житло не знайдено або воно не належить вам');

    for (let index = 0; index < files.length; index++) {
      const file = files[index];

      if (!file.type.startsWith('image/')) {
        throw new Error(`Файл "${file.name}" не є зображенням`);
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error(`Файл "${file.name}" більший за 5MB`);
      }

      const fileExt = file.name.split('.').pop() || 'jpg';
      const storagePath = `${user.id}/${listingId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: photoRow, error: dbError } = await supabase
        .from('housing_photos')
        .insert({
          listing_id: listingId,
          owner_id: user.id,
          storage_path: storagePath,
          sort_order: index,
        })
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
        throw dbError;
      }

      uploadedPhotos.push(photoRow);
    }

    return uploadedPhotos;
  },

  async getMyHousingPhotos(listingId: string): Promise<HousingPhoto[]> {
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from('housing_photos')
      .select('*')
      .eq('listing_id', listingId)
      .eq('owner_id', user.id)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return Promise.all(
      (data ?? []).map(async (photo) => ({
        ...photo,
        signedUrl: await createSignedUrl(photo.storage_path),
      }))
    );
  },

  async getHousingPreviewByOwner(ownerId: string) {
    const { data, error } = await supabase
      .from('housing_listings')
      .select(`
        id,
        owner_id,
        housing_type,
        district,
        approx_location,
        area_m2,
        rooms_count,
        price_month,
        utilities_price,
        description,
        pets_allowed,
        is_active
      `)
      .eq('owner_id', ownerId)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;

    return data;
  },

  async getHousingDetailsIfMatched(ownerId: string): Promise<HousingDetails | null> {
    const isAllowed = await checkMatchWithUser(ownerId);

    if (!isAllowed) {
      throw new Error(
        'Повна інформація про житло доступна тільки після взаємного метчу'
      );
    }

    const { data: listing, error: listingError } = await supabase
      .from('housing_listings')
      .select('*')
      .eq('owner_id', ownerId)
      .eq('is_active', true)
      .maybeSingle();

    if (listingError) throw listingError;

    if (!listing) return null;

    const { data: photos, error: photosError } = await supabase
      .from('housing_photos')
      .select('*')
      .eq('listing_id', listing.id)
      .order('sort_order', { ascending: true });

    if (photosError) throw photosError;

    const photosWithSignedUrls = await Promise.all(
      (photos ?? []).map(async (photo) => ({
        ...photo,
        signedUrl: await createSignedUrl(photo.storage_path),
      }))
    );

    return {
      listing,
      photos: photosWithSignedUrls,
    };
  },

  async deleteHousingPhoto(photoId: string) {
    const user = await getCurrentUser();

    const { data: photo, error: findError } = await supabase
      .from('housing_photos')
      .select('*')
      .eq('id', photoId)
      .eq('owner_id', user.id)
      .single();

    if (findError) throw findError;

    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([photo.storage_path]);

    if (storageError) throw storageError;

    const { error: dbError } = await supabase
      .from('housing_photos')
      .delete()
      .eq('id', photoId)
      .eq('owner_id', user.id);

    if (dbError) throw dbError;
  },
};

export default housingService;