
import React from 'react';
import { PetPhoto } from '../backend/profileService';

interface AboutTabProps {
  t: any;
  isEditing: boolean;
  bio: string;
  setBio: (val: string) => void;
  markDirty: () => void;
  newQuality: string;
  setNewQuality: (val: string) => void;
  qualities: string[];
  addQuality: () => void;
  removeQuality: (q: string) => void;
  newDealbreaker: string;
  setNewDealbreaker: (val: string) => void;
  dealbreakers: string[];
  addDealbreaker: () => void;
  removeDealbreaker: (d: string) => void;
  hasPet: boolean;
  setHasPet: (val: boolean) => void;
  petType: string;
  setPetType: (val: string) => void;
  petName: string;
  setPetName: (val: string) => void;
  petDescription: string;
  setPetDescription: (val: string) => void;
  petPhotos: PetPhoto[];
  activePetPhotoIndex: number;
  setActivePetPhotoIndex: (idx: number | ((prev: number) => number)) => void;
  uploadingPetPhoto: boolean;
  handlePetPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleDeletePetPhoto: (photo: PetPhoto) => Promise<void>;
  MAX_PET_PHOTOS: number;
}

const AboutTab: React.FC<AboutTabProps> = ({
  t, isEditing, bio, setBio, markDirty,
  newQuality, setNewQuality, qualities, addQuality, removeQuality,
  newDealbreaker, setNewDealbreaker, dealbreakers, addDealbreaker, removeDealbreaker,
  hasPet, setHasPet, petType, setPetType, petName, setPetName, petDescription, setPetDescription,
  petPhotos, activePetPhotoIndex, setActivePetPhotoIndex, uploadingPetPhoto,
  handlePetPhotoUpload, handleDeletePetPhoto, MAX_PET_PHOTOS
}) => {
  const activePetPhoto = petPhotos[activePetPhotoIndex];

  return (
    <div className="about-profile-tab">
      <div className="about-hero-box">
        <div>
          <h3 className="about-box-title">{t('preferences.about.bioTitle')}</h3>
          <p className="about-box-subtitle">{t('preferences.about.bioSub')}</p>
        </div>
        <textarea 
          className="about-big-textarea" 
          value={bio} 
          disabled={!isEditing} 
          onChange={e => { setBio(e.target.value); markDirty(); }} 
          placeholder={t('preferences.about.bioPlaceholder')} 
        />
      </div>

      <div className="about-two-columns">
        <div className="about-mini-card qualities-card">
          <h3 className="about-box-title">{t('preferences.about.qualitiesTitle')}</h3>
          <p className="about-box-subtitle">{t('preferences.about.qualitiesSub')}</p>
          <div className="tag-input-row">
            <input 
              className="tag-input" 
              value={newQuality} 
              disabled={!isEditing} 
              onChange={e => setNewQuality(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && addQuality()} 
              placeholder={t('preferences.about.qualitiesPlaceholder')} 
            />
            <button type="button" className="tag-add-btn good" disabled={!isEditing} onClick={addQuality}>+</button>
          </div>
          <div className="about-tags-list">
            {qualities.length === 0 ? (
              <span className="empty-tags-text">{t('preferences.about.emptyQualities')}</span>
            ) : (
              qualities.map(q => (
                <span key={q} className="about-tag good">
                  {q}{isEditing && <button type="button" onClick={() => removeQuality(q)}>✕</button>}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="about-mini-card redflags-card">
          <h3 className="about-box-title">{t('preferences.about.redFlagsTitle')}</h3>
          <p className="about-box-subtitle">{t('preferences.about.redFlagsSub')}</p>
          <div className="tag-input-row">
            <input 
              className="tag-input" 
              value={newDealbreaker} 
              disabled={!isEditing} 
              onChange={e => setNewDealbreaker(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && addDealbreaker()} 
              placeholder={t('preferences.about.redFlagsPlaceholder')} 
            />
            <button type="button" className="tag-add-btn bad" disabled={!isEditing} onClick={addDealbreaker}>+</button>
          </div>
          <div className="about-tags-list">
            {dealbreakers.length === 0 ? (
              <span className="empty-tags-text">{t('preferences.about.emptyRedFlags')}</span>
            ) : (
              dealbreakers.map(d => (
                <span key={d} className="about-tag bad">
                  {d}{isEditing && <button type="button" onClick={() => removeDealbreaker(d)}>✕</button>}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="about-extra-row">
        <label className="pretty-checkbox">
          <input 
            type="checkbox" 
            checked={hasPet} 
            disabled={!isEditing} 
            onChange={e => { setHasPet(e.target.checked); markDirty(); }} 
          />
          <span>{t('preferences.about.hasPetLabel')}</span>
        </label>
      </div>

      {hasPet && (
        <div className="pet-card">
          <div className="pet-card-header">
            <div>
              <h3 className="about-box-title">{t('preferences.about.pet.title')}</h3>
              <p className="about-box-subtitle">{t('preferences.about.pet.sub')}</p>
            </div>
          </div>
          <div className="pet-layout">
            <div className="pet-photo-box">
              <div className="pet-photo-preview-wrap">
                <button 
                  type="button" 
                  className="photo-nav-btn left" 
                  onClick={() => setActivePetPhotoIndex(p => typeof p === 'number' ? (p === 0 ? petPhotos.length - 1 : p - 1) : 0)} 
                  disabled={petPhotos.length <= 1}
                >‹</button>
                <div className="pet-photo-preview">
                  {activePetPhoto?.photo_url ? <img src={activePetPhoto.photo_url} alt="Pet" /> : <span>🐾</span>}
                </div>
                <button 
                  type="button" 
                  className="photo-nav-btn right" 
                  onClick={() => setActivePetPhotoIndex(p => typeof p === 'number' ? (p + 1 >= petPhotos.length ? 0 : p + 1) : 0)} 
                  disabled={petPhotos.length <= 1}
                >›</button>
                {activePetPhoto && isEditing && (
                  <button type="button" className="pet-photo-delete" onClick={() => handleDeletePetPhoto(activePetPhoto)}>✕</button>
                )}
              </div>
              <label className={`pet-photo-btn ${!isEditing || petPhotos.length >= MAX_PET_PHOTOS ? 'disabled-upload' : ''}`}>
                {uploadingPetPhoto ? t('preferences.about.pet.uploading') : petPhotos.length >= MAX_PET_PHOTOS ? t('preferences.about.pet.limit') : t('preferences.about.pet.addBtn')}
                <input type="file" accept="image/*" multiple disabled={!isEditing || uploadingPetPhoto || petPhotos.length >= MAX_PET_PHOTOS} onChange={handlePetPhotoUpload} />
              </label>
              <p className="pet-photo-count">{petPhotos.length}/{MAX_PET_PHOTOS} {t('preferences.photos.count', { current: petPhotos.length, max: MAX_PET_PHOTOS })}</p>
            </div>
            <div className="pet-fields">
              <div className="section">
                <label className="label basic-label">{t('preferences.about.pet.type')}</label>
                <select className="search-big-input basic-input" value={petType} disabled={!isEditing} onChange={e => { setPetType(e.target.value); markDirty(); }}>
                  <option value="">{t('preferences.about.pet.typePlaceholder')}</option>
                  <option value="Котик">Котик</option>
                  <option value="Собачка">Собачка</option>
                  <option value="Папуга">Папуга</option>
                  <option value="Гризун">Гризун</option>
                  <option value="Інше">Інше</option>
                </select>
              </div>
              <div className="section">
                <label className="label basic-label">{t('preferences.about.pet.name')}</label>
                <input className="search-big-input basic-input" value={petName} disabled={!isEditing} onChange={e => { setPetName(e.target.value); markDirty(); }} placeholder={t('preferences.about.pet.namePlaceholder')} />
              </div>
              <div className="section pet-description-section">
                <label className="label basic-label">{t('preferences.about.pet.desc')}</label>
                <textarea className="about-big-textarea" value={petDescription} disabled={!isEditing} onChange={e => { setPetDescription(e.target.value); markDirty(); }} placeholder={t('preferences.about.pet.descPlaceholder')} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AboutTab;
