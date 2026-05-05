import React, { useEffect, useRef, useState } from 'react';
import { ChatThread, UserProfile } from '../data/types';
import './ChatView.css';

interface Props {
  threads: ChatThread[];
  users: UserProfile[];
  swipeUsers: UserProfile[];
  onSwipe: (dir: 'left' | 'right') => void;
  onSendMessage: (userId: string, text: string) => void;
  onlineUsers: string[];
  onReadMessages: (threadId: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onOpenProfile: (user: UserProfile) => void;
}

const MY_BUDGET = {
  min: 8000,
  max: 15000,
};

const MY_DEALBREAKERS = ['Smoking', 'Pet Allergy'];

const getCompatibilityLevel = (score?: number) => {
  const value = score ?? 0;

  if (value >= 85) return 'Дуже висока сумісність';
  if (value >= 70) return 'Хороша сумісність';
  if (value >= 50) return 'Середня сумісність';

  return 'Потрібно більше перевірити';
};

const getBudgetMatchText = (user: UserProfile) => {
  const overlapStart = Math.max(MY_BUDGET.min, user.budget.min);
  const overlapEnd = Math.min(MY_BUDGET.max, user.budget.max);

  if (overlapStart <= overlapEnd) {
    return `Бюджет перетинається: ${overlapStart.toLocaleString()}–${overlapEnd.toLocaleString()} грн`;
  }

  return 'Бюджет не повністю збігається';
};

const getMatchedQualities = (user: UserProfile) => {
  const qualities: string[] = [];

  if (user.districts.length > 0) {
    qualities.push(`Район: ${user.districts.slice(0, 2).join(', ')}`);
  }

  qualities.push(getBudgetMatchText(user));

  if (user.hasPet) {
    qualities.push('Готовий/готова жити з тваринами');
  } else {
    qualities.push('Без домашніх тварин');
  }

  if (user.compatibility?.cleanliness && user.compatibility.cleanliness >= 70) {
    qualities.push('Висока охайність');
  }

  if (user.compatibility?.noise && user.compatibility.noise <= 45) {
    qualities.push('Спокійна атмосфера');
  }

  if (user.compatibility?.schedule && user.compatibility.schedule >= 60) {
    qualities.push('Схожий графік');
  }

  if (user.compatibility?.social && user.compatibility.social >= 60) {
    qualities.push('Комфортний рівень соціальності');
  }

  return qualities;
};

const getPossibleRedFlags = (user: UserProfile) => {
  const redFlags: string[] = [];

  user.dealbreakers.forEach(flag => {
    if (MY_DEALBREAKERS.includes(flag)) {
      redFlags.push(flag);
    }
  });

  if (user.hasPet && MY_DEALBREAKERS.includes('Pet Allergy')) {
    redFlags.push('Можливий конфлікт: тварина + алергія');
  }

  if (user.compatibility?.noise && user.compatibility.noise > 75) {
    redFlags.push('Може бути шумно');
  }

  if (user.compatibility?.social && user.compatibility.social > 80) {
    redFlags.push('Дуже соціальний стиль життя');
  }

  return Array.from(new Set(redFlags));
};

const ChatView: React.FC<Props> = ({
  threads,
  users,
  onSendMessage,
  onlineUsers = [],
  onReadMessages,
  onDeleteMessage,
  onOpenProfile,
}) => {
  const [activeThread, setActiveThread] = useState<string | null>(
    threads[0]?.userId ?? null
  );
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [input, setInput] = useState('');
  const [contextMenuMsgId, setContextMenuMsgId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const getUserById = (id: string) => users.find(user => user.id === id);

  const activeThreadData = threads.find(thread => thread.userId === activeThread);
  const activeMessages = activeThreadData?.messages ?? [];
  const activeUser = activeThread ? getUserById(activeThread) : null;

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
    if (!activeThread && threads.length > 0) {
      setActiveThread(threads[0].userId);
    }
  }, [threads, activeThread]);

