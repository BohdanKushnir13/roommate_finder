
/* Preferences.tsx */
import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { animate } from 'animejs';
import './Preferences.css';

import HousingForm from '../components/HousingForm';
import BasicTab from '../components/preferences/BasicTab';
import AboutTab from '../components/preferences/AboutTab';
import SearchTab from '../components/preferences/SearchTab';

import { usePreferencesForm, ProfileTab } from '../hooks/usePreferencesForm';
import { useSearchAnalytics } from '../hooks/useSearchAnalytics';
import { UserProfile } from '../data/types';

interface PreferencesProps {
  onSave: () => void;
  allUsers?: UserProfile[];
}

const UKRAINE_CITIES = [
  'Київ', 'Львів', 'Харків', 'Одеса', 'Дніпро', 'Запоріжжя', 'Вінниця',
  'Івано-Франківськ', 'Тернопіль', 'Чернівці', 'Ужгород', 'Луцьк', 'Рівне',
  'Житомир', 'Хмельницький', 'Черкаси', 'Полтава', 'Суми', 'Чернігів',
  'Кропивницький', 'Миколаїв', 'Херсон',
];

const DISTRICTS = [
  'Франківський', 'Сихівський', 'Галицький', 'Личаківський', 'Шевченківський', 'Залізничний',
];

const BLOCKED_TRAITS = [
  'Курить', 'Часто влаштовує вечірки', 'Дуже шумний/шумна', 'Неохайний/неохайна',
  'Не платить вчасно', 'Не поважає особистий простір', 'Має тварину', 'Працює вночі',
];

const BUDGET_MIN_LIMIT = 2000;
const BUDGET_MAX_LIMIT = 30000;
const MAX_PROFILE_PHOTOS = 10;
const MAX_PET_PHOTOS = 3;

