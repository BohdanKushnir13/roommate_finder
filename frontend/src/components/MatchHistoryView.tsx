import React, { useState } from 'react';
import { UserProfile } from '../data/types';
import '../pages/Preferences.css';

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
    const [loadingId, setLoadingId] = useState<string | null>(null);

    // Знаходимо профілі користувачів, з якими у нас метч
    const matchedProfiles = matchedUserIds
        .map(id => allUsers.find(u => u.id === id))
        .filter((u): u is UserProfile => u !== undefined);

    const handleUnmatch = async (userId: string) => {
        const confirm = window.confirm('Ви впевнені, що хочете видалити цей метч? Чат та повідомлення також будуть видалені.');
        if (!confirm) return;

        setLoadingId(userId);
        await onUnmatch(userId);
        setLoadingId(null);
    };

    return (
        <div className="pref-wrapper pref-wrapper-full" style={{ padding: '20px' }}>
            <div className="pref-card pref-card-full" style={{ maxWidth: '800px', margin: '0 auto' }}>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '30px' }}>
                    <div>
                        <h1 className="pref-title" style={{ margin: 0 }}>Історія метчів</h1>
                        <p className="pref-panel-sub" style={{ marginTop: '4px' }}>
                            Люди, з якими у вас виникла взаємна симпатія 💘
                        </p>
                    </div>
                    <button className="housing-cancel-edit-btn" onClick={onClose}>
                        ✕ Закрити
                    </button>
                </div>

                {matchedProfiles.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
                        <h3>Поки що немає метчів</h3>
                        <p>Продовжуйте шукати, і тут з'являться ваші сусіди!</p>
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: '20px'
                    }}>
                        {matchedProfiles.map(user => (
                            <div key={user.id} style={{
                                background: 'var(--bg-color)',
                                borderRadius: '16px',
                                padding: '20px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                textAlign: 'center',
                                border: '1px solid var(--border-color)',
                                position: 'relative'
                            }}>
                                <img
                                    src={user.avatarUrl || '/img/Bohdan.png'}
                                    alt={user.name}
                                    style={{
                                        width: '90px',
                                        height: '90px',
                                        borderRadius: '50%',
                                        objectFit: 'cover',
                                        marginBottom: '12px',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                    }}
                                />
                                <h3 style={{ margin: '0 0 4px 0', fontSize: '18px' }}>{user.name}</h3>
                                <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: 'var(--text-secondary)' }}>
                                    {user.districts[0] || 'Район не вказано'}
                                </p>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                                    <button
                                        onClick={() => onOpenChat(user.id)}
                                        style={{
                                            background: 'var(--primary-color)',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            padding: '10px',
                                            cursor: 'pointer',
                                            fontWeight: 'bold',
                                            transition: 'opacity 0.2s'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                                        onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                                    >
                                        💬 Написати
                                    </button>
                                    <button
                                        onClick={() => handleUnmatch(user.id)}
                                        disabled={loadingId === user.id}
                                        style={{
                                            background: 'transparent',
                                            color: '#ef4444',
                                            border: '1px solid #ef4444',
                                            borderRadius: '8px',
                                            padding: '10px',
                                            cursor: loadingId === user.id ? 'not-allowed' : 'pointer',
                                            fontWeight: 'bold',
                                            opacity: loadingId === user.id ? 0.5 : 1
                                        }}
                                    >
                                        {loadingId === user.id ? 'Видалення...' : '✕ Скасувати метч'}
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