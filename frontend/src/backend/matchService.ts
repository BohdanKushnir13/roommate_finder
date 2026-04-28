import { UserProfile } from '../data/types';

export interface CompatibilityDetails {
  totalScore: number;
  districtScore: number;
  budgetScore: number;
  lifestyleScore: number;
  dealbreakerScore: number;
  petScore: number;
}

interface CompatibilityUser extends UserProfile {
  compatibility?: {
    schedule?: number;
    cleanliness?: number;
    noise?: number;
    social?: number;
  };
}

const clampScore = (score: number) => {
  return Math.max(0, Math.min(100, Math.round(score)));
};

const calculateDistrictScore = (
  myDistricts: string[],
  otherDistricts: string[]
): number => {
  if (!myDistricts.length || !otherDistricts.length) return 30;

  const commonDistricts = myDistricts.filter((district) =>
    otherDistricts.includes(district)
  );

  if (commonDistricts.length === 0) return 30;

  const maxDistricts = Math.max(myDistricts.length, otherDistricts.length);

  return clampScore((commonDistricts.length / maxDistricts) * 100);
};

const calculateBudgetScore = (
  myBudget: { min: number; max: number },
  otherBudget: { min: number; max: number }
): number => {
  const overlapStart = Math.max(myBudget.min, otherBudget.min);
  const overlapEnd = Math.min(myBudget.max, otherBudget.max);

  if (overlapStart <= overlapEnd) {
    const overlap = overlapEnd - overlapStart;
    const myRange = myBudget.max - myBudget.min;
    const otherRange = otherBudget.max - otherBudget.min;
    const averageRange = (myRange + otherRange) / 2;

    if (averageRange <= 0) return 100;

    return clampScore(70 + (overlap / averageRange) * 30);
  }

  const distance = overlapStart - overlapEnd;

  if (distance <= 1000) return 60;
  if (distance <= 3000) return 35;

  return 0;
};

const calculateLifestyleScore = (
  myCompatibility?: CompatibilityUser['compatibility'],
  otherCompatibility?: CompatibilityUser['compatibility']
): number => {
  if (!myCompatibility || !otherCompatibility) return 60;

  const keys: Array<keyof NonNullable<CompatibilityUser['compatibility']>> = [
    'schedule',
    'cleanliness',
    'noise',
    'social',
  ];

  const differences = keys.map((key) => {
    const myValue = myCompatibility[key] ?? 50;
    const otherValue = otherCompatibility[key] ?? 50;

    return Math.abs(myValue - otherValue);
  });

  const averageDifference =
    differences.reduce((sum, value) => sum + value, 0) / differences.length;

  return clampScore(100 - averageDifference);
};

const calculateDealbreakerScore = (
  myDealbreakers: string[],
  otherDealbreakers: string[]
): number => {
  if (!myDealbreakers.length && !otherDealbreakers.length) return 100;

  const commonDealbreakers = myDealbreakers.filter((item) =>
    otherDealbreakers.includes(item)
  );

  const conflictCount = commonDealbreakers.length;

  if (conflictCount === 0) return 100;
  if (conflictCount === 1) return 75;
  if (conflictCount === 2) return 50;

  return 25;
};

const calculatePetScore = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser
): number => {
  const myPetAllergy = myProfile.dealbreakers.includes('Pet Allergy');
  const otherPetAllergy = otherProfile.dealbreakers.includes('Pet Allergy');

  if (myPetAllergy && otherProfile.hasPet) return 0;
  if (otherPetAllergy && myProfile.hasPet) return 0;

  if (myProfile.hasPet === otherProfile.hasPet) return 100;

  return 75;
};

export const calculateCompatibility = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser
): CompatibilityDetails => {
  const districtScore = calculateDistrictScore(
    myProfile.districts,
    otherProfile.districts
  );

  const budgetScore = calculateBudgetScore(
    myProfile.budget,
    otherProfile.budget
  );

  const lifestyleScore = calculateLifestyleScore(
    myProfile.compatibility,
    otherProfile.compatibility
  );

  const dealbreakerScore = calculateDealbreakerScore(
    myProfile.dealbreakers,
    otherProfile.dealbreakers
  );

  const petScore = calculatePetScore(myProfile, otherProfile);

  const totalScore =
    districtScore * 0.25 +
    budgetScore * 0.25 +
    lifestyleScore * 0.3 +
    dealbreakerScore * 0.15 +
    petScore * 0.05;

  return {
    totalScore: clampScore(totalScore),
    districtScore,
    budgetScore,
    lifestyleScore,
    dealbreakerScore,
    petScore,
  };
};

export const sortUsersByCompatibility = (
  myProfile: CompatibilityUser,
  users: CompatibilityUser[]
): UserProfile[] => {
  return users
    .map((user) => {
      const compatibility = calculateCompatibility(myProfile, user);

      return {
        ...user,
        compatibilityScore: compatibility.totalScore,
      };
    })
    .sort((a, b) => {
      return (b.compatibilityScore ?? 0) - (a.compatibilityScore ?? 0);
    });
};