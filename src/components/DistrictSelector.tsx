import React, { useState } from 'react';
import './DistrictSelector.css';

const ALL_DISTRICTS = [
  'Галицький', 'Франківський', 'Сихівський', 
  'Личаківський', 'Шевченківський', 'Залізничний'
];

const DistrictSelector = () => {
  const [selected, setSelected] = useState(['Франківський', 'Сихівський']);
  const [isOpen, setIsOpen] = useState(false);

  const toggleDistrict = (district: string) => {
    if (selected.includes(district)) {
      setSelected(selected.filter(d => d !== district));
    } else {
      setSelected([...selected, district]);
    }
  };

  return (
    <div className="district-container">
      <label className="pref-label">PREFERRED DISTRICT</label>
      
      <div className="chip-group">
        {/* Кнопка відкриття списку */}
        <button 
          className={`chip add-btn ${isOpen ? 'active-btn' : ''}`} 
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? '✕ Закрити' : '+ Додати район'}
        </button>
        
        {/* Відображення обраних районів */}
        {selected.map(d => (
          <div key={d} className="chip selected-chip">
            {d} <span className="remove-icon" onClick={() => toggleDistrict(d)}>✕</span>
          </div>
        ))}
      </div>

      {/* Випадаюче меню з вибором */}
      {isOpen && (
        <div className="district-dropdown">
          {ALL_DISTRICTS.map(d => (
            <div 
              key={d} 
              className={`dropdown-item ${selected.includes(d) ? 'is-selected' : ''}`}
              onClick={() => toggleDistrict(d)}
            >
              {d}
              {selected.includes(d) && <span className="check-mark">✓</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DistrictSelector;