const Preferences: React.FC<PreferencesProps> = ({ onSave, allUsers = [] }) => {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const form = usePreferencesForm(onSave);
  
  const searchDifficulty = useSearchAnalytics({
    allUsers,
    selDistricts: form.selDistricts,
    budgetMin: form.budgetMin,
    budgetMax: form.budgetMax,
    preferredGender: form.preferredGender,
    preferredAgeMin: form.preferredAgeMin,
    preferredAgeMax: form.preferredAgeMax,
    allowPets: form.allowPets,
    allowSmoking: form.allowSmoking,
    allowParties: form.allowParties,
    allowWorkFromHome: form.allowWorkFromHome,
    blockedTraits: form.blockedTraits,
    t,
  });

  const toPercent = (val: number) =>
    ((val - BUDGET_MIN_LIMIT) / (BUDGET_MAX_LIMIT - BUDGET_MIN_LIMIT)) * 100;

  const updateCompatibilityValue = (key: keyof typeof form.compatibility, value: number) => {
    if (!form.isEditing) return;
    form.markDirty();
    form.setCompatibility(prev => ({ ...prev, [key]: value }));
  };

  const compatibilityTotal = Math.round(
    (form.compatibility.schedule + form.compatibility.cleanliness + 
     form.compatibility.noise + form.compatibility.social) / 4
  );

  const compatibilityItems = [
    { key: 'schedule' as const, color: '#6366f1' },
    { key: 'cleanliness' as const, color: '#14b8a6' },
    { key: 'noise' as const, color: '#f59e0b' },
    { key: 'social' as const, color: '#ec4899' },
  ];

  const handleTabClick = (tab: ProfileTab) => {
    if (form.editingTab !== null && form.tabDirty && tab !== form.activeTab) {
      form.setConfirmDialog({ show: true, targetTab: tab });
      return;
    }
    form.setActiveTab(tab);
    form.setTabDirty(false);
  };

  const handleMainButtonClick = () => {
    if (!form.isEditing) {
      form.setEditingTab(form.activeTab);
      form.setTabDirty(false);
      return;
    }
    form.saveActiveTab();
  };

  const displayedPhotoUrl = form.profilePhotos[form.activePhotoIndex]?.photo_url || form.avatarUrl;

  return (
    <div className="pref-wrapper pref-wrapper-full">
      <div className="pref-card pref-card-full" ref={cardRef}>
        <h1 className="pref-title">{t('preferences.title')}</h1>

        <div className="profile-tabs">
          {(['basic', 'about', 'search', 'housing'] as ProfileTab[]).map(tabKey => (
            <button 
              key={tabKey} 
              type="button" 
              className={`profile-tab ${form.activeTab === tabKey ? 'active' : ''}`} 
              onClick={() => handleTabClick(tabKey)}
            >
              {t(`preferences.tabs.${tabKey}`)}
            </button>
          ))}
        </div>

        {form.activeTab === 'basic' && (
          <BasicTab 
            {...form} t={t} UKRAINE_CITIES={UKRAINE_CITIES} MAX_PROFILE_PHOTOS={MAX_PROFILE_PHOTOS}
            displayedPhotoUrl={displayedPhotoUrl} setPreviewPhotoUrl={setPreviewPhotoUrl}
            handleProfilePhotosUpload={form.handleProfilePhotosUpload}
            handleDeleteProfilePhoto={form.handleDeleteProfilePhoto}
            handleSetMainPhoto={form.handleSetMainPhoto}
          />
        )}

        {form.activeTab === 'about' && (
          <AboutTab 
            {...form} t={t} MAX_PET_PHOTOS={MAX_PET_PHOTOS}
            addQuality={() => { 
              const v = form.newQuality.trim(); 
              if (v && !form.qualities.includes(v)) { form.markDirty(); form.setQualities(prev => [...prev, v]); form.setNewQuality(''); } 
            }}
            removeQuality={q => { form.markDirty(); form.setQualities(prev => prev.filter(i => i !== q)); }}
            addDealbreaker={() => { 
              const v = form.newDealbreaker.trim(); 
              if (v && !form.dealbreakers.includes(v)) { form.markDirty(); form.setDealbreakers(prev => [...prev, v]); form.setNewDealbreaker(''); } 
            }}
            removeDealbreaker={d => { form.markDirty(); form.setDealbreakers(prev => prev.filter(i => i !== d)); }}
            handlePetPhotoUpload={form.handlePetPhotoUpload}
            handleDeletePetPhoto={form.handleDeletePetPhoto}
          />
        )}

        {form.activeTab === 'search' && (
          <SearchTab 
            {...form} t={t} DISTRICTS={DISTRICTS} BLOCKED_TRAITS={BLOCKED_TRAITS}
            BUDGET_MIN_LIMIT={BUDGET_MIN_LIMIT} BUDGET_MAX_LIMIT={BUDGET_MAX_LIMIT}
            toPercent={toPercent} searchDifficulty={searchDifficulty}
            toggleDistrict={d => { if (form.isEditing) { form.markDirty(); form.setSelDistricts(prev => prev.includes(d) ? prev.filter(i => i !== d) : [...prev, d]); } }}
            toggleBlockedTrait={tr => { if (form.isEditing) { form.markDirty(); form.setBlockedTraits(prev => prev.includes(tr) ? prev.filter(i => i !== tr) : [...prev, tr]); } }}
            compatibilityTotal={compatibilityTotal} compatibilityItems={compatibilityItems}
            updateCompatibilityValue={updateCompatibilityValue}
          />
        )}

        {form.activeTab === 'housing' && (
          <div className="tab-content-wide">
            <h3 className="about-box-title" style={{ marginBottom: '20px' }}>{t('preferences.housing.wideTitle')}</h3>
            <HousingForm 
              housingStatus={form.housingStatus} 
              onHousingStatusChange={s => { form.setHousingStatus(s); if (form.isEditing) form.markDirty(); }} 
            />
          </div>
        )}

        <button type="button" onClick={handleMainButtonClick} disabled={form.saving} className="saveBtn saveBtn-wide">
          {form.saving ? t('preferences.savingBtn') : form.isEditing ? t('preferences.saveBtn') : t('preferences.toast.editReady', { label: t(`preferences.tabs.${form.activeTab}`) })}
        </button>
        {form.msg && <p className="housing-message ok profile-msg">{form.msg}</p>}
      </div>

      {previewPhotoUrl && (
        <div className="photo-modal" onClick={() => setPreviewPhotoUrl(null)}>
          <button type="button" className="photo-modal-close" onClick={() => setPreviewPhotoUrl(null)}>✕</button>
          <img src={previewPhotoUrl} alt="Preview" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {form.toast && (
        <div className="profile-top-toast" role="status" aria-live="polite">
          <div className="profile-top-toast-icon">✓</div>
          <div className="profile-top-toast-content">
            <strong className="profile-top-toast-title">{i18n.language === 'ua' ? 'Готово!' : 'Done!'}</strong>
            <p className="profile-top-toast-text">{form.toast}</p>
          </div>
        </div>
      )}

      {form.confirmDialog.show && (
        <div className="confirm-dialog-overlay" onClick={() => form.setConfirmDialog({ show: false, targetTab: null })}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-dialog-icon">💾</div>
            <h3 className="confirm-dialog-title">{t('preferences.confirmDialog.title')}</h3>
            <p className="confirm-dialog-text">{t('preferences.confirmDialog.text')}</p>
            <div className="confirm-dialog-actions">
              <button 
                type="button" className="confirm-btn confirm-btn-save" 
                onClick={() => form.saveActiveTab().then(() => { if (form.confirmDialog.targetTab) { form.setActiveTab(form.confirmDialog.targetTab); form.setTabDirty(false); } form.setConfirmDialog({ show: false, targetTab: null }); })} 
                disabled={form.saving}
              >
                {form.saving ? t('preferences.savingBtn') : t('preferences.confirmDialog.saveBtn')}
              </button>
              <button 
                type="button" className="confirm-btn confirm-btn-discard" 
                onClick={() => { if (form.confirmDialog.targetTab) { form.loadExistingData(); form.setActiveTab(form.confirmDialog.targetTab); form.setEditingTab(null); form.setTabDirty(false); } form.setConfirmDialog({ show: false, targetTab: null }); }}
              >
                {t('preferences.confirmDialog.discardBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Preferences;
