
import React from 'react';
import { Users, RefreshCw, Sparkles } from 'lucide-react';
import { UserProfile } from '../data/types';
import { CompatibilityDetails } from '../backend/matchService';
import { SwipeCard } from './SwipeCard';
import SwipeButtons from './SwipeButtons';
import MapPanel from './MapPanel';
import UserAvatar from './UserAvatar';

interface SwipeLayoutProps {
  users: UserProfile[];
  currentUser: UserProfile | null;
  currentMatchDetails: CompatibilityDetails | null;
  t: any;
  getMatchLevelText: (score: number, t: any) => string;
  matches: string[];
  allUsers: UserProfile[];
  pendingLikesCount: number;
  handleSwipe: (dir?: 'left' | 'right') => Promise<void>;
  setTab: (tab: any) => void;
  setView: (view: any) => void;
  handleOpenPublicProfile: (user: UserProfile) => void;
}

const SwipeLayout: React.FC<SwipeLayoutProps> = ({
  users,
  currentUser,
  currentMatchDetails,
  t,
  getMatchLevelText,
  matches,
  allUsers,
  pendingLikesCount,
  handleSwipe,
  setTab,
  setView,
  handleOpenPublicProfile,
}) => {
  return (
    <div className="swipe-layout">
      {users.length > 0 && currentUser ? (
        <>
          <div className="swipe-profile-panel">
            <div className="profile-panel-header">
              <div className="profile-avatar-ring">
                <UserAvatar 
                  src={currentUser.avatarUrl} 
                  name={currentUser.name} 
                  className="profile-avatar-thumb" 
                />
              </div>

              <div>
                <h2 className="profile-panel-name">
                  {currentUser.name}, {currentUser.age}
                </h2>

                <p className="profile-panel-sub">
                  🎓 Student · Lviv
                </p>
              </div>
            </div>

            <div className="profile-section">
              <h3 className="profile-section-title">{t('profile.aboutMe')}</h3>

              <p className="profile-panel-bio">
                {currentUser.bio || t('common.noDescription')}
              </p>
            </div>

            <div className="profile-section">
              <h3 className="profile-section-title">{t('profile.districtsTitle')}</h3>

              <div className="profile-tags">
                {currentUser.districts.length > 0 ? (
                  currentUser.districts.map((district) => (
                    <span key={district} className="profile-tag">
                      {district}
                    </span>
                  ))
                ) : (
                  <span className="profile-tag">{t('common.districtNotSpecified')}</span>
                )}
              </div>
            </div>

            {currentMatchDetails && (
              <div className="profile-section match-explain-section">
                <div className="match-explain-head">
                  <div>
                    <h3 className="profile-section-title">{t('profile.whyMatchTitle')}</h3>

                    <p className="match-explain-sub">
                      {getMatchLevelText(currentMatchDetails.totalScore, t)} {t('profile.goodMatchWith').split(' ').slice(-1)[0] === 'з' ? 'з' : 'with'} {currentUser.name}.
                    </p>
                  </div>

                  <div className="match-mini-score">
                    <strong>{currentMatchDetails.totalScore}%</strong>
                    <span>MATCH</span>
                  </div>
                </div>

                <div className="match-breakdown-list">
                  {currentMatchDetails.breakdown.map((item) => (
                    <div key={item.key} className="match-breakdown-item">
                      <div className="match-breakdown-top">
                        <span>{item.label}</span>
                        <strong>{item.score}%</strong>
                      </div>

                      <div className="match-breakdown-bar">
                        <div
                          className="match-breakdown-fill"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>

                      <p className="match-breakdown-description">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>

                {currentMatchDetails.reasons.length > 0 && (
                  <div className="match-reason-box match-reason-box-good">
                    <h4>{t('matches.breakdown.whatMatches')}</h4>

                    {currentMatchDetails.reasons.slice(0, 4).map((reason) => (
                      <p key={reason}>✓ {reason}</p>
                    ))}
                  </div>
                )}

                {currentMatchDetails.warnings.length > 0 && (
                  <div className="match-reason-box match-reason-box-warning">
                    <h4>{t('matches.breakdown.whatMightNotFit')}</h4>

                    {currentMatchDetails.warnings.slice(0, 3).map((warning) => (
                      <p key={warning}>⚠ {warning}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              className="message-btn pro-profile-btn"
              onClick={() => handleOpenPublicProfile(currentUser)}
            >
              {t('matches.breakdown.learnMore', { name: currentUser.name })}
            </button>
          </div>

          <div className="swipe-center-col">
            <div className="card-stack">
              <SwipeCard
                key={currentUser.id}
                user={currentUser}
                onSwipe={handleSwipe}
              />
            </div>

            <SwipeButtons
              onSwipeLeft={() => handleSwipe('left')}
              onSwipeRight={() => handleSwipe('right')}
              onOpenChat={() => setTab('chats')}
              onOpenMap={() => setTab('map')}
            />
          </div>

          <div className="swipe-map-col">
            <MapPanel
              mode="looking"
              selectedDistricts={currentUser.districts}
            />
          </div>
        </>
      ) : (
        <div className="empty-state-container">
          <div className="empty-state-card">
            <div className="empty-state-icon">
              <Users size={52} strokeWidth={2.2} />
            </div>

            <span className="empty-state-kicker">
              ROOMMATE DISCOVERY
            </span>

            <h2>No more roommate suggestions right now</h2>

            <p>
              You've viewed all currently available roommate profiles.
              New recommendations will appear automatically when more
              compatible users join or update their profiles.
            </p>

            <div className="empty-state-info-grid">
              <div className="empty-state-info-card">
                <strong>{matches.length}</strong>
                <span>Current Matches</span>
              </div>

              <div className="empty-state-info-card">
                <strong>{allUsers.length}</strong>
                <span>Total Profiles</span>
              </div>

              <div className="empty-state-info-card">
                <strong>{pendingLikesCount}</strong>
                <span>Pending Likes</span>
              </div>
            </div>

            <div className="empty-state-actions">
              <button
                className="empty-state-button primary"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={18} />
                <span>Refresh Recommendations</span>
              </button>

              <button
                className="empty-state-button secondary"
                onClick={() => setView('my-profile')}
              >
                <Sparkles size={18} />
                <span>Improve My Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SwipeLayout;
