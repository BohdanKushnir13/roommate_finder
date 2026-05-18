import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChatThread, UserProfile } from '../data/types';
import { DEFAULT_AVATAR } from '../backend/appService';
import './ChatView.css';

interface Props {
  threads: ChatThread[];
  users: UserProfile[];
  initialUserId?: string | null;
  onSendMessage: (userId: string, text: string) => void;
  onlineUsers: string[];
  onReadMessages: (threadId: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onOpenProfile: (user: UserProfile) => void;
}

const normalizeText = (value: string) => {
  return value
    .trim()
    .toLowerCase()
    .replace(/ї/g, 'і')
    .replace(/ё/g, 'е');
};

const hasKeyword = (values: string[], keywords: string[]) => {
  const normalizedValues = values.map(normalizeText);
  const normalizedKeywords = keywords.map(normalizeText);

  return normalizedValues.some(value =>
    normalizedKeywords.some(keyword => value.includes(keyword))
  );
};

const getSafeDate = (date: Date | string) => {
  return date instanceof Date ? date : new Date(date);
};

const ChatView: React.FC<Props> = ({
  threads,
  users,
  initialUserId,
  onSendMessage,
  onlineUsers = [],
  onReadMessages,
  onDeleteMessage,
  onOpenProfile,
}) => {
  const { t, i18n } = useTranslation();
  const [activeThread, setActiveThread] = useState<string | null>(
    initialUserId ?? threads[0]?.userId ?? null
  );

  useEffect(() => {
    if (initialUserId) {
      setActiveThread(initialUserId);
      setMobileShowThread(true);
    }
  }, [initialUserId]);

  const [mobileShowThread, setMobileShowThread] = useState(!!initialUserId);
  const [input, setInput] = useState('');
  const [contextMenuMsgId, setContextMenuMsgId] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);

  const getUserById = (id: string) => users.find(user => user.id === id);

  const activeThreadData = threads.find(thread => thread.userId === activeThread);
  const activeMessages = activeThreadData?.messages ?? [];
  const activeUser = activeThread ? getUserById(activeThread) : null;

  const getCompatibilityLevel = (score?: number) => {
    const value = score ?? 0;
    if (value >= 85) return t('matches.levels.veryStrong');
    if (value >= 70) return t('matches.levels.good');
    if (value >= 50) return t('matches.levels.medium');
    return t('matches.levels.needCheck');
  };

  const getBudgetText = (user: UserProfile) => {
    const min = user.budget?.min ?? 0;
    const max = user.budget?.max ?? 0;
    if (!min || !max) return t('profile.budgetNotSpecified');
    return `${min.toLocaleString()}–${max.toLocaleString()} ${t('common.currency', 'грн')}`;
  };

  const getMatchedQualities = (user: UserProfile) => {
    const qualities: string[] = [];
    if (user.compatibilityScore !== undefined) {
      qualities.push(`${t('matches.compatibility')}: ${user.compatibilityScore}%`);
    }
    if (user.districts.length > 0) {
      qualities.push(`${t('common.districts')}: ${user.districts.slice(0, 2).join(', ')}`);
    }
    qualities.push(getBudgetText(user));
    if (user.hasPet) qualities.push(t('common.pets'));
    return Array.from(new Set(qualities));
  };

  const getPossibleRedFlags = (user: UserProfile) => {
    const redFlags: string[] = [];
    const dealbreakers = user.dealbreakers ?? [];
    dealbreakers.forEach(flag => { if (flag.trim()) redFlags.push(flag); });

    if (user.hasPet && hasKeyword(dealbreakers, ['алергія', 'алергія на тварин', 'без тварин', 'не можу з тваринами', 'pet allergy', 'allergy'])) {
      redFlags.push(t('matches.warnings.petDiscussion'));
    }
    return Array.from(new Set(redFlags));
  };

  const filteredThreads = useMemo(() => {
    const query = normalizeText(searchValue);
    if (!query) return threads;
    return threads.filter(thread => {
      const user = getUserById(thread.userId);
      const lastMessage = thread.messages[thread.messages.length - 1];
      return (
        normalizeText(user?.name ?? '').includes(query) ||
        normalizeText(lastMessage?.text ?? '').includes(query)
      );
    });
  }, [threads, searchValue, users]);

  const matchedQualities = activeUser ? getMatchedQualities(activeUser) : [];
  const possibleRedFlags = activeUser ? getPossibleRedFlags(activeUser) : [];

