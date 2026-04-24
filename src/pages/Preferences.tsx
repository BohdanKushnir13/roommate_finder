import React, { useState, useEffect, useRef } from 'react';
import { animate } from 'animejs';
import './Preferences.css';
import BudgetSlider     from '../components/BudgetSlider';
import DistrictSelector from '../components/DistrictSelector';
import Dealbreakers     from '../components/Dealbreakers';
import MapPanel         from '../components/MapPanel';

interface PreferencesProps {
  onSave: () => void;
}

const Preferences: React.FC<PreferencesProps> = ({ onSave }) => {
  const [hasPet,       setHasPet]       = useState(false);
  const [mapMode,      setMapMode]       = useState<'has-flat' | 'looking'>('looking');
  const [selDistricts, setSelDistricts]  = useState(['Франківський', 'Сихівський']);

  const [schedule,    setSchedule]    = useState(75);
  const [cleanliness, setCleanliness] = useState(80);
  const [noise,       setNoise]       = useState(60);
  const [social,      setSocial]      = useState(50);

  const cardRef  = useRef<HTMLDivElement>(null);
  const midRef   = useRef<HTMLDivElement>(null);
  const mapRef   = useRef<HTMLDivElement>(null);
  const fillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const compatItems = [
    { label: 'Schedule',    value: schedule,    set: setSchedule,    color: '#6366f1' },
    { label: 'Cleanliness', value: cleanliness, set: setCleanliness, color: '#3b82f6' },
    { label: 'Noise level', value: noise,       set: setNoise,       color: '#8b5cf6' },
    { label: 'Social life', value: social,      set: setSocial,      color: '#06b6d4' },
  ];

  const getCompatLabel = (v: number) => {
    if (v >= 80) return { text: 'High priority', color: '#4ade80' };
    if (v >= 50) return { text: 'Medium',        color: '#facc15' };
    return              { text: 'Low priority',  color: '#f87171' };
  };

  useEffect(() => {
    [
      { ref: cardRef, x: -50, delay: 0   },
      { ref: midRef,  x: 0,   delay: 100 },
      { ref: mapRef,  x: 50,  delay: 200 },
    ].forEach(({ ref, x, delay }) => {
      if (!ref.current) return;
      animate(ref.current, {
        opacity:    [0, 1],
        translateX: [x, 0],
        duration:   600,
        delay,
        easing:     'easeOutCubic',
      });
    });
  }, []);

  useEffect(() => {
    fillRefs.current.forEach((el, i) => {
      if (!el) return;
      animate(el, {
        width:    ['0%', `${compatItems[i].value}%`],
        duration: 900,
        delay:    300 + i * 120,
        easing:   'easeOutCubic',
      });
    });
  }, []);

  const handleSave = (e: React.MouseEvent<HTMLButtonElement>) => {
    animate(e.currentTarget, {
      scale:    [1, 0.94, 1.04, 1],
      duration: 400,
      easing:   'easeOutElastic(1, .5)',
    });
    setTimeout(onSave, 250);
  };

  const avg = Math.round((schedule + cleanliness + noise + social) / 4);

  return (
    <div className="pref-wrapper">

      {/* ЛІВА — форма */}
      <div className="pref-card" ref={cardRef} style={{ opacity: 0 }}>
        <h1 className="pref-title">Your Preferences</h1>

        <div className="map-mode-toggle">
          <button
            className={`mode-btn ${mapMode === 'looking' ? 'active' : ''}`}
            onClick={() => setMapMode('looking')}
          >
            🔍 Шукаю квартиру
          </button>
          <button
            className={`mode-btn ${mapMode === 'has-flat' ? 'active' : ''}`}
            onClick={() => setMapMode('has-flat')}
          >
            🏠 Маю квартиру
          </button>
        </div>

        <section className="section">
          {/* ← єдина зміна: передаємо value і onChange */}
          <DistrictSelector
            value={selDistricts}
            onChange={setSelDistricts}
          />
        </section>
        <section className="section"><BudgetSlider /></section>
        <section className="section"><Dealbreakers /></section>

        <section className="section toggleBox">
          <div className="flexRow" style={{ marginBottom: 0 }}>
            <span>I have a pet</span>
            <label className="switch">
              <input type="checkbox" checked={hasPet} onChange={() => setHasPet(!hasPet)} />
              <span className="toggle" />
            </label>
          </div>
        </section>

        <button className="saveBtn" onClick={handleSave}>
          Save & start searching
        </button>
      </div>

      {/* ЦЕНТР — compatibility панель */}
      <div className="pref-panel" ref={midRef} style={{ opacity: 0 }}>
        <div className="pref-panel-header">
          <div className="pref-panel-icon">🎯</div>
          <div>
            <h2 className="pref-panel-title">Compatibility Settings</h2>
            <p className="pref-panel-sub">Set how important each factor is for you</p>
          </div>
        </div>

        <div className="compat-list">
          {compatItems.map((item, i) => {
            const badge = getCompatLabel(item.value);
            return (
              <div className="compat-item" key={item.label}>
                <div className="compat-item-header">
                  <span className="compat-item-label">{item.label}</span>
                  <span className="compat-item-badge" style={{ color: badge.color }}>{badge.text}</span>
                </div>
                <div className="compat-row">
                  <span className="compat-val-left">1</span>
                  <div className="compat-track-wrap">
                    <div className="compat-track">
                      <div
                        ref={el => { fillRefs.current[i] = el; }}
                        className="compat-track-fill"
                        style={{ width: `${item.value}%`, background: item.color }}
                      />
                    </div>
                    <input
                      type="range" min={1} max={100} value={item.value}
                      onChange={e => item.set(Number(e.target.value))}
                      className="compat-range"
                      style={{ '--thumb-color': item.color } as React.CSSProperties}
                    />
                  </div>
                  <span className="compat-val-right">100</span>
                </div>
                <div className="compat-number-row">
                  <span className="compat-number" style={{ color: item.color }}>{item.value}%</span>
                  <div className="compat-dots">
                    {[25, 50, 75].map(mark => (
                      <span key={mark} className="compat-dot"
                        style={{ opacity: item.value >= mark ? 1 : 0.2, background: item.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pref-total">
          <div className="pref-total-label">Overall match priority</div>
          <div className="pref-total-bar-wrap">
            <div className="pref-total-bar">
              <div className="pref-total-fill" style={{ width: `${avg}%` }} />
            </div>
            <span className="pref-total-val">{avg}%</span>
          </div>
          <p className="pref-total-hint">Based on your average preferences across all categories</p>
        </div>
      </div>

      {/* ПРАВА — мапа */}
      <div className="pref-map-wrap" ref={mapRef} style={{ opacity: 0 }}>
        <MapPanel mode={mapMode} selectedDistricts={selDistricts} />
      </div>

    </div>
  );
};

export default Preferences;