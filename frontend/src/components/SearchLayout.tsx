
import React from 'react';
import { UserProfile } from '../data/types';
import UserAvatar from './UserAvatar';
import '../styles/SearchView.css';

interface SearchLayoutProps {
  t: any;
  allUsers: UserProfile[];
  onOpenProfile: (user: UserProfile) => void;
  onOpenChat: () => void;
}

const SearchLayout: React.FC<SearchLayoutProps> = ({
  t,
  allUsers,
  onOpenProfile,
  onOpenChat,
}) => {
  return (
    <div className="search-view">
      <input
        className="search-big-input"
        placeholder={t('search.placeholder')}
      />

      <div className="search-results">
        {allUsers.map((user) => (
          <div
            key={user.id}
            className="search-result-item"
            onClick={() => onOpenProfile(user)}
            style={{ cursor: 'pointer' }}
          >
            <UserAvatar 
              src={user.avatarUrl} 
              name={user.name} 
              className="search-avatar" 
            />

            <div>
              <div className="search-name">
                {user.name}, {user.age}
              </div>

              <div className="search-district">
                {user.districts[0] || t('common.districtNotSpecified')}
              </div>
            </div>

            <button
              className="search-msg-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenChat();
              }}
            >
              💬
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SearchLayout;