  useEffect(() => {
    const handleClickOutside = () => setContextMenuMsgId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  useEffect(() => {
    if (activeThread) {
      onReadMessages(activeThread);
    }
  }, [activeThread, activeMessages.length, onReadMessages]);

  useEffect(() => {
    if (!activeThread && threads.length > 0 && !initialUserId) {
      setActiveThread(threads[0].userId);
    }
    if (activeThread && !threads.some(thread => thread.userId === activeThread)) {
      setActiveThread(initialUserId ?? threads[0]?.userId ?? null);
    }
  }, [threads, activeThread, initialUserId]);

  const handleSend = () => {
    if (!input.trim() || !activeThread) return;
    onSendMessage(activeThread, input.trim());
    setInput('');
  };

  const formatMessageTime = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);
    return date.toLocaleTimeString(i18n.language === 'ua' ? 'uk-UA' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDateLabel = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return t('matches.date.today', 'Сьогодні');
    if (date.toDateString() === yesterday.toDateString()) return t('matches.date.yesterday', 'Вчора');

    return date.toLocaleDateString(i18n.language === 'ua' ? 'uk-UA' : 'en-US', {
      day: 'numeric',
      month: 'long',
    });
  };

  const formatThreadTime = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return formatMessageTime(date);
    return getDateLabel(date);
  };

