import React, { useState, useEffect } from 'react';
import { UserProfile } from '../data/types';
import { supabase } from '../lib/supabaseClient';
import '../pages/Preferences.css';

interface MatchesViewProps {
  currentUserId: string;
  allUsers: UserProfile[];
  onOpenProfile: (user: UserProfile) => void;
  onAccept: (userId: string) => Promise<void>;
  onReject: (userId: string) => Promise<void>;
}

const MatchesView: React.FC<MatchesViewProps> = ({
                                                   currentUserId,
                                                   allUsers,
                                                   onOpenProfile,
                                                   onAccept,
                                                   onReject
                                                 }) => {
  const [pendingLikers, setPendingLikers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchPendingLikes = async () => {
    if (!currentUserId) return;
    setLoading(true);
    try {
      // 1. Хто лайкнув мене
      const { data: whoLikedMe } = await supabase
          .from('likes')
          .select('liker_id')
          .eq('liked_id', currentUserId);

      // 2. Кого лайкнув я (щоб відсіяти тих, з ким уже є метч)
      const { data: whoILiked } = await supabase
          .from('likes')
          .select('liked_id')
          .eq('liker_id', currentUserId);

      const myLikes = whoILiked?.map(item => item.liked_id) || [];
      const likers = whoLikedMe?.map(item => item.liker_id) || [];

      // 3. Залишаємо тільки тих, кого я ще не лайкнув
      const pendingIds = likers.filter(id => !myLikes.includes(id));

      // 4. Шукаємо їхні профілі серед усіх користувачів
      const profiles = pendingIds
          .map(id => allUsers.find(u => u.id === id))
          .filter((u): u is UserProfile => u !== undefined);

      setPendingLikers(profiles);
    } catch (err) {
      console.error('Помилка завантаження очікуючих лайків:', err);
    } finally {
      setLoading(false);
    }
  };

  // Оновлюємо список при відкритті вкладки
  useEffect(() => {
    fetchPendingLikes();
  }, [currentUserId, allUsers]);

  const handleAccept = async (userId: string) => {
    setProcessingId(userId);
    await onAccept(userId);
    await fetchPendingLikes(); // Оновлюємо список
    setProcessingId(null);
  };

  const handleReject = async (userId: string) => {
    setProcessingId(userId);
    await onReject(userId);
    await fetchPendingLikes(); // Оновлюємо список
    setProcessingId(null);
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Завантаження списку...</div>;
  }

  return (
      <div className="pref-wrapper pref-wrapper-full" style={{ padding: '20px', height: '100%', overflowY: 'auto' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

          <div style={{ marginBottom: '30px' }}>
            <h1 className="pref-title" style={{ margin: 0 }}>Вам поставили лайк</h1>
            <p className="pref-panel-sub" style={{ marginTop: '4px' }}>
              Ці люди хочуть стати вашими сусідами. Перегляньте їхні профілі та прийміть рішення.
            </p>
          </div>

          {pendingLikers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>👀</div>
                <h3>Поки що нових лайків немає</h3>
                <p>Ваш профіль бачать інші користувачі. Коли хтось вподобає вас, він з'явиться тут!</p>
              </div>
          ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: '20px'
              }}>
                {pendingLikers.map(user => (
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
                          style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', marginBottom: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />

                      <h3 style={{ margin: '0 0 4px 0', fontSize: '18px' }}>{user.name}, {user.age}</h3>

                      {/* Заготовка під відсоток метчінгу на майбутнє */}
                      <div style={{
                        background: 'rgba(99,102,241,0.1)', color: '#6366f1', padding: '4px 12px',
                        borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', marginBottom: '16px'
                      }}>
                        Сумісність: ~85%
                      </div>

                      {/* Три кнопки дій */}
                      <div style={{ display: 'flex', gap: '12px', width: '100%', justifyContent: 'center' }}>
                        {/* Відхилити */}
                        <button
                            onClick={() => handleReject(user.id)}
                            disabled={processingId === user.id}
                            title="Відхилити"
                            style={{
                              background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', borderRadius: '50%',
                              width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: processingId === user.id ? 'not-allowed' : 'pointer', fontSize: '20px', transition: 'transform 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          ✕
                        </button>

                        {/* Переглянути профіль */}
                        <button
                            onClick={() => onOpenProfile(user)}
                            title="Профіль"
                            style={{
                              background: 'rgba(99, 102, 241, 0.1)', color: '#6366f1', border: 'none', borderRadius: '50%',
                              width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', fontSize: '20px', transition: 'transform 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          👤
                        </button>

                        {/* Прийняти */}
                        <button
                            onClick={() => handleAccept(user.id)}
                            disabled={processingId === user.id}
                            title="Прийняти"
                            style={{
                              background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: 'white', border: 'none', borderRadius: '50%',
                              width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: processingId === user.id ? 'not-allowed' : 'pointer', fontSize: '20px', boxShadow: '0 4px 10px rgba(34,197,94,0.3)', transition: 'transform 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          ✓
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

export default MatchesView;