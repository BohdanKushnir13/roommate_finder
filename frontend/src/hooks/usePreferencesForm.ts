
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { profileService, ProfilePhoto, PetPhoto } from '../backend/profileService';
import { housingService, HousingStatus } from '../backend/housingService';

export type ProfileTab = 'basic' | 'about' | 'search' | 'housing';

export const usePreferencesForm = (onSaveCallback: () => void) => {
  const { t } = useTranslation();
  
  // UI State
  const [activeTab, setActiveTab] = useState<ProfileTab>('basic');
  const [editingTab, setEditingTab] = useState<ProfileTab | null>(null);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [tabDirty, setTabDirty] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    targetTab: ProfileTab | null;
  }>({ show: false, targetTab: null });

  // Basic Info State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [profilePhotos, setProfilePhotos] = useState<ProfilePhoto[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  // About State
  const [bio, setBio] = useState('');
  const [qualities, setQualities] = useState<string[]>([]);
  const [dealbreakers, setDealbreakers] = useState<string[]>([]);
  const [hasPet, setHasPet] = useState(false);
  const [petType, setPetType] = useState('');
  const [petName, setPetName] = useState('');
  const [petDescription, setPetDescription] = useState('');
  const [petPhotos, setPetPhotos] = useState<PetPhoto[]>([]);
  const [activePetPhotoIndex, setActivePetPhotoIndex] = useState(0);
  const [uploadingPetPhoto, setUploadingPetPhoto] = useState(false);

  // Search State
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
  const [blockedTraits, setBlockedTraits] = useState<string[]>([]);
  const [compatibility, setCompatibility] = useState({
    schedule: 50,
    cleanliness: 50,
    noise: 50,
    social: 50,
  });

  // Housing State
  const [housingStatus, setHousingStatus] = useState<HousingStatus>('looking');

  const isEditing = editingTab === activeTab;
  const markDirty = useCallback(() => { if (isEditing) setTabDirty(true); }, [isEditing]);

  const showToast = useCallback((text: string) => {
    setToast(text);
    setTimeout(() => setToast(''), 2500);
  }, []);

  const loadExistingData = useCallback(async () => {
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
      setSelDistricts(profile.profile_districts?.map((d: any) => d.district) ?? []);
      setDealbreakers(profile.profile_dealbreakers?.map((item: any) => item.dealbreaker) ?? []);
      setQualities(profile.profile_qualities?.map((item: any) => item.quality) ?? []);
      setBlockedTraits(profile.profile_blocked_traits?.map((item: any) => item.trait) ?? []);
      
      const compat = Array.isArray(profile.compatibility_settings) ? profile.compatibility_settings[0] : profile.compatibility_settings;
      setCompatibility({
        schedule: compat?.schedule ?? 50,
        cleanliness: compat?.cleanliness ?? 50,
        noise: compat?.noise ?? 50,
        social: compat?.social ?? 50
      });

      const photos = await profileService.getMyProfilePhotos();
      setProfilePhotos(photos);
      const mainIdx = photos.findIndex(p => p.photo_url === profile.avatar_url || p.is_main);
      setActivePhotoIndex(mainIdx >= 0 ? mainIdx : 0);

      const lp = await profileService.getMyPetPhotos();
      setPetPhotos(lp);
      setActivePetPhotoIndex(0);
    } catch (err) {
      console.error('Failed to load profile data:', err);
    }
  }, [t]);

  const saveActiveTab = async () => {
    setSaving(true);
    setMsg('');
    try {
      if (activeTab === 'basic') {
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        await profileService.updateProfile({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          name: fullName,
          country, city, gender, phone,
          birth_date: birthDate,
          avatar_url: avatarUrl
        });
      } else if (activeTab === 'about') {
        await profileService.updateProfile({
          bio,
          has_pet: hasPet,
          pet_type: hasPet ? petType : null,
          pet_name: hasPet ? petName : null,
          pet_description: hasPet ? petDescription : null
        });
        await profileService.updateQualities(qualities);
        await profileService.updateDealbreakers(dealbreakers);
      } else if (activeTab === 'search') {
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
          allow_work_from_home: allowWorkFromHome
        });
        await profileService.updateDistricts(selDistricts);
        await profileService.updateBlockedTraits(blockedTraits);
        await profileService.updateCompatibility(compatibility);
      } else if (activeTab === 'housing') {
        await housingService.updateHousingStatus(housingStatus);
      }

      setEditingTab(null);
      setTabDirty(false);
      showToast(t('preferences.toast.saved'));
      await loadExistingData();
      onSaveCallback();
    } catch (err: any) {
      setMsg(err.message || t('preferences.toast.errSave'));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadExistingData();
  }, [loadExistingData]);

  return {
    // UI State & Actions
    activeTab, setActiveTab,
    editingTab, setEditingTab, isEditing,
    toast, showToast,
    saving, msg, setMsg,
    tabDirty, setTabDirty, markDirty,
    confirmDialog, setConfirmDialog,
    saveActiveTab, loadExistingData,

    // Basic Info
    firstName, setFirstName,
    lastName, setLastName,
    country, setCountry,
    city, setCity,
    gender, setGender,
    email, setEmail,
    phone, setPhone,
    birthDate, setBirthDate,
    avatarUrl, setAvatarUrl,
    profilePhotos, setProfilePhotos,
    activePhotoIndex, setActivePhotoIndex,
    uploadingPhotos, setUploadingPhotos,

    // About
    bio, setBio,
    qualities, setQualities,
    dealbreakers, setDealbreakers,
    hasPet, setHasPet,
    petType, setPetType,
    petName, setPetName,
    petDescription, setPetDescription,
    petPhotos, setPetPhotos,
    activePetPhotoIndex, setActivePetPhotoIndex,
    uploadingPetPhoto, setUploadingPetPhoto,

    // Search
    selDistricts, setSelDistricts,
    budgetMin, setBudgetMin,
    budgetMax, setBudgetMax,
    preferredGender, setPreferredGender,
    preferredAgeMin, setPreferredAgeMin,
    preferredAgeMax, setPreferredAgeMax,
    preferredLifestyle, setPreferredLifestyle,
    allowPets, setAllowPets,
    allowSmoking, setAllowSmoking,
    allowParties, setAllowParties,
    allowWorkFromHome, setAllowWorkFromHome,
    blockedTraits, setBlockedTraits,
    compatibility, setCompatibility,

    // Housing
    housingStatus, setHousingStatus,
  };
};
