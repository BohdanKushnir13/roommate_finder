import { TFunction } from 'i18next';
import { UserProfile } from '../data/types';
import { supabase } from '../lib/supabaseClient';


export interface CompatibilityBreakdownItem {
  key: 'district' | 'budget' | 'lifestyle' | 'dealbreakers' | 'pets';
  label: string;
  score: number;
  weight: number;
  description: string;
}

export interface CompatibilityDetails {
  totalScore: number;

  districtScore: number;
  budgetScore: number;
  lifestyleScore: number;
  dealbreakerScore: number;
  petScore: number;

  reasons: string[];
  warnings: string[];
  breakdown: CompatibilityBreakdownItem[];
}

interface CompatibilityUser extends UserProfile {
  compatibility?: {
    schedule?: number;
    cleanliness?: number;
    noise?: number;
    social?: number;
  };
}

const DEFAULT_SCORE = 50;

const WEIGHTS = {
  district: 0.25,
  budget: 0.25,
  lifestyle: 0.25,
  dealbreakers: 0.15,
  pets: 0.10,
};

const clampScore = (score: number) => {
  return Math.max(0, Math.min(100, Math.round(score)));
};

const normalizeText = (value: string) => {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/ї/g, 'і')
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:()]/g, '');
};

const normalizeList = (items: string[] = []) => {
  return items.map(normalizeText).filter(Boolean);
};

const hasAnyKeyword = (items: string[], keywords: string[]) => {
  const normalizedItems = normalizeList(items);
  const normalizedKeywords = keywords.map(normalizeText);

  return normalizedItems.some(item =>
    normalizedKeywords.some(keyword => item.includes(keyword))
  );
};

const findCommonTextItems = (first: string[] = [], second: string[] = []) => {
  const normalizedSecond = normalizeList(second);

  return first.filter(item => {
    const normalizedItem = normalizeText(item);

    return normalizedSecond.some(secondItem =>
      normalizedItem.includes(secondItem) || secondItem.includes(normalizedItem)
    );
  });
};

const calculateDistrictPart = (
  myDistricts: string[],
  otherDistricts: string[],
  t: TFunction
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (!myDistricts.length && !otherDistricts.length) {
    warnings.push(t('matches.warnings.noDistrictsBoth', 'Обидва профілі не мають вказаних районів, тому район враховано нейтрально.'));
    return {
      score: 50,
      description: t('matches.descriptions.noDistrictsBoth', 'Райони не вказані в обох профілях.'),
      reasons,
      warnings,
    };
  }

  if (!myDistricts.length || !otherDistricts.length) {
    warnings.push(t('matches.warnings.noDistrictsOne', 'Один із профілів не має вказаних районів, тому збіг району оцінено частково.'));
    return {
      score: 40,
      description: t('matches.descriptions.noDistrictsOne', 'Райони вказані не повністю.'),
      reasons,
      warnings,
    };
  }

  const commonDistricts = findCommonTextItems(myDistricts, otherDistricts);

  if (commonDistricts.length === 0) {
    warnings.push(t('matches.warnings.noCommonDistricts', 'Немає спільних бажаних районів.'));
    return {
      score: 25,
      description: t('matches.descriptions.noCommonDistricts', 'Спільних районів не знайдено.'),
      reasons,
      warnings,
    };
  }

  const maxDistricts = Math.max(myDistricts.length, otherDistricts.length);
  const score = clampScore(60 + (commonDistricts.length / maxDistricts) * 40);

  reasons.push(t('matches.reasons.commonDistricts', { districts: commonDistricts.join(', ') }));

  return {
    score,
    description: t('matches.descriptions.commonDistricts', { districts: commonDistricts.join(', ') }),
    reasons,
    warnings,
  };
};

