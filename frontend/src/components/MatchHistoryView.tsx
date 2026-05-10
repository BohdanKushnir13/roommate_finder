import React, { useState } from 'react';
import { UserProfile } from '../data/types';
import { useTranslation } from 'react-i18next';
import UserAvatar from './UserAvatar';
import './MatchHistoryView.css';

interface MatchHistoryViewProps {
    matchedUserIds: string[];
    allUsers: UserProfile[];
    onClose: () => void;
    onOpenChat: (userId: string) => void;
    onUnmatch: (userId: string) => void;
}

const MatchHistoryView: React.FC<MatchHistoryViewProps> = ({
    matchedUserIds,
    allUsers,
    onClose,
    onOpenChat,
    onUnmatch
}) => {
    const { t } = useTranslation();
    const [loadingId, setLoadingId] = useState<string | null>(null);

    const matchedProfiles = matchedUserIds
        .map(id => allUsers.find(u => u.id === id))
        .filter((u): u is UserProfile => u !== undefined);

    const handleUnmatch = async (userId: string) => {
        const confirmed = window.confirm(t('matches.unmatchConfirm'));
        if (!confirmed) return;

        setLoadingId(userId);
        await onUnmatch(userId);
        setLoadingId(null);
    };

    return (
        <div className="mh-wrapper">
            <div className="mh-card">

                <div className="mh-header">
                    <div>
                        <h1 className="mh-title">{t('matches.title')}</h1>
                        <p className="mh-subtitle">{t('matches.subtitle')}</p>
                    </div>
                    <button className="mh-close-btn" onClick={onClose}>
                        {t('matches.close')}
                    </button>
                </div>

                {matchedProfiles.length === 0 ? (
                    <div className="mh-empty">
                        <div className="mh-empty-icon">📭</div>
                        <h3>{t('matches.noMatches')}</h3>
                        <p>{t('matches.noMatchesSub')}</p>
                    </div>
                ) : (
                    <div className="mh-grid">
                        {matchedProfiles.map(user => (
                            <div key={user.id} className="mh-user-card">
                                <UserAvatar 
                                    src={user.avatarUrl} 
                                    name={user.name} 
                                    className="mh-avatar" 
                                />
                                <h3 className="mh-user-name">{user.name}</h3>
                                <p className="mh-user-district">
                                    {user.districts[0] || t('matches.noDistrict')}
                                </p>
                                <div className="mh-actions">
                                    <button
                                        className="mh-write-btn"
                                        onClick={() => onOpenChat(user.id)}
                                    >
                                        {t('matches.writeBtn')}
                                    </button>
                                    <button
                                        className="mh-unmatch-btn"
                                        onClick={() => handleUnmatch(user.id)}
                                        disabled={loadingId === user.id}
                                    >
                                        {loadingId === user.id ? t('matches.deleting') : t('matches.unmatchBtn')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MatchHistoryView;