import React, { useEffect, useMemo, useState } from 'react';
import {
  housingService,
  HousingListingInput,
  HousingPhoto,
  HousingStatus,
  HousingType,
} from '../backend/housingService';
import './HousingForm.css';

interface HousingFormProps {
  housingStatus: HousingStatus;
  onHousingStatusChange: (status: HousingStatus) => void;
}

interface CarouselPhoto {
  id: string;
  src: string;
  label: string;
  type: 'saved' | 'selected';
  photoId?: string;
}

const DEFAULT_FORM: HousingListingInput = {
  housing_type: 'apartment',
  district: 'Франківський',
  approx_location: '',
  exact_address: '',
  area_m2: undefined,
  rooms_count: undefined,
  floor: undefined,
  price_month: undefined,
  utilities_price: undefined,
  description: '',
  rules: '',
  pets_allowed: false,
  is_active: true,
};

const DISTRICTS = [
  'Франківський',
  'Сихівський',
  'Галицький',
  'Личаківський',
  'Шевченківський',
  'Залізничний',
];

const HOUSING_TYPES: { value: HousingType; label: string }[] = [
  { value: 'apartment', label: 'Квартира' },
  { value: 'house', label: 'Будинок' },
  { value: 'room', label: 'Кімната' },
  { value: 'studio', label: 'Студія' },
];

const getHousingTypeLabel = (type?: HousingType) => {
  return HOUSING_TYPES.find(item => item.value === type)?.label ?? 'Житло';
};

