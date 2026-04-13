import React, { useState } from 'react';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Preferences from './pages/Preferences';
import { SwipeCard } from './components/SwipeCard';
import { MOCK_USERS } from './data/mockUsers';
import SwipeButtons from './components/SwipeButtons';
import './App.css';

type View = 'landing' | 'login' | 'preferences' | 'app';

function App() {
  const [view, setView] = useState<View>('landing');
  const [users, setUsers] = useState(MOCK_USERS);

  const isAuthenticated = view === 'preferences' || view === 'app';

  const goHome = () => {
    if (isAuthenticated) {
      setView('app');
    } else {
      setView('landing');
    }
  };

  const handleLogout = () => {
    setView('landing');
    setUsers(MOCK_USERS);
  };

  const handleSwipe = () => {
    setUsers(prev => prev.slice(1));
  };

  return (
    <div className="app-container">
      {/* --- HEADER --- */}
      <header className="navbar">
        <div className="logo" onClick={goHome}>🏠 <span>RoomMate</span></div>
        <nav>
          <button className="nav-link" onClick={goHome}>Home</button>
          
          {!isAuthenticated ? (
            <button className="login-btn-small" onClick={() => setView('login')}>
              Sign In
            </button>
          ) : (
            <div className="user-nav-group">
              <span className="user-badge">Admin</span>
              <button className="logout-link" onClick={handleLogout}>Log Out</button>
            </div>
          )}
        </nav>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="main-content">
        {view === 'landing' && <Landing onStart={() => setView('login')} />}
        
        {view === 'login' && <Login onLogin={() => setView('preferences')} />}
        
        {view === 'preferences' && <Preferences onSave={() => setView('app')} />}
        
        {view === 'app' && (
         <div className="card-stack-container">
           {users.length > 0 ? (
             <>
               <div className="swipe-left-col">
                 <div className="card-stack">
                   <SwipeCard
                     key={users[0].id}
                     user={users[0]}
                     onSwipe={handleSwipe}
                   />
                 </div>
                 <SwipeButtons
                   onSwipeLeft={handleSwipe}
                   onSwipeRight={handleSwipe}
                 />
               </div>
       
               {/* Права панель — тільки на десктопі */}
               <div className="profile-panel">
                 <div className="profile-panel-header">
                   <div className="profile-avatar-ring">
                     <img src={users[0].avatarUrl} alt={users[0].name} className="profile-avatar-thumb" />
                   </div>
                   <div>
                     <h2 className="profile-panel-name">{users[0].name}, {users[0].age}</h2>
                     <p className="profile-panel-sub">🎓 Student · Lviv</p>
                   </div>
                 </div>
       
                 <div className="profile-section">
                   <h3 className="profile-section-title">About</h3>
                   <p className="profile-panel-bio">{users[0].bio}</p>
                 </div>
       
                 <div className="profile-section">
                   <h3 className="profile-section-title">Districts</h3>
                   <div className="profile-tags">
                     {users[0].districts.map(d => (
                       <span key={d} className="profile-tag">{d}</span>
                     ))}
                   </div>
                 </div>
       
                 <div className="profile-section">
                   <h3 className="profile-section-title">Lifestyle</h3>
                   <div className="profile-stats">
                     <div className="stat-item">
                       <span className="stat-icon">🌙</span>
                       <span className="stat-label">Night owl</span>
                     </div>
                     <div className="stat-item">
                       <span className="stat-icon">🐾</span>
                       <span className="stat-label">Pet friendly</span>
                     </div>
                     <div className="stat-item">
                       <span className="stat-icon">🚭</span>
                       <span className="stat-label">Non-smoker</span>
                     </div>
                     <div className="stat-item">
                       <span className="stat-icon">🎮</span>
                       <span className="stat-label">Gamer</span>
                     </div>
                   </div>
                 </div>
       
                 <div className="profile-section">
                   <h3 className="profile-section-title">Compatibility</h3>
                   <div className="compat-bar-wrap">
                     <div className="compat-label"><span>Schedule</span><span>82%</span></div>
                     <div className="compat-bar"><div className="compat-fill" style={{width:'82%'}} /></div>
                   </div>
                   <div className="compat-bar-wrap">
                     <div className="compat-label"><span>Cleanliness</span><span>91%</span></div>
                     <div className="compat-bar"><div className="compat-fill" style={{width:'91%'}} /></div>
                   </div>
                   <div className="compat-bar-wrap">
                     <div className="compat-label"><span>Noise level</span><span>74%</span></div>
                     <div className="compat-bar"><div className="compat-fill" style={{width:'74%'}} /></div>
                   </div>
                 </div>
       
                 <button className="message-btn">✉ Send Message</button>
               </div>
             </>
           ) : (
             <div className="end-screen">
               <h3>No more roommates! 😅</h3>
               <button className="cta-button" onClick={() => setUsers(MOCK_USERS)}>Restart</button>
             </div>
           )}
         </div>
       )}
      </main>

      {/* --- FOOTER --- */}
      <footer className="footer">
        <p className="copyright">&copy; 2026 RoomMate Finder. All rights reserved.</p>
        <div className="footer-links">
          <span>About Us</span>
          <span>Terms</span>
          <span>Support</span>
        </div>
      </footer>
    </div>
  );
}

export default App;