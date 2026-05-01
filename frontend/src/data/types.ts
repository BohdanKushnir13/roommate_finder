export type District =
  | 'Frankivsky'
  | 'Sykhiv'
  | 'Lychakivsky'
  | 'Halychyna'
  | 'Shevchenkivsky'
  | 'Zaliznychnyi';

export interface CompatibilitySettings {
  schedule?: number;
  cleanliness?: number;
  noise?: number;
  social?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  avatarUrl: string;

  districts: District[];

  budget: {
    min: number;
    max: number;
  };

  dealbreakers: string[];
  hasPet: boolean;
  bio: string;

  compatibilityScore?: number;

  compatibility?: CompatibilitySettings;

  liked?: boolean; // чи лайкнув нас
}

export interface ChatMessage {
  id: string;
  senderId: string; // 'me' або id юзера
  text: string;
  timestamp: Date;
  isRead?: boolean
}

export interface ChatThread {
  userId: string;
  messages: ChatMessage[];
  lastSeen: Date;
}