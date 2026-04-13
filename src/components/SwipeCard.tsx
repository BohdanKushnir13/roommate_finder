import React from 'react';
import { motion, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { UserProfile } from '../data/types';
import './SwipeCard.css';

interface Props {
  user: UserProfile;
  onSwipe: (direction: 'left' | 'right') => void;
}

export const SwipeCard: React.FC<Props> = ({ user, onSwipe }) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-15, 15]);
  const opacity = useTransform(x, [-150, -100, 0, 100, 150], [0, 1, 1, 1, 0]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    // Якщо користувач протягнув достатньо далеко — спрацьовує свайп
    if (info.offset.x > 100) onSwipe('right');
    else if (info.offset.x < -100) onSwipe('left');
  };

  return (
    <motion.div
      // КЛЮЧОВИЙ ФІКС: position: 'relative' дозволяє кнопкам стати нижче
      style={{ x, rotate, opacity, position: 'relative' }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      className="card-container"
    >
      <div className="swipe-card">
        <img src={user.avatarUrl} alt={user.name} className="card-image" />
        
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