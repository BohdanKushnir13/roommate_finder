import React, { useState } from 'react';
import './BudgetSlider.css';

const BudgetSlider = () => {
  const [min, setMin] = useState(10000);
  const [max, setMax] = useState(15000);

  const RANGE_MIN = 2000;
  const RANGE_MAX = 30000;

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), max - 500);
    setMin(value);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), min + 500);
    setMax(value);
  };

  const toPercent = (val: number) =>
    ((val - RANGE_MIN) / (RANGE_MAX - RANGE_MIN)) * 100;

  return (
    <div className="budget-container">
      <div className="budget-header">
        <span>Monthly Budget</span>
        <span className="budget-value">
          {min.toLocaleString()} - {max.toLocaleString()} UAH
        </span>
      </div>

      <div className="slider-wrapper">
        <div className="slider-track-custom">
          <div
            className="slider-progress-custom"
            style={{
              left: `${toPercent(min)}%`,
              right: `${100 - toPercent(max)}%`,
            }}
          />
        </div>

        <input
          type="range"
          min={RANGE_MIN}
          max={RANGE_MAX}
          step="500"
          value={min}
          onChange={handleMinChange}
          className="input-range input-range--min"
        />
        <input
          type="range"
          min={RANGE_MIN}
          max={RANGE_MAX}
          step="500"
          value={max}
          onChange={handleMaxChange}
          className="input-range input-range--max"
        />
      </div>
    </div>
  );
};

export default BudgetSlider;