
import React from 'react';
import { User, Sparkles } from 'lucide-react';

interface UserPlaceholderImageProps {
  name?: string;
  className?: string;
}

const UserPlaceholderImage: React.FC<UserPlaceholderImageProps> = ({
  name = 'User',
  className = 'card-image',
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative blobs */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          left: '-10%',
          width: '50%',
          height: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-10%',
          right: '-10%',
          width: '50%',
          height: '50%',
          background: 'radial-gradient(circle, rgba(20, 184, 166, 0.1) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />

      <div
        style={{
          width: '140px',
          height: '140px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '24px',
          boxShadow: '0 0 40px rgba(0,0,0,0.2)',
          zIndex: 2,
        }}
      >
        <User size={72} color="rgba(255,255,255,0.2)" strokeWidth={1.5} />
      </div>

      <div style={{ textAlign: 'center', zIndex: 2, padding: '0 20px' }}>
        <h3
          style={{
            fontSize: '1.4rem',
            fontWeight: 900,
            color: 'rgba(255,255,255,0.8)',
            marginBottom: '8px',
          }}
        >
          {name}
        </h3>
        <p
          style={{
            fontSize: '0.9rem',
            color: 'rgba(148, 163, 184, 0.6)',
            maxWidth: '240px',
            lineHeight: 1.5,
          }}
        >
          Цей користувач ще не додав фото до свого профілю
        </p>
      </div>

      <div
        style={{
          marginTop: '32px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          borderRadius: '999px',
          background: 'rgba(99, 102, 241, 0.1)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          zIndex: 2,
        }}
      >
        <Sparkles size={14} color="#a78bfa" />
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 800,
            color: '#a78bfa',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}
        >
          No Photo Yet
        </span>
      </div>
    </div>
  );
};

export default UserPlaceholderImage;
