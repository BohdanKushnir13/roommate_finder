
import React from 'react';
import '../styles/Overlays.css';

interface LoadingLayoutProps {
  message?: string;
}

const LoadingLayout: React.FC<LoadingLayoutProps> = ({ 
  message = 'Завантажуємо ваш профіль та рекомендації...' 
}) => {
  return (
    <div className="app-container">
      <main className="app-loading-page">
        <div className="app-loading-card">
          <div className="app-loading-logo">
            <div className="app-loading-orbit" />
            <div className="app-loading-core" />
          </div>

          <div className="app-loading-spinner" />

          <h1>RoomMate</h1>

          <p>{message}</p>
        </div>
      </main>
    </div>
  );
};

export default LoadingLayout;
