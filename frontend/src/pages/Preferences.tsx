/* Preferences.tsx */
import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import './Preferences.css';
import MapPanel from '../components/MapPanel';
import HousingForm from '../components/HousingForm';
import { profileService } from '../backend/profileService';
import { housingService, HousingStatus } from '../backend/housingService';

interface PreferencesProps {
  onSave: () => void;
}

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

const COMPAT_COLORS = [
  { color: '#6366f1', shadow: 'rgba(99,102,241,0.35)' },
  { color: '#14b8a6', shadow: 'rgba(20,184,166,0.35)' },
  { color: '#f59e0b', shadow: 'rgba(245,158,11,0.35)' },
  { color: '#ec4899', shadow: 'rgba(236,72,153,0.35)' },
];

const BUDGET_MIN_LIMIT = 2000;
const BUDGET_MAX_LIMIT = 30000;

const Preferences: React.FC<PreferencesProps> = ({ onSave }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [bio, setBio] = useState('');

  const [housingStatus, setHousingStatus] = useState<HousingStatus>('looking');
  const [hasPet, setHasPet] = useState(false);

  const [selDistricts, setSelDistricts] = useState<string[]>([]);

  const [budgetMin, setBudgetMin] = useState(8000);
  const [budgetMax, setBudgetMax] = useState(15000);

  const [schedule, setSchedule] = useState(75);
  const [cleanliness, setCleanliness] = useState(80);
  const [noise, setNoise] = useState(60);
  const [social, setSocial] = useState(50);

  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const cardRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  const age = calculateAge(birthDate);

  const mapMode = housingStatus === 'has_flat' ? 'has-flat' : 'looking';

  const toPercent = (val: number) =>
    ((val - BUDGET_MIN_LIMIT) / (BUDGET_MAX_LIMIT - BUDGET_MIN_LIMIT)) * 100;

  useEffect(() => {
    [
      { ref: cardRef, x: -50, delay: 0 },
      { ref: mapRef, x: 50, delay: 150 },
    ].forEach(({ ref, x, delay }) => {
      if (!ref.current) return;

      animate(ref.current, {
        opacity: [0, 1],
        translateX: [x, 0],
        duration: 600,
        delay,
        easing: 'easeOutCubic',
      });
    });

    loadExistingData();
  }, []);

  const loadExistingData = async () => {
    try {
      const profile = await profileService.getMyProfile();

      setName(profile.name ?? '');
      setEmail(profile.email ?? '');
      setPhone(profile.phone ?? '');
      setBirthDate(profile.birth_date ?? '');
      setBio(profile.bio ?? '');
      setHasPet(profile.has_pet ?? false);
      setBudgetMin(profile.budget_min ?? 8000);
      setBudgetMax(profile.budget_max ?? 15000);
      setAvatarUrl(profile.avatar_url ?? '');
      setHousingStatus(profile.housing_status ?? 'looking');

      setSelDistricts(
        profile.profile_districts?.map((d: any) => d.district) ?? []
      );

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
    setSelDistricts(prev =>
      prev.includes(district)
        ? prev.filter(d => d !== district)
        : [...prev, district]
    );
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);
    setAvatarUrl(preview);

    try {
      const url = await profileService.uploadAvatar(file);
      setAvatarUrl(url);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');

    try {
      if (!name.trim()) throw new Error("Введи ім'я");
      if (!email.trim()) throw new Error('Введи пошту');
      if (!phone.trim()) throw new Error('Введи телефон');
      if (!birthDate) throw new Error('Введи дату народження');
      if (age < 16) throw new Error('Мінімум 16 років');
      if (selDistricts.length === 0) throw new Error('Обери район');

      await profileService.updateProfile({
        name,
        email,
        phone,
        birth_date: birthDate,
        age,
        bio,
        avatar_url: avatarUrl,
        has_pet: hasPet,
        budget_min: budgetMin,
        budget_max: budgetMax,
        housing_status: housingStatus,
      });

      await housingService.updateHousingStatus(housingStatus);

      await profileService.updateDistricts(selDistricts);

      await profileService.updateCompatibility({
        schedule,
        cleanliness,
        noise,
        social,
      });

      setMsg('Збережено ✅');

      setTimeout(() => onSave(), 400);
    } catch (err: any) {
      setMsg(err.message || 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const compatItems = [
    { label: 'Schedule',    value: schedule,    setter: setSchedule },
    { label: 'Cleanliness', value: cleanliness, setter: setCleanliness },
    { label: 'Noise',       value: noise,       setter: setNoise },
    { label: 'Social',      value: social,      setter: setSocial },
  ];

  return (
    <div className="pref-wrapper">
      <div className="pref-card" ref={cardRef}>
        <h1 className="pref-title">Your Preferences</h1>

        <div className="section">
          <label className="label">Profile photo</label>

          <div className="avatar-upload-box">
            <div className="avatar-preview">
              {avatarUrl ? <img src={avatarUrl} alt="Avatar" /> : '👤'}
            </div>

            <label className="avatar-upload-btn">
              Upload photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} />
            </label>
          </div>
        </div>

        <div className="section">
          <label className="label">Name</label>
          <input
            className="search-big-input"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Name"
          />
        </div>

        <div className="section">
          <label className="label">Email</label>
          <input
            className="search-big-input"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email"
          />
        </div>

        <div className="section">
          <label className="label">Phone</label>
          <input
            className="search-big-input"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="Phone"
          />
        </div>

        <div className="section">
          <label className="label">Birth date</label>
          <input
            className="search-big-input"
            type="date"
            value={birthDate}
            onChange={e => setBirthDate(e.target.value)}
          />
        </div>

        <div className="section">
          <label className="label">Bio</label>
          <textarea
            className="search-big-input"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Tell something about yourself..."
            style={{ minHeight: '90px' }}
          />
        </div>

        <div className="section">
          <label className="label">Preferred districts</label>

          <div className="chipGroup">
            {[
              'Франківський',
              'Сихівський',
              'Галицький',
              'Личаківський',
              'Шевченківський',
              'Залізничний',
            ].map(district => (
              <button
                key={district}
                type="button"
                className={`chip ${
                  selDistricts.includes(district) ? 'chipBlue' : 'chipAdd'
                }`}
                onClick={() => toggleDistrict(district)}
              >
                {district}
              </button>
            ))}
          </div>
        </div>

        {/* ===== BUDGET — dual range slider ===== */}
        <div className="section">
          <label className="label">Budget</label>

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
                    left:  `${toPercent(budgetMin)}%`,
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
                onChange={e => {
                  const v = Math.min(Number(e.target.value), budgetMax - 500);
                  setBudgetMin(v);
                }}
              />
              <input
                type="range"
                className="dual-range dual-range--max"
                min={BUDGET_MIN_LIMIT}
                max={BUDGET_MAX_LIMIT}
                step="500"
                value={budgetMax}
                onChange={e => {
                  const v = Math.max(Number(e.target.value), budgetMin + 500);
                  setBudgetMax(v);
                }}
              />
            </div>
          </div>
        </div>

        <div className="section">
          <label className="housing-checkbox">
            <input
              type="checkbox"
              checked={hasPet}
              onChange={e => setHasPet(e.target.checked)}
            />
            <span>Маю тварину</span>
          </label>
        </div>

        <HousingForm
          housingStatus={housingStatus}
          onHousingStatusChange={setHousingStatus}
        />

        <button onClick={handleSave} disabled={saving} className="saveBtn">
          {saving ? 'Saving...' : 'Save profile'}
        </button>

        {msg && <p className="housing-message ok">{msg}</p>}
      </div>

      <div className="pref-panel">
        <div className="pref-panel-header">
          <div className="pref-panel-icon">⚙️</div>

          <div>
            <h3 className="pref-panel-title">Compatibility settings</h3>
            <p className="pref-panel-sub">
              These values help us calculate your roommate match percentage.
            </p>
          </div>
        </div>

        <div className="compat-list">
          {compatItems.map(({ label, value, setter }, idx) => {
            const { color, shadow } = COMPAT_COLORS[idx];
            return (
              <div key={label} className="compat-item">
                <div className="compat-item-header">
                  <span className="compat-item-label">{label}</span>
                  <span className="compat-item-badge" style={{ color }}>{value}%</span>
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
                    style={
                      {
                        '--thumb-color': color,
                        '--thumb-shadow': shadow,
                      } as React.CSSProperties
                    }
                    onChange={e => setter(Number(e.target.value))}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pref-total">
          <div className="pref-total-label">Overall compatibility score</div>
          <div className="pref-total-bar-wrap">
            <div className="pref-total-bar">
              <div
                className="pref-total-fill"
                style={{
                  width: `${Math.round((schedule + cleanliness + noise + social) / 4)}%`,
                }}
              />
            </div>
            <span className="pref-total-val">
              {Math.round((schedule + cleanliness + noise + social) / 4)}%
            </span>
          </div>
          <p className="pref-total-hint">
            Average of all 4 compatibility factors used during matching.
          </p>
        </div>
      </div>

      <div className="pref-map-wrap" ref={mapRef}>
        <MapPanel mode={mapMode} selectedDistricts={selDistricts} />
      </div>
    </div>
  );
};

export default Preferences;