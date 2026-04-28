import React, { useState } from 'react';
import './Dealbreakers.css';

const SUGGESTED_FLAGS = ['Smoking', 'Pet Allergy', 'Parties', 'Loud Music', 'Late Sleeper'];

const Dealbreakers = () => {
  const [flags, setFlags] = useState(['Smoking', 'Pet Allergy']);
  const [isOpen, setIsOpen] = useState(false);

  const toggleFlag = (flag: string) => {
    if (flags.includes(flag)) {
      setFlags(flags.filter(f => f !== flag));
    } else {
      setFlags([...flags, flag]);
    }
  };

  return (
    <div className="db-container">
      <label className="db-label">DEALBREAKERS</label>
      
      <div className="db-chip-group">
        <button 
          className={`db-chip db-add-btn ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? '✕ Close' : '+ Add Red Flags'}
        </button>

        {flags.map(flag => (
          <div key={flag} className="db-chip db-red-chip">
            {flag} 
            <span className="db-remove-icon" onClick={() => toggleFlag(flag)}>✕</span>
          </div>
        ))}
      </div>

      {isOpen && (
        <div className="db-dropdown">
          {SUGGESTED_FLAGS.map(flag => (
            <div 
              key={flag} 
              className={`db-dropdown-item ${flags.includes(flag) ? 'selected' : ''}`}
              onClick={() => toggleFlag(flag)}
            >
              {flag} {flags.includes(flag) && '✓'}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dealbreakers;