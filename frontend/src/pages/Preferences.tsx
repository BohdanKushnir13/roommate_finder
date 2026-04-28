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
      if (!name.trim()) throw new Error('Введи ім’я');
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

        <div className="section">
          <label className="label">Budget</label>

          <div className="budgetBox">
            <div className="flexRow">
              <span>Min</span>
              <span className="blueText">{budgetMin} грн</span>
            </div>

            <input
              className="pref-range"
              type="range"
              min="2000"
              max="30000"
              step="500"
              value={budgetMin}
              onChange={e => setBudgetMin(Number(e.target.value))}
            />

            <div className="flexRow">
              <span>Max</span>
              <span className="blueText">{budgetMax} грн</span>
            </div>

            <input
              className="pref-range"
              type="range"
              min="2000"
              max="30000"
              step="500"
              value={budgetMax}
              onChange={e => setBudgetMax(Number(e.target.value))}
            />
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
          {[
            ['Schedule', schedule, setSchedule],
            ['Cleanliness', cleanliness, setCleanliness],
            ['Noise', noise, setNoise],
            ['Social', social, setSocial],
          ].map(([label, value, setter]: any) => (
            <div key={label} className="compat-item">
              <div className="compat-item-header">
                <span className="compat-item-label">{label}</span>
                <span className="compat-item-badge">{value}%</span>
              </div>

              <input
                className="compat-range"
                type="range"
                min="0"
                max="100"
                value={value}
                onChange={e => setter(Number(e.target.value))}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="pref-map-wrap" ref={mapRef}>
        <MapPanel mode={mapMode} selectedDistricts={selDistricts} />
      </div>
    </div>
  );
};

export default Preferences;