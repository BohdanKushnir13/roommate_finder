import React, { useState, useEffect } from 'react'; // 1. Додаємо useEffect
import { UserProfile } from '../data/types';
import { housingService, HousingDetails, HousingType } from '../backend/housingService';
import { supabase } from '../lib/supabaseClient'; // 2. Імпортуємо клієнт бази даних
import '../pages/Preferences.css';
import './HousingForm.css';

interface PublicProfileViewProps {
    user: UserProfile & {
        petType?: string;
        petName?: string;
        petDescription?: string;
        petPhotoUrl?: string;
    };
    housingDetails?: HousingDetails | null;
    onClose: () => void;
    onLike?: () => void;
}

const COMPAT_COLORS = [
    { color: '#6366f1', bg: 'rgba(99,102,241,0.1)' }, // Schedule
    { color: '#14b8a6', bg: 'rgba(20,184,166,0.1)' }, // Cleanliness
    { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' }, // Noise
    { color: '#ec4899', bg: 'rgba(236,72,153,0.1)' }, // Social
];

const HOUSING_TYPES: Record<HousingType, string> = {
    apartment: 'Квартира',
    house: 'Будинок',
    room: 'Кімната',
    studio: 'Студія',
};

const PublicProfileView: React.FC<PublicProfileViewProps> = ({
                                                                 user,
                                                                 housingDetails,
                                                                 onClose,
                                                                 onLike
                                                             }) => {
    const [activePhotoIndex, setActivePhotoIndex] = useState(0);
    // 3. Створюємо стан для збереження даних з бази
    const [compatData, setCompatData] = useState<any>(null);
    const [petData, setPetData] = useState<any>(null);
    const [fetchedHousing, setFetchedHousing] = useState<HousingDetails | null>(null);

    // 4. Функція, яка звертається до БД за характеристиками
    useEffect(() => {
        const fetchProfileData = async () => {
            try {
                // 1. Отримуємо характеристики
                const { data: compat } = await supabase
                    .from('compatibility_settings')
                    .select('schedule, cleanliness, noise, social')
                    .eq('profile_id', user.id)
                    .single();

                if (compat) setCompatData(compat);

                // 2. Отримуємо дані про тваринку з таблиці profiles та фотографію
                const { data: pet, error: petError } = await supabase
                    .from('profiles')
                    .select(`
                        has_pet,
                        pet_type,
                        pet_name,
                        pet_description,
                        profile_pet_photos(photo_url)
                    `)
                    .eq('id', user.id)
                    .single();

                if (petError) {
                    console.error('Помилка завантаження тваринки:', petError.message);
                } else if (pet) {
                    setPetData(pet);
                }
                // 3. Отримуємо житло (сервіс сам перевірить метч і приховає адресу, якщо треба)
                try {
                    const housing = await housingService.getHousingDetailsIfMatched(user.id);
                    setFetchedHousing(housing);
                } catch (hError) {
                    console.error('Помилка завантаження житла:', hError);
                }

            } catch (err) {
                console.error('Помилка завантаження даних:', err);
            }
        };

        fetchProfileData();
    }, [user.id]);

    const nextPhoto = () => {
        if (!fetchedHousing || fetchedHousing.photos.length <= 1) return;
        setActivePhotoIndex((prev) => (prev + 1) % fetchedHousing.photos.length);
    };

    const prevPhoto = () => {
        if (!fetchedHousing || fetchedHousing.photos.length <= 1) return;
        setActivePhotoIndex((prev) =>
            prev === 0 ? fetchedHousing.photos.length - 1 : prev - 1
        );
    };

    // 5. Оновлюємо масив: тепер він бере дані з БД (compatData), а якщо їх ще немає — ставить 0
    const compatItems = [
        { label: 'Режим дня', value: compatData?.schedule ?? 0 },
        { label: 'Охайність', value: compatData?.cleanliness ?? 0 },
        { label: 'Шумність', value: compatData?.noise ?? 0 },
        { label: 'Соціальність', value: compatData?.social ?? 0 },
    ];

    return (
        <div className="pref-wrapper pref-wrapper-full" style={{ padding: '20px' }}>
            <div className="pref-card pref-card-full">

                <button
                    className="housing-cancel-edit-btn"
                    onClick={onClose}
                    style={{ marginBottom: '20px', alignSelf: 'flex-start' }}
                >
                    ← Повернутися
                </button>

                {/* --- ОСНОВНА ІНФОРМАЦІЯ (відображається миттєво з props, поки вантажиться БД) --- */}
                <div className="chat-profile-hero" style={{ marginBottom: '30px' }}>
                    <img
                        src={user.avatarUrl || '/img/Bohdan.png'}
                        alt={user.name}
                        className="chat-profile-avatar"
                        style={{ width: '100px', height: '100px', objectFit: 'cover' }}
                    />
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '4px' }}>
                            <h1 style={{ margin: 0 }}>{user.name}, {user.age}</h1>

                            {/* Кнопка ЛАЙКУ (Зелена галочка справа) */}
                            {onLike && (
                                <button
                                    onClick={onLike}
                                    title="Поставити лайк"
                                    style={{
                                        background: 'linear-gradient(135deg, #22c55e, #16a34a)', // Зелений колір
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '40px',
                                        height: '40px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 12px rgba(34, 197, 94, 0.35)', // Зелена тінь
                                        color: 'white',
                                        fontSize: '22px',
                                        fontWeight: 'bold',
                                        transition: 'transform 0.2s'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                >
                                    ✓
                                </button>
                            )}
                        </div>

                        <p className="profile-panel-sub" style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--primary-color)', margin: '4px 0 0 0' }}>
                            Бюджет: {user.budget.min.toLocaleString()} – {user.budget.max.toLocaleString()} грн
                        </p>
                    </div>
                </div>

                {user.bio && (
                    <div className="about-hero-box" style={{ marginBottom: '20px' }}>
                        <h3 className="about-box-title">Про мене</h3>
                        <p className="profile-bio-text">{user.bio}</p>
                    </div>
                )}

                {/* --- ТЕГИ --- */}
                <div className="about-two-columns" style={{ marginBottom: '30px' }}>
                    <div className="about-mini-card qualities-card">
                        <h3 className="about-box-title">Бажані райони</h3>
                        <div className="about-tags-list">
                            {user.districts.length > 0 ? (
                                user.districts.map(district => (
                                    <span key={district} className="about-tag good">{district}</span>
                                ))
                            ) : (
                                <span className="empty-tags-text">Не вказано</span>
                            )}
                        </div>
                    </div>

                    <div className="about-mini-card redflags-card">
                        <h3 className="about-box-title">Що не подобається</h3>
                        <div className="about-tags-list">
                            {user.dealbreakers && user.dealbreakers.length > 0 ? (
                                user.dealbreakers.map(flag => (
                                    <span key={flag} className="about-tag bad">{flag}</span>
                                ))
                            ) : (
                                <span className="empty-tags-text">Немає особливих вимог</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- ХАРАКТЕРИСТИКИ СУМІСНОСТІ (4 БЛОКИ) --- */}
                <div style={{ marginBottom: '30px' }}>
                    <h3 className="pref-panel-title" style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Характеристики</h3>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '12px'
                    }}>
                        {compatItems.map(({ label, value }, idx) => (
                            <div key={label} style={{
                                background: COMPAT_COLORS[idx].bg,
                                border: `1px solid ${COMPAT_COLORS[idx].color}40`,
                                borderRadius: '12px',
                                padding: '16px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                textAlign: 'center'
                            }}>
                <span style={{ color: COMPAT_COLORS[idx].color, fontSize: '24px', fontWeight: '800', lineHeight: '1' }}>
                  {value}%
                </span>
                                <span style={{ marginTop: '8px', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  {label}
                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* --- ІНФОРМАЦІЯ ПРО ТВАРИНКУ --- */}
                <div style={{ marginBottom: '30px' }}>
                    <h3 className="pref-panel-title" style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Домашні тварини</h3>
                    {petData?.has_pet ? (
                        <div style={{ display: 'flex', gap: '16px', background: 'var(--bg-color)', padding: '16px', borderRadius: '16px', alignItems: 'center' }}>
                            {petData.profile_pet_photos && petData.profile_pet_photos.length > 0 ? (
                                <img src={petData.profile_pet_photos[0].photo_url} alt="Pet" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }} />
                            ) : (
                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>🐾</div>
                            )}
                            <div>
                                <h4 style={{ margin: '0 0 4px 0', fontSize: '18px' }}>
                                    {petData.pet_name || 'Улюбленець'} {petData.pet_type && <span style={{ fontWeight: 'normal', color: 'var(--text-secondary)' }}>({petData.pet_type})</span>}
                                </h4>
                                {petData.pet_description && (
                                    <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>{petData.pet_description}</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div style={{ background: 'var(--bg-color)', padding: '16px', borderRadius: '12px', color: 'var(--text-secondary)', fontSize: '15px' }}>
                            Без домашніх тварин / Не вказано
                        </div>
                    )}
                </div>

                {/* --- ІНФОРМАЦІЯ ПРО ЖИТЛО --- */}
                {fetchedHousing && fetchedHousing.listing ? (
                    <div className="housing-view-card" style={{ marginTop: '20px' }}>

                        {/* Заголовок та мета-дані житла (як на фото) */}
                        <div style={{ marginBottom: '16px' }}>
                            <h2 style={{ fontSize: '24px', margin: '0 0 8px 0', color: 'var(--text-color)' }}>
                                {fetchedHousing.listing.title || `${HOUSING_TYPES[fetchedHousing.listing.type] || 'Житло'} в районі: ${fetchedHousing.listing.district}`}
                            </h2>
                            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '15px' }}>
                                {[
                                    fetchedHousing.listing.area ? `${fetchedHousing.listing.area} м²` : null,
                                    fetchedHousing.listing.rooms ? `${fetchedHousing.listing.rooms} кімн.` : null,
                                    fetchedHousing.listing.price ? `${fetchedHousing.listing.price} грн/міс` : null,
                                ].filter(Boolean).join(' · ')}
                            </p>
                        </div>

                        {/* Карусель фотографій */}
                        {fetchedHousing.photos.length > 0 ? (
                            <div className="housing-carousel" style={{ marginBottom: '20px' }}>
                                <div className="housing-carousel-main">
                                    {fetchedHousing.photos.length > 1 && (
                                        <button type="button" className="housing-carousel-arrow left" onClick={prevPhoto}>‹</button>
                                    )}
                                    <img
                                        src={fetchedHousing.photos[activePhotoIndex].url}
                                        alt="Housing"
                                        className="housing-carousel-clickable"
                                        style={{ borderRadius: '12px' }}
                                    />
                                    {fetchedHousing.photos.length > 1 && (
                                        <button type="button" className="housing-carousel-arrow right" onClick={nextPhoto}>›</button>
                                    )}
                                </div>
                                <div className="housing-carousel-meta">
                                    <span>Фото {activePhotoIndex + 1} з {fetchedHousing.photos.length}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="housing-empty-photos" style={{ marginBottom: '20px' }}>Фотографії житла відсутні</div>
                        )}

                        {/* Логіка відображення адрес */}
                        {fetchedHousing.canViewExactAddress ? (
                            <div className="housing-view-section" style={{ background: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                                <span>✅ Точна адреса (Ви друзі)</span>
                                <p>{fetchedHousing.listing.exact_address}</p>
                            </div>
                        ) : (
                            <>
                                {fetchedHousing.listing.approximate_address && (
                                    <div className="housing-view-section">
                                        <span>📍 Приблизна адреса</span>
                                        <p>{fetchedHousing.listing.approximate_address}</p>
                                    </div>
                                )}
                                <div className="housing-view-section locked-address">
                                    <span>🔒 Точна адреса прихована</span>
                                    <p>Точна адреса відкриється тільки після того, як ви взаємно лайкнете одне одного.</p>
                                </div>
                            </>
                        )}

                        {/* Опис та Правила */}
                        {fetchedHousing.listing.description && (
                            <div className="housing-view-section">
                                <span>Опис житла</span>
                                <p style={{ whiteSpace: 'pre-wrap' }}>{fetchedHousing.listing.description}</p>
                            </div>
                        )}

                        {fetchedHousing.listing.rules && (
                            <div className="housing-view-section">
                                <span>Правила проживання</span>
                                <p style={{ whiteSpace: 'pre-wrap' }}>{fetchedHousing.listing.rules}</p>
                            </div>
                        )}

                        {/* Додаткові деталі (поверх, комунальні) */}
                        <div className="housing-view-details" style={{ marginTop: '20px' }}>
                            {fetchedHousing.listing.floor && (
                                <div>
                                    <span>Поверх</span>
                                    <strong>{fetchedHousing.listing.floor}</strong>
                                </div>
                            )}
                            {fetchedHousing.listing.utilities && (
                                <div>
                                    <span>Комунальні</span>
                                    <strong>~ {fetchedHousing.listing.utilities} грн</strong>
                                </div>
                            )}
                        </div>

                    </div>
                ) : (
                    <div className="housing-private-note" style={{ marginTop: '20px' }}>
                        Користувач зараз шукає житло для спільної оренди. (Власного житла не пропонує)
                    </div>
                )}

                {/* --- КНОПКА ЛАЙКУ --- */}
                {onLike && (
                    <button
                        className="saveBtn saveBtn-wide"
                        style={{ marginTop: '30px' }}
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