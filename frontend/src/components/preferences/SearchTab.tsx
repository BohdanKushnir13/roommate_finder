
import React from 'react';
import MapPanel from '../MapPanel';

interface SearchTabProps {
  t: any;
  isEditing: boolean;
  markDirty: () => void;
  selDistricts: string[];
  toggleDistrict: (d: string) => void;
  budgetMin: number;
  setBudgetMin: (val: number) => void;
  budgetMax: number;
  setBudgetMax: (val: number) => void;
  toPercent: (val: number) => number;
  BUDGET_MIN_LIMIT: number;
  BUDGET_MAX_LIMIT: number;
  preferredGender: string;
  setPreferredGender: (val: string) => void;
  preferredAgeMin: number;
  setPreferredAgeMin: (val: number) => void;
  preferredAgeMax: number;
  setPreferredAgeMax: (val: number) => void;
  preferredLifestyle: string;
  setPreferredLifestyle: (val: string) => void;
  allowPets: boolean;
  setAllowPets: (val: boolean) => void;
  allowSmoking: boolean;
  setAllowSmoking: (val: boolean) => void;
  allowParties: boolean;
  setAllowParties: (val: boolean) => void;
  allowWorkFromHome: boolean;
  setAllowWorkFromHome: (val: boolean) => void;
  compatibility: any;
  updateCompatibilityValue: (key: any, val: number) => void;
  compatibilityTotal: number;
  compatibilityItems: any[];
  blockedTraits: string[];
  toggleBlockedTrait: (t: string) => void;
  searchDifficulty: any;
  DISTRICTS: string[];
  BLOCKED_TRAITS: string[];
}

