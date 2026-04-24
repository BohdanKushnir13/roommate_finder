import React, { useState } from 'react';
import './DistrictSelector.css';

const ALL_DISTRICTS = [
  'Галицький', 'Франківський', 'Сихівський', 
  'Личаківський', 'Шевченківський', 'Залізничний'
];

interface Props {
  value: string[];
  onChange: (districts: string[]) => void;
}

const DistrictSelector: React.FC<Props> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleDistrict = (district: string) => {
    if (value.includes(district)) {
      onChange(value.filter(d => d !== district));
    } else {
      onChange([...value, district]);
    }
  };

  return (
    <div className="district-container">
      <label className="pref-label">PREFERRED DISTRICT</label>
      
      <div className="chip-group">
        <button 
          className={`chip add-btn ${isOpen ? 'active-btn' : ''}`} 
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? '✕ Закрити' : '+ Додати район'}
        </button>
        
        {value.map(d => (
          <div key={d} className="chip selected-chip">
            {d} <span className="remove-icon" onClick={() => toggleDistrict(d)}>✕</span>
          </div>
        ))}
      </div>

      {isOpen && (
        <div className="district-dropdown">
          {ALL_DISTRICTS.map(d => (
            <div 
              key={d} 
              className={`dropdown-item ${value.includes(d) ? 'is-selected' : ''}`}
              onClick={() => toggleDistrict(d)}
            >
              {d}
              {value.includes(d) && <span className="check-mark">✓</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DistrictSelector;