/* Preferences.tsx */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import './Preferences.css';
import HousingForm from '../components/HousingForm';
import MapPanel from '../components/MapPanel';
import { profileService, ProfilePhoto, PetPhoto } from '../backend/profileService';
import { housingService, HousingStatus } from '../backend/housingService';

interface PreferencesProps {
  onSave: () => void;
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

const COMPAT_COLORS = [
  { color: '#6366f1', shadow: 'rgba(99,102,241,0.35)' },
  { color: '#14b8a6', shadow: 'rgba(20,184,166,0.35)' },
  { color: '#f59e0b', shadow: 'rgba(245,158,11,0.35)' },
  { color: '#ec4899', shadow: 'rgba(236,72,153,0.35)' },
];

const BUDGET_MIN_LIMIT = 2000;
const BUDGET_MAX_LIMIT = 30000;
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

const Preferences: React.FC<PreferencesProps> = () => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('basic');
  const [editingTab, setEditingTab] = useState<ProfileTab | null>(null);
  const isEditing = editingTab === activeTab;
  const [toast, setToast] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; targetTab: ProfileTab | null }>({ show: false, targetTab: null });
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
  const [blockedTraits, setBlockedTraits] = useState<string[]>([]);

  const [schedule, setSchedule] = useState(75);
  const [cleanliness, setCleanliness] = useState(80);
  const [noise, setNoise] = useState(60);
  const [social, setSocial] = useState(50);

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
    let ease = 100;

    if (selDistricts.length === 0) ease -= 22;
    if (selDistricts.length === 1) ease -= 16;
    if (budgetMax - budgetMin < 3000) ease -= 18;
    if (budgetMax - budgetMin < 6000) ease -= 8;
    if (preferredGender !== 'any') ease -= 8;
    if (preferredAgeMax - preferredAgeMin < 5) ease -= 12;
    if (!allowPets) ease -= 6;
    if (!allowSmoking) ease -= 5;
    if (!allowParties) ease -= 6;
    if (!allowWorkFromHome) ease -= 4;

    ease -= blockedTraits.length * 5;

    const searchEase = Math.max(5, Math.min(100, Math.round(ease)));

    const criteriaFlexibility = Math.max(
      5,
      Math.min(
        100,
        Math.round(
          100 -
            (blockedTraits.length * 7 +
              (preferredGender !== 'any' ? 10 : 0) +
              (preferredAgeMax - preferredAgeMin < 5 ? 15 : 0) +
              (selDistricts.length <= 1 ? 18 : 0))
        )
      )
    );

    const marketMatch = Math.max(
      5,
      Math.min(
        100,
        Math.round(searchEase * 0.65 + criteriaFlexibility * 0.35)
      )
    );

    let label = 'Легко знайти';
    let text = 'Критерії достатньо гнучкі, шанси знайти людину хороші.';

    if (searchEase < 35) {
      label = 'Дуже складно';
      text = 'Критерії дуже вузькі. Варто додати райони або розширити бюджет.';
    } else if (searchEase < 60) {
      label = 'Може бути складно';
      text = 'Пошук можливий, але краще трохи пом’якшити частину обмежень.';
    } else if (searchEase < 80) {
      label = 'Середня складність';
      text = 'Критерії нормальні, але пошук може зайняти трохи часу.';
    }

    return {
      searchEase,
      criteriaFlexibility,
      marketMatch,
      label,
      text,
    };
  }, [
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

      const photos = await profileService.getMyProfilePhotos();
      setProfilePhotos(photos);

      const mainPhotoIndex = photos.findIndex(
        photo => photo.photo_url === profile.avatar_url || photo.is_main
      );

      setActivePhotoIndex(mainPhotoIndex >= 0 ? mainPhotoIndex : 0);

      const loadedPetPhotos = await profileService.getMyPetPhotos();
      setPetPhotos(loadedPetPhotos);
      setActivePetPhotoIndex(0);

      const compat = profile.compatibility_settings?.[0];

      if (compat) {
        setSchedule(compat.schedule ?? 75);
        setCleanliness(compat.cleanliness ?? 80);
        setNoise(compat.noise ?? 60);
        setSocial(compat.social ?? 50);
      }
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
    markDirty();
    const value = newQuality.trim();
    if (!value || qualities.includes(value)) return;

    setQualities(prev => [...prev, value]);
    setNewQuality('');
  };

  const removeQuality = (quality: string) => {
    if (!isEditing) return;

    setQualities(prev => prev.filter(item => item !== quality));
  };

  const addDealbreaker = () => {
    if (!isEditing) return;
    markDirty();
    const value = newDealbreaker.trim();
    if (!value || dealbreakers.includes(value)) return;

    setDealbreakers(prev => [...prev, value]);
    setNewDealbreaker('');
  };

  const removeDealbreaker = (dealbreaker: string) => {
    if (!isEditing) return;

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
    if (!isEditing) return;

    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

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

        setAvatarUrl(uploaded[0].photo_url);
      }

      showToast('Фото додано ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося додати фото');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handlePetPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isEditing) return;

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
      showToast('Фото тваринки додано ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося додати фото тваринки');
    } finally {
      setUploadingPetPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeletePetPhoto = async (photo: PetPhoto) => {
    if (!isEditing) {
      showToast('Спочатку натисни “Редагувати профіль” ✏️');
      return;
    }

    const confirmDelete = window.confirm('Видалити це фото тваринки?');
    if (!confirmDelete) return;

    try {
      await profileService.deletePetPhoto(photo.id, photo.storage_path);

      const updatedPhotos = petPhotos.filter(item => item.id !== photo.id);

      setPetPhotos(updatedPhotos);
      setActivePetPhotoIndex(0);

      showToast('Фото тваринки видалено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося видалити фото тваринки');
    }
  };

  const handleDeleteProfilePhoto = async (photo: ProfilePhoto) => {
    if (!isEditing) {
      showToast('Спочатку натисни “Редагувати профіль” ✏️');
      return;
    }

    const confirmDelete = window.confirm('Видалити це фото з профілю?');
    if (!confirmDelete) return;

    try {
      await profileService.deleteProfilePhoto(photo.id, photo.storage_path);

      const updatedPhotos = profilePhotos.filter(item => item.id !== photo.id);
      setProfilePhotos(updatedPhotos);

      if (avatarUrl === photo.photo_url) {
        const nextMainPhoto = updatedPhotos[0];

        if (nextMainPhoto) {
          await profileService.setMainProfilePhoto(
            nextMainPhoto.id,
            nextMainPhoto.photo_url
          );

          setAvatarUrl(nextMainPhoto.photo_url);
          setActivePhotoIndex(0);
        } else {
          await profileService.updateProfile({ avatar_url: null });
          setAvatarUrl('');
          setActivePhotoIndex(0);
        }
      }

      showToast('Фото видалено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося видалити фото');
    }
  };

  const handleSetMainPhoto = async (photo: ProfilePhoto, index: number) => {
    setActivePhotoIndex(index);

    if (!isEditing) return;

    try {
      await profileService.setMainProfilePhoto(photo.id, photo.photo_url);

      setAvatarUrl(photo.photo_url);

      setProfilePhotos(prev =>
        prev.map(item => ({
          ...item,
          is_main: item.id === photo.id,
        }))
      );

      showToast('Головне фото оновлено ✅');
    } catch (err: any) {
      setMsg(err.message || 'Не вдалося зробити фото головним');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');

    try {
      if (!firstName.trim()) throw new Error("Введи ім'я");
      if (!lastName.trim()) throw new Error('Введи прізвище');
      if (!country) throw new Error('Оберіть країну');
      if (!city) throw new Error('Оберіть місто');
      if (!gender) throw new Error('Оберіть стать');
      if (!birthDate) throw new Error('Введи дату народження');
      if (age < 16) throw new Error('Мінімум 16 років');
      if (!email.trim()) throw new Error('Введи пошту');

      if (hasPet && !petType) {
        throw new Error('Оберіть тип тваринки');
      }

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
        bio,
        avatar_url: avatarUrl,
        has_pet: hasPet,
        pet_type: hasPet ? petType : null,
        pet_name: hasPet ? petName : null,
        pet_description: hasPet ? petDescription : null,
        pet_photo_url: null,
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
        housing_status: housingStatus,
      });

      await housingService.updateHousingStatus(housingStatus);
      await profileService.updateDistricts(selDistricts);
      await profileService.updateQualities(qualities);
      await profileService.updateDealbreakers(dealbreakers);
      await profileService.updateBlockedTraits(blockedTraits);

      await profileService.updateCompatibility({
        schedule,
        cleanliness,
        noise,
        social,
      });

      setEditingTab(null);
      setTabDirty(false);
      setMsg('');
      showToast('Профіль успішно оновлено ✅');

      await loadExistingData();
    } catch (err: any) {
      setMsg(err.message || 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const handleTabClick = (tab: ProfileTab) => {
    if (editingTab !== null && tabDirty && tab !== activeTab) {
      setConfirmDialog({ show: true, targetTab: tab });
      return;
    }
    setActiveTab(tab);
    // Don't reset editingTab - each tab manages its own editing state
    // Only reset dirty flag
    setTabDirty(false);
  };

  const confirmTabSwitch = async () => {
    await handleSave();
    if (confirmDialog.targetTab) {
      setActiveTab(confirmDialog.targetTab);
      setTabDirty(false);
    }
    setConfirmDialog({ show: false, targetTab: null });
  };

  const discardTabSwitch = () => {
    if (confirmDialog.targetTab) {
      setActiveTab(confirmDialog.targetTab);
      setEditingTab(null); // cancel editing on current tab
      setTabDirty(false);
    }
    setConfirmDialog({ show: false, targetTab: null });
  };

  const handleMainButtonClick = () => {
    if (!isEditing) {
      setEditingTab(activeTab);
      showToast('Тепер можна редагувати профіль ✏️');
      return;
    }

    handleSave();
  };

  const compatItems = [
    { label: 'Schedule', value: schedule, setter: setSchedule },
    { label: 'Cleanliness', value: cleanliness, setter: setCleanliness },
    { label: 'Noise', value: noise, setter: setNoise },
    { label: 'Social', value: social, setter: setSocial },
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
                  Можна додати кілька фото профілю. Натисни на фото, щоб переглянути його.
                </p>

                <div className="profile-photo-main-wrap">
                  <button type="button" className="photo-nav-btn left" onClick={showPreviousPhoto} disabled={profilePhotos.length <= 1}>‹</button>

                  <button type="button" className="profile-photo-main" onClick={() => displayedPhotoUrl && setPreviewPhotoUrl(displayedPhotoUrl)}>
                    {displayedPhotoUrl ? <img src={displayedPhotoUrl} alt="Main avatar" /> : <span>👤</span>}
                  </button>

                  <button type="button" className="photo-nav-btn right" onClick={showNextPhoto} disabled={profilePhotos.length <= 1}>›</button>
                </div>

                <label className={`avatar-upload-btn basic-avatar-btn ${!isEditing ? 'disabled-upload' : ''}`}>
                  {uploadingPhotos ? 'Завантаження...' : '+ Додати фото'}
                  <input type="file" accept="image/*" multiple onChange={handleProfilePhotosUpload} disabled={!isEditing || uploadingPhotos} />
                </label>

                {profilePhotos.length > 0 && (
                  <div className="profile-photos-strip">
                    {profilePhotos.map((photo, index) => (
                      <div key={photo.id} className={`profile-photo-thumb-wrap ${index === activePhotoIndex ? 'active' : ''}`}>
                        <button type="button" className="profile-photo-thumb" onClick={() => handleSetMainPhoto(photo, index)}>
                          <img src={photo.photo_url} alt="Profile thumbnail" />
                        </button>

                        {isEditing && (
                          <button type="button" className="profile-photo-delete" onClick={() => handleDeleteProfilePhoto(photo)}>✕</button>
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
                      <option key={cityName} value={cityName}>{cityName}</option>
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
                  <label className="label basic-label">Номер телефону <span className="field-optional-note">необов'язково</span></label>
                  <input className="search-big-input basic-input" value={phone} disabled={!isEditing} onChange={e => { setPhone(e.target.value); markDirty(); }} placeholder="+380..." />
                </div>

                <div className="section">
                  <label className="label basic-label">Електронна пошта <span className="field-privacy-note">🔒 не показується іншим</span></label>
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

              <textarea className="about-big-textarea" value={bio} disabled={!isEditing} onChange={e => { setBio(e.target.value); markDirty(); }} placeholder="Наприклад: Я студентка, люблю спокійну атмосферу, ціную чистоту, поважаю особистий простір і шукаю людину, з якою буде комфортно жити..." />
            </div>

            <div className="about-two-columns">
              <div className="about-mini-card qualities-card">
                <h3 className="about-box-title">Мої найкращі якості</h3>
                <p className="about-box-subtitle">Додай риси, які найкраще описують тебе як співмешканця.</p>

                <div className="tag-input-row">
                  <input className="tag-input" value={newQuality} disabled={!isEditing} onChange={e => { setNewQuality(e.target.value); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addQuality(); } }} placeholder="Наприклад: охайна, відповідальна..." />
                  <button type="button" className="tag-add-btn good" disabled={!isEditing} onClick={addQuality}>+</button>
                </div>

                <div className="about-tags-list">
                  {qualities.length === 0 && <span className="empty-tags-text">Поки якості не додані</span>}

                  {qualities.map(quality => (
                    <span key={quality} className="about-tag good">
                      {quality}
                      {isEditing && <button type="button" onClick={() => removeQuality(quality)}>✕</button>}
                    </span>
                  ))}
                </div>
              </div>

              <div className="about-mini-card redflags-card">
                <h3 className="about-box-title">Мої red flags</h3>
                <p className="about-box-subtitle">Вкажи речі, які можуть бути важливими для іншої людини.</p>

                <div className="tag-input-row">
                  <input className="tag-input" value={newDealbreaker} disabled={!isEditing} onChange={e => { setNewDealbreaker(e.target.value); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addDealbreaker(); } }} placeholder="Наприклад: не люблю шум, не палю..." />
                  <button type="button" className="tag-add-btn bad" disabled={!isEditing} onClick={addDealbreaker}>+</button>
                </div>

                <div className="about-tags-list">
                  {dealbreakers.length === 0 && <span className="empty-tags-text">Поки red flags не додані</span>}

                  {dealbreakers.map(dealbreaker => (
                    <span key={dealbreaker} className="about-tag bad">
                      {dealbreaker}
                      {isEditing && <button type="button" onClick={() => removeDealbreaker(dealbreaker)}>✕</button>}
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
                    <p className="about-box-subtitle">Додай інформацію про тваринку, щоб майбутній співмешканець одразу розумів, з ким житиме.</p>
                  </div>
                </div>

                <div className="pet-layout">
                  <div className="pet-photo-box">
                    <div className="pet-photo-preview-wrap">
                      <button type="button" className="photo-nav-btn left" onClick={showPreviousPetPhoto} disabled={petPhotos.length <= 1}>‹</button>

                      <div className="pet-photo-preview">
                        {activePetPhoto?.photo_url ? <img src={activePetPhoto.photo_url} alt="Pet" /> : <span>🐾</span>}
                      </div>

                      <button type="button" className="photo-nav-btn right" onClick={showNextPetPhoto} disabled={petPhotos.length <= 1}>›</button>

                      {activePetPhoto && isEditing && (
                        <button type="button" className="pet-photo-delete" onClick={() => handleDeletePetPhoto(activePetPhoto)}>✕</button>
                      )}
                    </div>

                    <label className={`pet-photo-btn ${!isEditing || petPhotos.length >= MAX_PET_PHOTOS ? 'disabled-upload' : ''}`}>
                      {uploadingPetPhoto ? 'Завантаження...' : petPhotos.length >= MAX_PET_PHOTOS ? 'Максимум 3 фото' : '+ Фото тваринки'}

                      <input type="file" accept="image/*" multiple disabled={!isEditing || uploadingPetPhoto || petPhotos.length >= MAX_PET_PHOTOS} onChange={handlePetPhotoUpload} />
                    </label>

                    {petPhotos.length > 0 && (
                      <div className="pet-photo-thumbs">
                        {petPhotos.map((photo, index) => (
                          <button key={photo.id} type="button" className={`pet-photo-thumb ${index === activePetPhotoIndex ? 'active' : ''}`} onClick={() => setActivePetPhotoIndex(index)}>
                            <img src={photo.photo_url} alt="Pet thumbnail" />
                          </button>
                        ))}
                      </div>
                    )}

                    <p className="pet-photo-count">{petPhotos.length}/{MAX_PET_PHOTOS} фото додано</p>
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
                        onChange={e => { setBudgetMin(Math.min(Number(e.target.value), budgetMax - 500)); markDirty(); }}
                      />

                      <input
                        type="range"
                        className="dual-range dual-range--max"
                        min={BUDGET_MIN_LIMIT}
                        max={BUDGET_MAX_LIMIT}
                        step="500"
                        value={budgetMax}
                        disabled={!isEditing}
                        onChange={e => { setBudgetMax(Math.max(Number(e.target.value), budgetMin + 500)); markDirty(); }}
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
                  <input
                    type="number"
                    className="search-big-input basic-input"
                    value={preferredAgeMin}
                    disabled={!isEditing}
                    min={16}
                    max={80}
                    onChange={e => { setPreferredAgeMin(Math.min(Number(e.target.value), preferredAgeMax - 1)); markDirty(); }}
                  />
                </div>

                <div className="section">
                  <label className="label basic-label">Вік до</label>
                  <input
                    type="number"
                    className="search-big-input basic-input"
                    value={preferredAgeMax}
                    disabled={!isEditing}
                    min={17}
                    max={90}
                    onChange={e => { setPreferredAgeMax(Math.max(Number(e.target.value), preferredAgeMin + 1)); markDirty(); }}
                  />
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

            <div className="blocked-traits-card">
              <div className="criteria-card-header">
                <h3>Кого не хочу бачити</h3>
                <p>Познач риси або звички, які для тебе є небажаними.</p>
              </div>

              <div className="blocked-traits-grid">
                {BLOCKED_TRAITS.map(trait => (
                  <button
                    key={trait}
                    type="button"
                    disabled={!isEditing}
                    className={`blocked-trait ${blockedTraits.includes(trait) ? 'active' : ''}`}
                    onClick={() => toggleBlockedTrait(trait)}
                  >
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

            <div className="compat-list compat-list-inside">
              {compatItems.map(({ label, value, setter }, idx) => {
                const { color, shadow } = COMPAT_COLORS[idx];

                return (
                  <div key={label} className="compat-item">
                    <div className="compat-item-header">
                      <span className="compat-item-label">{label}</span>
                      <span className="compat-item-badge" style={{ color }}>
                        {value}%
                      </span>
                    </div>

                    <div className="pretty-range-wrap">
                      <div className="compat-track">
                        <div
                          className="compat-track-fill"
                          style={{
                            width: `${value}%`,
                            background: `linear-gradient(90deg, ${color}99, ${color})`,
                          }}
                        />
                      </div>

                      <input
                        className="compat-range"
                        type="range"
                        min="0"
                        max="100"
                        value={value}
                        disabled={!isEditing}
                        style={
                          {
                            '--thumb-color': color,
                            '--thumb-shadow': shadow,
                          } as React.CSSProperties
                        }
                        onChange={e => { setter(Number(e.target.value)); markDirty(); }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'housing' && (
          <div className="tab-content-wide">
            <HousingForm housingStatus={housingStatus} onHousingStatusChange={setHousingStatus} />
          </div>
        )}

        <button type="button" onClick={handleMainButtonClick} disabled={saving} className="saveBtn saveBtn-wide">
          {saving ? 'Збереження...' : editingTab === activeTab ? 'Зберегти зміни' : 'Редагувати профіль'}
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

      {toast && <div className="profile-toast">{toast}</div>}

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