const calculateBudgetPart = (
  myBudget: { min: number; max: number },
  otherBudget: { min: number; max: number },
  t: TFunction
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const myMin = Number(myBudget?.min ?? 0);
  const myMax = Number(myBudget?.max ?? 0);
  const otherMin = Number(otherBudget?.min ?? 0);
  const otherMax = Number(otherBudget?.max ?? 0);

  if (myMin <= 0 || myMax <= 0 || otherMin <= 0 || otherMax <= 0) {
    warnings.push(t('matches.warnings.incompleteBudget', 'У когось із користувачів бюджет заповнений не повністю.'));
    return {
      score: 50,
      description: t('matches.descriptions.incompleteBudget', 'Бюджет оцінено нейтрально, бо дані неповні.'),
      reasons,
      warnings,
    };
  }

  const overlapStart = Math.max(myMin, otherMin);
  const overlapEnd = Math.min(myMax, otherMax);

  if (overlapStart <= overlapEnd) {
    const overlap = overlapEnd - overlapStart;
    const myRange = Math.max(1, myMax - myMin);
    const otherRange = Math.max(1, otherMax - otherMin);
    const averageRange = (myRange + otherRange) / 2;
    const score = clampScore(70 + (overlap / averageRange) * 30);

    reasons.push(
      t('matches.reasons.budgetOverlap', {
        start: overlapStart.toLocaleString(),
        end: overlapEnd.toLocaleString(),
        currency: t('common.currency', 'грн')
      })
    );

    return {
      score,
      description: t('matches.descriptions.budgetOverlap', {
        start: overlapStart.toLocaleString(),
        end: overlapEnd.toLocaleString(),
        currency: t('common.currency', 'грн')
      }),
      reasons,
      warnings,
    };
  }

  const distance = overlapStart - overlapEnd;

  if (distance <= 1000) {
    warnings.push(t('matches.warnings.budgetClose', { distance: distance.toLocaleString(), currency: t('common.currency', 'грн') }));
    return {
      score: 60,
      description: t('matches.descriptions.budgetClose', 'Бюджети близькі, але не перетинаються.'),
      reasons,
      warnings,
    };
  }

  if (distance <= 3000) {
    warnings.push(t('matches.warnings.budgetPartial', { distance: distance.toLocaleString(), currency: t('common.currency', 'грн') }));
    return {
      score: 35,
      description: t('matches.descriptions.budgetPartial', 'Бюджети частково несумісні.'),
      reasons,
      warnings,
    };
  }

  warnings.push(t('matches.warnings.budgetDiff', { distance: distance.toLocaleString(), currency: t('common.currency', 'грн') }));
  return {
    score: 10,
    description: t('matches.descriptions.budgetDiff', 'Бюджети майже не сумісні.'),
    reasons,
    warnings,
  };
};

const calculateLifestylePart = (
  myCompatibility?: CompatibilityUser['compatibility'],
  otherCompatibility?: CompatibilityUser['compatibility'],
  t?: TFunction
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const LIFESTYLE_LABELS: Record<string, string> = {
    schedule: t ? t('profile.compatLabels.schedule') : 'режим дня',
    cleanliness: t ? t('profile.compatLabels.cleanliness') : 'охайність',
    noise: t ? t('profile.compatLabels.noise') : 'шумність',
    social: t ? t('profile.compatLabels.social') : 'соціальність',
  };

  const keys: Array<keyof NonNullable<CompatibilityUser['compatibility']>> = [
    'schedule',
    'cleanliness',
    'noise',
    'social',
  ];

  const differences = keys.map(key => {
    const myValue = myCompatibility?.[key] ?? DEFAULT_SCORE;
    const otherValue = otherCompatibility?.[key] ?? DEFAULT_SCORE;
    const difference = Math.abs(myValue - otherValue);

    if (difference <= 15) {
      reasons.push(t ? t('matches.reasons.similarLifestyle', { label: LIFESTYLE_LABELS[key] }) : `Схожий показник: ${LIFESTYLE_LABELS[key]}.`);
    } else if (difference >= 35) {
      warnings.push(t ? t('matches.warnings.differentLifestyle', { label: LIFESTYLE_LABELS[key] }) : `Помітна різниця за критерієм: ${LIFESTYLE_LABELS[key]}.`);
    }

    return difference;
  });

  const averageDifference =
    differences.reduce((sum, value) => sum + value, 0) / differences.length;

  const score = clampScore(100 - averageDifference);

  return {
    score,
    description: t ? t('matches.descriptions.lifestyleAverage', { diff: Math.round(averageDifference) }) : `Середня різниця lifestyle-параметрів: ${Math.round(averageDifference)}%.`,
    reasons,
    warnings,
  };
};

