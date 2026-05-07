

import { UserProfile } from '../data/types';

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

const LIFESTYLE_LABELS = {
  schedule: 'режим дня',
  cleanliness: 'охайність',
  noise: 'шумність',
  social: 'соціальність',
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
  otherDistricts: string[]
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (!myDistricts.length && !otherDistricts.length) {
    warnings.push('Обидва профілі не мають вказаних районів, тому район враховано нейтрально.');
    return {
      score: 50,
      description: 'Райони не вказані в обох профілях.',
      reasons,
      warnings,
    };
  }

  if (!myDistricts.length || !otherDistricts.length) {
    warnings.push('Один із профілів не має вказаних районів, тому збіг району оцінено частково.');
    return {
      score: 40,
      description: 'Райони вказані не повністю.',
      reasons,
      warnings,
    };
  }

  const commonDistricts = findCommonTextItems(myDistricts, otherDistricts);

  if (commonDistricts.length === 0) {
    warnings.push('Немає спільних бажаних районів.');
    return {
      score: 25,
      description: 'Спільних районів не знайдено.',
      reasons,
      warnings,
    };
  }

  const maxDistricts = Math.max(myDistricts.length, otherDistricts.length);
  const score = clampScore(60 + (commonDistricts.length / maxDistricts) * 40);

  reasons.push(`Є збіг за районами: ${commonDistricts.join(', ')}.`);

  return {
    score,
    description: `Спільні райони: ${commonDistricts.join(', ')}.`,
    reasons,
    warnings,
  };
};

const calculateBudgetPart = (
  myBudget: { min: number; max: number },
  otherBudget: { min: number; max: number }
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const myMin = Number(myBudget?.min ?? 0);
  const myMax = Number(myBudget?.max ?? 0);
  const otherMin = Number(otherBudget?.min ?? 0);
  const otherMax = Number(otherBudget?.max ?? 0);

  if (myMin <= 0 || myMax <= 0 || otherMin <= 0 || otherMax <= 0) {
    warnings.push('У когось із користувачів бюджет заповнений не повністю.');
    return {
      score: 50,
      description: 'Бюджет оцінено нейтрально, бо дані неповні.',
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
      `Бюджети перетинаються в межах ${overlapStart.toLocaleString()}–${overlapEnd.toLocaleString()} грн.`
    );

    return {
      score,
      description: `Є спільний діапазон бюджету: ${overlapStart.toLocaleString()}–${overlapEnd.toLocaleString()} грн.`,
      reasons,
      warnings,
    };
  }

  const distance = overlapStart - overlapEnd;

  if (distance <= 1000) {
    warnings.push(`Бюджети не перетинаються, але різниця невелика — приблизно ${distance.toLocaleString()} грн.`);
    return {
      score: 60,
      description: 'Бюджети близькі, але не перетинаються.',
      reasons,
      warnings,
    };
  }

  if (distance <= 3000) {
    warnings.push(`Бюджети помітно відрізняються — приблизно на ${distance.toLocaleString()} грн.`);
    return {
      score: 35,
      description: 'Бюджети частково несумісні.',
      reasons,
      warnings,
    };
  }

  warnings.push(`Бюджети сильно відрізняються — приблизно на ${distance.toLocaleString()} грн.`);
  return {
    score: 10,
    description: 'Бюджети майже не сумісні.',
    reasons,
    warnings,
  };
};

const calculateLifestylePart = (
  myCompatibility?: CompatibilityUser['compatibility'],
  otherCompatibility?: CompatibilityUser['compatibility']
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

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
      reasons.push(`Схожий показник: ${LIFESTYLE_LABELS[key]}.`);
    } else if (difference >= 35) {
      warnings.push(`Помітна різниця за критерієм: ${LIFESTYLE_LABELS[key]}.`);
    }

    return difference;
  });

  const averageDifference =
    differences.reduce((sum, value) => sum + value, 0) / differences.length;

  const score = clampScore(100 - averageDifference);

  return {
    score,
    description: `Середня різниця lifestyle-параметрів: ${Math.round(averageDifference)}%.`,
    reasons,
    warnings,
  };
};

