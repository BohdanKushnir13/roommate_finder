import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, ChatThread, ChatMessage } from '../data/types';
import { SwipeCard } from './SwipeCard';
import SwipeButtons from './SwipeButtons';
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
}

const ChatView: React.FC<Props> = ({ threads, users, swipeUsers, onSwipe, onSendMessage, onlineUsers = [], onReadMessages, onDeleteMessage}) => {
  const [activeThread, setActiveThread] = useState<string | null>(threads[0]?.userId ?? null);
  const [input, setInput] = useState('');

  const [contextMenuMsgId, setContextMenuMsgId] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = () => setContextMenuMsgId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const bottomRef = useRef<HTMLDivElement>(null);

  const getUserById = (id: string) => users.find(u => u.id === id);
  const activeMessages = threads.find(t => t.userId === activeThread)?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  useEffect(() => {
    if (activeThread) {
      onReadMessages(activeThread);
    }
  }, [activeThread, activeMessages.length]);

  const handleSend = () => {
    if (!input.trim() || !activeThread) return;
    onSendMessage(activeThread, input.trim());
    setInput('');
  };

  const formatMessageTime = (d: Date) => {
    return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  };

  const getDateLabel = (d: Date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Сьогодні';
    if (d.toDateString() === yesterday.toDateString()) return 'Вчора';
    return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  };

  const formatThreadTime = (d: Date) => {
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return formatMessageTime(d);
    return getDateLabel(d);
  };

  return (
    <div className="chat-layout">
      {/* ЛІВА КОЛОНКА — список чатів */}
      <div className="chat-list-col">
        <div className="chat-list-header">
          <h2>Чати</h2>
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
            const unreadCount = thread.messages.filter(msg => msg.senderId !== 'me' && !msg.isRead).length;
            return (
              <div
                key={thread.userId}
                className={`chat-thread-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveThread(thread.userId)}
              >
                <div className="thread-avatar-wrap">
                  <img src={user.avatarUrl} alt={user.name} className="thread-avatar" />
                  {onlineUsers.includes(thread.userId) && (
                      <span className="thread-online-dot" />
                  )}
                </div>
                <div className="thread-info">
                  <div className="thread-top">
                    <span className="thread-name">{user.name}</span>
                    <div className="thread-meta">
                      <span className="thread-time">{last ? formatThreadTime(last.timestamp) : 'Новий'}</span>
                      {unreadCount > 0 && (
                          <span className="thread-unread-badge">{unreadCount}</span>
                      )}
                    </div>
                  </div>
                  <p className="thread-last">
                    {last ? (
                        <>{last.senderId === 'me' ? 'Ти: ' : ''}{last.text}</>
                    ) : (
                        <span style={{ fontStyle: 'italic', color: 'gray' }}>Немає повідомлень</span>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ПРАВА КОЛОНКА — чат + свайп */}
      <div className="chat-right-col">
        {activeThread ? (
          <>
            {/* Хедер активного чату */}
            {(() => {
              const u = getUserById(activeThread);
              return u ? (
                <div className="chat-room-header">
                  <img src={u.avatarUrl} alt={u.name} className="chat-room-avatar" />
                  <div>
                    <div className="chat-room-name">{u.name}, {u.age}</div>
                    <div className={`chat-room-status ${onlineUsers.includes(activeThread) ? 'is-online' : 'is-offline'}`}>
                      {onlineUsers.includes(activeThread) ? '🟢 онлайн' : '⚪ офлайн'}
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Повідомлення */}
            <div className="chat-messages">
              {activeMessages.map((msg, index) => {
                const prevMsg = activeMessages[index - 1];
                const showDateSeparator =
                    index === 0 ||
                    msg.timestamp.toDateString() !== prevMsg.timestamp.toDateString();

                return (
                    <React.Fragment key={msg.id}>
                      {/* Розділювач по датах */}
                      {showDateSeparator && (
                          <div className="chat-date-separator" >
                            {getDateLabel(msg.timestamp)}
                          </div>
                      )}

                      {/* Сама бульбашка повідомлення */}
                      <div
                          className={`chat-bubble-wrap ${msg.senderId === 'me' ? 'me' : 'them'}`}
                      >
                        {msg.senderId !== 'me' && (
                            <img
                                src={getUserById(msg.senderId)?.avatarUrl}
                                className="bubble-avatar"
                                alt=""
                            />
                        )}
                        <div
                            className={`chat-bubble ${msg.senderId === 'me' ? 'bubble-me' : 'bubble-them'}`}
                            onContextMenu={(e) => {
                              if (msg.senderId === 'me') {
                                e.preventDefault(); // Забороняємо стандартне меню браузера
                                setContextMenuMsgId(msg.id); // Відкриваємо наше меню
                              }
                            }}
                        >
                          <p>{msg.text}</p>
                          <span className="bubble-time">
                            {formatMessageTime(msg.timestamp)}
                            {msg.senderId === 'me' && (
                                <span style={{ marginLeft: '4px', color: msg.isRead ? '#000000' : '#ffffff' }}>
                                  {msg.isRead ? '✓✓' : '✓'}
                                </span>
                            )}
                          </span>

                          {/* Кнопка видалення (з'являється тільки для цього повідомлення) */}
                          {contextMenuMsgId === msg.id && (
                              <div
                                  className="message-context-menu"
                                  onClick={() => onDeleteMessage(msg.id)}
                              >
                                🗑 Видалити
                              </div>
                          )}
                        </div>
                      </div>
                    </React.Fragment>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Поле вводу */}
            <div className="chat-input-row">
              <input
                className="chat-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Написати повідомлення..."
              />
              <button className="chat-send-btn" onClick={handleSend}>➤</button>
            </div>
          </>
        ) : (
          <div className="chat-empty">Виберіть чат зліва</div>
        )}
      </div>

      {/* ПРАВА КРАЙНЯ КОЛОНКА — свайп картки (тільки десктоп) */}
      <div className="chat-swipe-col">
        <div className="chat-swipe-label">Продовжити пошук</div>
        {swipeUsers.length > 0 ? (
          <>
            <div className="chat-card-stack">
              <SwipeCard
                key={swipeUsers[0].id}
                user={swipeUsers[0]}
                onSwipe={onSwipe}
              />
            </div>
            <SwipeButtons
              onSwipeLeft={() => onSwipe('left')}
              onSwipeRight={() => onSwipe('right')}
            />
          </>
        ) : (
          <div className="chat-no-more">Більше немає</div>
        )}
      </div>
    </div>
  );
};

export default ChatView;