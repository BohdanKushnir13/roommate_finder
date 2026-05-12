/* Preferences.tsx */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { animate } from 'animejs';
import './Preferences.css';
import HousingForm from '../components/HousingForm';
import MapPanel from '../components/MapPanel';
import { profileService, ProfilePhoto, PetPhoto } from '../backend/profileService';
import { housingService, HousingStatus } from '../backend/housingService';
import { UserProfile } from '../data/types';

interface PreferencesProps {
  onSave: () => void;
  allUsers?: UserProfile[];
}

type ProfileTab = 'basic' | 'about' | 'search' | 'housing';

const UKRAINE_CITIES = [
  'Київ',
  'Львів',
  'Харків',
  'Одеса',
  'Дніпро',
  'Запоріжжя',
  'Вінниця',
  'Івано-Франківськ',
  'Тернопіль',
  'Чернівці',
  'Ужгород',
  'Луцьк',
  'Рівне',
  'Житомир',
  'Хмельницький',
  'Черкаси',
  'Полтава',
  'Суми',
  'Чернігів',
  'Кропивницький',
  'Миколаїв',
  'Херсон',
];

const DISTRICTS = [
  'Франківський',
  'Сихівський',
  'Галицький',
  'Личаківський',
  'Шевченківський',
  'Залізничний',
];

const BLOCKED_TRAITS = [
  'Курить',
  'Часто влаштовує вечірки',
  'Дуже шумний/шумна',
  'Неохайний/неохайна',
  'Не платить вчасно',
  'Не поважає особистий простір',
  'Має тварину',
  'Працює вночі',
];

const BUDGET_MIN_LIMIT = 2000;
const BUDGET_MAX_LIMIT = 30000;
const MAX_PROFILE_PHOTOS = 10;
const MAX_PET_PHOTOS = 3;

