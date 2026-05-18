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
  fileName?: string;
}

const MAX_HOUSING_PHOTOS = 10;

const DEFAULT_FORM: HousingListingInput = {
  title: '',
  type: 'apartment',
  district: 'Франківський',
  area: undefined,
  rooms: undefined,
  floor: undefined,
  price: undefined,
  utilities: undefined,
  approximate_address: '',
  exact_address: '',
  is_exact_address_visible: false,
  description: '',
  rules: '',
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
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [isDistrictDropdownOpen, setIsDistrictDropdownOpen] = useState(false);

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
    const saved: CarouselPhoto[] = photos.map((photo, index) => ({
      id: photo.id,
      src: photo.url,
      label: `Збережене фото ${index + 1}`,
      type: 'saved',
      photoId: photo.id,
    }));

    const selected: CarouselPhoto[] = selectedPhotoPreviews.map((item, index) => ({
      id: `${item.file.name}-${index}`,
      src: item.url,
      label: `Нове фото ${index + 1}`,
      type: 'selected',
      fileName: item.file.name,
    }));

    return [...saved, ...selected];
  }, [photos, selectedPhotoPreviews]);

  const activePhoto = carouselPhotos[activePhotoIndex];

  useEffect(() => {
    if (activePhotoIndex >= carouselPhotos.length) {
      setActivePhotoIndex(Math.max(0, carouselPhotos.length - 1));
    }
  }, [carouselPhotos.length, activePhotoIndex]);

  useEffect(() => {
    if (housingStatus === 'has_flat') {
      loadMyHousing();
    }
  }, [housingStatus]);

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
      title: listing.title ?? '',
      type: listing.type ?? 'apartment',
      district: listing.district ?? 'Франківський',
      area: listing.area ?? undefined,
      rooms: listing.rooms ?? undefined,
      floor: listing.floor ?? undefined,
      price: listing.price ?? undefined,
      utilities: listing.utilities ?? undefined,
      approximate_address: listing.approximate_address ?? '',
      exact_address: listing.exact_address ?? '',
      is_exact_address_visible: listing.is_exact_address_visible ?? false,
      description: listing.description ?? '',
      rules: listing.rules ?? '',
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
        setSelectedFiles([]);
        setActivePhotoIndex(0);
        setIsEditingHousing(false);
      } else {
        setListingId(null);
        setForm(DEFAULT_FORM);
        setPhotos([]);
        setSelectedFiles([]);
        setActivePhotoIndex(0);
        setIsEditingHousing(true);
      }
    } catch (err: any) {
      setError(err.message || 'Не вдалося завантажити дані житла.');
    } finally {
      setLoading(false);
    }
  };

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
        setSelectedFiles([]);
        setActivePhotoIndex(0);
        setIsEditingHousing(false);
        setMessage('Режим “Маю житло” активовано. Дані житла відновлено ✅');
      } else {
        setForm(DEFAULT_FORM);
        setListingId(null);
        setPhotos([]);
        setSelectedFiles([]);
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
        'Ти перейшла в режим “Шукаю житло”. Дані житла залишаються збереженими ✅'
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

    if (!files.length) return;

    const totalAfterAdd = photos.length + selectedFiles.length + files.length;

    if (totalAfterAdd > MAX_HOUSING_PHOTOS) {
      setError(`Можна додати максимум ${MAX_HOUSING_PHOTOS} фото житла.`);
      e.target.value = '';
      return;
    }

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

    if (carouselPhotos.length === 0 && validFiles.length > 0) {
      setActivePhotoIndex(0);
    }

    e.target.value = '';
  };

  const removeSelectedFile = (fileName: string) => {
    setSelectedFiles(prev => prev.filter(file => file.name !== fileName));
    setMessage('');
    setError('');
  };

  const validateForm = () => {
    if (!form.type) throw new Error('Оберіть тип житла.');
    if (!form.district) throw new Error('Оберіть район житла.');

    if (!form.price || form.price <= 0) {
      throw new Error('Вкажіть коректну ціну за місяць.');
    }

    if (!form.area || form.area <= 0) {
      throw new Error('Вкажіть площу житла.');
    }

    if (!form.rooms || form.rooms <= 0) {
      throw new Error('Вкажіть кількість кімнат.');
    }

    if (!form.approximate_address?.trim()) {
      throw new Error('Вкажіть приблизну адресу.');
    }

    if (!form.exact_address?.trim()) {
      throw new Error('Вкажіть точну адресу. Вона не буде показана всім.');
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

    const confirmDelete = window.confirm('Видалити це фото житла?');
    if (!confirmDelete) return;

    setError('');
    setMessage('');

    try {
      await housingService.deleteHousingPhoto(photoId);

      const updatedPhotos = await housingService.getMyHousingPhotos(listingId);

      setPhotos(updatedPhotos);
      setActivePhotoIndex(0);
      setMessage('Фото видалено ✅');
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

          {allowDelete && activePhoto.type === 'selected' && activePhoto.fileName && (
            <button
              type="button"
              className="housing-carousel-delete"
              onClick={() => removeSelectedFile(activePhoto.fileName!)}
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

  const renderHousingTypeDropdown = () => {
    return (
      <div className="housing-field">
        <span>Тип житла</span>

        <div className="housing-custom-select">
          <button
            type="button"
            className={`housing-custom-select-btn ${isTypeDropdownOpen ? 'open' : ''}`}
            onClick={() => {
              setIsTypeDropdownOpen(prev => !prev);
              setIsDistrictDropdownOpen(false);
            }}
          >
            <span>{getHousingTypeLabel(form.type)}</span>
            <span className="housing-custom-select-arrow">
              {isTypeDropdownOpen ? '⌃' : '⌄'}
            </span>
          </button>

          {isTypeDropdownOpen && (
            <div className="housing-custom-select-menu">
              {HOUSING_TYPES.map(type => (
                <button
                  type="button"
                  key={type.value}
                  className={`housing-custom-select-option ${
                    form.type === type.value ? 'active' : ''
                  }`}
                  onClick={() => {
                    updateField('type', type.value);
                    setIsTypeDropdownOpen(false);
                  }}
                >
                  {type.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDistrictDropdown = () => {
    return (
      <div className="housing-field">
        <span>Район</span>

        <div className="housing-custom-select">
          <button
            type="button"
            className={`housing-custom-select-btn ${isDistrictDropdownOpen ? 'open' : ''}`}
            onClick={() => {
              setIsDistrictDropdownOpen(prev => !prev);
              setIsTypeDropdownOpen(false);
            }}
          >
            <span>{form.district || 'Оберіть район'}</span>
            <span className="housing-custom-select-arrow">
              {isDistrictDropdownOpen ? '⌃' : '⌄'}
            </span>
          </button>

          {isDistrictDropdownOpen && (
            <div className="housing-custom-select-menu">
              {DISTRICTS.map(district => (
                <button
                  type="button"
                  key={district}
                  className={`housing-custom-select-option ${
                    form.district === district ? 'active' : ''
                  }`}
                  onClick={() => {
                    updateField('district', district);
                    setIsDistrictDropdownOpen(false);
                  }}
                >
                  {district}
                </button>
              ))}
            </div>
          )}
        </div>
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
            Дані житла та фото не будуть видалені. Ти просто перейдеш у режим
            “Шукаю житло”.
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
              {switching ? 'Зміна...' : 'Так, перейти'}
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
                {form.title?.trim() ||
                  `${getHousingTypeLabel(form.type)} · ${form.district}`}
              </h3>
              <p>
                {form.area} м² · {form.rooms} кімн. · {form.price} грн/міс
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
              <strong>{getHousingTypeLabel(form.type)}</strong>
            </div>

            <div>
              <span>Район</span>
              <strong>{form.district}</strong>
            </div>

            <div>
              <span>Площа</span>
              <strong>{form.area} м²</strong>
            </div>

            <div>
              <span>Кімнати</span>
              <strong>{form.rooms}</strong>
            </div>

            <div>
              <span>Поверх</span>
              <strong>{form.floor ?? 'Не вказано'}</strong>
            </div>

            <div>
              <span>Ціна</span>
              <strong>{form.price} грн</strong>
            </div>

            <div>
              <span>Комунальні</span>
              <strong>
                {form.utilities ? `${form.utilities} грн` : 'Не вказано'}
              </strong>
            </div>
          </div>

          <div className="housing-view-section">
            <span>📍 Приблизна адреса</span>
            <p>{form.approximate_address || 'Не вказано'}</p>
          </div>

          <div className="housing-view-section locked-address">
            <span>🔒 Точна адреса</span>
            <p>
              Приховано від інших користувачів до взаємного метчу, переписки та
              твоєї згоди.
            </p>
          </div>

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
            🔒 Політика приватності: приблизна адреса може бути видима в анкеті,
            але точна адреса відкривається тільки після взаємного метчу,
            переписки та підтвердження власником житла.
          </div>

          <div className="housing-edit-actions">
            <button
              type="button"
              className="housing-save-btn"
              onClick={() => {
                setIsEditingHousing(true);
                setMessage('');
                setError('');
              }}
            >
              Редагувати
            </button>
          </div>
        </div>
      )}

      {housingStatus === 'has_flat' && !loading && !showHousingView && (
        <div className="housing-form">
          <div className="housing-grid">
            <label className="housing-field">
              <span>Назва оголошення</span>
              <input
                type="text"
                value={form.title ?? ''}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Наприклад: Квартира біля центру"
              />
            </label>

            {renderHousingTypeDropdown()}

            {renderDistrictDropdown()}

            <label className="housing-field">
              <span>Площа, м²</span>
              <input
                type="number"
                min="1"
                value={form.area ?? ''}
                onChange={(e) =>
                  updateField(
                    'area',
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
                value={form.rooms ?? ''}
                onChange={(e) =>
                  updateField(
                    'rooms',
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
                value={form.price ?? ''}
                onChange={(e) =>
                  updateField(
                    'price',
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
                value={form.utilities ?? ''}
                onChange={(e) =>
                  updateField(
                    'utilities',
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="Наприклад, 2000"
              />
            </label>
          </div>

          <label className="housing-field full">
            <span>📍 Приблизна адреса</span>
            <input
              type="text"
              value={form.approximate_address ?? ''}
              onChange={(e) => updateField('approximate_address', e.target.value)}
              placeholder="Наприклад: Франківський район, біля ТЦ"
            />
          </label>

          <label className="housing-field full">
            <span>🔒 Точна адреса</span>
            <input
              type="text"
              value={form.exact_address ?? ''}
              onChange={(e) => updateField('exact_address', e.target.value)}
              placeholder="Наприклад: вул. Наукова, 12, кв. 45"
            />
          </label>

          <div className="housing-private-note">
            🔒 Точна адреса не буде показана в загальному профілі. Її можна буде
            відкрити тільки після взаємного метчу, переписки та твоєї згоди.
          </div>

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

          <div className="housing-photo-section">
            <div className="housing-photo-title">
              <span>Фото житла</span>
              <small>
                Додай до {MAX_HOUSING_PHOTOS} фото. Зараз:{' '}
                {carouselPhotos.length}/{MAX_HOUSING_PHOTOS}.
              </small>
            </div>

            <label
              className={`housing-upload-btn ${
                carouselPhotos.length >= MAX_HOUSING_PHOTOS
                  ? 'disabled-upload'
                  : ''
              }`}
            >
              {carouselPhotos.length >= MAX_HOUSING_PHOTOS
                ? 'Максимум 10 фото'
                : '+ Додати фото'}

              <input
                type="file"
                accept="image/*"
                multiple
                disabled={carouselPhotos.length >= MAX_HOUSING_PHOTOS}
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
                  loadMyHousing();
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
              {saving
                ? 'Збереження...'
                : listingId
                  ? 'Зберегти зміни'
                  : 'Зберегти житло'}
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