const calculateDealbreakerPart = (
  myDealbreakers: string[],
  otherDealbreakers: string[]
) => {
  const reasons: string[] = [];
  const warnings: string[] = [];

  const normalizedMy = normalizeList(myDealbreakers);
  const normalizedOther = normalizeList(otherDealbreakers);

  if (!normalizedMy.length && !normalizedOther.length) {
    reasons.push('Критичних red flags не вказано.');
    return {
      score: 100,
      description: 'Red flags не створюють конфлікту.',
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
    reasons.push('Критичних збігів red flags не знайдено.');
    return {
      score: 100,
      description: 'Red flags не конфліктують.',
      reasons,
      warnings,
    };
  }

  warnings.push(`Є потенційні конфлікти red flags: ${conflicts.join(', ')}.`);

  if (conflicts.length === 1) {
    return {
      score: 75,
      description: `Є 1 потенційний конфлікт: ${conflicts[0]}.`,
      reasons,
      warnings,
    };
  }

  if (conflicts.length === 2) {
    return {
      score: 50,
      description: `Є 2 потенційні конфлікти: ${conflicts.join(', ')}.`,
      reasons,
      warnings,
    };
  }

  return {
    score: 25,
    description: `Є кілька потенційних конфліктів: ${conflicts.join(', ')}.`,
    reasons,
    warnings,
  };
};

const calculatePetPart = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser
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
    warnings.push('У тебе є обмеження щодо тварин, а інший користувач має тварину.');
    return {
      score: 0,
      description: 'Є сильний конфлікт щодо тварин.',
      reasons,
      warnings,
    };
  }

  if (otherPetRestriction && myProfile.hasPet) {
    warnings.push('Інший користувач має обмеження щодо тварин, а ти маєш тварину.');
    return {
      score: 0,
      description: 'Є сильний конфлікт щодо тварин.',
      reasons,
      warnings,
    };
  }

  if (myProfile.hasPet && otherProfile.hasPet) {
    reasons.push('Обидва користувачі мають або приймають формат життя з тваринами.');
    return {
      score: 100,
      description: 'Тварини не створюють конфлікту.',
      reasons,
      warnings,
    };
  }

  if (!myProfile.hasPet && !otherProfile.hasPet) {
    reasons.push('Обидва профілі без домашніх тварин.');
    return {
      score: 100,
      description: 'Питання тварин не створює конфлікту.',
      reasons,
      warnings,
    };
  }

  reasons.push('Є тварина тільки в одного користувача, але явного конфлікту не знайдено.');
  return {
    score: 75,
    description: 'Тварини можуть потребувати додаткового обговорення.',
    reasons,
    warnings,
  };
};

export const calculateCompatibility = (
  myProfile: CompatibilityUser,
  otherProfile: CompatibilityUser
): CompatibilityDetails => {
  const district = calculateDistrictPart(
    myProfile.districts ?? [],
    otherProfile.districts ?? []
  );

  const budget = calculateBudgetPart(
    myProfile.budget,
    otherProfile.budget
  );

  const lifestyle = calculateLifestylePart(
    myProfile.compatibility,
    otherProfile.compatibility
  );

  const dealbreakers = calculateDealbreakerPart(
    myProfile.dealbreakers ?? [],
    otherProfile.dealbreakers ?? []
  );

  const pets = calculatePetPart(myProfile, otherProfile);

  const totalScore =
    district.score * WEIGHTS.district +
    budget.score * WEIGHTS.budget +
    lifestyle.score * WEIGHTS.lifestyle +
    dealbreakers.score * WEIGHTS.dealbreakers +
    pets.score * WEIGHTS.pets;

  const breakdown: CompatibilityBreakdownItem[] = [
    {
      key: 'district',
      label: 'Райони',
      score: district.score,
      weight: WEIGHTS.district,
      description: district.description,
    },
    {
      key: 'budget',
      label: 'Бюджет',
      score: budget.score,
      weight: WEIGHTS.budget,
      description: budget.description,
    },
    {
      key: 'lifestyle',
      label: 'Стиль життя',
      score: lifestyle.score,
      weight: WEIGHTS.lifestyle,
      description: lifestyle.description,
    },
    {
      key: 'dealbreakers',
      label: 'Red flags',
      score: dealbreakers.score,
      weight: WEIGHTS.dealbreakers,
      description: dealbreakers.description,
    },
    {
      key: 'pets',
      label: 'Тварини',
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
  users: CompatibilityUser[]
): UserProfile[] => {
  return users
    .map(user => {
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

