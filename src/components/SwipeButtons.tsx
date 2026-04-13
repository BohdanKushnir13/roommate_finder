import React from 'react';
import './SwipeButtons.css';

interface SwipeButtonsProps {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

const SwipeButtons: React.FC<SwipeButtonsProps> = ({ onSwipeLeft, onSwipeRight }) => {
  return (
    <div className="swipe-buttons">
      <button className="btn-swipe dislike" onClick={onSwipeLeft}>
        <span className="icon">✕</span>
      </button>
      
      <button className="btn-swipe like" onClick={onSwipeRight}>
        <span className="icon">✓</span>
      </button>
    </div>
  );
};

export default SwipeButtons;