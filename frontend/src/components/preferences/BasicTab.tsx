
import React from 'react';
import { ProfilePhoto } from '../backend/profileService';

interface BasicTabProps {
  t: any;
  isEditing: boolean;
  firstName: string;
  setFirstName: (val: string) => void;
  lastName: string;
  setLastName: (val: string) => void;
  country: string;
  setCountry: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  gender: string;
  setGender: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  birthDate: string;
  setBirthDate: (val: string) => void;
  avatarUrl: string;
  setAvatarUrl: (val: string) => void;
  profilePhotos: ProfilePhoto[];
  setProfilePhotos: React.Dispatch<React.SetStateAction<ProfilePhoto[]>>;
  activePhotoIndex: number;
  setActivePhotoIndex: (idx: number) => void;
  uploadingPhotos: boolean;
  markDirty: () => void;
  handleProfilePhotosUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleDeleteProfilePhoto: (photo: ProfilePhoto) => Promise<void>;
  handleSetMainPhoto: (photo: ProfilePhoto, index: number) => Promise<void>;
  setPreviewPhotoUrl: (url: string | null) => void;
  displayedPhotoUrl: string;
  MAX_PROFILE_PHOTOS: number;
  UKRAINE_CITIES: string[];
}

const BasicTab: React.FC<BasicTabProps> = ({
  t, isEditing, firstName, setFirstName, lastName, setLastName,
  country, setCountry, city, setCity, gender, setGender,
  email, setEmail, phone, setPhone, birthDate, setBirthDate,
  avatarUrl, profilePhotos, activePhotoIndex, setActivePhotoIndex,
  uploadingPhotos, markDirty, handleProfilePhotosUpload,
  handleDeleteProfilePhoto, handleSetMainPhoto, setPreviewPhotoUrl,
  displayedPhotoUrl, MAX_PROFILE_PHOTOS, UKRAINE_CITIES
}) => {
  return (
    <div className="basic-tab-form">
      <div className="basic-main-layout">
        <div className="profile-photo-column">
          <label className="label basic-label">{t('preferences.photos.title')}</label>
          <p className="photo-helper-text">{t('preferences.photos.subtitle')}</p>
          <div className="profile-photo-main-wrap">
            <button 
              type="button" 
              className="photo-nav-btn left" 
              onClick={() => setActivePhotoIndex(activePhotoIndex === 0 ? profilePhotos.length - 1 : activePhotoIndex - 1)} 
              disabled={profilePhotos.length <= 1}
            >‹</button>
            <button 
              type="button" 
              className="profile-photo-main" 
              onClick={() => displayedPhotoUrl && setPreviewPhotoUrl(displayedPhotoUrl)}
            >
              {displayedPhotoUrl ? <img src={displayedPhotoUrl} alt="Avatar" /> : <span>👤</span>}
            </button>
            <button 
              type="button" 
              className="photo-nav-btn right" 
              onClick={() => setActivePhotoIndex(activePhotoIndex + 1 >= profilePhotos.length ? 0 : activePhotoIndex + 1)} 
              disabled={profilePhotos.length <= 1}
            >›</button>
          </div>

          {profilePhotos[activePhotoIndex] && isEditing && (
            <div className="profile-photo-actions">
              <button 
                type="button" 
                className="profile-photo-action-btn main" 
                onClick={() => handleSetMainPhoto(profilePhotos[activePhotoIndex], activePhotoIndex)} 
                disabled={profilePhotos[activePhotoIndex].is_main || avatarUrl === profilePhotos[activePhotoIndex].photo_url}
              >
                {profilePhotos[activePhotoIndex].is_main || avatarUrl === profilePhotos[activePhotoIndex].photo_url ? t('preferences.photos.isMain') : t('preferences.photos.mainBtn')}
              </button>
              <button 
                type="button" 
                className="profile-photo-action-btn danger" 
                onClick={() => handleDeleteProfilePhoto(profilePhotos[activePhotoIndex])}
              >{t('preferences.photos.delete')}</button>
            </div>
          )}

          <label className={`avatar-upload-btn basic-avatar-btn ${!isEditing || profilePhotos.length >= MAX_PROFILE_PHOTOS ? 'disabled-upload' : ''}`}>
            {uploadingPhotos ? t('preferences.photos.uploading') : profilePhotos.length >= MAX_PROFILE_PHOTOS ? t('preferences.photos.limitReached', { count: MAX_PROFILE_PHOTOS }) : t('preferences.photos.addBtn')}
            <input type="file" accept="image/*" multiple onChange={handleProfilePhotosUpload} disabled={!isEditing || uploadingPhotos || profilePhotos.length >= MAX_PROFILE_PHOTOS} />
          </label>
          <p className="pet-photo-count">{t('preferences.photos.count', { current: profilePhotos.length, max: MAX_PROFILE_PHOTOS })}</p>
        </div>

        <div className="profile-grid basic-grid">
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.firstName')}</label>
            <input className="search-big-input basic-input" value={firstName} disabled={!isEditing} onChange={e => { setFirstName(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.firstName')} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.lastName')}</label>
            <input className="search-big-input basic-input" value={lastName} disabled={!isEditing} onChange={e => { setLastName(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.lastName')} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.country')}</label>
            <select className="search-big-input basic-input" value={country} disabled={!isEditing} onChange={e => { setCountry(e.target.value); setCity(''); markDirty(); }}>
              <option value="">{t('preferences.basic.placeholders.country')}</option>
              <option value="Україна">Україна</option>
            </select>
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.city')}</label>
            <select className="search-big-input basic-input" value={city} disabled={!isEditing || !country} onChange={e => { setCity(e.target.value); markDirty(); }}>
              <option value="">{t('preferences.basic.placeholders.city')}</option>
              {UKRAINE_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.gender')}</label>
            <select className="search-big-input basic-input" value={gender} disabled={!isEditing} onChange={e => { setGender(e.target.value); markDirty(); }}>
              <option value="">{t('preferences.basic.placeholders.gender')}</option>
              <option value="Жіноча">{t('preferences.search.female')}</option>
              <option value="Чоловіча">{t('preferences.search.male')}</option>
              <option value="Не вказувати">{t('preferences.search.anyGender')}</option>
            </select>
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.birthDate')}</label>
            <input className="search-big-input basic-input" type="date" value={birthDate} disabled={!isEditing} onChange={e => { setBirthDate(e.target.value); markDirty(); }} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.phone')} <span className="field-privacy-note">🔒 {t('preferences.basic.privacyNote')}</span></label>
            <input className="search-big-input basic-input" value={phone} disabled={!isEditing} onChange={e => { setPhone(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.phone')} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.basic.email')} <span className="field-privacy-note">🔒 {t('preferences.basic.privacyNote')}</span></label>
            <input className="search-big-input basic-input" value={email} disabled={!isEditing} onChange={e => { setEmail(e.target.value); markDirty(); }} placeholder={t('preferences.basic.placeholders.email')} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicTab;
