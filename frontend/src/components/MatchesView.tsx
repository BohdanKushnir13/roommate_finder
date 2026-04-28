import React, { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { UserProfile } from '../data/types';
import './MatchesView.css';

interface Props {
  matchedUserIds: string[];
  allUsers:       UserProfile[];
  onOpenChat:     (userId: string) => void;
}

const MatchesView: React.FC<Props> = ({ matchedUserIds, allUsers, onOpenChat }) => {
  const matched  = allUsers.filter(u => matchedUserIds.includes(u.id));
  const gridRef  = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (titleRef.current) {
      animate(titleRef.current, {
        opacity:    [0, 1],
        translateY: [-20, 0],
        duration:   500,
        easing:     'easeOutCubic',
      });
    }
  }, []);

  useEffect(() => {
    if (!gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('.match-card');
    if (cards.length === 0) return;
    animate(cards, {
      opacity:    [0, 1],
      scale:      [0.75, 1],
      translateY: [24, 0],
      delay:      stagger(90, { start: 100 }),
      duration:   520,
      easing:     'easeOutBack',
    });
  }, [matched.length]);

  const handleCardHover = (el: HTMLDivElement, enter: boolean) => {
    animate(el, {
      scale:    enter ? 1.05 : 1,
      duration: 220,
      easing:   'easeOutCubic',
    });
  };

  const handleChatBtn = (e: React.MouseEvent<HTMLButtonElement>, userId: string) => {
    animate(e.currentTarget, {
      scale:    [1, 0.9, 1.08, 1],
      duration: 300,
      easing:   'easeOutElastic(1, .6)',
    });
    setTimeout(() => onOpenChat(userId), 150);
  };

  return (
    <div className="matches-view">
      <div className="matches-header">
        <h2 ref={titleRef} style={{ opacity: 0 }}>YOUR MATCHES</h2>
        <p>{matched.length} people liked you</p>
      </div>

      <div className="matches-grid" ref={gridRef}>
        {matched.map(user => (
          <div
            key={user.id}
            className="match-card"
            style={{ opacity: 0 }}
            onMouseEnter={e => handleCardHover(e.currentTarget as HTMLDivElement, true)}
            onMouseLeave={e => handleCardHover(e.currentTarget as HTMLDivElement, false)}
          >
            <div className="match-img-wrap">
              <img src={user.avatarUrl} alt={user.name} className="match-img" />
              <div className="match-overlay">
                <button className="match-chat-btn" onClick={e => handleChatBtn(e, user.id)}>
                  💬 Write Message
                </button>
              </div>
            </div>
            <div className="match-info">
              <span className="match-name">{user.name}, {user.age}</span>
              <span className="match-district">{user.districts[0]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MatchesView;