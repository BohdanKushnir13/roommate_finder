import React from 'react';
import { motion, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { UserProfile } from '../data/types';
import './SwipeCard.css';

interface Props {
  user: UserProfile;
  onSwipe: (direction: 'left' | 'right') => void;
}

export const SwipeCard: React.FC<Props> = ({ user, onSwipe }) => {
  const x      = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-15, 15]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.x > 100)       onSwipe('right');
    else if (info.offset.x < -100) onSwipe('left');
  };

  return (
    <motion.div
      style={{ x, rotate, position: 'relative' }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      className="card-container"
      initial={{ scale: 0.88, opacity: 0, y: 30 }}
      animate={{ scale: 1,    opacity: 1, y: 0  }}
      transition={{ duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <div className="swipe-card">
        <img src={user.avatarUrl} alt={user.name} className="card-image" />

        <motion.div
          className="card-overlay-like"
          style={{ opacity: useTransform(x, [20, 120], [0, 1]) }}
        >
          LIKE ✓
        </motion.div>
        <motion.div
          className="card-overlay-nope"
          style={{ opacity: useTransform(x, [-20, -120], [0, 1]) }}
        >
          NOPE ✕
        </motion.div>

        {/* Мобільний overlay з інфо — видимий тільки на телефоні */}
        <div className="card-mobile-info">
          <div className="card-mobile-header">
            <h2 className="card-mobile-name">{user.name}, {user.age}</h2>
            <p className="card-mobile-bio">{user.bio}</p>
          </div>
          <div className="card-mobile-tags">
            {user.districts.map(d => (
              <span key={d} className="card-mobile-tag">{d}</span>
            ))}
          </div>
          <div className="card-mobile-lifestyle">
            <span>🌙</span><span>🐾</span><span>🚭</span><span>🎮</span>
          </div>
          <div className="card-mobile-compat">
            <div className="card-compat-row">
              <span>Schedule</span>
              <div className="card-compat-bar"><div style={{width:'82%'}} /></div>
              <span>82%</span>
            </div>
            <div className="card-compat-row">
              <span>Cleanliness</span>
              <div className="card-compat-bar"><div style={{width:'91%'}} /></div>
              <span>91%</span>
            </div>
            <div className="card-compat-row">
              <span>Noise</span>
              <div className="card-compat-bar"><div style={{width:'74%'}} /></div>
              <span>74%</span>
            </div>
          </div>
        </div>

        <div className="card-info">
          <h2 className="card-name">{user.name}, {user.age}</h2>
          <p className="card-bio">{user.bio}</p>
          <div className="card-tags">
            {user.districts.map(d => (
              <span key={d} className="tag">{d}</span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};