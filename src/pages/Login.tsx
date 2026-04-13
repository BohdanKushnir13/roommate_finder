import React, { useState } from 'react';
import BlueComet from '../components/BlueComet'; // Імпортуємо нашу анімовану комету

interface LoginProps {
  onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const validEmail = 'admin@gmail.com';
    const validPassword = '123';

    if (email === validEmail && password === validPassword) {
      setError('');
      onLogin(); 
    } else {
      setError('Неправильний email або пароль!');
    }
  };

  return (
    /* Використовуємо порожній тег або React.Fragment, щоб комета була сусідом 
       для auth-card, а не всередині неї. Це важливо для z-index.
    */
    <>
      {/* Анімація комети на задньому плані */}
      <BlueComet />

      <div className="auth-card">
        <div className="ellipse-5-shield"></div>
        <div className="glow-dot purple"></div>
        <div className="glow-dot green"></div>

        <div className="main-shield-container">
          <img src="/img/shield.png" alt="Shield" className="main-shield-img" />
        </div>

        <h2 className="login-title">Find your perfect roommate safely</h2>
        
        <p className="login-description">
          Join the verified community of students and professionals in Lviv
        </p>

        <div className="verified-badge">
          <span className="check-icon">🛡️</span> 100% VERIFIED PROFILES
        </div>

        {error && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginBottom: '10px' }}>{error}</p>}

        <form onSubmit={handleSubmit} className="login-form">
          <input 
            type="email" 
            placeholder="Email Address" 
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input 
            type="password" 
            placeholder="Password" 
            required 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="cta-button">Enter</button>
        </form>
        
        <p className="auth-footer">
          Don't have an account? <span>Sign up</span>
        </p>
      </div>
    </>
  );
};

export default Login;