const SearchTab: React.FC<SearchTabProps> = ({
  t, isEditing, markDirty, selDistricts, toggleDistrict,
  budgetMin, setBudgetMin, budgetMax, setBudgetMax, toPercent,
  BUDGET_MIN_LIMIT, BUDGET_MAX_LIMIT,
  preferredGender, setPreferredGender, preferredAgeMin, setPreferredAgeMin,
  preferredAgeMax, setPreferredAgeMax, preferredLifestyle, setPreferredLifestyle,
  allowPets, setAllowPets, allowSmoking, setAllowSmoking,
  allowParties, setAllowParties, allowWorkFromHome, setAllowWorkFromHome,
  compatibility, updateCompatibilityValue, compatibilityTotal, compatibilityItems,
  blockedTraits, toggleBlockedTrait, searchDifficulty, DISTRICTS, BLOCKED_TRAITS
}) => {
  return (
    <div className="search-people-tab">
      <div className="search-map-layout">
        <div className="search-map-left">
          <div className="section">
            <label className="label basic-label">{t('preferences.search.districtsTitle')}</label>
            <p className="search-helper-text">{t('preferences.search.districtsSub')}</p>
            <div className="chipGroup">
              {DISTRICTS.map(d => (
                <button 
                  key={d} 
                  type="button" 
                  disabled={!isEditing} 
                  className={`chip ${selDistricts.includes(d) ? 'chipBlue' : 'chipAdd'}`} 
                  onClick={() => toggleDistrict(d)}
                >{d}</button>
              ))}
            </div>
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.search.budgetTitle')}</label>
            <div className="budgetBox">
              <div className="flexRow">
                <span>{t('preferences.search.monthlyBudget')}</span>
                <span className="blueText">{budgetMin.toLocaleString()} – {budgetMax.toLocaleString()} {t('common.currency')}</span>
              </div>
              <div className="dual-slider-wrap">
                <div className="dual-slider-track">
                  <div className="dual-slider-fill" style={{ left: `${toPercent(budgetMin)}%`, right: `${100 - toPercent(budgetMax)}%` }} />
                </div>
                <input 
                  type="range" className="dual-range dual-range--min" 
                  min={BUDGET_MIN_LIMIT} max={BUDGET_MAX_LIMIT} step="500" 
                  value={budgetMin} disabled={!isEditing} 
                  onChange={e => { setBudgetMin(Math.min(Number(e.target.value), budgetMax - 500)); markDirty(); }} 
                />
                <input 
                  type="range" className="dual-range dual-range--max" 
                  min={BUDGET_MIN_LIMIT} max={BUDGET_MAX_LIMIT} step="500" 
                  value={budgetMax} disabled={!isEditing} 
                  onChange={e => { setBudgetMax(Math.max(Number(e.target.value), budgetMin + 500)); markDirty(); }} 
                />
              </div>
            </div>
          </div>
        </div>
        <div className="lviv-map-card real-map-card">
          <div className="lviv-map-header">
            <div>
              <h3>{t('preferences.search.mapTitle')}</h3>
              <p>{t('preferences.search.selectedCount', { count: selDistricts.length })}</p>
            </div>
            <span className="map-live-badge">{t('preferences.search.liveMap')}</span>
          </div>
          <div className="real-map-wrapper">
            <MapPanel mode="looking" selectedDistricts={selDistricts} />
          </div>
        </div>
      </div>

      <div className="people-criteria-card">
        <div className="criteria-card-header">
          <h3>{t('preferences.search.criteriaTitle')}</h3>
          <p>{t('preferences.search.criteriaSub')}</p>
        </div>
        <div className="criteria-grid">
          <div className="section">
            <label className="label basic-label">{t('preferences.search.preferredGender')}</label>
            <select className="search-big-input basic-input" value={preferredGender} disabled={!isEditing} onChange={e => { setPreferredGender(e.target.value); markDirty(); }}>
              <option value="any">{t('preferences.search.anyGender')}</option>
              <option value="female">{t('preferences.search.female')}</option>
              <option value="male">{t('preferences.search.male')}</option>
            </select>
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.search.ageFrom')}</label>
            <input type="number" className="search-big-input basic-input" value={preferredAgeMin} disabled={!isEditing} min={16} max={80} onChange={e => { setPreferredAgeMin(Math.min(Number(e.target.value), preferredAgeMax - 1)); markDirty(); }} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.search.ageTo')}</label>
            <input type="number" className="search-big-input basic-input" value={preferredAgeMax} disabled={!isEditing} min={17} max={90} onChange={e => { setPreferredAgeMax(Math.max(Number(e.target.value), preferredAgeMin + 1)); markDirty(); }} />
          </div>
          <div className="section">
            <label className="label basic-label">{t('preferences.search.lifestyle')}</label>
            <select className="search-big-input basic-input" value={preferredLifestyle} disabled={!isEditing} onChange={e => { setPreferredLifestyle(e.target.value); markDirty(); }}>
              <option value="calm">{t('preferences.search.lifestyleOptions.calm')}</option>
              <option value="active">{t('preferences.search.lifestyleOptions.active')}</option>
              <option value="student">{t('preferences.search.lifestyleOptions.student')}</option>
              <option value="working">{t('preferences.search.lifestyleOptions.working')}</option>
            </select>
          </div>
        </div>
        <div className="criteria-switches">
          <label className="criteria-switch"><input type="checkbox" checked={allowPets} disabled={!isEditing} onChange={e => { setAllowPets(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.pets')}</span></label>
          <label className="criteria-switch"><input type="checkbox" checked={allowSmoking} disabled={!isEditing} onChange={e => { setAllowSmoking(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.smoking')}</span></label>
          <label className="criteria-switch"><input type="checkbox" checked={allowParties} disabled={!isEditing} onChange={e => { setAllowParties(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.parties')}</span></label>
          <label className="criteria-switch"><input type="checkbox" checked={allowWorkFromHome} disabled={!isEditing} onChange={e => { setAllowWorkFromHome(e.target.checked); markDirty(); }} /><span>{t('preferences.search.switches.remote')}</span></label>
        </div>
      </div>

      <div className="people-criteria-card">
        <div className="criteria-card-header">
          <h3>{t('preferences.search.compatTitle')}</h3>
          <p>{t('preferences.search.compatSub')}</p>
        </div>
        <div className="compat-list">
          {compatibilityItems.map(item => (
            <div key={item.key} className="compat-item">
              <div className="compat-item-header">
                <div>
                  <span className="compat-item-label">{t(`profile.compatLabels.${item.key}`)}</span>
                  <p className="pref-total-hint">{t(`profile.compatDescs.${item.key}`)}</p>
                </div>
                <span className="compat-item-badge">{compatibility[item.key]}%</span>
              </div>
              <div className="pretty-range-wrap">
                <div className="compat-track">
                  <div className="compat-track-fill" style={{ width: `${compatibility[item.key]}%`, background: item.color }} />
                </div>
                <input 
                  type="range" className="compat-range" 
                  min={0} max={100} step={5} 
                  value={compatibility[item.key]} disabled={!isEditing} 
                  style={{ '--thumb-color': item.color } as React.CSSProperties} 
                  onChange={e => updateCompatibilityValue(item.key, Number(e.target.value))} 
                />
              </div>
            </div>
          ))}
        </div>
        <div className="pref-total">
          <div className="pref-total-label">{t('preferences.search.compatTotalLabel')}</div>
          <div className="pref-total-bar-wrap">
            <div className="pref-total-bar"><div className="pref-total-fill" style={{ width: `${compatibilityTotal}%` }} /></div>
            <span className="pref-total-val">{compatibilityTotal}%</span>
          </div>
          <p className="pref-total-hint">{t('preferences.search.compatTotalHint')}</p>
        </div>
      </div>

      <div className="blocked-traits-card">
        <div className="criteria-card-header">
          <h3>{t('preferences.search.blockedTitle')}</h3>
          <p>{t('preferences.search.blockedSub')}</p>
        </div>
        <div className="blocked-traits-grid">
          {BLOCKED_TRAITS.map(trait => (
            <button key={trait} type="button" disabled={!isEditing} className={`blocked-trait ${blockedTraits.includes(trait) ? 'active' : ''}`} onClick={() => toggleBlockedTrait(trait)}>
              {blockedTraits.includes(trait) ? '✓ ' : '+ '}{trait}
            </button>
          ))}
        </div>
      </div>

      <div className="difficulty-card">
        <div className="difficulty-header">
          <div><h3>{t('preferences.search.difficultyTitle')}</h3><p>{searchDifficulty.text}</p></div>
          <span className="difficulty-status">{searchDifficulty.label}</span>
        </div>
        <div className="difficulty-bars">
          {[{ label: t('preferences.search.easeLabel'), val: searchDifficulty.searchEase }, { label: t('preferences.search.flexibilityLabel'), val: searchDifficulty.criteriaFlexibility }, { label: t('preferences.search.marketMatchLabel'), val: searchDifficulty.marketMatch }].map(bar => (
            <div key={bar.label} className="difficulty-row">
              <div className="difficulty-row-top"><span>{bar.label}</span><strong>{bar.val}%</strong></div>
              <div className="difficulty-track"><div style={{ width: `${bar.val}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SearchTab;
