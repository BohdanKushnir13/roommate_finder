export type District =
  | 'Галицький'
  | 'Франківський'
  | 'Сихівський'
  | 'Личаківський'
  | 'Шевченківський'
  | 'Залізничний';

export interface CompatibilitySettings {
  schedule?: number;
  cleanliness?: number;
  noise?: number;
  social?: number;
}

export interface BudgetRange {
  min: number;
  max: number;
}

export interface UserProfile {
  id: string;

  name: string;
  age: number;

  avatarUrl: string;

  bio: string;

  districts: District[];

  budget: BudgetRange;

  dealbreakers: string[];

  hasPet: boolean;

  compatibility?: CompatibilitySettings;

  compatibilityScore?: number;

  liked?: boolean;

  isOnline?: boolean;

  createdAt?: string;
}

export interface ChatMessage {
  id: string;

  senderId: string;

  text: string;

  timestamp: Date;

  isRead?: boolean;
}

export interface ChatThread {
  userId: string;

  messages: ChatMessage[];

  lastSeen: Date;
}

export interface HousingPhoto {
  id: string;

  photo_url: string;

  storage_path?: string;

  is_main?: boolean;
}

export interface HousingListing {
  id: string;

  owner_id: string;

  title: string;

  description: string;

  price: number;

  district: District;

  approximate_address: string;

  exact_address?: string;

  rooms?: number;

  roommates_count?: number;

  latitude?: number;

  longitude?: number;

  photos?: HousingPhoto[];

  created_at?: string;
}