const calculateDealbreakerPart = (
  myDealbreakers: string[],
  otherDealbreakers: string[],
  t: TFunction
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const normalizedMy = normalizeList(myDealbreakers);
  const normalizedOther = normalizeList(otherDealbreakers);

  if (!normalizedMy.length && !normalizedOther.length) {
    reasons.push(t('matches.reasons.noRedFlags', 'Критичних red flags не вказано.'));
    return {
      score: 100,
      description: t('matches.descriptions.noRedFlags', 'Red flags не створюють конфлікту.'),
      reasons,
      warnings,
    };
  }

  const conflicts = myDealbreakers.filter(myItem => {
    const normalizedItem = normalizeText(myItem);

    return normalizedOther.some(otherItem =>
      normalizedItem.includes(otherItem) || otherItem.includes(normalizedItem)
    );
  });

  if (conflicts.length === 0) {
    reasons.push(t('matches.reasons.noConflictRedFlags', 'Критичних збігів red flags не знайдено.'));
    return {
      score: 100,
      description: t('matches.descriptions.noConflictRedFlags', 'Red flags не конфліктують.'),
      reasons,
      warnings,
    };
  }

  warnings.push(t('matches.warnings.conflictRedFlags', { conflicts: conflicts.join(', ') }));

  if (conflicts.length === 1) {
    return {
      score: 75,
      description: t('matches.descriptions.conflictOne', { conflict: conflicts[0] }),
      reasons,
      warnings,
    };
  }

  if (conflicts.length === 2) {
    return {
      score: 50,
      description: t('matches.descriptions.conflictTwo', { conflicts: conflicts.join(', ') }),
      reasons,
      warnings,
    };
  }

  return {
    score: 25,
    description: t('matches.descriptions.conflictMany', { conflicts: conflicts.join(', ') }),
    reasons,
    warnings,
  };
};

const calculatePetPart = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser,
  t: TFunction
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const petAllergyKeywords = [
    'pet allergy',
    'allergy',
    'алергія',
    'алергия',
    'алергія на тварин',
    'алергія на котів',
    'алергія на собак',
    'не можу з тваринами',
    'без тварин',
  ];

  const noPetKeywords = [
    'без тварин',
    'не хочу з тваринами',
    'не можу з тваринами',
    'проти тварин',
    'no pets',
    'without pets',
  ];

  const myPetRestriction =
    hasAnyKeyword(myProfile.dealbreakers ?? [], petAllergyKeywords) ||
    hasAnyKeyword(myProfile.dealbreakers ?? [], noPetKeywords);

  const otherPetRestriction =
    hasAnyKeyword(otherProfile.dealbreakers ?? [], petAllergyKeywords) ||
    hasAnyKeyword(otherProfile.dealbreakers ?? [], noPetKeywords);

  if (myPetRestriction && otherProfile.hasPet) {
    warnings.push(t('matches.warnings.petConflictMy', 'У тебе є обмеження щодо тварин, а інший користувач має тварину.'));
    return {
      score: 0,
      description: t('matches.descriptions.petConflict', 'Є сильний конфлікт щодо тварин.'),
      reasons,
      warnings,
    };
  }

  if (otherPetRestriction && myProfile.hasPet) {
    warnings.push(t('matches.warnings.petConflictOther', 'Інший користувач має обмеження щодо тварин, а ти маєш тварину.'));
    return {
      score: 0,
      description: t('matches.descriptions.petConflict', 'Є сильний конфлікт щодо тварин.'),
      reasons,
      warnings,
    };
  }

  if (myProfile.hasPet && otherProfile.hasPet) {
    reasons.push(t('matches.reasons.bothHavePets', 'Обидва користувачі мають або приймають формат життя з тваринами.'));
    return {
      score: 100,
      description: t('matches.descriptions.petsNoConflict', 'Тварини не створюють конфлікту.'),
      reasons,
      warnings,
    };
  }

  if (!myProfile.hasPet && !otherProfile.hasPet) {
    reasons.push(t('matches.reasons.noPetsBoth', 'Обидва профілі без домашніх тварин.'));
    return {
      score: 100,
      description: t('matches.descriptions.petsNoConflictAlt', 'Питання тварин не створює конфлікту.'),
      reasons,
      warnings,
    };
  }

  reasons.push(t('matches.reasons.oneHasPet', 'Є тварина тільки в одного користувача, але явного конфлікту не знайдено.'));
  return {
    score: 75,
    description: t('matches.descriptions.petsDiscussion', 'Тварини можуть потребувати додаткового обговорення.'),
    reasons,
    warnings,
  };
};

