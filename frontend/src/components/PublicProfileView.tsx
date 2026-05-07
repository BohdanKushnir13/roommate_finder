import React, { useEffect, useMemo, useState } from 'react';
import { UserProfile } from '../data/types';
import {
  housingService,
  HousingDetails,
  HousingType,
} from '../backend/housingService';
import { supabase } from '../lib/supabaseClient';
import './PublicProfileView.css';
import '../pages/Preferences.css';
import './HousingForm.css';

interface PublicProfileViewProps {
  user: UserProfile & {
    petType?: string;
    petName?: string;
    petDescription?: string;
    petPhotoUrl?: string;
    qualities?: string[];
    blockedTraits?: string[];
    housingStatus?: 'looking' | 'has_flat';
  };

  housingDetails?: HousingDetails | null;

  onClose: () => void;
  onLike?: () => void;
}

type ProfileExtraData = {
  has_pet?: boolean;
  pet_type?: string | null;
  pet_name?: string | null;
  pet_description?: string | null;
  phone?: string | null;
  email?: string | null;
  housing_status?: 'looking' | 'has_flat' | null;
  profile_pet_photos?: Array<{ photo_url: string }>;
  profile_qualities?: Array<{ quality: string }>;
  profile_blocked_traits?: Array<{ trait: string }>;
};

const COMPAT_COLORS = [
  {
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.12)',
  },
  {
    color: '#14b8a6',
    bg: 'rgba(20, 184, 166, 0.12)',
  },
  {
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
  },
  {
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.12)',
  },
];

const HOUSING_TYPES: Record<HousingType, string> = {
  apartment: 'Квартира',
  house: 'Будинок',
  room: 'Кімната',
  studio: 'Студія',
};

const getSafeNumber = (value?: number | null) => {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
};

const getBudgetText = (user: UserProfile) => {
  const min = getSafeNumber(user.budget?.min);
  const max = getSafeNumber(user.budget?.max);

  if (!min && !max) return 'Бюджет не вказано';

  return `${min.toLocaleString()} – ${max.toLocaleString()} грн`;
};

const getHousingStatusText = (
  status?: 'looking' | 'has_flat' | null,
  housing?: HousingDetails | null
) => {
  if (housing?.listing) return 'Має житло / пропонує спільну оренду';
  if (status === 'has_flat') return 'Має житло, але деталі ще не заповнені';

  return 'Шукає житло для спільної оренди';
};