const HousingForm: React.FC<HousingFormProps> = ({
  housingStatus,
  onHousingStatusChange,
}) => {
  const [form, setForm] = useState<HousingListingInput>(DEFAULT_FORM);
  const [listingId, setListingId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<HousingPhoto[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [previewPhoto, setPreviewPhoto] = useState<CarouselPhoto | null>(null);

  const [isEditingHousing, setIsEditingHousing] = useState(false);

  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showLookingConfirm, setShowLookingConfirm] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedPhotoPreviews = useMemo(() => {
    return selectedFiles.map(file => ({
      file,
      url: URL.createObjectURL(file),
    }));
  }, [selectedFiles]);

  useEffect(() => {
    return () => {
      selectedPhotoPreviews.forEach(item => URL.revokeObjectURL(item.url));
    };
  }, [selectedPhotoPreviews]);

  const carouselPhotos: CarouselPhoto[] = useMemo(() => {
    const saved: CarouselPhoto[] = photos
      .filter(photo => Boolean(photo.signedUrl))
      .map((photo, index) => ({
        id: photo.id,
        src: photo.signedUrl as string,
        label: `Збережене фото ${index + 1}`,
        type: 'saved',
        photoId: photo.id,
      }));

    const selected: CarouselPhoto[] = selectedPhotoPreviews.map((item, index) => ({
      id: `${item.file.name}-${index}`,
      src: item.url,
      label: `Нове фото ${index + 1}`,
      type: 'selected',
    }));

    return [...saved, ...selected];
  }, [photos, selectedPhotoPreviews]);

  useEffect(() => {
    if (activePhotoIndex >= carouselPhotos.length) {
      setActivePhotoIndex(Math.max(0, carouselPhotos.length - 1));
    }
  }, [carouselPhotos.length, activePhotoIndex]);

  const activePhoto = carouselPhotos[activePhotoIndex];

  const nextPhoto = () => {
    if (carouselPhotos.length <= 1) return;
    setActivePhotoIndex(prev => (prev + 1) % carouselPhotos.length);
  };

  const prevPhoto = () => {
    if (carouselPhotos.length <= 1) return;
    setActivePhotoIndex(prev =>
      prev === 0 ? carouselPhotos.length - 1 : prev - 1
    );
  };

  const updateField = <K extends keyof HousingListingInput>(
    key: K,
    value: HousingListingInput[K]
  ) => {
    setForm(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const fillFormFromListing = (listing: any) => {
    setListingId(listing.id);

    setForm({
      housing_type: listing.housing_type,
      district: listing.district,
      approx_location: listing.approx_location ?? '',
      exact_address: listing.exact_address ?? '',
      area_m2: listing.area_m2 ?? undefined,
      rooms_count: listing.rooms_count ?? undefined,
      floor: listing.floor ?? undefined,
      price_month: listing.price_month ?? undefined,
      utilities_price: listing.utilities_price ?? undefined,
      description: listing.description ?? '',
      rules: listing.rules ?? '',
      pets_allowed: listing.pets_allowed ?? false,
      is_active: listing.is_active ?? true,
    });
  };

  const loadMyHousing = async () => {
    setLoading(true);
    setError('');

    try {
      const listing = await housingService.getMyHousingListing();

      if (listing) {
        fillFormFromListing(listing);

        const existingPhotos = await housingService.getMyHousingPhotos(listing.id);

        setPhotos(existingPhotos);
        setActivePhotoIndex(0);
        setIsEditingHousing(false);
      } else {
        setListingId(null);
        setForm(DEFAULT_FORM);
        setPhotos([]);
        setActivePhotoIndex(0);
        setIsEditingHousing(true);
      }
    } catch (err: any) {
      setError(err.message || 'Не вдалося завантажити дані житла.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (housingStatus === 'has_flat') {
      loadMyHousing();
    }
  }, [housingStatus]);

  const requestStatusChange = async (status: HousingStatus) => {
    setMessage('');
    setError('');

    if (status === housingStatus) return;

    if (status === 'looking' && housingStatus === 'has_flat') {
      setShowLookingConfirm(true);
      return;
    }

    if (status === 'has_flat') {
      await switchToHasFlat();
    }
  };

  const switchToHasFlat = async () => {
    setSwitching(true);
    setMessage('');
    setError('');

    try {
      const result = await housingService.switchToHasFlat();

      onHousingStatusChange('has_flat');

      if (result.restoredListing) {
        fillFormFromListing(result.restoredListing);

        const existingPhotos = await housingService.getMyHousingPhotos(
          result.restoredListing.id
        );

        setPhotos(existingPhotos);
        setActivePhotoIndex(0);
        setIsEditingHousing(false);
        setMessage('Режим “Маю житло” активовано. Старі дані житла відновлено ✅');
      } else {
        setForm(DEFAULT_FORM);
        setListingId(null);
        setPhotos([]);
        setActivePhotoIndex(0);
        setIsEditingHousing(true);
        setMessage('Режим “Маю житло” активовано. Заповни дані житла.');
      }
    } catch (err: any) {
      setError(err.message || 'Не вдалося перейти в режим “Маю житло”.');
    } finally {
      setSwitching(false);
    }
  };

  const confirmSwitchToLooking = async () => {
    setSwitching(true);
    setMessage('');
    setError('');

    try {
      await housingService.switchToLooking();

      onHousingStatusChange('looking');
      setShowLookingConfirm(false);
      setSelectedFiles([]);
      setActivePhotoIndex(0);
      setIsEditingHousing(false);

      setMessage(
        'Ти перейшла в режим “Шукаю житло”. Дані житла збережені, але приховані з пошуку ✅'
      );
    } catch (err: any) {
      setError(err.message || 'Не вдалося перейти в режим “Шукаю житло”.');
    } finally {
      setSwitching(false);
    }
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);

    setError('');
    setMessage('');

    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        setError(`Файл "${file.name}" не є зображенням.`);
        return false;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`Файл "${file.name}" більший за 5MB.`);
        return false;
      }

      return true;
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);

    if (photos.length === 0 && validFiles.length > 0) {
      setActivePhotoIndex(0);
    }
  };

  const removeSelectedFile = (fileName: string) => {
    setSelectedFiles(prev => prev.filter(file => file.name !== fileName));
  };

  const validateForm = () => {
    if (!form.district) throw new Error('Оберіть район житла.');
    if (!form.housing_type) throw new Error('Оберіть тип житла.');

    if (!form.price_month || form.price_month <= 0) {
      throw new Error('Вкажіть коректну ціну за місяць.');
    }

    if (!form.area_m2 || form.area_m2 <= 0) {
      throw new Error('Вкажіть площу житла.');
    }

    if (!form.rooms_count || form.rooms_count <= 0) {
      throw new Error('Вкажіть кількість кімнат.');
    }

    if (!form.description?.trim()) {
      throw new Error('Додайте опис житла.');
    }
  };

  const handleSaveHousing = async () => {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      validateForm();

      const savedListing = await housingService.createOrUpdateMyHousingListing(form);

      setListingId(savedListing.id);
      fillFormFromListing(savedListing);
      onHousingStatusChange('has_flat');

      if (selectedFiles.length > 0) {
        await housingService.uploadHousingPhotos(savedListing.id, selectedFiles);

        const updatedPhotos = await housingService.getMyHousingPhotos(savedListing.id);

        setPhotos(updatedPhotos);
        setSelectedFiles([]);
        setActivePhotoIndex(0);
      }

      setIsEditingHousing(false);
      setMessage('Дані житла збережено ✅');
    } catch (err: any) {
      setError(err.message || 'Не вдалося зберегти житло.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!listingId) return;

    setError('');
    setMessage('');

    try {
      await housingService.deleteHousingPhoto(photoId);

      const updatedPhotos = await housingService.getMyHousingPhotos(listingId);

      setPhotos(updatedPhotos);
      setActivePhotoIndex(0);
      setMessage('Фото видалено.');
    } catch (err: any) {
      setError(err.message || 'Не вдалося видалити фото.');
    }
  };

  const renderCarousel = (allowDelete: boolean) => {
    if (!activePhoto || carouselPhotos.length === 0) return null;

    return (
      <div className="housing-carousel">
        <div className="housing-carousel-main">
          {carouselPhotos.length > 1 && (
            <button
              type="button"
              className="housing-carousel-arrow left"
              onClick={prevPhoto}
            >
              ‹
            </button>
          )}

          <img
            src={activePhoto.src}
            alt={activePhoto.label}
            className="housing-carousel-clickable"
            onClick={() => setPreviewPhoto(activePhoto)}
          />

          {allowDelete && activePhoto.type === 'saved' && activePhoto.photoId && (
            <button
              type="button"
              className="housing-carousel-delete"
              onClick={() => handleDeletePhoto(activePhoto.photoId!)}
            >
              ✕
            </button>
          )}

          {activePhoto.type === 'selected' && (
            <span className="housing-carousel-new-badge">Нове фото</span>
          )}

          {carouselPhotos.length > 1 && (
            <button
              type="button"
              className="housing-carousel-arrow right"
              onClick={nextPhoto}
            >
              ›
            </button>
          )}
        </div>

        <div className="housing-carousel-meta">
          <span>{activePhoto.label}</span>
          <span>
            {activePhotoIndex + 1} / {carouselPhotos.length}
          </span>
        </div>

        {carouselPhotos.length > 1 && (
          <div className="housing-carousel-thumbs">
            {carouselPhotos.map((photo, index) => (
              <button
                type="button"
                key={photo.id}
                className={index === activePhotoIndex ? 'active' : ''}
                onClick={() => setActivePhotoIndex(index)}
              >
                <img src={photo.src} alt={photo.label} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const showHousingView =
    housingStatus === 'has_flat' &&
    Boolean(listingId) &&
    !isEditingHousing &&
    !loading;

  return (
    <section className="housing-box">
      <div className="housing-header">
        <div>
          <h3>Житловий статус</h3>
          <p>
            Обери, чи ти шукаєш житло, чи вже маєш квартиру/кімнату і шукаєш
            співмешканця.
          </p>
        </div>
      </div>

      <div className="housing-status-toggle">
        <button
          type="button"
          className={`housing-status-btn ${housingStatus === 'looking' ? 'active' : ''}`}
          onClick={() => requestStatusChange('looking')}
          disabled={switching}
        >
          🔍 Шукаю житло
        </button>

        <button
          type="button"
          className={`housing-status-btn ${housingStatus === 'has_flat' ? 'active' : ''}`}
          onClick={() => requestStatusChange('has_flat')}
          disabled={switching}
        >
          🏠 Маю житло
        </button>
      </div>

      {showLookingConfirm && (
        <div className="housing-confirm-box">
          <h4>Приховати житло з пошуку?</h4>
          <p>
            Дані житла та фото не будуть видалені. Вони просто стануть
            неактивними й не показуватимуться іншим користувачам.
          </p>

          <div className="housing-confirm-actions">
            <button
              type="button"
              className="housing-confirm-cancel"
              onClick={() => setShowLookingConfirm(false)}
              disabled={switching}
            >
              Скасувати
            </button>

            <button
              type="button"
              className="housing-confirm-danger"
              onClick={confirmSwitchToLooking}
              disabled={switching}
            >
              {switching ? 'Зміна...' : 'Так, приховати'}
            </button>
          </div>
        </div>
      )}

      {housingStatus === 'looking' && (
        <div className="housing-note">
          Твій профіль буде показуватись людям, які мають житло або теж шукають
          сусіда для спільної оренди.
        </div>
      )}

      {loading && housingStatus === 'has_flat' && (
        <div className="housing-note">Завантаження житла...</div>
      )}

      {showHousingView && (
        <div className="housing-view-card">
          <div className="housing-view-top">
            <div>
              <span className="housing-view-badge">Активне житло</span>
              <h3>
                {getHousingTypeLabel(form.housing_type)} · {form.district}
              </h3>
              <p>
                {form.area_m2} м² · {form.rooms_count} кімн. ·{' '}
                {form.price_month} грн/міс
              </p>
            </div>
          </div>

          {carouselPhotos.length > 0 ? (
            renderCarousel(false)
          ) : (
            <div className="housing-empty-photos">
              Фото ще не додані. Їх можна додати в режимі редагування.
            </div>
          )}

          <div className="housing-view-details">
            <div>
              <span>Тип</span>
              <strong>{getHousingTypeLabel(form.housing_type)}</strong>
            </div>

            <div>
              <span>Район</span>
              <strong>{form.district}</strong>
            </div>

            <div>
              <span>Площа</span>
              <strong>{form.area_m2} м²</strong>
            </div>

            <div>
              <span>Кімнати</span>
              <strong>{form.rooms_count}</strong>
            </div>

            <div>
              <span>Поверх</span>
              <strong>{form.floor ?? 'Не вказано'}</strong>
            </div>

            <div>
              <span>Ціна</span>
              <strong>{form.price_month} грн</strong>
            </div>

            <div>
              <span>Комунальні</span>
              <strong>
                {form.utilities_price ? `${form.utilities_price} грн` : 'Не вказано'}
              </strong>
            </div>

            <div>
              <span>Тварини</span>
              <strong>{form.pets_allowed ? 'Можна' : 'Не вказано / не можна'}</strong>
            </div>
          </div>

          {form.approx_location && (
            <div className="housing-view-section">
              <span>Приблизна локація</span>
              <p>{form.approx_location}</p>
            </div>
          )}

          {form.description && (
            <div className="housing-view-section">
              <span>Опис житла</span>
              <p>{form.description}</p>
            </div>
          )}

          {form.rules && (
            <div className="housing-view-section">
              <span>Правила проживання</span>
              <p>{form.rules}</p>
            </div>
          )}

          <div className="housing-private-note">
            🔒 Точна адреса та фото житла будуть доступні іншим користувачам
            тільки після взаємного метчу.
          </div>

          <button
            type="button"
            className="housing-edit-btn"
            onClick={() => {
              setMessage('');
              setError('');
              setIsEditingHousing(true);
            }}
          >
            ✏️ Редагувати житло
          </button>
        </div>
      )}

      {housingStatus === 'has_flat' && !loading && !showHousingView && (
        <div className="housing-form">
          <div className="housing-security-note">
            🔒 Фото та точна адреса будуть доступні тільки користувачам, з якими
            у тебе є взаємний метч.
          </div>

          <div className="housing-grid">
            <label className="housing-field">
              <span>Тип житла</span>
              <select
                value={form.housing_type}
                onChange={(e) =>
                  updateField('housing_type', e.target.value as HousingType)
                }
              >
                {HOUSING_TYPES.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="housing-field">
              <span>Район</span>
              <select
                value={form.district}
                onChange={(e) => updateField('district', e.target.value)}
              >
                {DISTRICTS.map(district => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </label>

            <label className="housing-field">
              <span>Площа, м²</span>
              <input
                type="number"
                min="1"
                value={form.area_m2 ?? ''}
                onChange={(e) =>
                  updateField(
                    'area_m2',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 48"
              />
            </label>

            <label className="housing-field">
              <span>Кількість кімнат</span>
              <input
                type="number"
                min="1"
                value={form.rooms_count ?? ''}
                onChange={(e) =>
                  updateField(
                    'rooms_count',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 2"
              />
            </label>

            <label className="housing-field">
              <span>Поверх</span>
              <input
                type="number"
                value={form.floor ?? ''}
                onChange={(e) =>
                  updateField(
                    'floor',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 5"
              />
            </label>

            <label className="housing-field">
              <span>Ціна за місяць, грн</span>
              <input
                type="number"
                min="1"
                value={form.price_month ?? ''}
                onChange={(e) =>
                  updateField(
                    'price_month',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 12000"
              />
            </label>

            <label className="housing-field">
              <span>Комунальні, грн</span>
              <input
                type="number"
                min="0"
                value={form.utilities_price ?? ''}
                onChange={(e) =>
                  updateField(
                    'utilities_price',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 2000"
              />
            </label>

            <label className="housing-field">
              <span>Приблизна локація</span>
              <input
                type="text"
                value={form.approx_location ?? ''}
                onChange={(e) => updateField('approx_location', e.target.value)}
                placeholder="Наприклад, біля Стрийського парку"
              />
            </label>
          </div>

          <label className="housing-field full">
            <span>Точна адреса</span>
            <input
              type="text"
              value={form.exact_address ?? ''}
              onChange={(e) => updateField('exact_address', e.target.value)}
              placeholder="Буде видна тільки після метчу"
            />
          </label>

          <label className="housing-field full">
            <span>Опис житла</span>
            <textarea
              value={form.description ?? ''}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Опиши стан житла, меблі, техніку, атмосферу..."
            />
          </label>

          <label className="housing-field full">
            <span>Правила проживання</span>
            <textarea
              value={form.rules ?? ''}
              onChange={(e) => updateField('rules', e.target.value)}
              placeholder="Наприклад: не палити, не влаштовувати вечірки..."
            />
          </label>

          <label className="housing-checkbox">
            <input
              type="checkbox"
              checked={form.pets_allowed ?? false}
              onChange={(e) => updateField('pets_allowed', e.target.checked)}
            />
            <span>Можна з тваринами</span>
          </label>

          <div className="housing-photo-section">
            <div className="housing-photo-title">
              <span>Фото житла</span>
              <small>
                До 5MB кожне. Фото видно іншим користувачам тільки після метчу.
              </small>
            </div>

            <label className="housing-upload-btn">
              + Додати фото
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesChange}
              />
            </label>

            {selectedFiles.length > 0 && (
              <div className="housing-selected-files">
                {selectedFiles.map(file => (
                  <button
                    type="button"
                    key={file.name}
                    onClick={() => removeSelectedFile(file.name)}
                  >
                    {file.name} ✕
                  </button>
                ))}
              </div>
            )}

            {renderCarousel(true)}
          </div>

          <div className="housing-edit-actions">
            {listingId && (
              <button
                type="button"
                className="housing-cancel-edit-btn"
                onClick={() => {
                  setSelectedFiles([]);
                  setIsEditingHousing(false);
                  setMessage('');
                  setError('');
                }}
              >
                Скасувати
              </button>
            )}

            <button
              type="button"
              className="housing-save-btn"
              onClick={handleSaveHousing}
              disabled={saving}
            >
              {saving ? 'Збереження...' : 'Зберегти житло'}
            </button>
          </div>
        </div>
      )}

      {message && <p className="housing-message ok">{message}</p>}
      {error && <p className="housing-message err">{error}</p>}

      {previewPhoto && (
        <div className="housing-lightbox" onClick={() => setPreviewPhoto(null)}>
          <button
            type="button"
            className="housing-lightbox-close"
            onClick={() => setPreviewPhoto(null)}
          >
            ✕
          </button>

          <img
            src={previewPhoto.src}
            alt={previewPhoto.label}
            onClick={(e) => e.stopPropagation()}
          />

          <p>{previewPhoto.label}</p>
        </div>
      )}
    </section>
  );
};

export default HousingForm;