  return (
    <div className={`chat-layout ${mobileShowThread ? 'mobile-thread-open' : ''}`}>
      <aside className="chat-list-col">
        <div className="chat-list-header">
          <div>
            <span className="chat-kicker">{t('chats.kicker')}</span>
            <h2>{t('chats.title')}</h2>
          </div>
          <span className="chat-count">{threads.length}</span>
        </div>

        <div className="chat-search-wrap">
          <input
            className="chat-search"
            placeholder={t('chats.searchPlaceholder')}
            value={searchValue}
            onChange={event => setSearchValue(event.target.value)}
          />
        </div>

        <div className="chat-threads">
          {filteredThreads.length === 0 && (
            <div className="chat-empty">{t('chats.noChats')}</div>
          )}

          {filteredThreads.map(thread => {
            const user = getUserById(thread.userId);
            if (!user) return null;
            const last = thread.messages[thread.messages.length - 1];
            const isActive = activeThread === thread.userId;
            const unreadCount = thread.messages.filter(m => m.senderId !== 'me' && !m.isRead).length;

            return (
              <button
                type="button"
                key={thread.userId}
                className={`chat-thread-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setActiveThread(thread.userId);
                  setMobileShowThread(true);
                }}
              >
                <div className="thread-avatar-wrap">
                  <img src={user.avatarUrl || DEFAULT_AVATAR} alt={user.name} className="thread-avatar" />
                  {onlineUsers.includes(thread.userId) && <span className="thread-online-dot" />}
                </div>

                <div className="thread-info">
                  <div className="thread-top">
                    <span className="thread-name">{user.name}</span>
                    <div className="thread-meta">
                      <span className="thread-time">
                        {last ? formatThreadTime(last.timestamp) : t('chats.new', 'Новий')}
                      </span>
                      {unreadCount > 0 && <span className="thread-unread-badge">{unreadCount}</span>}
                    </div>
                  </div>
                  <p className="thread-last">
                    {last ? (
                      <>{last.senderId === 'me' ? t('chats.you', 'Ти: ') : ''}{last.text}</>
                    ) : (
                      <span>{t('chats.noMessages', 'Немає повідомлень')}</span>
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <main className="chat-right-col">
        {activeThread && activeUser ? (
          <>
            <div className="chat-room-header">
              <button className="chat-back-btn" aria-label="Назад до чатів" onClick={() => setMobileShowThread(false)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11 14L6 9L11 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <img src={activeUser.avatarUrl || DEFAULT_AVATAR} alt={activeUser.name} className="chat-room-avatar" onClick={() => onOpenProfile(activeUser)} style={{ cursor: 'pointer' }} />
              <div>
                <div className="chat-room-name">{activeUser.name}, {activeUser.age}</div>
                <div className={`chat-room-status ${onlineUsers.includes(activeThread) ? 'is-online' : 'is-offline'}`}>
                  {onlineUsers.includes(activeThread) ? t('common.online', 'онлайн') : t('common.offline', 'офлайн')}
                </div>
              </div>
            </div>

            <div className="chat-messages">
              {activeMessages.map((message, index) => {
                const prevMessage = activeMessages[index - 1];
                const showDateSeparator = index === 0 || getSafeDate(message.timestamp).toDateString() !== getSafeDate(prevMessage.timestamp).toDateString();

                return (
                  <React.Fragment key={message.id}>
                    {showDateSeparator && <div className="chat-date-separator">{getDateLabel(message.timestamp)}</div>}
                    <div className={`chat-bubble-wrap ${message.senderId === 'me' ? 'me' : 'them'}`}>
                      {message.senderId !== 'me' && (
                        <img src={activeUser.avatarUrl || DEFAULT_AVATAR} className="bubble-avatar" alt="" onClick={() => onOpenProfile(activeUser)} style={{ cursor: 'pointer' }} />
                      )}
                      <div className={`chat-bubble ${message.senderId === 'me' ? 'bubble-me' : 'bubble-them'}`} onContextMenu={e => { if (message.senderId === 'me') { e.preventDefault(); setContextMenuMsgId(message.id); } }}>
                        <p>{message.text}</p>
                        <span className="bubble-time">
                          {formatMessageTime(message.timestamp)}
                          {message.senderId === 'me' && <span className="bubble-read-status">{message.isRead ? '✓✓' : '✓'}</span>}
                        </span>
                        {contextMenuMsgId === message.id && (
                          <button type="button" className="message-context-menu" onClick={() => onDeleteMessage(message.id)}>🗑 {t('chats.delete', 'Видалити')}</button>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <div className="chat-input-row">
              <input className="chat-input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} placeholder={t('chats.writeMessagePlaceholder', 'Написати повідомлення...')} />
              <button type="button" className="chat-send-btn" onClick={handleSend}>➤</button>
            </div>
          </>
        ) : (
          <div className="chat-empty">{t('chats.selectChat')}</div>
        )}
      </main>

      <aside className="chat-profile-col">
        {activeUser ? (
          <div className="chat-profile-card">
            <div className="chat-profile-hero">
              <img src={activeUser.avatarUrl || DEFAULT_AVATAR} alt={activeUser.name} className="chat-profile-avatar" onClick={() => onOpenProfile(activeUser)} style={{ cursor: 'pointer' }} />
              <div>
                <h3>{activeUser.name}, {activeUser.age}</h3>
                <span className={`chat-profile-online ${onlineUsers.includes(activeUser.id) ? 'online' : ''}`}>
                  {onlineUsers.includes(activeUser.id) ? t('common.online', 'онлайн') : t('common.offline', 'офлайн')}
                </span>
              </div>
            </div>

            <div className="compatibility-card">
              <div className="compatibility-top">
                <span>{t('matches.compatibility')}</span>
                <strong>{activeUser.compatibilityScore ?? 0}%</strong>
              </div>
              <div className="compatibility-bar"><div style={{ width: `${activeUser.compatibilityScore ?? 0}%` }} /></div>
              <p>{getCompatibilityLevel(activeUser.compatibilityScore)}</p>
            </div>

            <div className="chat-profile-section">
              <h4>{t('chats.whatIsKnown', 'Що відомо про людину')}</h4>
              <div className="match-quality-list">
                {matchedQualities.map(item => <span key={item} className="match-quality-chip">✓ {item}</span>)}
              </div>
            </div>

            <div className="chat-profile-section">
              <h4>{t('common.redFlags')}</h4>
              {possibleRedFlags.length > 0 ? (
                <div className="red-flag-list">
                  {possibleRedFlags.map(flag => <span key={flag} className="red-flag-chip">⚠ {flag}</span>)}
                </div>
              ) : (
                <p className="safe-text">{t('matches.reasons.noRedFlags')}</p>
              )}
            </div>

            <div className="chat-profile-section">
              <h4>{t('common.districts')}</h4>
              <div className="profile-small-tags">
                {activeUser.districts.length > 0 ? activeUser.districts.map(d => <span key={d}>{d}</span>) : <span>{t('common.districtNotSpecified')}</span>}
              </div>
            </div>

            <div className="chat-profile-section">
              <h4>{t('common.budget')}</h4>
              <p className="profile-info-line">{(activeUser.budget?.min ?? 0).toLocaleString()}–{(activeUser.budget?.max ?? 0).toLocaleString()} {t('common.currency', 'грн')}</p>
            </div>

            <div className="chat-profile-section">
              <h4>{t('profile.aboutMe')}</h4>
              <p className="profile-bio-text">{activeUser.bio || t('common.noDescription')}</p>
            </div>
          </div>
        ) : (
          <div className="chat-profile-empty">{t('chats.selectChatSub')}</div>
        )}
      </aside>
    </div>
  );
};

export default ChatView;
