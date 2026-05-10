
import React, { useState } from 'react';

interface UserAvatarProps {
  src?: string;
  name?: string;
  className?: string;
  size?: number;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name = 'U',
  className = '',
  size,
  onClick,
  style,
}) => {
  const [error, setError] = useState(false);

  const initials = name
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const finalStyle: React.CSSProperties = {
    ...(size ? { width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.4}px` } : {}),
    ...style,
  };

  const isFallback = !src || error || src.includes('Bohdan.png');

  const commonStyle: React.CSSProperties = {
    flexShrink: 0,
    overflow: 'hidden',
    ...finalStyle,
  };

  if (isFallback) {
    return (
      <div 
        className={className} 
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
          color: '#ffffff',
          fontWeight: 900,
          ...commonStyle
        }} 
        onClick={onClick}
      >
        {initials || 'U'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      className={className}
      onError={() => setError(true)}
      onClick={onClick}
      style={{
        objectFit: 'cover',
        ...commonStyle,
      }}
    />
  );
};

export default UserAvatar;