const calculateAge = (birthDate: string) => {
  if (!birthDate) return 0;
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const normalizeText = (value: string) => {
  return value.trim().toLowerCase();
};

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

const Preferences: React.FC<PreferencesProps> = ({
  onSave,
  allUsers = [],
}) => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<ProfileTab>('basic');
  const [editingTab, setEditingTab] = useState<ProfileTab | null>(null);
  const isEditing = editingTab === activeTab;

  const [toast, setToast] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    targetTab: ProfileTab | null;
  }>({
    show: false,
    targetTab: null,
  });

  const [tabDirty, setTabDirty] = useState(false);
  const markDirty = () => { if (isEditing) setTabDirty(true); };

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [bio, setBio] = useState('');
  const [qualities, setQualities] = useState<string[]>([]);
  const [dealbreakers, setDealbreakers] = useState<string[]>([]);
  const [newQuality, setNewQuality] = useState('');
  const [newDealbreaker, setNewDealbreaker] = useState('');
  const [housingStatus, setHousingStatus] = useState<HousingStatus>('looking');
  const [hasPet, setHasPet] = useState(false);
  const [petType, setPetType] = useState('');
  const [petName, setPetName] = useState('');
  const [petDescription, setPetDescription] = useState('');
  const [petPhotos, setPetPhotos] = useState<PetPhoto[]>([]);
  const [activePetPhotoIndex, setActivePetPhotoIndex] = useState(0);
  const [uploadingPetPhoto, setUploadingPetPhoto] = useState(false);
  const [selDistricts, setSelDistricts] = useState<string[]>([]);
  const [budgetMin, setBudgetMin] = useState(8000);
  const [budgetMax, setBudgetMax] = useState(15000);
  const [preferredGender, setPreferredGender] = useState('any');
  const [preferredAgeMin, setPreferredAgeMin] = useState(18);
  const [preferredAgeMax, setPreferredAgeMax] = useState(30);
  const [preferredLifestyle, setPreferredLifestyle] = useState('calm');
  const [allowPets, setAllowPets] = useState(true);
  const [allowSmoking, setAllowSmoking] = useState(false);
  const [allowParties, setAllowParties] = useState(false);
  const [allowWorkFromHome, setAllowWorkFromHome] = useState(true);
  const [compatibility, setCompatibility] = useState({
    schedule: 0,
    cleanliness: 0,
    noise: 0,
    social: 0,
  });

  const checkStatus = useMemo(() => {
    const hasBirthDate = birthDate !== '';
    const hasDistricts = selDistricts.length > 0;
    const hasChangedCompatibility = Object.values(compatibility).some(v => v > 0);
    const isIncomplete = !hasBirthDate || !hasDistricts || !hasChangedCompatibility;

    return {
      hasBirthDate,
      hasDistricts,
      hasChangedCompatibility,
      isIncomplete
    };
  }, [birthDate, selDistricts, compatibility]);

  const [blockedTraits, setBlockedTraits] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [profilePhotos, setProfilePhotos] = useState<ProfilePhoto[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const cardRef = useRef<HTMLDivElement>(null);
  const age = calculateAge(birthDate);
  const displayedPhotoUrl = profilePhotos[activePhotoIndex]?.photo_url || avatarUrl;
  const activePetPhoto = petPhotos[activePetPhotoIndex];

  const toPercent = (val: number) =>
    ((val - BUDGET_MIN_LIMIT) / (BUDGET_MAX_LIMIT - BUDGET_MIN_LIMIT)) * 100;

  const searchDifficulty = useMemo(() => {
    const availableUsers = allUsers.filter(user => user.id !== 'me');
    const totalUsers = availableUsers.length;
    if (totalUsers === 0) return { searchEase: 0, criteriaFlexibility: 0, marketMatch: 0, label: t('preferences.search.noData', 'Немає даних'), text: t('preferences.search.noDataText'), matchedCount: 0, totalUsers: 0 };

    let strongMatches = 0; let mediumMatches = 0; let totalScore = 0;
    availableUsers.forEach(user => {
      let score = 0;
      if (districtsMatch(user.districts, selDistricts)) score += 30;
      score += budgetOverlapScore(budgetMin, budgetMax, user.budget.min, user.budget.max) * 0.25;
      if (preferredGender === 'any') score += 10;
      const hasBlockedConflict = blockedTraits.map(normalizeText).some(trait => user.dealbreakers.map(normalizeText).some(flag => flag.includes(trait) || trait.includes(flag)));
      if (!hasBlockedConflict) score += 15;
      if (allowPets || !user.hasPet) score += 10;
      if (allowSmoking || !user.dealbreakers.some(f => normalizeText(f).includes('smok') || normalizeText(f).includes('кур'))) score += 5;
      if (allowParties || !user.dealbreakers.some(f => normalizeText(f).includes('part') || normalizeText(f).includes('вечір'))) score += 5;
      totalScore += score;
      if (score >= 70) strongMatches++; else if (score >= 45) mediumMatches++;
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
    if (searchEase < 35) { label = t('preferences.search.difficultyVeryHard'); text = t('preferences.search.difficultyVeryHardText', { strongMatches, totalUsers }); }
    else if (searchEase < 60) { label = t('preferences.search.difficultyHard'); text = t('preferences.search.difficultyHardText', { strongMatches, totalUsers, mediumMatches }); }
    else if (searchEase < 80) { label = t('preferences.search.difficultyMedium'); text = t('preferences.search.difficultyMediumText', { strongMatches, totalUsers }); }

    return { searchEase, criteriaFlexibility, marketMatch, label, text, matchedCount: strongMatches, totalUsers };
  }, [allUsers, selDistricts, budgetMin, budgetMax, preferredGender, preferredAgeMin, preferredAgeMax, allowPets, allowSmoking, allowParties, allowWorkFromHome, blockedTraits, t]);

  const showToast = (text: string) => { setToast(text); setTimeout(() => setToast(''), 2500); };

  useEffect(() => {
    if (cardRef.current) { animate(cardRef.current, { opacity: [0, 1], translateY: [24, 0], duration: 550, easing: 'easeOutCubic' }); }
    loadExistingData();
  }, []);

  const loadExistingData = async () => {
    try {
      const profile = await profileService.getMyProfile();
      setFirstName(profile.first_name ?? ''); setLastName(profile.last_name ?? '');
      if (!profile.first_name && !profile.last_name && profile.name) {
        const parts = String(profile.name).split(' ');
        setFirstName(parts[0] ?? ''); setLastName(parts.slice(1).join(' ') ?? '');
      }
      setCountry(profile.country ?? ''); setCity(profile.city ?? ''); setGender(profile.gender ?? '');
      setEmail(profile.email ?? ''); setPhone(profile.phone ?? ''); setBirthDate(profile.birth_date ?? '');
      setBio(profile.bio ?? ''); setHasPet(profile.has_pet ?? false);
      setPetType(profile.pet_type ?? ''); setPetName(profile.pet_name ?? ''); setPetDescription(profile.pet_description ?? '');
      setBudgetMin(profile.budget_min ?? 8000); setBudgetMax(profile.budget_max ?? 15000);
      setPreferredGender(profile.preferred_gender ?? 'any'); setPreferredAgeMin(profile.preferred_age_min ?? 18);
      setPreferredAgeMax(profile.preferred_age_max ?? 30); setPreferredLifestyle(profile.preferred_lifestyle ?? 'calm');
      setAllowPets(profile.allow_pets ?? true); setAllowSmoking(profile.allow_smoking ?? false);
      setAllowParties(profile.allow_parties ?? false); setAllowWorkFromHome(profile.allow_work_from_home ?? true);
      setAvatarUrl(profile.avatar_url ?? ''); setHousingStatus(profile.housing_status ?? 'looking');
      setSelDistricts(profile.profile_districts?.map((d: any) => d.district) ?? []);
      setDealbreakers(profile.profile_dealbreakers?.map((item: any) => item.dealbreaker) ?? []);
      setQualities(profile.profile_qualities?.map((item: any) => item.quality) ?? []);
      setBlockedTraits(profile.profile_blocked_traits?.map((item: any) => item.trait) ?? []);
      const compat = Array.isArray(profile.compatibility_settings) ? profile.compatibility_settings[0] : profile.compatibility_settings;
      setCompatibility({ schedule: compat?.schedule ?? 0, cleanliness: compat?.cleanliness ?? 0, noise: compat?.noise ?? 0, social: compat?.social ?? 0 });
      const photos = await profileService.getMyProfilePhotos(); setProfilePhotos(photos);
      const mainIdx = photos.findIndex(p => p.photo_url === profile.avatar_url || p.is_main);
      setActivePhotoIndex(mainIdx >= 0 ? mainIdx : 0);
      const lp = await profileService.getMyPetPhotos(); setPetPhotos(lp); setActivePetPhotoIndex(0);
    } catch (err) { console.error(err); }
  };

  const toggleDistrict = (district: string) => { if (!isEditing) return; markDirty(); setSelDistricts(prev => prev.includes(district) ? prev.filter(d => d !== district) : [...prev, district]); };
  const toggleBlockedTrait = (trait: string) => { if (!isEditing) return; markDirty(); setBlockedTraits(prev => prev.includes(trait) ? prev.filter(item => item !== trait) : [...prev, trait]); };
  const addQuality = () => { if (!isEditing) return; const v = newQuality.trim(); if (!v || qualities.includes(v)) return; markDirty(); setQualities(prev => [...prev, v]); setNewQuality(''); };
  const removeQuality = (q: string) => { if (!isEditing) return; markDirty(); setQualities(prev => prev.filter(i => i !== q)); };
  const addDealbreaker = () => { if (!isEditing) return; const v = newDealbreaker.trim(); if (!v || dealbreakers.includes(v)) return; markDirty(); setDealbreakers(prev => [...prev, v]); setNewDealbreaker(''); };
  const removeDealbreaker = (d: string) => { if (!isEditing) return; markDirty(); setDealbreakers(prev => prev.filter(i => i !== d)); };

  const handleProfilePhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditing || activeTab !== 'basic') return;
    const files = Array.from(e.target.files ?? []); if (files.length === 0) return;
    if (profilePhotos.length + files.length > MAX_PROFILE_PHOTOS) { setMsg(t('preferences.photos.limitReached', { count: MAX_PROFILE_PHOTOS })); return; }
    setUploadingPhotos(true); setMsg('');
    try {
      const uploaded = await profileService.uploadProfilePhotos(files);
      const up = [...uploaded, ...profilePhotos]; setProfilePhotos(up); setActivePhotoIndex(0);
      if (uploaded[0]) {
        await profileService.setMainProfilePhoto(uploaded[0].id, uploaded[0].photo_url);
        await profileService.updateProfile({ avatar_url: uploaded[0].photo_url });
        setAvatarUrl(uploaded[0].photo_url);
        setProfilePhotos(up.map(item => ({ ...item, is_main: item.id === uploaded[0].id })));
      }
      markDirty(); showToast(t('preferences.toast.photoAdded'));
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errAddPhoto')); } finally { setUploadingPhotos(false); e.target.value = ''; }
  };

  const handleDeleteProfilePhoto = async (photo: ProfilePhoto) => {
    if (!isEditing || activeTab !== 'basic') return;
    if (!window.confirm(t('preferences.toast.confirmDelete'))) return;
    try {
      await profileService.deleteProfilePhoto(photo.id, photo.storage_path);
      const up = profilePhotos.filter(i => i.id !== photo.id); setProfilePhotos(up);
      if (avatarUrl === photo.photo_url || photo.is_main) {
        const next = up[0];
        if (next) {
          await profileService.setMainProfilePhoto(next.id, next.photo_url);
          await profileService.updateProfile({ avatar_url: next.photo_url });
          setAvatarUrl(next.photo_url);
          setProfilePhotos(up.map(i => ({ ...i, is_main: i.id === next.id })));
        } else { await profileService.updateProfile({ avatar_url: null }); setAvatarUrl(''); }
      }
      setActivePhotoIndex(0); markDirty(); showToast(t('preferences.toast.photoDeleted'));
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errDeletePhoto')); }
  };

  const handleSetMainPhoto = async (photo: ProfilePhoto, index: number) => {
    setActivePhotoIndex(index); if (!isEditing || activeTab !== 'basic') return;
    if (photo.is_main || avatarUrl === photo.photo_url) { showToast(t('preferences.toast.alreadyMain')); return; }
    setMsg('');
    try {
      await profileService.setMainProfilePhoto(photo.id, photo.photo_url);
      await profileService.updateProfile({ avatar_url: photo.photo_url });
      setAvatarUrl(photo.photo_url);
      setProfilePhotos(prev => prev.map(i => ({ ...i, is_main: i.id === photo.id })));
      markDirty(); showToast(t('preferences.toast.mainPhotoUpdated'));
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errSetMain')); }
  };

  const handlePetPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditing || activeTab !== 'about') return;
    const files = Array.from(e.target.files ?? []); if (files.length === 0) return;
    if (petPhotos.length + files.length > MAX_PET_PHOTOS) { setMsg(t('preferences.about.pet.limit')); return; }
    setUploadingPetPhoto(true); setMsg('');
    try {
      const u = await profileService.uploadPetPhotos(files); const up = [...u, ...petPhotos];
      setPetPhotos(up); setActivePetPhotoIndex(0); markDirty(); showToast(t('preferences.toast.photoAdded'));
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errAddPhoto')); } finally { setUploadingPetPhoto(false); e.target.value = ''; }
  };

  const handleDeletePetPhoto = async (photo: PetPhoto) => {
    if (!isEditing || activeTab !== 'about') return;
    if (!window.confirm(t('preferences.toast.confirmDeletePet'))) return;
    try {
      await profileService.deletePetPhoto(photo.id, photo.storage_path);
      const up = petPhotos.filter(i => i.id !== photo.id); setPetPhotos(up); setActivePetPhotoIndex(0);
      markDirty(); showToast(t('preferences.toast.photoDeleted'));
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errDeletePhoto')); }
  };

  const saveActiveTab = async () => {
    setSaving(true); setMsg('');
    try {
      if (activeTab === 'basic') {
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        await profileService.updateProfile({ first_name: firstName.trim(), last_name: lastName.trim(), name: fullName, country, city, gender, email, phone, birth_date: birthDate, age, avatar_url: avatarUrl });
      } else if (activeTab === 'about') {
        await profileService.updateProfile({ bio, has_pet: hasPet, pet_type: hasPet ? petType : null, pet_name: hasPet ? petName : null, pet_description: hasPet ? petDescription : null });
        await profileService.updateQualities(qualities); await profileService.updateDealbreakers(dealbreakers);
      } else if (activeTab === 'search') {
        await profileService.updateProfile({ budget_min: budgetMin, budget_max: budgetMax, preferred_gender: preferredGender, preferred_age_min: preferredAgeMin, preferred_age_max: preferredAgeMax, preferred_lifestyle: preferredLifestyle, allow_pets: allowPets, allow_smoking: allowSmoking, allow_parties: allowParties, allow_work_from_home: allowWorkFromHome });
        await profileService.updateDistricts(selDistricts); await profileService.updateBlockedTraits(blockedTraits); await profileService.updateCompatibility(compatibility);
      } else if (activeTab === 'housing') { await housingService.updateHousingStatus(housingStatus); }
      setEditingTab(null); setTabDirty(false); showToast(t('preferences.toast.saved')); await loadExistingData(); onSave();
    } catch (err: any) { setMsg(err.message || t('preferences.toast.errSave')); } finally { setSaving(false); }
  };

  const handleTabClick = (tab: ProfileTab) => {
    if (editingTab !== null && tabDirty && tab !== activeTab) { setConfirmDialog({ show: true, targetTab: tab }); return; }
    setActiveTab(tab); setTabDirty(false);
  };

  const handleMainButtonClick = () => {
    if (!isEditing) { setEditingTab(activeTab); setTabDirty(false); return; }
    saveActiveTab();
  };

  const updateCompatibilityValue = (key: keyof typeof compatibility, value: number) => {
    if (!isEditing) return; markDirty(); setCompatibility(prev => ({ ...prev, [key]: value }));
  };

  const compatibilityTotal = Math.round((compatibility.schedule + compatibility.cleanliness + compatibility.noise + compatibility.social) / 4);

  const compatibilityItems = [
    { key: 'schedule' as const, color: '#6366f1' },
    { key: 'cleanliness' as const, color: '#14b8a6' },
    { key: 'noise' as const, color: '#f59e0b' },
    { key: 'social' as const, color: '#ec4899' },
  ];

  const selectedDistrictCount = selDistricts.length;

  return (
    <div className="pref-wrapper pref-wrapper-full">
      <div className="pref-card pref-card-full" ref={cardRef}>
        <h1 className="pref-title">{t('preferences.title')}</h1>

        {checkStatus.isIncomplete && (
          <div className="profile-incomplete-banner">
            <h3>Ваш профіль не заповнений</h3>
            <p>Виконайте ці 3 кроки:</p>
            <div className="completion-checklist">
              <div className={`checklist-item ${checkStatus.hasBirthDate ? 'done' : ''}`}>
                <span className="icon">{checkStatus.hasBirthDate ? '✅' : '⭕'}</span>
                Вказати дату народження
              </div>
              <div className={`checklist-item ${checkStatus.hasDistricts ? 'done' : ''}`}>
                <span className="icon">{checkStatus.hasDistricts ? '✅' : '⭕'}</span>
                Обрати райони
              </div>
              <div className={`checklist-item ${checkStatus.hasChangedCompatibility ? 'done' : ''}`}>
                <span className="icon">{checkStatus.hasChangedCompatibility ? '✅' : '⭕'}</span>
                Налаштувати сумісність
              </div>
            </div>
          </div>
        )}

        <div className="profile-tabs">
          {(['basic', 'about', 'search', 'housing'] as ProfileTab[]).map(tabKey => (
            <button key={tabKey} type="button" className={`profile-tab ${activeTab === tabKey ? 'active' : ''}`} onClick={() => handleTabClick(tabKey)}>
              {t(`preferences.tabs.${tabKey}`)}
            </button>
          ))}
        </div>

        {activeTab === 'basic' && (
          <div className="basic-tab-form">
            <div className="basic-main-layout">
              <div className="profile-photo-column">
                <label className="label basic-label">{t('preferences.photos.title')}</label>
                <p className="photo-helper-text">{t('preferences.photos.subtitle')}</p>
                <div className="profile-photo-main-wrap">
                  <button type="button" className="photo-nav-btn left" onClick={() => setActivePhotoIndex(prev => prev === 0 ? profilePhotos.length - 1 : prev - 1)} disabled={profilePhotos.length <= 1}>‹</button>
                  <button type="button" className="profile-photo-main" onClick={() => displayedPhotoUrl && setPreviewPhotoUrl(displayedPhotoUrl)}>
                    {displayedPhotoUrl ? <img src={displayedPhotoUrl} alt="Avatar" /> : <span>👤</span>}
                  </button>
                  <button type="button" className="photo-nav-btn right" onClick={() => setActivePhotoIndex(prev => prev + 1 >= profilePhotos.length ? 0 : prev + 1)} disabled={profilePhotos.length <= 1}>›</button>
                </div>

                {profilePhotos[activePhotoIndex] && isEditing && (
                  <div className="profile-photo-actions">
                    <button type="button" className="profile-photo-action-btn main" onClick={() => handleSetMainPhoto(profilePhotos[activePhotoIndex], activePhotoIndex)} disabled={profilePhotos[activePhotoIndex].is_main || avatarUrl === profilePhotos[activePhotoIndex].photo_url}>
                      {profilePhotos[activePhotoIndex].is_main || avatarUrl === profilePhotos[activePhotoIndex].photo_url ? t('preferences.photos.isMain') : t('preferences.photos.mainBtn')}
                    </button>
                    <button type="button" className="profile-photo-action-btn danger" onClick={() => handleDeleteProfilePhoto(profilePhotos[activePhotoIndex])}>{t('preferences.photos.delete')}</button>
                  </div>
                )}

                <label className={`avatar-upload-btn basic-avatar-btn ${!isEditing || profilePhotos.length >= MAX_PROFILE_PHOTOS ? 'disabled-upload' : ''}`}>
                  {uploadingPhotos ? t('preferences.photos.uploading') : profilePhotos.length >= MAX_PROFILE_PHOTOS ? t('preferences.photos.limitReached', { count: MAX_PROFILE_PHOTOS }) : t('preferences.photos.addBtn')}
                  <input type="file" accept="image/*" multiple onChange={handleProfilePhotosUpload} disabled={!isEditing || uploadingPhotos || profilePhotos.length >= MAX_PROFILE_PHOTOS} />
                </label>
                <p className="pet-photo-count">{t('preferences.photos.count', { current: profilePhotos.length, max: MAX_PROFILE_PHOTOS })}</p>
              </div>

              <div className="profile-grid basic-grid">
                <div className="section"><label className="label basic-label">{t('preferences.basic.firstName')}</label><input className="search-big-input basic-input" value={firstName} disabled={!isEditing} onChange={e => { setFirstName(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.firstName')} /></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.lastName')}</label><input className="search-big-input basic-input" value={lastName} disabled={!isEditing} onChange={e => { setLastName(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.lastName')} /></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.country')}</label><select className="search-big-input basic-input" value={country} disabled={!isEditing} onChange={e => { setCountry(e.target.value); setCity(''); markDirty(); }}><option value="">{t('preferences.basic.placeholders.country')}</option><option value="Україна">Україна</option></select></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.city')}</label><select className="search-big-input basic-input" value={city} disabled={!isEditing || !country} onChange={e => { setCity(e.target.value); markDirty(); }}><option value="">{t('preferences.basic.placeholders.city')}</option>{UKRAINE_CITIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.gender')}</label><select className="search-big-input basic-input" value={gender} disabled={!isEditing} onChange={e => { setGender(e.target.value); markDirty(); }}><option value="">{t('preferences.basic.placeholders.gender')}</option><option value="Жіноча">{t('preferences.search.female')}</option><option value="Чоловіча">{t('preferences.search.male')}</option><option value="Не вказувати">{t('preferences.search.anyGender')}</option></select></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.birthDate')}</label><input className="search-big-input basic-input" type="date" value={birthDate} disabled={!isEditing} onChange={e => { setBirthDate(e.target.value); markDirty(); }} /></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.phone')} <span className="field-privacy-note">🔒 {t('preferences.basic.privacyNote')}</span></label><input className="search-big-input basic-input" value={phone} disabled={!isEditing} onChange={e => { setPhone(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.phone')} /></div>
                <div className="section"><label className="label basic-label">{t('preferences.basic.email')} <span className="field-privacy-note">🔒 {t('preferences.basic.privacyNote')}</span></label><input className="search-big-input basic-input" value={email} disabled={!isEditing} onChange={e => { setEmail(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.email')} /></div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="about-profile-tab">
            <div className="about-hero-box">
              <div><h3 className="about-box-title">{t('preferences.about.bioTitle')}</h3><p className="about-box-subtitle">{t('preferences.about.bioSub')}</p></div>
              <textarea className="about-big-textarea" value={bio} disabled={!isEditing} onChange={e => { setBio(e.target.value); markDirty(); }} placeholder={t('preferences.about.bioPlaceholder')} />
            </div>
            <div className="about-two-columns">
              <div className="about-mini-card qualities-card"><h3 className="about-box-title">{t('preferences.about.qualitiesTitle')}</h3><p className="about-box-subtitle">{t('preferences.about.qualitiesSub')}</p><div className="tag-input-row"><input className="tag-input" value={newQuality} disabled={!isEditing} onChange={e => setNewQuality(e.target.value)} onKeyDown={e => e.key === 'Enter' && addQuality()} placeholder={t('preferences.about.qualitiesPlaceholder')} /><button type="button" className="tag-add-btn good" disabled={!isEditing} onClick={addQuality}>+</button></div><div className="about-tags-list">{qualities.length === 0 ? <span className="empty-tags-text">{t('preferences.about.emptyQualities')}</span> : qualities.map(q => <span key={q} className="about-tag good">{q}{isEditing && <button type="button" onClick={() => removeQuality(q)}>✕</button>}</span>)}</div></div>
              <div className="about-mini-card redflags-card"><h3 className="about-box-title">{t('preferences.about.redFlagsTitle')}</h3><p className="about-box-subtitle">{t('preferences.about.redFlagsSub')}</p><div className="tag-input-row"><input className="tag-input" value={newDealbreaker} disabled={!isEditing} onChange={e => setNewDealbreaker(e.target.value)} onKeyDown={e => e.key === 'Enter' && addDealbreaker()} placeholder={t('preferences.about.redFlagsPlaceholder')} /><button type="button" className="tag-add-btn bad" disabled={!isEditing} onClick={addDealbreaker}>+</button></div><div className="about-tags-list">{dealbreakers.length === 0 ? <span className="empty-tags-text">{t('preferences.about.emptyRedFlags')}</span> : dealbreakers.map(d => <span key={d} className="about-tag bad">{d}{isEditing && <button type="button" onClick={() => removeDealbreaker(d)}>✕</button>}</span>)}</div></div>
            </div>
            <div className="about-extra-row"><label className="pretty-checkbox"><input type="checkbox" checked={hasPet} disabled={!isEditing} onChange={e => { setHasPet(e.target.checked); markDirty(); }} /><span>{t('preferences.about.hasPetLabel')}</span></label></div>
            {hasPet && (
              <div className="pet-card">
                <div className="pet-card-header"><div><h3 className="about-box-title">{t('preferences.about.pet.title')}</h3><p className="about-box-subtitle">{t('preferences.about.pet.sub')}</p></div></div>
                <div className="pet-layout">
                  <div className="pet-photo-box">
                    <div className="pet-photo-preview-wrap">
                      <button type="button" className="photo-nav-btn left" onClick={() => setActivePetPhotoIndex(p => p === 0 ? petPhotos.length - 1 : p - 1)} disabled={petPhotos.length <= 1}>‹</button>
                      <div className="pet-photo-preview">{activePetPhoto?.photo_url ? <img src={activePetPhoto.photo_url} alt="Pet" /> : <span>🐾</span>}</div>
                      <button type="button" className="photo-nav-btn right" onClick={() => setActivePetPhotoIndex(p => p + 1 >= petPhotos.length ? 0 : p + 1)} disabled={petPhotos.length <= 1}>›</button>
                      {activePetPhoto && isEditing && <button type="button" className="pet-photo-delete" onClick={() => handleDeletePetPhoto(activePetPhoto)}>✕</button>}
                    </div>
                    <label className={`pet-photo-btn ${!isEditing || petPhotos.length >= MAX_PET_PHOTOS ? 'disabled-upload' : ''}`}>{uploadingPetPhoto ? t('preferences.about.pet.uploading') : petPhotos.length >= MAX_PET_PHOTOS ? t('preferences.about.pet.limit') : t('preferences.about.pet.addBtn')}<input type="file" accept="image/*" multiple disabled={!isEditing || uploadingPetPhoto || petPhotos.length >= MAX_PET_PHOTOS} onChange={handlePetPhotoUpload} /></label>
                    <p className="pet-photo-count">{petPhotos.length}/{MAX_PET_PHOTOS} {t('preferences.photos.count', { current: petPhotos.length, max: MAX_PET_PHOTOS })}</p>
                  </div>
                  <div className="pet-fields">
                    <div className="section"><label className="label basic-label">{t('preferences.about.pet.type')}</label><select className="search-big-input basic-input" value={petType} disabled={!isEditing} onChange={e => { setPetType(e.target.value); markDirty(); }}><option value="">{t('preferences.about.pet.typePlaceholder')}</option><option value="Котик">Котик</option><option value="Собачка">Собачка</option><option value="Папуга">Папуга</option><option value="Гризун">Гризун</option><option value="Інше">Інше</option></select></div>
                    <div className="section"><label className="label basic-label">{t('preferences.about.pet.name')}</label><input className="search-big-input basic-input" value={petName} disabled={!isEditing} onChange={e => { setPetName(e.target.value); markDirty(); }} placeholder={t('preferences.about.pet.namePlaceholder')} /></div>
                    <div className="section pet-description-section"><label className="label basic-label">{t('preferences.about.pet.desc')}</label><textarea className="about-big-textarea" value={petDescription} disabled={!isEditing} onChange={e => { setPetDescription(e.target.value); markDirty(); }} placeholder={t('preferences.about.pet.descPlaceholder')} /></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="search-people-tab">
            <div className="search-map-layout">
              <div className="search-map-left">
                <div className="section"><label className="label basic-label">{t('preferences.search.districtsTitle')}</label><p className="search-helper-text">{t('preferences.search.districtsSub')}</p><div className="chipGroup">{DISTRICTS.map(d => <button key={d} type="button" disabled={!isEditing} className={`chip ${selDistricts.includes(d) ? 'chipBlue' : 'chipAdd'}`} onClick={() => toggleDistrict(d)}>{d}</button>)}</div></div>
                <div className="section"><label className="label basic-label">{t('preferences.search.budgetTitle')}</label><div className="budgetBox"><div className="flexRow"><span>{t('preferences.search.monthlyBudget')}</span><span className="blueText">{budgetMin.toLocaleString()} – {budgetMax.toLocaleString()} {t('common.currency')}</span></div><div className="dual-slider-wrap"><div className="dual-slider-track"><div className="dual-slider-fill" style={{ left: `${toPercent(budgetMin)}%`, right: `${100 - toPercent(budgetMax)}%` }} /></div><input type="range" className="dual-range dual-range--min" min={BUDGET_MIN_LIMIT} max={BUDGET_MAX_LIMIT} step="500" value={budgetMin} disabled={!isEditing} onChange={e => { setBudgetMin(Math.min(Number(e.target.value), budgetMax - 500)); markDirty(); }} /><input type="range" className="dual-range dual-range--max" min={BUDGET_MIN_LIMIT} max={BUDGET_MAX_LIMIT} step="500" value={budgetMax} disabled={!isEditing} onChange={e => { setBudgetMax(Math.max(Number(e.target.value), budgetMin + 500)); markDirty(); }} /></div></div></div>
              </div>
              <div className="lviv-map-card real-map-card"><div className="lviv-map-header"><div><h3>{t('preferences.search.mapTitle')}</h3><p>{t('preferences.search.selectedCount', { count: selectedDistrictCount })}</p></div><span className="map-live-badge">{t('preferences.search.liveMap')}</span></div><div className="real-map-wrapper"><MapPanel mode="looking" selectedDistricts={selDistricts} /></div></div>
            </div>
            <div className="people-criteria-card"><div className="criteria-card-header"><h3>{t('preferences.search.criteriaTitle')}</h3><p>{t('preferences.search.criteriaSub')}</p></div><div className="criteria-grid"><div className="section"><label className="label basic-label">{t('preferences.search.preferredGender')}</label><select className="search-big-input basic-input" value={preferredGender} disabled={!isEditing} onChange={e => { setPreferredGender(e.target.value); markDirty(); }}><option value="any">{t('preferences.search.anyGender')}</option><option value="female">{t('preferences.search.female')}</option><option value="male">{t('preferences.search.male')}</option></select></div><div className="section"><label className="label basic-label">{t('preferences.search.ageFrom')}</label><input type="number" className="search-big-input basic-input" value={preferredAgeMin} disabled={!isEditing} min={16} max={80} onChange={e => { setPreferredAgeMin(Math.min(Number(e.target.value), preferredAgeMax - 1)); markDirty(); }} /></div><div className="section"><label className="label basic-label">{t('preferences.search.ageTo')}</label><input type="number" className="search-big-input basic-input" value={preferredAgeMax} disabled={!isEditing} min={17} max={90} onChange={e => { setPreferredAgeMax(Math.max(Number(e.target.value), preferredAgeMin + 1)); markDirty(); }} /></div><div className="section"><label className="label basic-label">{t('preferences.search.lifestyle')}</label><select className="search-big-input basic-input" value={preferredLifestyle} disabled={!isEditing} onChange={e => { setPreferredLifestyle(e.target.value); markDirty(); }}><option value="calm">{t('preferences.search.lifestyleOptions.calm')}</option><option value="active">{t('preferences.search.lifestyleOptions.active')}</option><option value="student">{t('preferences.search.lifestyleOptions.student')}</option><option value="working">{t('preferences.search.lifestyleOptions.working')}</option><option value="remote">{t('preferences.search.lifestyleOptions.remote')}</option></select></div></div><div className="criteria-switches">
              <label className="criteria-switch"><input type="checkbox" checked={allowPets} disabled={!isEditing} onChange={e => { setAllowPets(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.pets')}</span></label>
              <label className="criteria-switch"><input type="checkbox" checked={allowSmoking} disabled={!isEditing} onChange={e => { setAllowSmoking(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.smoking')}</span></label>
              <label className="criteria-switch"><input type="checkbox" checked={allowParties} disabled={!isEditing} onChange={e => { setAllowParties(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.parties')}</span></label>
              <label className="criteria-switch"><input type="checkbox" checked={allowWorkFromHome} disabled={!isEditing} onChange={e => { setAllowWorkFromHome(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.remote')}</span></label>
            </div></div>
            <div className="people-criteria-card"><div className="criteria-card-header"><h3>{t('preferences.search.compatTitle')}</h3><p>{t('preferences.search.compatSub')}</p></div><div className="compat-list">{compatibilityItems.map(item => (<div key={item.key} className="compat-item"><div className="compat-item-header"><div><span className="compat-item-label">{t(`profile.compatLabels.${item.key}`)}</span><p className="pref-total-hint">{t(`profile.compatDescs.${item.key}`)}</p></div><span className="compat-item-badge">{compatibility[item.key]}%</span></div><div className="pretty-range-wrap"><div className="compat-track"><div className="compat-track-fill" style={{ width: `${compatibility[item.key]}%`, background: item.color }} /></div><input type="range" className="compat-range" min={0} max={100} step={5} value={compatibility[item.key]} disabled={!isEditing} style={{ '--thumb-color': item.color } as React.CSSProperties} onChange={e => updateCompatibilityValue(item.key, Number(e.target.value))} /></div></div>))}</div><div className="pref-total"><div className="pref-total-label">{t('preferences.search.compatTotalLabel')}</div><div className="pref-total-bar-wrap"><div className="pref-total-bar"><div className="pref-total-fill" style={{ width: `${compatibilityTotal}%` }} /></div><span className="pref-total-val">{compatibilityTotal}%</span></div><p className="pref-total-hint">{t('preferences.search.compatTotalHint')}</p></div></div>
            <div className="blocked-traits-card"><div className="criteria-card-header"><h3>{t('preferences.search.blockedTitle')}</h3><p>{t('preferences.search.blockedSub')}</p></div><div className="blocked-traits-grid">{BLOCKED_TRAITS.map(trait => (<button key={trait} type="button" disabled={!isEditing} className={`blocked-trait ${blockedTraits.includes(trait) ? 'active' : ''}`} onClick={() => toggleBlockedTrait(trait)}>{blockedTraits.includes(trait) ? '✓ ' : '+ '}{trait}</button>))}</div></div>
            <div className="difficulty-card"><div className="difficulty-header"><div><h3>{t('preferences.search.difficultyTitle')}</h3><p>{searchDifficulty.text}</p></div><span className="difficulty-status">{searchDifficulty.label}</span></div><div className="difficulty-bars">
              {[{ label: t('preferences.search.easeLabel'), val: searchDifficulty.searchEase }, { label: t('preferences.search.flexibilityLabel'), val: searchDifficulty.criteriaFlexibility }, { label: t('preferences.search.marketMatchLabel'), val: searchDifficulty.marketMatch }].map(bar => (<div key={bar.label} className="difficulty-row"><div className="difficulty-row-top"><span>{bar.label}</span><strong>{bar.val}%</strong></div><div className="difficulty-track"><div style={{ width: `${bar.val}%` }} /></div></div>))}
            </div></div>
          </div>
        )}

        {activeTab === 'housing' && <div className="tab-content-wide"><h3 className="about-box-title" style={{ marginBottom: '20px' }}>{t('preferences.housing.wideTitle')}</h3><HousingForm housingStatus={housingStatus} onHousingStatusChange={(s) => { setHousingStatus(s); if (isEditing) setTabDirty(true); }} /></div>}

        <button type="button" onClick={handleMainButtonClick} disabled={saving} className="saveBtn saveBtn-wide">
          {saving ? t('preferences.savingBtn') : isEditing ? t('preferences.saveBtn') : t('preferences.toast.editReady', { label: t(`preferences.tabs.${activeTab}`) })}
        </button>
        {msg && <p className="housing-message ok profile-msg">{msg}</p>}
      </div>

      {previewPhotoUrl && <div className="photo-modal" onClick={() => setPreviewPhotoUrl(null)}><button type="button" className="photo-modal-close" onClick={() => setPreviewPhotoUrl(null)}>✕</button><img src={previewPhotoUrl} alt="Preview" onClick={e => e.stopPropagation()} /></div>}
      {toast && <div className="profile-top-toast" role="status" aria-live="polite"><div className="profile-top-toast-icon">✓</div><div className="profile-top-toast-content"><strong className="profile-top-toast-title">{i18n.language === 'ua' ? 'Готово!' : 'Done!'}</strong><p className="profile-top-toast-text">{toast}</p></div></div>}
      {confirmDialog.show && <div className="confirm-dialog-overlay" onClick={() => setConfirmDialog({ show: false, targetTab: null })}><div className="confirm-dialog" onClick={e => e.stopPropagation()}><div className="confirm-dialog-icon">💾</div><h3 className="confirm-dialog-title">{t('preferences.confirmDialog.title')}</h3><p className="confirm-dialog-text">{t('preferences.confirmDialog.text')}</p><div className="confirm-dialog-actions"><button type="button" className="confirm-btn confirm-btn-save" onClick={() => saveActiveTab().then(() => { if (confirmDialog.targetTab) { setActiveTab(confirmDialog.targetTab); setTabDirty(false); } setConfirmDialog({ show: false, targetTab: null }); })} disabled={saving}>{saving ? t('preferences.savingBtn') : t('preferences.confirmDialog.saveBtn')}</button><button type="button" className="confirm-btn confirm-btn-discard" onClick={() => { if (confirmDialog.targetTab) { loadExistingData(); setActiveTab(confirmDialog.targetTab); setEditingTab(null); setTabDirty(false); } setConfirmDialog({ show: false, targetTab: null }); }}>{t('preferences.confirmDialog.discardBtn')}</button></div></div></div>}
    </div>
  );
};

export default Preferences;