export const calculateCompatibility = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser,
  t: TFunction
): CompatibilityDetails => {
  const district = calculateDistrictPart(
    myProfile.districts ?? [],
    otherProfile.districts ?? [],
    t
  );

  const budget = calculateBudgetPart(
    myProfile.budget,
    otherProfile.budget,
    t
  );

  const lifestyle = calculateLifestylePart(
    myProfile.compatibility,
    otherProfile.compatibility,
    t
  );

  const dealbreakers = calculateDealbreakerPart(
    myProfile.dealbreakers ?? [],
    otherProfile.dealbreakers ?? [],
    t
  );

  const pets = calculatePetPart(myProfile, otherProfile, t);

  const totalScore =
    district.score * WEIGHTS.district +
    budget.score * WEIGHTS.budget +
    lifestyle.score * WEIGHTS.lifestyle +
    dealbreakers.score * WEIGHTS.dealbreakers +
    pets.score * WEIGHTS.pets;

  const breakdown: CompatibilityBreakdownItem[] = [
    {
      key: 'district',
      label: t('common.districts', 'Райони'),
      score: district.score,
      weight: WEIGHTS.district,
      description: district.description,
    },
    {
      key: 'budget',
      label: t('common.budget', 'Бюджет'),
      score: budget.score,
      weight: WEIGHTS.budget,
      description: budget.description,
    },
    {
      key: 'lifestyle',
      label: t('common.lifestyle', 'Стиль життя'),
      score: lifestyle.score,
      weight: WEIGHTS.lifestyle,
      description: lifestyle.description,
    },
    {
      key: 'dealbreakers',
      label: t('common.redFlags', 'Red flags'),
      score: dealbreakers.score,
      weight: WEIGHTS.dealbreakers,
      description: dealbreakers.description,
    },
    {
      key: 'pets',
      label: t('common.pets', 'Тварини'),
      score: pets.score,
      weight: WEIGHTS.pets,
      description: pets.description,
    },
  ];

  return {
    totalScore: clampScore(totalScore),

    districtScore: district.score,
    budgetScore: budget.score,
    lifestyleScore: lifestyle.score,
    dealbreakerScore: dealbreakers.score,
    petScore: pets.score,

    reasons: [
      ...district.reasons,
      ...budget.reasons,
      ...lifestyle.reasons,
      ...dealbreakers.reasons,
      ...pets.reasons,
    ],

    warnings: [
      ...district.warnings,
      ...budget.warnings,
      ...lifestyle.warnings,
      ...dealbreakers.warnings,
      ...pets.warnings,
    ],

    breakdown,
  };
};

export const sortUsersByCompatibility = (
  myProfile: CompatibilityUser,
  users: CompatibilityUser[],
  t: TFunction
): UserProfile[] => {
  return users
    .map(user => {
      const compatibility = calculateCompatibility(myProfile, user, t);

      return {
        ...user,
        compatibilityScore: compatibility.totalScore,
      };
    })
    .sort((a, b) => {
      return (b.compatibilityScore ?? 0) - (a.compatibilityScore ?? 0);
    });
};



export const getLikedUsers = async (userId: string) => {
  const { data, error } = await supabase
    .from('likes')
    .select(`
      liked_id,
      profiles:liked_id (
        id,
        name,
        age,
        avatarUrl,
        bio,
        districts
      )
    `)
    .eq('liker_id', userId);

  if (error) {
    console.error('Error loading liked users:', error);
    return [];
  }

  return data.map((item: any) => item.profiles);
};