  const handleSend = () => {
    if (!input.trim() || !activeThread) return;

    onSendMessage(activeThread, input.trim());
    setInput('');
  };

  const formatMessageTime = (date: Date) => {
    return date.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDateLabel = (date: Date) => {
    const today = new Date();

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Сьогодні';
    if (date.toDateString() === yesterday.toDateString()) return 'Вчора';

    return date.toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'long',
    });
  };

  const formatThreadTime = (date: Date) => {
    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
      return formatMessageTime(date);
    }

    return getDateLabel(date);
  };

  return (
    <div className={`chat-layout ${mobileShowThread ? 'mobile-thread-open' : ''}`}>
      <aside className="chat-list-col">
        <div className="chat-list-header">
          <div>
            <span className="chat-kicker">RoomMate messages</span>
            <h2>Чати</h2>
          </div>

          <span className="chat-count">{threads.length}</span>
        </div>

        <div className="chat-search-wrap">
          <input className="chat-search" placeholder="🔍 Пошук чатів..." />
        </div>

        <div className="chat-threads">
          {threads.map(thread => {
            const user = getUserById(thread.userId);

            if (!user) return null;

            const last = thread.messages[thread.messages.length - 1];
            const isActive = activeThread === thread.userId;

            const unreadCount = thread.messages.filter(
              message => message.senderId !== 'me' && !message.isRead
            ).length;

            return (
              <button
                type="button"
                key={thread.userId}
                className={`chat-thread-item ${isActive ? 'active' : ''}`}
                onClick={() => { setActiveThread(thread.userId); setMobileShowThread(true); }}
              >
                <div className="thread-avatar-wrap">
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="thread-avatar"
                  />

                  {onlineUsers.includes(thread.userId) && (
                    <span className="thread-online-dot" />
                  )}
                </div>

                <div className="thread-info">
                  <div className="thread-top">
                    <span className="thread-name">{user.name}</span>

                    <div className="thread-meta">
                      <span className="thread-time">
                        {last ? formatThreadTime(last.timestamp) : 'Новий'}
                      </span>

                      {unreadCount > 0 && (
                        <span className="thread-unread-badge">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="thread-last">
                    {last ? (
                      <>
                        {last.senderId === 'me' ? 'Ти: ' : ''}
                        {last.text}
                      </>
                    ) : (
                      <span>Немає повідомлень</span>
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
              <button
                className="chat-back-btn"
                onClick={() => setMobileShowThread(false)}
                aria-label="Назад до чатів"
              >
                ←
              </button>
              <img
                src={activeUser.avatarUrl}
                alt={activeUser.name}
                className="chat-room-avatar"
              />

              <div>
                <div className="chat-room-name">
                  {activeUser.name}, {activeUser.age}
                </div>

                <div
                  className={`chat-room-status ${
                    onlineUsers.includes(activeThread)
                      ? 'is-online'
                      : 'is-offline'
                  }`}
                >
                  {onlineUsers.includes(activeThread) ? 'онлайн' : 'офлайн'}
                </div>
              </div>
            </div>

            <div className="chat-messages">
              {activeMessages.map((message, index) => {
                const prevMessage = activeMessages[index - 1];

                const showDateSeparator =
                  index === 0 ||
                  message.timestamp.toDateString() !==
                    prevMessage.timestamp.toDateString();

                return (
                  <React.Fragment key={message.id}>
                    {showDateSeparator && (
                      <div className="chat-date-separator">
                        {getDateLabel(message.timestamp)}
                      </div>
                    )}

                    <div
                      className={`chat-bubble-wrap ${
                        message.senderId === 'me' ? 'me' : 'them'
                      }`}
                    >
                      {message.senderId !== 'me' && (
                          <img
                              src={activeUser.avatarUrl}
                              className="bubble-avatar"
                              alt=""
                              onClick={() => onOpenProfile(activeUser)}
                              style={{ cursor: 'pointer' }}
                          />
                      )}

                      <div
                        className={`chat-bubble ${
                          message.senderId === 'me'
                            ? 'bubble-me'
                            : 'bubble-them'
                        }`}
                        onContextMenu={event => {
                          if (message.senderId === 'me') {
                            event.preventDefault();
                            setContextMenuMsgId(message.id);
                          }
                        }}
                      >
                        <p>{message.text}</p>

                        <span className="bubble-time">
                          {formatMessageTime(message.timestamp)}

                          {message.senderId === 'me' && (
                            <span className="bubble-read-status">
                              {message.isRead ? '✓✓' : '✓'}
                            </span>
                          )}
                        </span>

                        {contextMenuMsgId === message.id && (
                          <button
                            type="button"
                            className="message-context-menu"
                            onClick={() => onDeleteMessage(message.id)}
                          >
                            🗑 Видалити
                          </button>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}

              <div ref={bottomRef} />
            </div>

            <div className="chat-input-row">
              <input
                className="chat-input"
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={event => event.key === 'Enter' && handleSend()}
                placeholder="Написати повідомлення..."
              />

              <button
                type="button"
                className="chat-send-btn"
                onClick={handleSend}
              >
                ➤
              </button>
            </div>
          </>
        ) : (
          <div className="chat-empty">Виберіть чат зліва</div>
        )}
      </main>

      <aside className="chat-profile-col">
        {activeUser ? (
          <div className="chat-profile-card">
            <div className="chat-profile-hero">
              <img
                src={activeUser.avatarUrl}
                alt={activeUser.name}
                className="chat-profile-avatar"
              />

              <div>
                <h3>
                  {activeUser.name}, {activeUser.age}
                </h3>

                <span
                  className={`chat-profile-online ${
                    onlineUsers.includes(activeUser.id) ? 'online' : ''
                  }`}
                >
                  {onlineUsers.includes(activeUser.id) ? 'онлайн' : 'офлайн'}
                </span>
              </div>
            </div>

            <div className="compatibility-card">
              <div className="compatibility-top">
                <span>Сумісність</span>
                <strong>{activeUser.compatibilityScore ?? 0}%</strong>
              </div>

              <div className="compatibility-bar">
                <div
                  style={{
                    width: `${activeUser.compatibilityScore ?? 0}%`,
                  }}
                />
              </div>

              <p>{getCompatibilityLevel(activeUser.compatibilityScore)}</p>
            </div>

            <div className="chat-profile-section">
              <h4>Що співпало</h4>

              <div className="match-quality-list">
                {matchedQualities.map(item => (
                  <span key={item} className="match-quality-chip">
                    ✓ {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="chat-profile-section">
              <h4>Можливі red flags</h4>

              {possibleRedFlags.length > 0 ? (
                <div className="red-flag-list">
                  {possibleRedFlags.map(flag => (
                    <span key={flag} className="red-flag-chip">
                      ⚠ {flag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="safe-text">Критичних збігів red flags не знайдено.</p>
              )}
            </div>

            <div className="chat-profile-section">
              <h4>Райони</h4>

              <div className="profile-small-tags">
                {activeUser.districts.map(district => (
                  <span key={district}>{district}</span>
                ))}
              </div>
            </div>

            <div className="chat-profile-section">
              <h4>Бюджет</h4>

              <p className="profile-info-line">
                {activeUser.budget.min.toLocaleString()}–
                {activeUser.budget.max.toLocaleString()} грн
              </p>
            </div>

            <div className="chat-profile-section">
              <h4>Про людину</h4>
              <p className="profile-bio-text">{activeUser.bio}</p>
            </div>
          </div>
        ) : (
          <div className="chat-profile-empty">
            Обери чат, щоб побачити профіль.
          </div>
        )}
      </aside>
    </div>
  );
};

export default ChatView;