import React, { useState, useRef } from 'react';
import './Preferences.css';
import BudgetSlider from '../components/BudgetSlider';
import DistrictSelector from '../components/DistrictSelector';
import Dealbreakers from '../components/Dealbreakers';

interface PreferencesProps {
  onSave: () => void;
}

const Preferences: React.FC<PreferencesProps> = ({ onSave }) => {
  const [hasPet, setHasPet] = useState(false);

  // Повзунки сумісності
  const [schedule, setSchedule]     = useState(75);
  const [cleanliness, setCleanliness] = useState(80);
  const [noise, setNoise]           = useState(60);
  const [social, setSocial]         = useState(50);

  const compatItems = [
    { label: 'Schedule',    value: schedule,    set: setSchedule,     color: '#6366f1' },
    { label: 'Cleanliness', value: cleanliness, set: setCleanliness,  color: '#3b82f6' },
    { label: 'Noise level', value: noise,       set: setNoise,        color: '#8b5cf6' },
    { label: 'Social life', value: social,      set: setSocial,       color: '#06b6d4' },
  ];

  const getCompatLabel = (v: number) => {
    if (v >= 80) return { text: 'High priority', color: '#4ade80' };
    if (v >= 50) return { text: 'Medium',        color: '#facc15' };
    return              { text: 'Low priority',  color: '#f87171' };
  };

  return (
    <div className="pref-wrapper">
      {/* ЛІВА ЧАСТИНА — форма */}
      <div className="pref-card">
        <h1 className="pref-title">Your Preferences</h1>

        <section className="section">
          <DistrictSelector />
        </section>

        <section className="section">
          <BudgetSlider />
        </section>

        <section className="section">
          <Dealbreakers />
        </section>

        <section className="section toggleBox">
          <div className="flexRow" style={{ marginBottom: 0 }}>
            <span>I have a pet</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={hasPet}
                onChange={() => setHasPet(!hasPet)}
              />
              <span className="toggle"></span>
            </label>
          </div>
        </section>

        <button className="saveBtn" onClick={onSave}>
          Save & start searching
        </button>
      </div>

      {/* ПРАВА ПАНЕЛЬ — сумісність (тільки десктоп) */}
      <div className="pref-panel">
        <div className="pref-panel-header">
          <div className="pref-panel-icon">🎯</div>
          <div>
            <h2 className="pref-panel-title">Compatibility Settings</h2>
            <p className="pref-panel-sub">Set how important each factor is for you</p>
          </div>
        </div>

        <div className="compat-list">
          {compatItems.map((item) => {
            const badge = getCompatLabel(item.value);
            return (
              <div className="compat-item" key={item.label}>
                <div className="compat-item-header">
                  <span className="compat-item-label">{item.label}</span>
                  <span className="compat-item-badge" style={{ color: badge.color }}>
                    {badge.text}
                  </span>
                </div>

                <div className="compat-row">
                  <span className="compat-val-left">1</span>
                  <div className="compat-track-wrap">
                    <div className="compat-track">
                      <div
                        className="compat-track-fill"
                        style={{ width: `${item.value}%`, background: item.color }}
                      />
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={item.value}
                      onChange={(e) => item.set(Number(e.target.value))}
                      className="compat-range"
                      style={{ '--thumb-color': item.color } as React.CSSProperties}
                    />
                  </div>
                  <span className="compat-val-right">100</span>
                </div>

                <div className="compat-number-row">
                  <span className="compat-number" style={{ color: item.color }}>
                    {item.value}%
                  </span>
                  <div className="compat-dots">
                    {[25, 50, 75].map(mark => (
                      <span
                        key={mark}
                        className="compat-dot"
                        style={{ opacity: item.value >= mark ? 1 : 0.2, background: item.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Загальна оцінка */}
        <div className="pref-total">
          <div className="pref-total-label">Overall match priority</div>
          <div className="pref-total-bar-wrap">
            <div className="pref-total-bar">
              <div
                className="pref-total-fill"
                style={{
                  width: `${Math.round((schedule + cleanliness + noise + social) / 4)}%`
                }}
              />
            </div>
            <span className="pref-total-val">
              {Math.round((schedule + cleanliness + noise + social) / 4)}%
            </span>
          </div>
          <p className="pref-total-hint">
            Based on your average preferences across all categories
          </p>
        </div>
      </div>
    </div>
  );
};

export default Preferences;