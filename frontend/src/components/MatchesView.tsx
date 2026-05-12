import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { UserProfile } from '../data/types';
import { supabase } from '../lib/supabaseClient';
import { getAvatarColor, getInitials } from '../backend/appService';
import './MatchesView.css';

interface MatchesViewProps {
  currentUserId: string;
  allUsers: UserProfile[];
  onOpenProfile: (user: UserProfile) => void;
  onAccept: (userId: string) => Promise<void>;
  onReject: (userId: string) => Promise<void>;
  onOpenChat?: (userId: string) => void;
}

interface LikeRow {
  liker_id: string;
  created_at: string | null;
}

interface PendingUserItem {
  user: UserProfile;
  likedAt: string | null;
}

const getCompatibilityScore = (user: UserProfile): number => {
  if (typeof user.compatibilityScore === 'number') {
    return Math.round(user.compatibilityScore);
  }

  const values = [
    user.compatibility?.schedule ?? 50,
    user.compatibility?.cleanliness ?? 50,
    user.compatibility?.noise ?? 50,
    user.compatibility?.social ?? 50,
  ];

  const total = values.reduce((sum, value) => sum + value, 0);

  return Math.round(total / values.length);
};

const MatchesView: React.FC<MatchesViewProps> = ({
  currentUserId,
  allUsers,
  onOpenProfile,
  onAccept,
  onReject,
  onOpenChat,
}) => {
  const { t, i18n } = useTranslation();
  const [pendingLikes, setPendingLikes] = useState<LikeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const formatDate = (date: string | null): string => {
    if (!date) return t('matches.date.justNow', 'Щойно');

    try {
      return new Intl.DateTimeFormat(i18n.language === 'ua' ? 'uk-UA' : 'en-US', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(date));
    } catch {
      return t('matches.date.recently', 'Нещодавно');
    }
  };

  const fetchPendingLikes = async () => {
    if (!currentUserId) {
      setPendingLikes([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const { data: whoLikedMe, error: likedMeError } = await supabase
        .from('likes')
        .select('liker_id, created_at')
        .eq('liked_id', currentUserId)
        .order('created_at', { ascending: false });

      if (likedMeError) throw likedMeError;

      const { data: whoILiked, error: iLikedError } = await supabase
        .from('likes')
        .select('liked_id')
        .eq('liker_id', currentUserId);

      if (iLikedError) throw iLikedError;

      const myLikedIds = new Set(
        (whoILiked ?? []).map(item => item.liked_id)
      );

      const pending = (whoLikedMe ?? [])
        .filter(item => !myLikedIds.has(item.liker_id))
        .map(item => ({
          liker_id: item.liker_id,
          created_at: item.created_at ?? null,
        }));

      setPendingLikes(pending);
    } catch (error) {
      console.error('Помилка завантаження очікуючих лайків:', error);
      setToast(t('matches.errLoadLikes', 'Не вдалося завантажити лайки. Спробуй оновити сторінку.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingLikes();
  }, [currentUserId, allUsers]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => {
      setToast('');
    }, 3200);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const pendingUsers = useMemo<PendingUserItem[]>(() => {
    const result: PendingUserItem[] = [];

    pendingLikes.forEach(like => {
      const foundUser = allUsers.find(user => user.id === like.liker_id);

      if (foundUser) {
        result.push({
          user: foundUser,
          likedAt: like.created_at,
        });
      }
    });

    return result;
  }, [pendingLikes, allUsers]);

  const averageCompatibility = useMemo(() => {
    if (pendingUsers.length === 0) return 0;

    const total = pendingUsers.reduce((sum, item) => {
      return sum + getCompatibilityScore(item.user);
    }, 0);

    return Math.round(total / pendingUsers.length);
  }, [pendingUsers]);

  const handleAccept = async (userId: string) => {
    try {
      setProcessingId(userId);

      await onAccept(userId);

      setToast(t('matches.matchCreatedToast', 'Match створено! Тепер можна перейти до чату.'));
      await fetchPendingLikes();
    } catch (error) {
      console.error('Помилка прийняття лайку:', error);
      setToast(t('matches.errAcceptLike', 'Не вдалося прийняти лайк. Спробуй ще раз.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (userId: string) => {
    try {
      setProcessingId(userId);

      await onReject(userId);

      setToast(t('matches.likeRejectedToast', 'Лайк відхилено.'));
      await fetchPendingLikes();
    } catch (error) {
      console.error('Помилка відхилення лайку:', error);
      setToast(t('matches.errRejectLike', 'Не вдалося відхилити лайк. Спробуй ще раз.'));
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="matches-page">
        <div className="matches-loader-card">
          <Loader2 className="matches-spinner" size={38} />

          <h2>{t('matches.loadingLikes', 'Завантажуємо лайки...')}</h2>

          <p>{t('matches.checkingRoommates', 'Перевіряємо, хто хоче стати вашим сусідом.')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="matches-page">
      {toast && (
        <div className="matches-toast">
          {toast}
        </div>
      )}

      <section className="matches-hero">
        <div className="matches-hero-content">
          <div className="matches-hero-badge">
            <Heart size={18} />
            <span>Pending likes</span>
          </div>

          <h1>{t('pendingLikes.heroTitle')}</h1>

          <p>
            {t('pendingLikes.heroSub')}
          </p>

          <div className="matches-stats-grid">
            <div className="matches-stat-card">
              <strong>{pendingUsers.length}</strong>
              <span>{t('pendingLikes.stats.newLikes')}</span>
            </div>

            <div className="matches-stat-card">
              <strong>
                {averageCompatibility > 0 ? `${averageCompatibility}%` : '—'}
              </strong>
              <span>{t('pendingLikes.stats.avgCompat')}</span>
            </div>

            <div className="matches-stat-card">
              <strong>{allUsers.length}</strong>
              <span>{t('pendingLikes.stats.totalProfiles')}</span>
            </div>
          </div>
        </div>
      </section>

      {pendingUsers.length === 0 ? (
        <section className="matches-empty-card">
          <div className="matches-empty-icon">
            <Eye size={54} />
          </div>

          <span className="matches-empty-kicker">
            No new likes
          </span>

          <h2>{t('matches.noLikesTitle', 'Поки що нових лайків немає')}</h2>

          <p>
            {t('matches.noLikesSub', 'Ваш профіль бачать інші користувачі. Коли хтось вподобає вас, він з’явиться тут, і ви зможете переглянути профіль або створити match.')}
          </p>

          <div className="matches-empty-hint">
            <Sparkles size={18} />

            <span>
              {t('matches.emptyHint', 'Порада: заповнений профіль, фото та райони підвищують шанс отримати лайки.')}
            </span>
          </div>
        </section>
      ) : (
        <section className="matches-cards-grid">
          {pendingUsers.map(({ user, likedAt }) => {
            const compatibility = getCompatibilityScore(user);
            const isProcessing = processingId === user.id;

            return (
              <article key={user.id} className="matches-card">
                <div className="matches-card-decor" />

                <div className="matches-avatar-wrap">
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="matches-avatar"
                  />

                  <div className="matches-heart-badge">
                    <Heart size={16} fill="currentColor" />
                  </div>
                </div>

                <h3>
                  {user.name}, {user.age}
                </h3>

                <p className="matches-liked-date">
                  {t('matches.likedAtPrefix', 'Поставив/ла лайк:')} {formatDate(likedAt)}
                </p>

                <div className="matches-compat-box">
                  <div className="matches-compat-header">
                    <span>{t('matches.compatibility', 'Сумісність')}</span>
                    <strong>{compatibility}%</strong>
                  </div>

                  <div className="matches-compat-track">
                    <div
                      className={`matches-compat-fill matches-compat-fill-${Math.round(
                        compatibility / 10
                      ) * 10}`}
                    />
                  </div>
                </div>

                <div className="matches-info-row">
                  <span>
                    {user.districts?.[0] || t('common.districtNotSpecified')}
                  </span>

                  <span>
                    {user.budget?.min?.toLocaleString?.() || '—'}–
                    {user.budget?.max?.toLocaleString?.() || '—'} {t('common.currency', 'грн')}
                  </span>
                </div>

                <p className="matches-bio">
                  {user.bio ||
                    t('matches.noBioViewProfile', 'Користувач ще не додав опис, але ви можете переглянути повний профіль.')}
                </p>

                <div className="matches-actions">
                  <button
                    type="button"
                    className="matches-action-btn matches-reject-btn"
                    onClick={() => handleReject(user.id)}
                    disabled={isProcessing}
                    title={t('matches.rejectBtn', 'Відхилити')}
                  >
                    {isProcessing ? (
                      <Loader2 className="matches-spinner" size={20} />
                    ) : (
                      <X size={22} />
                    )}
                  </button>

                  <button
                    type="button"
                    className="matches-action-btn matches-profile-btn"
                    onClick={() => onOpenProfile(user)}
                    disabled={isProcessing}
                    title={t('matches.viewProfileBtn', 'Переглянути профіль')}
                  >
                    <Eye size={21} />
                  </button>

                  <button
                    type="button"
                    className="matches-action-btn matches-accept-btn"
                    onClick={() => handleAccept(user.id)}
                    disabled={isProcessing}
                    title={t('matches.acceptBtn', 'Прийняти')}
                  >
                    {isProcessing ? (
                      <Loader2 className="matches-spinner" size={20} />
                    ) : (
                      <Check size={24} />
                    )}
                  </button>

                  {onOpenChat && (
                    <button
                      type="button"
                      className="matches-action-btn matches-chat-btn"
                      onClick={() => onOpenChat(user.id)}
                      disabled={isProcessing}
                      title={t('matches.writeBtn', '💬 Write')}
                    >
                      <MessageCircle size={21} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};

export default MatchesView;
