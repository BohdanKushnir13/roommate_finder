export type District = 'Frankivsky' | 'Sykhiv' | 'Lychakivsky' | 'Halychyna' | 'Shevchenkivsky' | 'Zaliznychnyi';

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
  compatibilityScore?: number; // Розраховується алгоритмом
}