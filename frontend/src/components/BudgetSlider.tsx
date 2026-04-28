import React, { useState } from 'react';
import './BudgetSlider.css';

const BudgetSlider = () => {
  const [min, setMin] = useState(10000);
  const [max, setMax] = useState(15000);

  // Функції для обробки руху повзунків
  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), max - 500);
    setMin(value);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), min + 500);
    setMax(value);
  };

  return (
    <div className="budget-container">
      <div className="budget-header">
        <span>Monthly Budget</span>
        <span className="budget-value">{min.toLocaleString()} - {max.toLocaleString()} UAH</span>
      </div>
      
      <div className="slider-wrapper">
        {/* Справжні невидимі повзунки для керування */}
        <input 
          type="range" 
          min="2000" 
          max="30000" 
          step="500"
          value={min} 
          onChange={handleMinChange} 
          className="input-range"
        />
        <input 
          type="range" 
          min="2000" 
          max="30000" 
          step="500"
          value={max} 
          onChange={handleMaxChange} 
          className="input-range"
        />
        
        {/* Візуальна частина (як у тебе на дизайні) */}
        <div className="slider-track-custom">
          <div 
            className="slider-progress-custom" 
            style={{ 
              left: `${((min - 2000) / (30000 - 2000)) * 100}%`, 
              right: `${100 - ((max - 2000) / (30000 - 2000)) * 100}%` 
            }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default BudgetSlider;