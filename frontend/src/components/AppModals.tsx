
import React from 'react';
import { UserProfile } from '../data/types';
import { HousingDetails } from '../backend/housingService';
import PublicProfileView from './PublicProfileView';
import MatchHistoryView from './MatchHistoryView';

interface AppModalsProps {
  view: string;
  selectedUserForProfile: UserProfile | null;
  selectedUserHousing: HousingDetails | null;
  showMatchHistory: boolean;
  matches: string[];
  allUsers: UserProfile[];
  isLight: boolean;
  chatIdsByUser: Record<string, string>;
  onCloseProfile: () => void;
  onCloseHistory: () => void;
  onLike: (userId: string) => Promise<void>;
  onOpenChat: (userId: string) => void;
  onUnmatch: (userId: string) => Promise<void>;
}

const AppModals: React.FC<AppModalsProps> = ({
  view,
  selectedUserForProfile,
  selectedUserHousing,
  showMatchHistory,
  matches,
  allUsers,
  isLight,
  chatIdsByUser,
  onCloseProfile,
  onCloseHistory,
  onLike,
  onOpenChat,
  onUnmatch,
}) => {
  const isHiddenView = view === 'reset-password' || view === 'welcome' || view === 'email-change-confirm';

  if (isHiddenView) return null;

  return (
    <>
      {selectedUserForProfile && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 100,
            overflowY: 'auto',
            backgroundColor: 'var(--bg-base)',
          }}
        >
          <PublicProfileView
            user={selectedUserForProfile}
            housingDetails={selectedUserHousing}
            onClose={onCloseProfile}
            onLike={
              chatIdsByUser[selectedUserForProfile.id]
                ? undefined
                : () => onLike(selectedUserForProfile.id)
            }
          />
        </div>
      )}

      {showMatchHistory && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 100,
            overflowY: 'auto',
            backgroundColor: isLight ? '#f8f9fa' : '#0f172a',
          }}
        >
          <MatchHistoryView
            matchedUserIds={matches}
            allUsers={allUsers}
            onClose={onCloseHistory}
            onOpenChat={onOpenChat}
            onUnmatch={onUnmatch}
          />
        </div>
      )}
    </>
  );
};

export default AppModals;