const PublicProfileView: React.FC<PublicProfileViewProps> = ({
  user,
  housingDetails = null,
  onClose,
  onLike,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [compatData, setCompatData] = useState<any>(null);
  const [profileExtraData, setProfileExtraData] = useState<ProfileExtraData | null>(null);
  const [fetchedHousing, setFetchedHousing] = useState<HousingDetails | null>(housingDetails);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchProfileData = async () => {
      try {
        setLoading(true);

        const { data: compat } = await supabase
          .from('compatibility_settings')
          .select('schedule, cleanliness, noise, social')
          .eq('profile_id', user.id)
          .maybeSingle();

        if (mounted && compat) {
          setCompatData(compat);
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select(`
            has_pet,
            pet_type,
            pet_name,
            pet_description,
            phone,
            email,
            housing_status,
            profile_pet_photos(photo_url),
            profile_qualities(quality),
            profile_blocked_traits(trait)
          `)
          .eq('id', user.id)
          .maybeSingle();

        if (mounted && profile) {
          setProfileExtraData(profile as ProfileExtraData);
        }

        if (housingDetails) {
          if (mounted) setFetchedHousing(housingDetails);
        } else {
          try {
            const housing = await housingService.getHousingDetailsIfMatched(user.id);

            if (mounted) {
              setFetchedHousing(housing);
            }
          } catch (err) {
            console.error('Housing loading error:', err);

            if (mounted) {
              setFetchedHousing(null);
            }
          }
        }
      } catch (err) {
        console.error('Public profile loading error:', err);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfileData();

    return () => {
      mounted = false;
    };
  }, [user.id, housingDetails]);

  const nextPhoto = () => {
    if (!fetchedHousing || fetchedHousing.photos.length <= 1) return;

    setActivePhotoIndex((prev) =>
      prev === fetchedHousing.photos.length - 1 ? 0 : prev + 1
    );
  };

  const prevPhoto = () => {
    if (!fetchedHousing || fetchedHousing.photos.length <= 1) return;

    setActivePhotoIndex((prev) =>
      prev === 0 ? fetchedHousing.photos.length - 1 : prev - 1
    );
  };

  const compatItems = [
    {
      label: 'Режим дня',
      value: compatData?.schedule ?? user.compatibility?.schedule ?? 0,
      description: 'Наскільки збігається графік сну, навчання або роботи.',
    },
    {
      label: 'Охайність',
      value: compatData?.cleanliness ?? user.compatibility?.cleanliness ?? 0,
      description: 'Наскільки людині важливі порядок і чистота вдома.',
    },
    {
      label: 'Шумність',
      value: compatData?.noise ?? user.compatibility?.noise ?? 0,
      description: 'Рівень комфорту щодо шуму, гостей і активності вдома.',
    },
    {
      label: 'Соціальність',
      value: compatData?.social ?? user.compatibility?.social ?? 0,
      description: 'Наскільки людина любить спілкування або приватність.',
    },
  ];

  const qualities = useMemo(() => {
    const fromProfile = profileExtraData?.profile_qualities?.map((item) => item.quality) ?? [];
    const fromUser = user.qualities ?? [];

    return Array.from(new Set([...fromUser, ...fromProfile])).filter(Boolean);
  }, [profileExtraData, user.qualities]);

  const blockedTraits = useMemo(() => {
    const fromProfile = profileExtraData?.profile_blocked_traits?.map((item) => item.trait) ?? [];
    const fromUser = user.blockedTraits ?? [];

    return Array.from(new Set([...fromUser, ...fromProfile])).filter(Boolean);
  }, [profileExtraData, user.blockedTraits]);

  const dealbreakers = user.dealbreakers ?? [];
  const petPhotos = profileExtraData?.profile_pet_photos ?? [];
  const hasPet = Boolean(profileExtraData?.has_pet ?? user.hasPet);
  const housingStatus = profileExtraData?.housing_status ?? user.housingStatus ?? null;
  const hasHousing = Boolean(fetchedHousing?.listing);
  const activeHousingPhoto = fetchedHousing?.photos?.[activePhotoIndex];

  if (loading) {
    return (
      <div className="public-profile-page">
        <div className="public-profile-card public-profile-loading">
          Завантаження профілю...
        </div>
      </div>
    );
  }

  return (
    <div className="public-profile-page">
      <div className="public-profile-card">
        <button
          type="button"
          className="public-profile-back-btn"
          onClick={onClose}
        >
          ← Повернутися
        </button>

        <section className="public-profile-hero">
          <div className="public-profile-avatar-wrap">
            <img
              src={user.avatarUrl || '/img/Bohdan.png'}
              alt={user.name}
              className="public-profile-avatar"
            />
          </div>

          <div className="public-profile-hero-info">
            <span className="public-profile-kicker">Public roommate profile</span>

            <h1>
              {user.name}, {user.age}
            </h1>

            <div className="public-profile-meta-grid">
              <span>💸 {getBudgetText(user)}</span>
              <span>🏠 {getHousingStatusText(housingStatus, fetchedHousing)}</span>
              <span>🔒 Email доступний тільки після match</span>
              <span>🔒 Телефон доступний тільки після match</span>
            </div>
          </div>
        </section>

        <section className="public-profile-section public-profile-bio-section">
          <div className="public-profile-section-head">
            <h2>Про мене</h2>
            <p>Короткий опис, який користувач заповнює у своєму профілі.</p>
          </div>

          <div className="public-profile-text-box">
            {user.bio?.trim()
              ? user.bio
              : 'Користувач ще не додав опис про себе. Після заповнення профілю тут буде коротка інформація про характер, стиль життя, навчання/роботу та очікування від співмешканця.'}
          </div>
        </section>

        <section className="public-profile-grid-two">
          <div className="public-profile-info-card">
            <h3>Бажані райони</h3>
            <p>Райони, у яких користувач готовий шукати житло.</p>

            <div className="public-profile-tags">
              {user.districts.length > 0 ? (
                user.districts.map((district) => (
                  <span key={district} className="public-profile-tag good">
                    {district}
                  </span>
                ))
              ) : (
                <span className="public-profile-empty">Не вказано</span>
              )}
            </div>
          </div>

          <div className="public-profile-info-card">
            <h3>Що не підходить</h3>
            <p>Важливі red flags або небажані звички для спільного проживання.</p>

            <div className="public-profile-tags">
              {dealbreakers.length > 0 ? (
                dealbreakers.map((flag) => (
                  <span key={flag} className="public-profile-tag bad">
                    {flag}
                  </span>
                ))
              ) : (
                <span className="public-profile-empty">Немає особливих вимог</span>
              )}
            </div>
          </div>
        </section>

        <section className="public-profile-grid-two">
          <div className="public-profile-info-card">
            <h3>Мої найкращі якості</h3>
            <p>Те, що людина вважає своїми плюсами як співмешканець.</p>

            <div className="public-profile-tags">
              {qualities.length > 0 ? (
                qualities.map((quality) => (
                  <span key={quality} className="public-profile-tag quality">
                    {quality}
                  </span>
                ))
              ) : (
                <span className="public-profile-empty">Поки не заповнено</span>
              )}
            </div>
          </div>

          <div className="public-profile-info-card">
            <h3>Мої red flags</h3>
            <p>Риси або звички, про які краще знати наперед.</p>

            <div className="public-profile-tags">
              {blockedTraits.length > 0 ? (
                blockedTraits.map((trait) => (
                  <span key={trait} className="public-profile-tag warning">
                    {trait}
                  </span>
                ))
              ) : (
                <span className="public-profile-empty">Поки не заповнено</span>
              )}
            </div>
          </div>
        </section>

        <section className="public-profile-section">
          <div className="public-profile-section-head">
            <h2>Характеристики сумісності</h2>
            <p>Ці параметри допомагають зрозуміти, наскільки комфортно буде жити разом.</p>
          </div>

          <div className="public-profile-compat-grid">
            {compatItems.map(({ label, value, description }, idx) => (
              <div
                key={label}
                className="public-profile-compat-card"
                style={{
                  background: COMPAT_COLORS[idx].bg,
                  borderColor: `${COMPAT_COLORS[idx].color}66`,
                }}
              >
                <strong style={{ color: COMPAT_COLORS[idx].color }}>
                  {value}%
                </strong>

                <span>{label}</span>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="public-profile-section">
          <div className="public-profile-section-head">
            <h2>Домашні тварини</h2>
            <p>Важливо для людей з алергією або для тих, хто не готовий жити з тваринами.</p>
          </div>

          {hasPet ? (
            <div className="public-profile-pet-card">
              {petPhotos.length > 0 ? (
                <img
                  src={petPhotos[0].photo_url}
                  alt="Pet"
                  className="public-profile-pet-photo"
                />
              ) : (
                <div className="public-profile-pet-placeholder">🐾</div>
              )}

              <div>
                <h3>{profileExtraData?.pet_name || user.petName || 'Домашній улюбленець'}</h3>
                <span>{profileExtraData?.pet_type || user.petType || 'Тип тварини не вказано'}</span>
                <p>
                  {profileExtraData?.pet_description ||
                    user.petDescription ||
                    'Опис тварини ще не додано.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="public-profile-text-box">
              Без домашніх тварин.
            </div>
          )}
        </section>

        <section className="public-profile-section">
          <div className="public-profile-section-head">
            <h2>Житло</h2>
            <p>
              Якщо користувач має житло, тут показуються фото, район, ціна та адреса.
              Точна адреса відкривається тільки після взаємного match.
            </p>
          </div>

          {hasHousing && fetchedHousing?.listing ? (
            <div className="public-profile-housing-card">
              <div className="public-profile-housing-header">
                <div>
                  <span className="public-profile-housing-type">
                    {HOUSING_TYPES[fetchedHousing.listing.type]}
                  </span>

                  <h3>
                    {fetchedHousing.listing.title ||
                      HOUSING_TYPES[fetchedHousing.listing.type]}
                  </h3>
                </div>

                <div className="public-profile-housing-price">
                  {fetchedHousing.listing.price
                    ? `${fetchedHousing.listing.price.toLocaleString()} грн`
                    : 'Ціну не вказано'}
                </div>
              </div>

              {fetchedHousing.photos?.length > 0 && activeHousingPhoto && (
                <div className="public-profile-housing-carousel">
                  {fetchedHousing.photos.length > 1 && (
                    <button
                      type="button"
                      className="public-profile-carousel-btn left"
                      onClick={prevPhoto}
                    >
                      ‹
                    </button>
                  )}

                  <img
                    src={activeHousingPhoto.url}
                    alt="Housing"
                    className="public-profile-housing-photo"
                  />

                  {fetchedHousing.photos.length > 1 && (
                    <button
                      type="button"
                      className="public-profile-carousel-btn right"
                      onClick={nextPhoto}
                    >
                      ›
                    </button>
                  )}
                </div>
              )}

              <div className="public-profile-housing-details">
                <div>
                  <strong>Район</strong>
                  <span>{fetchedHousing.listing.district || 'Не вказано'}</span>
                </div>

                <div>
                  <strong>Кімнати</strong>
                  <span>{fetchedHousing.listing.rooms ?? 'Не вказано'}</span>
                </div>

                <div>
                  <strong>Площа</strong>
                  <span>
                    {fetchedHousing.listing.area
                      ? `${fetchedHousing.listing.area} м²`
                      : 'Не вказано'}
                  </span>
                </div>

                <div>
                  <strong>Комунальні</strong>
                  <span>
                    {fetchedHousing.listing.utilities
                      ? `${fetchedHousing.listing.utilities.toLocaleString()} грн`
                      : 'Не вказано'}
                  </span>
                </div>
              </div>

              <div className="public-profile-address-box">
                {fetchedHousing.canViewExactAddress ? (
                  <>
                    <strong>✅ Точна адреса</strong>
                    <p>{fetchedHousing.listing.exact_address || 'Точну адресу не вказано.'}</p>
                  </>
                ) : (
                  <>
                    <strong>📍 Приблизна адреса</strong>
                    <p>
                      {fetchedHousing.listing.approximate_address ||
                        'Приблизну адресу ще не вказано.'}
                    </p>
                    <small>🔒 Точна адреса буде доступна тільки після взаємного match.</small>
                  </>
                )}
              </div>

              {fetchedHousing.listing.description && (
                <div className="public-profile-text-box">
                  {fetchedHousing.listing.description}
                </div>
              )}

              {fetchedHousing.listing.rules && (
                <div className="public-profile-text-box">
                  <strong>Правила проживання:</strong>
                  <br />
                  {fetchedHousing.listing.rules}
                </div>
              )}
            </div>
          ) : (
            <div className="public-profile-no-housing-card">
              <h3>🏠 Користувач ще не додав житло</h3>
              <p>
                Зараз цей профіль виглядає як людина, яка шукає житло для спільної оренди.
                Якщо користувач додасть квартиру у своєму профілі, тут з’являться фото, район,
                ціна, опис і правила проживання.
              </p>
            </div>
          )}
        </section>

        {onLike && (
          <button
            type="button"
            className="public-profile-like-btn"
            onClick={onLike}
          >
            💖 Поставити лайк
          </button>
        )}
      </div>
    </div>
  );
};

export default PublicProfileView;
