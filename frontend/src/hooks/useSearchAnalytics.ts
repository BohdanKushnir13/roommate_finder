
import { useMemo } from 'react';
import { UserProfile } from '../data/types';

interface SearchAnalyticsParams {
  allUsers: UserProfile[];
  selDistricts: string[];
  budgetMin: number;
  budgetMax: number;
  preferredGender: string;
  preferredAgeMin: number;
  preferredAgeMax: number;
  allowPets: boolean;
  allowSmoking: boolean;
  allowParties: boolean;
  allowWorkFromHome: boolean;
  blockedTraits: string[];
  t: any;
}

const normalizeText = (value: string) => value.trim().toLowerCase();

const districtsMatch = (userDistricts: string[], selectedDistricts: string[]) => {
  if (selectedDistricts.length === 0) return true;
  const normalizedSelected = selectedDistricts.map(normalizeText);
  const normalizedUserDistricts = userDistricts.map(normalizeText);
  return normalizedUserDistricts.some(district =>
    normalizedSelected.some(selected =>
      district.includes(selected) || selected.includes(district)
    )
  );
};

const budgetOverlapScore = (
  myMin: number,
  myMax: number,
  otherMin: number,
  otherMax: number
) => {
  const overlapStart = Math.max(myMin, otherMin);
  const overlapEnd = Math.min(myMax, otherMax);
  if (overlapStart <= overlapEnd) {
    const overlap = overlapEnd - overlapStart;
    const myRange = Math.max(1, myMax - myMin);
    return Math.min(100, Math.round(65 + (overlap / myRange) * 35));
  }
  const distance = overlapStart - overlapEnd;
  if (distance <= 1000) return 55;
  if (distance <= 3000) return 30;
  return 0;
};

export const useSearchAnalytics = ({
  allUsers,
  selDistricts,
  budgetMin,
  budgetMax,
  preferredGender,
  preferredAgeMin,
  preferredAgeMax,
  allowPets,
  allowSmoking,
  allowParties,
  allowWorkFromHome,
  blockedTraits,
  t,
}: SearchAnalyticsParams) => {
  return useMemo(() => {
    const availableUsers = allUsers.filter(user => user.id !== 'me');
    const totalUsers = availableUsers.length;
    
    if (totalUsers === 0) {
      return { 
        searchEase: 0, 
        criteriaFlexibility: 0, 
        marketMatch: 0, 
        label: t('preferences.search.noData', 'Немає даних'), 
        text: t('preferences.search.noDataText'), 
        matchedCount: 0, 
        totalUsers: 0 
      };
    }

    let strongMatches = 0;
    let mediumMatches = 0;
    let totalScore = 0;

    availableUsers.forEach(user => {
      let score = 0;
      if (districtsMatch(user.districts, selDistricts)) score += 30;
      
      const uBudgetMin = user.budget?.min ?? 0;
      const uBudgetMax = user.budget?.max ?? 0;
      score += budgetOverlapScore(budgetMin, budgetMax, uBudgetMin, uBudgetMax) * 0.25;
      
      if (preferredGender === 'any') score += 10;
      
      const hasBlockedConflict = blockedTraits.map(normalizeText).some(trait => 
        user.dealbreakers?.map(normalizeText).some(flag => flag.includes(trait) || trait.includes(flag))
      );
      if (!hasBlockedConflict) score += 15;
      
      if (allowPets || !user.hasPet) score += 10;
      
      const userFlags = user.dealbreakers?.map(normalizeText) || [];
      if (allowSmoking || !userFlags.some(f => f.includes('smok') || f.includes('кур'))) score += 5;
      if (allowParties || !userFlags.some(f => f.includes('part') || f.includes('вечір'))) score += 5;
      
      totalScore += score;
      if (score >= 70) strongMatches++;
      else if (score >= 45) mediumMatches++;
    });

    const averageMatch = Math.round(totalScore / totalUsers);
    const strongRatio = Math.round((strongMatches / totalUsers) * 100);
    const mediumRatio = Math.round(((strongMatches + mediumMatches) / totalUsers) * 100);
    
    let flexibility = 100;
    if (selDistricts.length === 0) flexibility -= 10;
    if (selDistricts.length === 1) flexibility -= 12;
    if (budgetMax - budgetMin < 3000) flexibility -= 18;
    if (preferredGender !== 'any') flexibility -= 8;
    if (preferredAgeMax - preferredAgeMin < 5) flexibility -= 10;
    if (!allowPets) flexibility -= 6;
    if (!allowSmoking) flexibility -= 5;
    if (!allowParties) flexibility -= 5;
    if (!allowWorkFromHome) flexibility -= 4;
    flexibility -= blockedTraits.length * 4;

    const criteriaFlexibility = Math.max(5, Math.min(100, Math.round(flexibility)));
    const searchEase = Math.max(5, Math.min(100, Math.round(averageMatch * 0.6 + mediumRatio * 0.4)));
    const marketMatch = Math.max(5, Math.min(100, Math.round(averageMatch * 0.5 + strongRatio * 0.5)));

    let label = t('preferences.search.difficultyEasy');
    let text = t('preferences.search.difficultyEasyText', { strongMatches, totalUsers });

    if (searchEase < 35) {
      label = t('preferences.search.difficultyVeryHard');
      text = t('preferences.search.difficultyVeryHardText', { strongMatches, totalUsers });
    } else if (searchEase < 60) {
      label = t('preferences.search.difficultyHard');
      text = t('preferences.search.difficultyHardText', { strongMatches, totalUsers, mediumMatches });
    } else if (searchEase < 80) {
      label = t('preferences.search.difficultyMedium');
      text = t('preferences.search.difficultyMediumText', { strongMatches, totalUsers });
    }

    return { searchEase, criteriaFlexibility, marketMatch, label, text, matchedCount: strongMatches, totalUsers };
  }, [
    allUsers, selDistricts, budgetMin, budgetMax, preferredGender, 
    preferredAgeMin, preferredAgeMax, allowPets, allowSmoking, 
    allowParties, allowWorkFromHome, blockedTraits, t
  ]);
};
