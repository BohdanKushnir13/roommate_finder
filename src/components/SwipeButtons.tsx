import React, { useRef, useState } from 'react';
import { animate } from 'animejs';
import './SwipeButtons.css';

interface RoommateHistory {
  hadRoommate: boolean;
  details?: string;
}

interface SwipeButtonsProps {
  onSwipeLeft:  () => void;
  onSwipeRight: () => void;
  onOpenChat?:  () => void;
  onOpenMap?:   () => void;
  roommateHistory?: RoommateHistory;
}

const SwipeButtons: React.FC<SwipeButtonsProps> = ({
  onSwipeLeft,
  onSwipeRight,
  onOpenChat,
  onOpenMap,
  roommateHistory,
}) => {
  const dislikeRef = useRef<HTMLButtonElement | null>(null);
  const likeRef    = useRef<HTMLButtonElement | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const animateBtn = (ref: React.RefObject<HTMLButtonElement | null>, color: string) => {
    if (!ref.current) return;
    animate(ref.current, {
      scale:     [1, 1.35, 1],
      rotate:    [0, -8, 8, 0],
      boxShadow: [`0 0 0px ${color}`, `0 0 28px ${color}`, `0 0 0px ${color}`],
      duration:  420,
      easing:    'easeOutElastic(1, .5)',
    });
  };

  const handleDislike = () => {
    animateBtn(dislikeRef, 'rgba(239,68,68,0.6)');
    setTimeout(onSwipeLeft, 180);
  };

  const handleLike = () => {
    animateBtn(likeRef, 'rgba(16,185,129,0.6)');
    setTimeout(onSwipeRight, 180);
  };

  return (
    <>
      <div className="swipe-buttons">
        {/* Чат */}
        {onOpenChat && (
          <button className="btn-swipe side-btn chat-btn" onClick={onOpenChat}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        )}

        <button ref={dislikeRef} className="btn-swipe dislike" onClick={handleDislike}>
          <span className="icon">✕</span>
        </button>

        <button ref={likeRef} className="btn-swipe like" onClick={handleLike}>
          <span className="icon">✓</span>
        </button>

        {/* Три крапки — деталі про людину */}
        <button
          className="btn-swipe side-btn dots-btn"
          onClick={() => setShowDetails(v => !v)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="5"  cy="12" r="1.2" fill="currentColor"/>
            <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
            <circle cx="19" cy="12" r="1.2" fill="currentColor"/>
          </svg>
        </button>
      </div>

      {/* Деталі — випадаючий блок */}
      {showDetails && (
        <div className="details-popup">
          <button className="details-close" onClick={() => setShowDetails(false)}>✕</button>
          <h3 className="details-title">Більше про людину</h3>

          <div className="details-section">
            <span className="details-label">🏠 Досвід із сусідами</span>
            {roommateHistory?.hadRoommate ? (
              <>
                <span className="details-badge had">Мав(ла) сусіда з сайту</span>
                {roommateHistory.details && (
                  <p className="details-text">{roommateHistory.details}</p>
                )}
              </>
            ) : (
              <span className="details-badge new">Вперше шукає сусіда</span>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default SwipeButtons;