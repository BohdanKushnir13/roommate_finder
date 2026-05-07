/* Preferences.tsx */
import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const getTabEditLabel = (tab: ProfileTab) => {
  switch (tab) {
    case 'basic':
      return 'Редагувати основну інформацію';
    case 'about':
      return 'Редагувати “Про мене”';
    case 'search':
      return 'Редагувати критерії пошуку';
    case 'housing':
      return 'Редагувати житло';
    default:
      return 'Редагувати';
  }
};

const getTabSaveLabel = (tab: ProfileTab) => {
  switch (tab) {
    case 'basic':
      return 'Зберегти основну інформацію';
    case 'about':
      return 'Зберегти “Про мене”';
    case 'search':
      return 'Зберегти критерії пошуку';
    case 'housing':
      return 'Зберегти житло';
    default:
      return 'Зберегти';
  }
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

  const markDirty = () => {
    if (isEditing) setTabDirty(true);
  };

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
    schedule: 50,
    cleanliness: 50,
    noise: 50,
    social: 50,
  });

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
  const activePhoto = profilePhotos[activePhotoIndex];
  const displayedPhotoUrl = activePhoto?.photo_url || avatarUrl;
  const activePetPhoto = petPhotos[activePetPhotoIndex];

  const toPercent = (val: number) =>
    ((val - BUDGET_MIN_LIMIT) / (BUDGET_MAX_LIMIT - BUDGET_MIN_LIMIT)) * 100;

  const searchDifficulty = useMemo(() => {
    const availableUsers = allUsers.filter(user => user.id !== 'me');
    const totalUsers = availableUsers.length;

    if (totalUsers === 0) {
      return {
        searchEase: 0,
        criteriaFlexibility: 0,
        marketMatch: 0,
        label: 'Немає даних',
        text: 'Поки немає достатньо користувачів для реальної оцінки складності пошуку.',
        matchedCount: 0,
        totalUsers: 0,
      };
    }

    let strongMatches = 0;
    let mediumMatches = 0;
    let totalScore = 0;

    availableUsers.forEach(user => {
      let score = 0;

      if (districtsMatch(user.districts, selDistricts)) {
        score += 30;
      }

      score += budgetOverlapScore(
        budgetMin,
        budgetMax,
        user.budget.min,
        user.budget.max
      ) * 0.25;

      if (preferredGender === 'any') {
        score += 10;
      }

      const userDealbreakers = user.dealbreakers.map(normalizeText);
      const myBlockedTraits = blockedTraits.map(normalizeText);

      const hasBlockedConflict = myBlockedTraits.some(trait =>
        userDealbreakers.some(flag => flag.includes(trait) || trait.includes(flag))
      );

      if (!hasBlockedConflict) {
        score += 15;
      }

      if (allowPets || !user.hasPet) {
        score += 10;
      }

      if (allowSmoking || !userDealbreakers.some(flag => flag.includes('smok') || flag.includes('кур'))) {
        score += 5;
      }

      if (allowParties || !userDealbreakers.some(flag => flag.includes('part') || flag.includes('вечір'))) {
        score += 5;
      }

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

    let label = 'Легко знайти';
    let text = `Є ${strongMatches} сильних збігів із ${totalUsers} користувачів. Критерії добре відповідають наявним людям.`;

    if (searchEase < 35) {
      label = 'Дуже складно';
      text = `Сильних збігів майже немає: ${strongMatches} із ${totalUsers}. Варто розширити райони, бюджет або пом’якшити обмеження.`;
    } else if (searchEase < 60) {
      label = 'Може бути складно';
      text = `Є ${strongMatches} сильних і ${mediumMatches} середніх збігів із ${totalUsers}. Пошук можливий, але критерії трохи вузькі.`;
    } else if (searchEase < 80) {
      label = 'Середня складність';
      text = `Є ${strongMatches} сильних збігів із ${totalUsers}. Шанси нормальні, але можна покращити пошук, додавши ще райони.`;
    }

    return {
      searchEase,
      criteriaFlexibility,
      marketMatch,
      label,
      text,
      matchedCount: strongMatches,
      totalUsers,
    };
  }, [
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
  ]);

  const showToast = (text: string) => {
    setToast(text);

    setTimeout(() => {
      setToast('');
    }, 2500);
  };

  useEffect(() => {
    if (cardRef.current) {
      animate(cardRef.current, {
        opacity: [0, 1],
        translateY: [24, 0],
        duration: 550,
        easing: 'easeOutCubic',
      });
    }

    loadExistingData();
  }, []);

  useEffect(() => {
    if (activePhotoIndex >= profilePhotos.length) {
      setActivePhotoIndex(Math.max(0, profilePhotos.length - 1));
    }
  }, [profilePhotos.length, activePhotoIndex]);

  useEffect(() => {
    if (activePetPhotoIndex >= petPhotos.length) {
      setActivePetPhotoIndex(Math.max(0, petPhotos.length - 1));
    }
  }, [petPhotos.length, activePetPhotoIndex]);

  const loadExistingData = async () => {
    try {
      const profile = await profileService.getMyProfile();

      setFirstName(profile.first_name ?? '');
      setLastName(profile.last_name ?? '');

      if (!profile.first_name && !profile.last_name && profile.name) {
        const parts = String(profile.name).split(' ');
        setFirstName(parts[0] ?? '');
        setLastName(parts.slice(1).join(' ') ?? '');
      }

      setCountry(profile.country ?? '');
      setCity(profile.city ?? '');
      setGender(profile.gender ?? '');

      setEmail(profile.email ?? '');
      setPhone(profile.phone ?? '');
      setBirthDate(profile.birth_date ?? '');
      setBio(profile.bio ?? '');
      setHasPet(profile.has_pet ?? false);

      setPetType(profile.pet_type ?? '');
      setPetName(profile.pet_name ?? '');
      setPetDescription(profile.pet_description ?? '');

      setBudgetMin(profile.budget_min ?? 8000);
      setBudgetMax(profile.budget_max ?? 15000);

      setPreferredGender(profile.preferred_gender ?? 'any');
      setPreferredAgeMin(profile.preferred_age_min ?? 18);
      setPreferredAgeMax(profile.preferred_age_max ?? 30);
      setPreferredLifestyle(profile.preferred_lifestyle ?? 'calm');
      setAllowPets(profile.allow_pets ?? true);
      setAllowSmoking(profile.allow_smoking ?? false);
      setAllowParties(profile.allow_parties ?? false);
      setAllowWorkFromHome(profile.allow_work_from_home ?? true);

      setAvatarUrl(profile.avatar_url ?? '');
      setHousingStatus(profile.housing_status ?? 'looking');

      setSelDistricts(
        profile.profile_districts?.map((d: any) => d.district) ?? []
      );

      setDealbreakers(
        profile.profile_dealbreakers?.map((item: any) => item.dealbreaker) ?? []
      );

      setQualities(
        profile.profile_qualities?.map((item: any) => item.quality) ?? []
      );

      setBlockedTraits(
        profile.profile_blocked_traits?.map((item: any) => item.trait) ?? []
      );

      const compat = Array.isArray(profile.compatibility_settings)
        ? profile.compatibility_settings[0]
        : profile.compatibility_settings;

      setCompatibility({
        schedule: compat?.schedule ?? 50,
        cleanliness: compat?.cleanliness ?? 50,
        noise: compat?.noise ?? 50,
        social: compat?.social ?? 50,
      });

      const photos = await profileService.getMyProfilePhotos();
      setProfilePhotos(photos);

      const mainPhotoIndex = photos.findIndex(
        photo => photo.photo_url === profile.avatar_url || photo.is_main
      );

      setActivePhotoIndex(mainPhotoIndex >= 0 ? mainPhotoIndex : 0);

      const loadedPetPhotos = await profileService.getMyPetPhotos();
      setPetPhotos(loadedPetPhotos);
      setActivePetPhotoIndex(0);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleDistrict = (district: string) => {
    if (!isEditing) return;

    markDirty();

    setSelDistricts(prev =>
      prev.includes(district)
        ? prev.filter(d => d !== district)
        : [...prev, district]
    );
  };

  const toggleBlockedTrait = (trait: string) => {
    if (!isEditing) return;

    markDirty();

    setBlockedTraits(prev =>
      prev.includes(trait)
        ? prev.filter(item => item !== trait)
        : [...prev, trait]
    );
  };

  const addQuality = () => {
    if (!isEditing) return;

    const value = newQuality.trim();
    if (!value || qualities.includes(value)) return;

    markDirty();
    setQualities(prev => [...prev, value]);
    setNewQuality('');
  };

  const removeQuality = (quality: string) => {
    if (!isEditing) return;

    markDirty();
    setQualities(prev => prev.filter(item => item !== quality));
  };

  const addDealbreaker = () => {
    if (!isEditing) return;

    const value = newDealbreaker.trim();
    if (!value || dealbreakers.includes(value)) return;

    markDirty();
    setDealbreakers(prev => [...prev, value]);
    setNewDealbreaker('');
  };

  const removeDealbreaker = (dealbreaker: string) => {
    if (!isEditing) return;

    markDirty();
    setDealbreakers(prev => prev.filter(item => item !== dealbreaker));
  };

  const showPreviousPhoto = () => {
    if (profilePhotos.length <= 1) return;

    setActivePhotoIndex(prev =>
      prev === 0 ? profilePhotos.length - 1 : prev - 1
    );
  };

  const showNextPhoto = () => {
    if (profilePhotos.length <= 1) return;

    setActivePhotoIndex(prev =>
      prev + 1 >= profilePhotos.length ? 0 : prev + 1
    );
  };

  const showPreviousPetPhoto = () => {
    if (petPhotos.length <= 1) return;

    setActivePetPhotoIndex(prev =>
      prev === 0 ? petPhotos.length - 1 : prev - 1
    );
  };

  const showNextPetPhoto = () => {
    if (petPhotos.length <= 1) return;

    setActivePetPhotoIndex(prev =>
      prev + 1 >= petPhotos.length ? 0 : prev + 1
    );
  };

  const handleProfilePhotosUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isEditing || activeTab !== 'basic') return;

    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (profilePhotos.length + files.length > MAX_PROFILE_PHOTOS) {
      setMsg(`Можна додати максимум ${MAX_PROFILE_PHOTOS} фото профілю`);
      e.target.value = '';
      return;
    }

    setUploadingPhotos(true);
    setMsg('');

    try {
      const uploaded = await profileService.uploadProfilePhotos(files);
      const updatedPhotos = [...uploaded, ...profilePhotos];

      setProfilePhotos(updatedPhotos);
      setActivePhotoIndex(0);

      if (uploaded[0]) {
        await profileService.setMainProfilePhoto(
          uploaded[0].id,
          uploaded[0].photo_url
        );

        await profileService.updateProfile({
          avatar_url: uploaded[0].photo_url,
        });

        setAvatarUrl(uploaded[0].photo_url);

        setProfilePhotos(
          updatedPhotos.map(item => ({
            ...item,
            is_main: item.id === uploaded[0].id,
          }))
        );
      }

      markDirty();
      showToast('Фото додано ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося додати фото');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleDeleteProfilePhoto = async (photo: ProfilePhoto) => {
    if (!isEditing || activeTab !== 'basic') {
      showToast('Спочатку натисни “Редагувати основну інформацію” ✏️');
      return;
    }

    const confirmDelete = window.confirm('Видалити це фото з профілю?');
    if (!confirmDelete) return;

    try {
      await profileService.deleteProfilePhoto(photo.id, photo.storage_path);

      const updatedPhotos = profilePhotos.filter(item => item.id !== photo.id);
      setProfilePhotos(updatedPhotos);

      if (avatarUrl === photo.photo_url || photo.is_main) {
        const nextMainPhoto = updatedPhotos[0];

        if (nextMainPhoto) {
          await profileService.setMainProfilePhoto(
            nextMainPhoto.id,
            nextMainPhoto.photo_url
          );

          await profileService.updateProfile({
            avatar_url: nextMainPhoto.photo_url,
          });

          setAvatarUrl(nextMainPhoto.photo_url);

          setProfilePhotos(
            updatedPhotos.map(item => ({
              ...item,
              is_main: item.id === nextMainPhoto.id,
            }))
          );

          setActivePhotoIndex(0);
        } else {
          await profileService.updateProfile({ avatar_url: null });
          setAvatarUrl('');
          setActivePhotoIndex(0);
        }
      } else {
        setActivePhotoIndex(0);
      }

      markDirty();
      showToast('Фото видалено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося видалити фото');
    }
  };

  const handleSetMainPhoto = async (photo: ProfilePhoto, index: number) => {
    setActivePhotoIndex(index);

    if (!isEditing || activeTab !== 'basic') return;

    const alreadyMain = photo.is_main || avatarUrl === photo.photo_url;

    if (alreadyMain) {
      showToast('Це фото вже основне ⭐');
      return;
    }

    setMsg('');

    try {
      await profileService.setMainProfilePhoto(photo.id, photo.photo_url);

      await profileService.updateProfile({
        avatar_url: photo.photo_url,
      });

      setAvatarUrl(photo.photo_url);
      setActivePhotoIndex(index);

      setProfilePhotos(prev =>
        prev.map(item => ({
          ...item,
          is_main: item.id === photo.id,
        }))
      );

      markDirty();
      showToast('Головне фото оновлено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося зробити фото головним');
    }
  };

  const handlePetPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isEditing || activeTab !== 'about') return;

    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (petPhotos.length + files.length > MAX_PET_PHOTOS) {
      setMsg('Можна додати максимум 3 фото тваринки');
      e.target.value = '';
      return;
    }

    setUploadingPetPhoto(true);
    setMsg('');

    try {
      const uploaded = await profileService.uploadPetPhotos(files);
      const updatedPhotos = [...uploaded, ...petPhotos];

      setPetPhotos(updatedPhotos);
      setActivePetPhotoIndex(0);

      markDirty();
      showToast('Фото тваринки додано ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося додати фото тваринки');
    } finally {
      setUploadingPetPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeletePetPhoto = async (photo: PetPhoto) => {
    if (!isEditing || activeTab !== 'about') {
      showToast('Спочатку натисни “Редагувати Про мене” ✏️');
      return;
    }

    const confirmDelete = window.confirm('Видалити це фото тваринки?');
    if (!confirmDelete) return;

    try {
      await profileService.deletePetPhoto(photo.id, photo.storage_path);

      const updatedPhotos = petPhotos.filter(item => item.id !== photo.id);

      setPetPhotos(updatedPhotos);
      setActivePetPhotoIndex(0);

      markDirty();
      showToast('Фото тваринки видалено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося видалити фото тваринки');
    }
  };

  const saveBasicTab = async () => {
    if (!firstName.trim()) throw new Error("Введи ім'я");
    if (!lastName.trim()) throw new Error('Введи прізвище');
    if (!country) throw new Error('Оберіть країну');
    if (!city) throw new Error('Оберіть місто');
    if (!gender) throw new Error('Оберіть стать');
    if (!birthDate) throw new Error('Введи дату народження');
    if (age < 16) throw new Error('Мінімум 16 років');
    if (!email.trim()) throw new Error('Введи пошту');

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    await profileService.updateProfile({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      name: fullName,
      country,
      city,
      gender,
      email,
      phone,
      birth_date: birthDate,
      age,
      avatar_url: avatarUrl,
    });
  };

  const saveAboutTab = async () => {
    if (hasPet && !petType) {
      throw new Error('Оберіть тип тваринки');
    }

    await profileService.updateProfile({
      bio,
      has_pet: hasPet,
      pet_type: hasPet ? petType : null,
      pet_name: hasPet ? petName : null,
      pet_description: hasPet ? petDescription : null,
      pet_photo_url: null,
    });

    await profileService.updateQualities(qualities);
    await profileService.updateDealbreakers(dealbreakers);
  };

  const saveSearchTab = async () => {
    await profileService.updateProfile({
      budget_min: budgetMin,
      budget_max: budgetMax,
      preferred_gender: preferredGender,
      preferred_age_min: preferredAgeMin,
      preferred_age_max: preferredAgeMax,
      preferred_lifestyle: preferredLifestyle,
      allow_pets: allowPets,
      allow_smoking: allowSmoking,
      allow_parties: allowParties,
      allow_work_from_home: allowWorkFromHome,
    });

    await profileService.updateDistricts(selDistricts);
    await profileService.updateBlockedTraits(blockedTraits);
    await profileService.updateCompatibility(compatibility);
  };

  const saveHousingTab = async () => {
    await housingService.updateHousingStatus(housingStatus);
  };

  const saveActiveTab = async () => {
    setSaving(true);
    setMsg('');

    try {
      if (activeTab === 'basic') await saveBasicTab();
      if (activeTab === 'about') await saveAboutTab();
      if (activeTab === 'search') await saveSearchTab();
      if (activeTab === 'housing') await saveHousingTab();

      setEditingTab(null);
      setTabDirty(false);
      setMsg('');
      showToast('Зміни успішно збережено');

      await loadExistingData();
      onSave();
    } catch (err: any) {
      setMsg(err.message || 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const handleTabClick = (tab: ProfileTab) => {
    if (editingTab !== null && tabDirty && tab !== activeTab) {
      setConfirmDialog({
        show: true,
        targetTab: tab,
      });
      return;
    }

    setActiveTab(tab);
    setTabDirty(false);
  };

  const confirmTabSwitch = async () => {
    await saveActiveTab();

    if (confirmDialog.targetTab) {
      setActiveTab(confirmDialog.targetTab);
      setTabDirty(false);
    }

    setConfirmDialog({
      show: false,
      targetTab: null,
    });
  };

  const discardTabSwitch = async () => {
    if (confirmDialog.targetTab) {
      await loadExistingData();

      setActiveTab(confirmDialog.targetTab);
      setEditingTab(null);
      setTabDirty(false);
    }

    setConfirmDialog({
      show: false,
      targetTab: null,
    });
  };

  const handleMainButtonClick = () => {
    if (!isEditing) {
      setEditingTab(activeTab);
      setTabDirty(false);
      showToast(`${getTabEditLabel(activeTab)} ✏️`);
      return;
    }

    saveActiveTab();
  };

  const updateCompatibilityValue = (
    key: keyof typeof compatibility,
    value: number
  ) => {
    if (!isEditing) return;

    markDirty();

    setCompatibility(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const compatibilityTotal = Math.round(
    (
      compatibility.schedule +
      compatibility.cleanliness +
      compatibility.noise +
      compatibility.social
    ) / 4
  );

  const compatibilityItems = [
    {
      key: 'schedule' as const,
      label: 'Режим дня',
      hint: 'Наскільки важливо, щоб графік сну/навчання/роботи збігався.',
      color: '#6366f1',
    },
    {
      key: 'cleanliness' as const,
      label: 'Охайність',
      hint: 'Наскільки важливо підтримувати чистоту та порядок.',
      color: '#14b8a6',
    },
    {
      key: 'noise' as const,
      label: 'Шумність',
      hint: 'Наскільки для тебе важлива тиха атмосфера вдома.',
      color: '#f59e0b',
    },
    {
      key: 'social' as const,
      label: 'Соціальність',
      hint: 'Наскільки комфортно жити з відкритою та комунікабельною людиною.',
      color: '#ec4899',
    },
  ];

  const selectedDistrictCount = selDistricts.length;

  return (
    <div className="pref-wrapper pref-wrapper-full">
      <div className="pref-card pref-card-full" ref={cardRef}>
        <h1 className="pref-title">Your Preferences</h1>

        <div className="profile-tabs">
          <button type="button" className={`profile-tab ${activeTab === 'basic' ? 'active' : ''}`} onClick={() => handleTabClick('basic')}>
            Основна інформація
          </button>

          <button type="button" className={`profile-tab ${activeTab === 'about' ? 'active' : ''}`} onClick={() => handleTabClick('about')}>
            Про мене
          </button>

          <button type="button" className={`profile-tab ${activeTab === 'search' ? 'active' : ''}`} onClick={() => handleTabClick('search')}>
            Критерії для пошуку людей
          </button>

          <button type="button" className={`profile-tab ${activeTab === 'housing' ? 'active' : ''}`} onClick={() => handleTabClick('housing')}>
            Маю власне житло
          </button>
        </div>

        {activeTab === 'basic' && (
          <div className="basic-tab-form">
            <div className="basic-main-layout">
              <div className="profile-photo-column">
                <label className="label basic-label">Фото профілю</label>

                <p className="photo-helper-text">
                  Можна додати до {MAX_PROFILE_PHOTOS} фото профілю. Натисни на фото, щоб переглянути його.
                </p>

                <div className="profile-photo-main-wrap">
                  <button type="button" className="photo-nav-btn left" onClick={showPreviousPhoto} disabled={profilePhotos.length <= 1}>
                    ‹
                  </button>

                  <button type="button" className="profile-photo-main" onClick={() => displayedPhotoUrl && setPreviewPhotoUrl(displayedPhotoUrl)}>
                    {displayedPhotoUrl ? (
                      <img src={displayedPhotoUrl} alt="Main avatar" />
                    ) : (
                      <span>👤</span>
                    )}
                  </button>

                  <button type="button" className="photo-nav-btn right" onClick={showNextPhoto} disabled={profilePhotos.length <= 1}>
                    ›
                  </button>
                </div>

                {activePhoto && isEditing && (
                  <div className="profile-photo-actions">
                    <button
                      type="button"
                      className="profile-photo-action-btn main"
                      onClick={() => handleSetMainPhoto(activePhoto, activePhotoIndex)}
                      disabled={activePhoto.is_main || avatarUrl === activePhoto.photo_url}
                    >
                      {activePhoto.is_main || avatarUrl === activePhoto.photo_url
                        ? 'Основне фото'
                        : 'Зробити основним'}
                    </button>

                    <button type="button" className="profile-photo-action-btn danger" onClick={() => handleDeleteProfilePhoto(activePhoto)}>
                      Видалити
                    </button>
                  </div>
                )}

                <label className={`avatar-upload-btn basic-avatar-btn ${!isEditing || profilePhotos.length >= MAX_PROFILE_PHOTOS ? 'disabled-upload' : ''}`}>
                  {uploadingPhotos
                    ? 'Завантаження...'
                    : profilePhotos.length >= MAX_PROFILE_PHOTOS
                      ? `Максимум ${MAX_PROFILE_PHOTOS} фото`
                      : '+ Додати фото'}

                  <input type="file" accept="image/*" multiple onChange={handleProfilePhotosUpload} disabled={!isEditing || uploadingPhotos || profilePhotos.length >= MAX_PROFILE_PHOTOS} />
                </label>

                <p className="pet-photo-count">
                  {profilePhotos.length}/{MAX_PROFILE_PHOTOS} фото додано
                </p>

                {profilePhotos.length > 0 && (
                  <div className="profile-photos-strip">
                    {profilePhotos.map((photo, index) => (
                      <div key={photo.id} className={`profile-photo-thumb-wrap ${index === activePhotoIndex ? 'active' : ''}`}>
                        <button type="button" className="profile-photo-thumb" onClick={() => handleSetMainPhoto(photo, index)} title={isEditing ? 'Зробити основним' : 'Переглянути фото'}>
                          <img src={photo.photo_url} alt="Profile thumbnail" />

                          {(photo.is_main || avatarUrl === photo.photo_url) && (
                            <span className="profile-main-badge">★</span>
                          )}
                        </button>

                        {isEditing && (
                          <button type="button" className="profile-photo-delete" onClick={() => handleDeleteProfilePhoto(photo)} title="Видалити фото">
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="profile-grid basic-grid">
                <div className="section">
                  <label className="label basic-label">Імʼя</label>
                  <input className="search-big-input basic-input" value={firstName} disabled={!isEditing} onChange={e => { setFirstName(e.target.value); markDirty(); }} placeholder="Введіть імʼя" />
                </div>

                <div className="section">
                  <label className="label basic-label">Прізвище</label>
                  <input className="search-big-input basic-input" value={lastName} disabled={!isEditing} onChange={e => { setLastName(e.target.value); markDirty(); }} placeholder="Введіть прізвище" />
                </div>

                <div className="section">
                  <label className="label basic-label">Країна</label>
                  <select className="search-big-input basic-input" value={country} disabled={!isEditing} onChange={e => { setCountry(e.target.value); setCity(''); markDirty(); }}>
                    <option value="">Виберіть країну</option>
                    <option value="Україна">Україна</option>
                  </select>
                </div>

                <div className="section">
                  <label className="label basic-label">Місто</label>
                  <select className="search-big-input basic-input" value={city} disabled={!isEditing || !country} onChange={e => { setCity(e.target.value); markDirty(); }}>
                    <option value="">Виберіть місто</option>

                    {UKRAINE_CITIES.map(cityName => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="section">
                  <label className="label basic-label">Стать</label>
                  <select className="search-big-input basic-input" value={gender} disabled={!isEditing} onChange={e => { setGender(e.target.value); markDirty(); }}>
                    <option value="">Виберіть стать</option>
                    <option value="Жіноча">Жіноча</option>
                    <option value="Чоловіча">Чоловіча</option>
                    <option value="Не вказувати">Не вказувати</option>
                  </select>
                </div>

                <div className="section">
                  <label className="label basic-label">День народження</label>
                  <input className="search-big-input basic-input" type="date" value={birthDate} disabled={!isEditing} onChange={e => { setBirthDate(e.target.value); markDirty(); }} />
                </div>

                <div className="section">
                  <label className="label basic-label">
                    Номер телефону <span className="field-privacy-note">🔒 показується тільки після метчу</span>
                  </label>
                  <input className="search-big-input basic-input" value={phone} disabled={!isEditing} onChange={e => { setPhone(e.target.value); markDirty(); }} placeholder="+380..." />
                </div>

                <div className="section">
                  <label className="label basic-label">
                    Електронна пошта <span className="field-privacy-note">🔒 показується тільки після метчу</span>
                  </label>
                  <input className="search-big-input basic-input" value={email} disabled={!isEditing} onChange={e => { setEmail(e.target.value); markDirty(); }} placeholder="email@example.com" />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="about-profile-tab">
            <div className="about-hero-box">
              <div>
                <h3 className="about-box-title">Розкажи про себе</h3>
                <p className="about-box-subtitle">
                  Напиши коротко, хто ти, чим займаєшся, який у тебе стиль життя, що для тебе важливо у співмешканці.
                </p>
              </div>

              <textarea
                className="about-big-textarea"
                value={bio}
                disabled={!isEditing}
                onChange={e => { setBio(e.target.value); markDirty(); }}
                placeholder="Наприклад: Я студентка, люблю спокійну атмосферу, ціную чистоту, поважаю особистий простір і шукаю людину, з якою буде комфортно жити..."
              />
            </div>

            <div className="about-two-columns">
              <div className="about-mini-card qualities-card">
                <h3 className="about-box-title">Мої найкращі якості</h3>
                <p className="about-box-subtitle">
                  Додай риси, які найкраще описують тебе як співмешканця.
                </p>

                <div className="tag-input-row">
                  <input
                    className="tag-input"
                    value={newQuality}
                    disabled={!isEditing}
                    onChange={e => setNewQuality(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addQuality();
                      }
                    }}
                    placeholder="Наприклад: охайна, відповідальна..."
                  />

                  <button type="button" className="tag-add-btn good" disabled={!isEditing} onClick={addQuality}>
                    +
                  </button>
                </div>

                <div className="about-tags-list">
                  {qualities.length === 0 && (
                    <span className="empty-tags-text">Поки якості не додані</span>
                  )}

                  {qualities.map(quality => (
                    <span key={quality} className="about-tag good">
                      {quality}
                      {isEditing && (
                        <button type="button" onClick={() => removeQuality(quality)}>
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="about-mini-card redflags-card">
                <h3 className="about-box-title">Мої red flags</h3>
                <p className="about-box-subtitle">
                  Вкажи речі, які можуть бути важливими для іншої людини.
                </p>

                <div className="tag-input-row">
                  <input
                    className="tag-input"
                    value={newDealbreaker}
                    disabled={!isEditing}
                    onChange={e => setNewDealbreaker(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addDealbreaker();
                      }
                    }}
                    placeholder="Наприклад: не люблю шум, не палю..."
                  />

                  <button type="button" className="tag-add-btn bad" disabled={!isEditing} onClick={addDealbreaker}>
                    +
                  </button>
                </div>

                <div className="about-tags-list">
                  {dealbreakers.length === 0 && (
                    <span className="empty-tags-text">Поки red flags не додані</span>
                  )}

                  {dealbreakers.map(dealbreaker => (
                    <span key={dealbreaker} className="about-tag bad">
                      {dealbreaker}
                      {isEditing && (
                        <button type="button" onClick={() => removeDealbreaker(dealbreaker)}>
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="about-extra-row">
              <label className="pretty-checkbox">
                <input type="checkbox" checked={hasPet} disabled={!isEditing} onChange={e => { setHasPet(e.target.checked); markDirty(); }} />
                <span>Маю тварину</span>
              </label>
            </div>

            {hasPet && (
              <div className="pet-card">
                <div className="pet-card-header">
                  <div>
                    <h3 className="about-box-title">Моя тваринка</h3>
                    <p className="about-box-subtitle">
                      Додай інформацію про тваринку, щоб майбутній співмешканець одразу розумів, з ким житиме.
                    </p>
                  </div>
                </div>

                <div className="pet-layout">
                  <div className="pet-photo-box">
                    <div className="pet-photo-preview-wrap">
                      <button type="button" className="photo-nav-btn left" onClick={showPreviousPetPhoto} disabled={petPhotos.length <= 1}>
                        ‹
                      </button>

                      <div className="pet-photo-preview">
                        {activePetPhoto?.photo_url ? (
                          <img src={activePetPhoto.photo_url} alt="Pet" />
                        ) : (
                          <span>🐾</span>
                        )}
                      </div>

                      <button type="button" className="photo-nav-btn right" onClick={showNextPetPhoto} disabled={petPhotos.length <= 1}>
                        ›
                      </button>

                      {activePetPhoto && isEditing && (
                        <button type="button" className="pet-photo-delete" onClick={() => handleDeletePetPhoto(activePetPhoto)}>
                          ✕
                        </button>
                      )}
                    </div>

                    <label className={`pet-photo-btn ${!isEditing || petPhotos.length >= MAX_PET_PHOTOS ? 'disabled-upload' : ''}`}>
                      {uploadingPetPhoto
                        ? 'Завантаження...'
                        : petPhotos.length >= MAX_PET_PHOTOS
                          ? 'Максимум 3 фото'
                          : '+ Фото тваринки'}

                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={!isEditing || uploadingPetPhoto || petPhotos.length >= MAX_PET_PHOTOS}
                        onChange={handlePetPhotoUpload}
                      />
                    </label>

                    {petPhotos.length > 0 && (
                      <div className="pet-photo-thumbs">
                        {petPhotos.map((photo, index) => (
                          <button
                            key={photo.id}
                            type="button"
                            className={`pet-photo-thumb ${index === activePetPhotoIndex ? 'active' : ''}`}
                            onClick={() => setActivePetPhotoIndex(index)}
                          >
                            <img src={photo.photo_url} alt="Pet thumbnail" />
                          </button>
                        ))}
                      </div>
                    )}

                    <p className="pet-photo-count">
                      {petPhotos.length}/{MAX_PET_PHOTOS} фото додано
                    </p>
                  </div>

                  <div className="pet-fields">
                    <div className="section">
                      <label className="label basic-label">Тип тварини</label>
                      <select className="search-big-input basic-input" value={petType} disabled={!isEditing} onChange={e => { setPetType(e.target.value); markDirty(); }}>
                        <option value="">Виберіть тип</option>
                        <option value="Котик">Котик</option>
                        <option value="Собачка">Собачка</option>
                        <option value="Папуга">Папуга</option>
                        <option value="Гризун">Гризун</option>
                        <option value="Інше">Інше</option>
                      </select>
                    </div>

                    <div className="section">
                      <label className="label basic-label">Імʼя тваринки</label>
                      <input className="search-big-input basic-input" value={petName} disabled={!isEditing} onChange={e => { setPetName(e.target.value); markDirty(); }} placeholder="Наприклад: Мурчик" />
                    </div>

                    <div className="section pet-description-section">
                      <label className="label basic-label">Опис / особливості</label>
                      <textarea className="about-big-textarea" value={petDescription} disabled={!isEditing} onChange={e => { setPetDescription(e.target.value); markDirty(); }} placeholder="Наприклад: спокійний котик, не шумить, привчений до лотка, любить людей..." />
                    </div>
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
                <div className="section">
                  <label className="label basic-label">Бажані райони</label>
                  <p className="search-helper-text">
                    Обери райони Львова. Вибрані райони автоматично підсвічуються на карті.
                  </p>

                  <div className="chipGroup">
                    {DISTRICTS.map(district => (
                      <button
                        key={district}
                        type="button"
                        disabled={!isEditing}
                        className={`chip ${selDistricts.includes(district) ? 'chipBlue' : 'chipAdd'}`}
                        onClick={() => toggleDistrict(district)}
                      >
                        {district}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="section">
                  <label className="label basic-label">Бюджет</label>

                  <div className="budgetBox">
                    <div className="flexRow">
                      <span>Monthly Budget</span>
                      <span className="blueText">
                        {budgetMin.toLocaleString()} – {budgetMax.toLocaleString()} грн
                      </span>
                    </div>

                    <div className="dual-slider-wrap">
                      <div className="dual-slider-track">
                        <div
                          className="dual-slider-fill"
                          style={{
                            left: `${toPercent(budgetMin)}%`,
                            right: `${100 - toPercent(budgetMax)}%`,
                          }}
                        />
                      </div>

                      <input
                        type="range"
                        className="dual-range dual-range--min"
                        min={BUDGET_MIN_LIMIT}
                        max={BUDGET_MAX_LIMIT}
                        step="500"
                        value={budgetMin}
                        disabled={!isEditing}
                        onChange={e => {
                          setBudgetMin(Math.min(Number(e.target.value), budgetMax - 500));
                          markDirty();
                        }}
                      />

                      <input
                        type="range"
                        className="dual-range dual-range--max"
                        min={BUDGET_MIN_LIMIT}
                        max={BUDGET_MAX_LIMIT}
                        step="500"
                        value={budgetMax}
                        disabled={!isEditing}
                        onChange={e => {
                          setBudgetMax(Math.max(Number(e.target.value), budgetMin + 500));
                          markDirty();
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="lviv-map-card real-map-card">
                <div className="lviv-map-header">
                  <div>
                    <h3>Карта районів Львова</h3>
                    <p>Обрано районів: {selectedDistrictCount}</p>
                  </div>

                  <span className="map-live-badge">Live map</span>
                </div>

                <div className="real-map-wrapper">
                  <MapPanel mode="looking" selectedDistricts={selDistricts} />
                </div>
              </div>
            </div>

            <div className="people-criteria-card">
              <div className="criteria-card-header">
                <h3>Кого я шукаю</h3>
                <p>Ці критерії допоможуть краще підбирати потенційних співмешканців.</p>
              </div>

              <div className="criteria-grid">
                <div className="section">
                  <label className="label basic-label">Бажана стать</label>
                  <select className="search-big-input basic-input" value={preferredGender} disabled={!isEditing} onChange={e => { setPreferredGender(e.target.value); markDirty(); }}>
                    <option value="any">Неважливо</option>
                    <option value="female">Жінка</option>
                    <option value="male">Чоловік</option>
                  </select>
                </div>

                <div className="section">
                  <label className="label basic-label">Вік від</label>
                  <input type="number" className="search-big-input basic-input" value={preferredAgeMin} disabled={!isEditing} min={16} max={80} onChange={e => { setPreferredAgeMin(Math.min(Number(e.target.value), preferredAgeMax - 1)); markDirty(); }} />
                </div>

                <div className="section">
                  <label className="label basic-label">Вік до</label>
                  <input type="number" className="search-big-input basic-input" value={preferredAgeMax} disabled={!isEditing} min={17} max={90} onChange={e => { setPreferredAgeMax(Math.max(Number(e.target.value), preferredAgeMin + 1)); markDirty(); }} />
                </div>

                <div className="section">
                  <label className="label basic-label">Стиль життя</label>
                  <select className="search-big-input basic-input" value={preferredLifestyle} disabled={!isEditing} onChange={e => { setPreferredLifestyle(e.target.value); markDirty(); }}>
                    <option value="calm">Спокійний</option>
                    <option value="active">Активний</option>
                    <option value="student">Студентський</option>
                    <option value="working">Працює / офіс</option>
                    <option value="remote">Працює з дому</option>
                  </select>
                </div>
              </div>

              <div className="criteria-switches">
                <label className="criteria-switch">
                  <input type="checkbox" checked={allowPets} disabled={!isEditing} onChange={e => { setAllowPets(e.target.checked); markDirty(); }} />
                  <span>Можна з тваринами</span>
                </label>

                <label className="criteria-switch">
                  <input type="checkbox" checked={allowSmoking} disabled={!isEditing} onChange={e => { setAllowSmoking(e.target.checked); markDirty(); }} />
                  <span>Куріння допустиме</span>
                </label>

                <label className="criteria-switch">
                  <input type="checkbox" checked={allowParties} disabled={!isEditing} onChange={e => { setAllowParties(e.target.checked); markDirty(); }} />
                  <span>Вечірки іноді ок</span>
                </label>

                <label className="criteria-switch">
                  <input type="checkbox" checked={allowWorkFromHome} disabled={!isEditing} onChange={e => { setAllowWorkFromHome(e.target.checked); markDirty(); }} />
                  <span>Ок, якщо людина працює з дому</span>
                </label>
              </div>
            </div>

            <div className="people-criteria-card">
              <div className="criteria-card-header">
                <h3>Налаштування сумісності</h3>
                <p>Ці значення зберігаються в базі даних і потім використовуються для підбору співмешканців.</p>
              </div>

              <div className="compat-list">
                {compatibilityItems.map(item => (
                  <div key={item.key} className="compat-item">
                    <div className="compat-item-header">
                      <div>
                        <span className="compat-item-label">{item.label}</span>
                        <p className="pref-total-hint">{item.hint}</p>
                      </div>

                      <span className="compat-item-badge">
                        {compatibility[item.key]}%
                      </span>
                    </div>

                    <div className="pretty-range-wrap">
                      <div className="compat-track">
                        <div
                          className="compat-track-fill"
                          style={{
                            width: `${compatibility[item.key]}%`,
                            background: item.color,
                          }}
                        />
                      </div>

                      <input
                        type="range"
                        className="compat-range"
                        min={0}
                        max={100}
                        step={5}
                        value={compatibility[item.key]}
                        disabled={!isEditing}
                        style={{ '--thumb-color': item.color } as React.CSSProperties}
                        onChange={e => updateCompatibilityValue(item.key, Number(e.target.value))}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pref-total">
                <div className="pref-total-label">Загальна гнучкість сумісності</div>

                <div className="pref-total-bar-wrap">
                  <div className="pref-total-bar">
                    <div
                      className="pref-total-fill"
                      style={{ width: `${compatibilityTotal}%` }}
                    />
                  </div>

                  <span className="pref-total-val">{compatibilityTotal}%</span>
                </div>

                <p className="pref-total-hint">
                  Після збереження ці параметри записуються в таблицю compatibility_settings.
                </p>
              </div>
            </div>

            <div className="blocked-traits-card">
              <div className="criteria-card-header">
                <h3>Кого не хочу бачити</h3>
                <p>Познач риси або звички, які для тебе є небажаними.</p>
              </div>

              <div className="blocked-traits-grid">
                {BLOCKED_TRAITS.map(trait => (
                  <button key={trait} type="button" disabled={!isEditing} className={`blocked-trait ${blockedTraits.includes(trait) ? 'active' : ''}`} onClick={() => toggleBlockedTrait(trait)}>
                    {blockedTraits.includes(trait) ? '✓ ' : '+ '}
                    {trait}
                  </button>
                ))}
              </div>
            </div>

            <div className="difficulty-card">
              <div className="difficulty-header">
                <div>
                  <h3>Оцінка складності пошуку</h3>
                  <p>{searchDifficulty.text}</p>
                </div>

                <span className="difficulty-status">{searchDifficulty.label}</span>
              </div>

              <div className="difficulty-bars">
                <div className="difficulty-row">
                  <div className="difficulty-row-top">
                    <span>Легкість пошуку</span>
                    <strong>{searchDifficulty.searchEase}%</strong>
                  </div>
                  <div className="difficulty-track">
                    <div style={{ width: `${searchDifficulty.searchEase}%` }} />
                  </div>
                </div>

                <div className="difficulty-row">
                  <div className="difficulty-row-top">
                    <span>Гнучкість критеріїв</span>
                    <strong>{searchDifficulty.criteriaFlexibility}%</strong>
                  </div>
                  <div className="difficulty-track">
                    <div style={{ width: `${searchDifficulty.criteriaFlexibility}%` }} />
                  </div>
                </div>

                <div className="difficulty-row">
                  <div className="difficulty-row-top">
                    <span>Сумісність з ринком</span>
                    <strong>{searchDifficulty.marketMatch}%</strong>
                  </div>
                  <div className="difficulty-track">
                    <div style={{ width: `${searchDifficulty.marketMatch}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'housing' && (
          <div className="tab-content-wide">
            <HousingForm
              housingStatus={housingStatus}
              onHousingStatusChange={(status) => {
                setHousingStatus(status);
                if (isEditing) setTabDirty(true);
              }}
            />
          </div>
        )}

        <button type="button" onClick={handleMainButtonClick} disabled={saving} className="saveBtn saveBtn-wide">
          {saving
            ? 'Збереження...'
            : isEditing
              ? getTabSaveLabel(activeTab)
              : getTabEditLabel(activeTab)}
        </button>

        {msg && <p className="housing-message ok profile-msg">{msg}</p>}
      </div>

      {previewPhotoUrl && (
        <div className="photo-modal" onClick={() => setPreviewPhotoUrl(null)}>
          <button type="button" className="photo-modal-close" onClick={() => setPreviewPhotoUrl(null)}>
            ✕
          </button>

          <img src={previewPhotoUrl} alt="Profile preview" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {toast && (
        <>
          <style>
            {`
              .profile-top-toast {
                position: fixed;
                top: 24px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 99999;
                min-width: 320px;
                max-width: 460px;
                padding: 14px 18px;
                display: flex;
                align-items: center;
                gap: 12px;
                background: rgba(15, 23, 42, 0.94);
                border: 1px solid rgba(34, 197, 94, 0.42);
                border-radius: 18px;
                box-shadow:
                  0 20px 50px rgba(0, 0, 0, 0.38),
                  0 0 36px rgba(34, 197, 94, 0.18);
                backdrop-filter: blur(18px);
                -webkit-backdrop-filter: blur(18px);
                animation: profileToastSlideDown 0.35s ease forwards;
              }

              .profile-top-toast-icon {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                flex-shrink: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                background: linear-gradient(135deg, #22c55e, #14b8a6);
                color: #ffffff;
                font-size: 1rem;
                font-weight: 950;
                box-shadow: 0 0 22px rgba(34, 197, 94, 0.45);
              }

              .profile-top-toast-content {
                display: flex;
                flex-direction: column;
                gap: 2px;
              }

              .profile-top-toast-title {
                color: #ffffff;
                font-size: 0.9rem;
                font-weight: 900;
                line-height: 1.2;
              }

              .profile-top-toast-text {
                margin: 0;
                color: #cbd5e1;
                font-size: 0.78rem;
                font-weight: 600;
                line-height: 1.35;
              }

              @keyframes profileToastSlideDown {
                from {
                  opacity: 0;
                  transform: translate(-50%, -20px) scale(0.96);
                }

                to {
                  opacity: 1;
                  transform: translate(-50%, 0) scale(1);
                }
              }

              body.light .profile-top-toast {
                background: rgba(255, 255, 255, 0.96);
                border-color: rgba(20, 184, 166, 0.38);
                box-shadow:
                  0 18px 45px rgba(15, 23, 42, 0.12),
                  0 0 34px rgba(20, 184, 166, 0.16);
              }

              body.light .profile-top-toast-title {
                color: #0f172a;
              }

              body.light .profile-top-toast-text {
                color: #475569;
              }
            `}
          </style>

          <div className="profile-top-toast" role="status" aria-live="polite">
            <div className="profile-top-toast-icon">✓</div>

            <div className="profile-top-toast-content">
              <strong className="profile-top-toast-title">Готово!</strong>
              <p className="profile-top-toast-text">{toast}</p>
            </div>
          </div>
        </>
      )}

      {confirmDialog.show && (
        <div className="confirm-dialog-overlay" onClick={discardTabSwitch}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-dialog-icon">💾</div>

            <h3 className="confirm-dialog-title">Зберегти зміни?</h3>

            <p className="confirm-dialog-text">
              У тебе є незбережені зміни на цій вкладці. Що зробити перед переходом?
            </p>

            <div className="confirm-dialog-actions">
              <button type="button" className="confirm-btn confirm-btn-save" onClick={confirmTabSwitch} disabled={saving}>
                {saving ? 'Збереження...' : 'Так, зберегти'}
              </button>

              <button type="button" className="confirm-btn confirm-btn-discard" onClick={discardTabSwitch}>
                Ні, скасувати зміни
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Preferences;