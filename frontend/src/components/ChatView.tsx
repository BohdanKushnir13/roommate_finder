import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const getCompatibilityLevel = (score?: number) => {
  const value = score ?? 0;

  if (value >= 85) return 'Дуже висока сумісність';
  if (value >= 70) return 'Хороша сумісність';
  if (value >= 50) return 'Середня сумісність';

  return 'Потрібно більше перевірити';
};

const getBudgetText = (user: UserProfile) => {
  const min = user.budget?.min ?? 0;
  const max = user.budget?.max ?? 0;

  if (!min || !max) {
    return 'Бюджет не вказано';
  }

  return `Бюджет: ${min.toLocaleString()}–${max.toLocaleString()} грн`;
};

const getMatchedQualities = (user: UserProfile) => {
  const qualities: string[] = [];

  if (user.compatibilityScore !== undefined) {
    qualities.push(`Загальна сумісність: ${user.compatibilityScore}%`);
  }

  if (user.districts.length > 0) {
    qualities.push(`Райони: ${user.districts.slice(0, 2).join(', ')}`);
  }

  qualities.push(getBudgetText(user));

  if (user.hasPet) {
    qualities.push('Має тваринку');
  } else {
    qualities.push('Без домашніх тварин');
  }

  if ((user.compatibility?.cleanliness ?? 0) >= 70) {
    qualities.push('Висока охайність');
  }

  if ((user.compatibility?.noise ?? 100) <= 45) {
    qualities.push('Спокійна атмосфера');
  }

  if ((user.compatibility?.schedule ?? 0) >= 60) {
    qualities.push('Стабільний режим дня');
  }

  if ((user.compatibility?.social ?? 0) >= 60) {
    qualities.push('Комунікабельність');
  }

  return Array.from(new Set(qualities));
};

const getPossibleRedFlags = (user: UserProfile) => {
  const redFlags: string[] = [];

  const dealbreakers = user.dealbreakers ?? [];

  dealbreakers.forEach(flag => {
    if (flag.trim()) {
      redFlags.push(flag);
    }
  });

  if (
    user.hasPet &&
    hasKeyword(dealbreakers, [
      'алергія',
      'алергія на тварин',
      'без тварин',
      'не можу з тваринами',
      'pet allergy',
      'allergy',
    ])
  ) {
    redFlags.push('Можливий конфлікт: тварина + алергія');
  }

  if ((user.compatibility?.noise ?? 0) > 75) {
    redFlags.push('Може бути шумно');
  }

  if ((user.compatibility?.social ?? 0) > 85) {
    redFlags.push('Дуже соціальний стиль життя');
  }

  if ((user.compatibility?.cleanliness ?? 100) < 35) {
    redFlags.push('Низький пріоритет охайності');
  }

  if ((user.compatibility?.schedule ?? 100) < 35) {
    redFlags.push('Нестабільний режим дня');
  }

  return Array.from(new Set(redFlags));
};

const getSafeDate = (date: Date | string) => {
  return date instanceof Date ? date : new Date(date);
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
  const [searchValue, setSearchValue] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);

  const getUserById = (id: string) => users.find(user => user.id === id);

  const activeThreadData = threads.find(thread => thread.userId === activeThread);
  const activeMessages = activeThreadData?.messages ?? [];
  const activeUser = activeThread ? getUserById(activeThread) : null;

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
    if (!activeThread && threads.length > 0) {
      setActiveThread(threads[0].userId);
    }

    if (activeThread && !threads.some(thread => thread.userId === activeThread)) {
      setActiveThread(threads[0]?.userId ?? null);
    }
  }, [threads, activeThread]);

  const handleSend = () => {
    if (!input.trim() || !activeThread) return;

    onSendMessage(activeThread, input.trim());
    setInput('');
  };

  const formatMessageTime = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);

    return date.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDateLabel = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);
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

  const formatThreadTime = (dateValue: Date | string) => {
    const date = getSafeDate(dateValue);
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
          <input
            className="chat-search"
            placeholder="🔍 Пошук чатів..."
            value={searchValue}
            onChange={event => setSearchValue(event.target.value)}
          />
        </div>

        <div className="chat-threads">
          {filteredThreads.length === 0 && (
            <div className="chat-empty">Чати не знайдено</div>
          )}

          {filteredThreads.map(thread => {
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
                onClick={() => {
                  setActiveThread(thread.userId);
                  setMobileShowThread(true);
                }}
              >
                <div className="thread-avatar-wrap">
                  <img
                    src={user.avatarUrl || '/img/Bohdan.png'}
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
                src={activeUser.avatarUrl || '/img/Bohdan.png'}
                alt={activeUser.name}
                className="chat-room-avatar"
                onClick={() => onOpenProfile(activeUser)}
                style={{ cursor: 'pointer' }}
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
                  getSafeDate(message.timestamp).toDateString() !==
                    getSafeDate(prevMessage.timestamp).toDateString();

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
                          src={activeUser.avatarUrl || '/img/Bohdan.png'}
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
                src={activeUser.avatarUrl || '/img/Bohdan.png'}
                alt={activeUser.name}
                className="chat-profile-avatar"
                onClick={() => onOpenProfile(activeUser)}
                style={{ cursor: 'pointer' }}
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
              <h4>Що відомо про людину</h4>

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
                <p className="safe-text">Критичних red flags не знайдено.</p>
              )}
            </div>

            <div className="chat-profile-section">
              <h4>Райони</h4>

              <div className="profile-small-tags">
                {activeUser.districts.length > 0 ? (
                  activeUser.districts.map(district => (
                    <span key={district}>{district}</span>
                  ))
                ) : (
                  <span>Не вказано</span>
                )}
              </div>
            </div>

            <div className="chat-profile-section">
              <h4>Бюджет</h4>

              <p className="profile-info-line">
                {(activeUser.budget?.min ?? 0).toLocaleString()}–
                {(activeUser.budget?.max ?? 0).toLocaleString()} грн
              </p>
            </div>

            <div className="chat-profile-section">
              <h4>Про людину</h4>

              <p className="profile-bio-text">
                {activeUser.bio || 'Користувач ще не додав опис профілю.'}
              </p>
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
