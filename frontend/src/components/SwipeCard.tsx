import React, { useMemo, useState } from 'react';
import { motion, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { UserProfile } from '../data/types';
import { getAvatarColor, getInitials, DEFAULT_AVATAR } from '../backend/appService';
import './SwipeCard.css';

interface ExtendedUserProfile extends UserProfile {
  profilePhotos?: string[];
}

interface Props {
  user: ExtendedUserProfile;
  onSwipe?: (direction: 'left' | 'right') => void;
  onViewProfile?: () => void;
}

const clampPercent = (value: number) => {
  return Math.max(0, Math.min(100, Math.round(value)));
};

export const SwipeCard: React.FC<Props> = ({ user, onSwipe, onViewProfile }) => {
  const { t } = useTranslation();
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const getMatchLabel = (score: number) => {
    if (score >= 85) return t('matches.labels.perfect', 'PERFECT');
    if (score >= 70) return t('matches.labels.strong', 'STRONG');
    if (score >= 50) return t('matches.labels.medium', 'MEDIUM');

    return t('matches.labels.low', 'LOW');
  };

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-15, 15]);

  const likeOpacity = useTransform(x, [20, 120], [0, 1]);
  const nopeOpacity = useTransform(x, [-20, -120], [0, 1]);

  const photos = useMemo(() => {
    const list = [
      ...(user.profilePhotos ?? []),
      user.avatarUrl,
    ].filter(Boolean);

    return Array.from(new Set(list.length > 0 ? list : [DEFAULT_AVATAR]));
  }, [user.profilePhotos, user.avatarUrl]);

  const activePhoto = photos[activePhotoIndex] || '';

  const showPreviousPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();

    setActivePhotoIndex(prev =>
      prev === 0 ? photos.length - 1 : prev - 1
    );
  };

  const showNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();

    setActivePhotoIndex(prev =>
      prev === photos.length - 1 ? 0 : prev + 1
    );
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 100) onSwipe?.('right');
    else if (info.offset.x < -100) onSwipe?.('left');
  };

  const matchScore = clampPercent(user.compatibilityScore ?? 0);
  const matchLabel = getMatchLabel(matchScore);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (matchScore / 100) * circumference;

  return (
    <motion.div
      style={{ x, rotate, position: 'relative' }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      className="card-container"
      initial={{ scale: 0.88, opacity: 0, y: 30 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <div className="swipe-card">
        <img
          src={activePhoto}
          alt={user.name}
          className="card-image"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              className="swipe-photo-arrow left"
              onClick={showPreviousPhoto}
            >
              ‹
            </button>

            <button
              type="button"
              className="swipe-photo-arrow right"
              onClick={showNextPhoto}
            >
              ›
            </button>

            <div className="swipe-photo-dots">
              {photos.map((photo, index) => (
                <button
                  key={`${photo}-${index}`}
                  type="button"
                  className={`swipe-photo-dot ${
                    index === activePhotoIndex ? 'active' : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePhotoIndex(index);
                  }}
                  aria-label={t('matches.photoAlt', { index: index + 1 })}
                />
              ))}
            </div>
          </>
        )}

        <motion.div
          className="card-overlay-like"
          style={{ opacity: likeOpacity }}
        >
          {t('matches.like', 'LIKE')} ✓
        </motion.div>

        <motion.div
          className="card-overlay-nope"
          style={{ opacity: nopeOpacity }}
        >
          {t('matches.nope', 'NOPE')} ✕
        </motion.div>

        {user.compatibilityScore !== undefined && (
          <div className="card-match-ring" aria-label={t('matches.matchScoreLabel', { score: matchScore })}>
            <svg
              className="card-match-ring-svg"
              width="100%"
              height="100%"
              viewBox="0 0 92 92"
            >
              <circle
                className="card-match-ring-bg"
                cx="46"
                cy="46"
                r={radius}
              />

              <motion.circle
                className="card-match-ring-progress"
                cx="46"
                cy="46"
                r={radius}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              />
            </svg>

            <div className="card-match-ring-content">
              <strong>{matchScore}%</strong>
              <span>{matchLabel}</span>
            </div>
          </div>
        )}

        <div className="card-info">
          <div className="card-name-row">
            <h2 className="card-name">
              {user.name}, {user.age}
            </h2>
          </div>

          <p className="card-bio">
            {user.bio || t('common.noDescription')}
          </p>

          <div className="card-tags">
            {user.districts.length > 0 ? (
              user.districts.map(district => (
                <span key={district} className="tag">
                  {district}
                </span>
              ))
            ) : (
              <span className="tag">{t('common.districtNotSpecified')}</span>
            )}
          </div>
        </div>

        {/* Mobile overlay — shown only on mobile */}
        <div className="card-mobile-overlay">
          <div className="card-mobile-overlay-info">
            <h2 className="card-mobile-overlay-name">{user.name}, {user.age}</h2>
            {user.bio && (
              <p className="card-mobile-overlay-bio">{user.bio}</p>
            )}
            <div className="card-mobile-overlay-tags">
              {user.districts.slice(0, 2).map(d => (
                <span key={d} className="card-mobile-overlay-tag">{d}</span>
              ))}
            </div>
          </div>
          {onViewProfile && (
            <button
              type="button"
              className="card-mobile-overlay-profile-btn"
              onClick={(e) => { e.stopPropagation(); onViewProfile(); }}
              aria-label="View profile"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4"/>
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
              </svg>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default SwipeCard;