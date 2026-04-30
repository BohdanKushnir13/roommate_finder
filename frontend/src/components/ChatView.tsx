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
}

const ChatView: React.FC<Props> = ({ threads, users, swipeUsers, onSwipe, onSendMessage }) => {
  const [activeThread, setActiveThread] = useState<string | null>(threads[0]?.userId ?? null);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const getUserById = (id: string) => users.find(u => u.id === id);
  const activeMessages = threads.find(t => t.userId === activeThread)?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  const handleSend = () => {
    if (!input.trim() || !activeThread) return;
    onSendMessage(activeThread, input.trim());
    setInput('');
  };

  const formatTime = (d: Date) => {
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return 'зараз';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} хв`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} год`;
    return `${Math.floor(diff / 86400000)} дн`;
  };

  return (
    <div className="chat-layout">
      {/* ЛІВА КОЛОНКА — список чатів */}
      <div className="chat-list-col">
        <div className="chat-list-header">
          <h2>Повідомлення</h2>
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
            return (
              <div
                key={thread.userId}
                className={`chat-thread-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveThread(thread.userId)}
              >
                <div className="thread-avatar-wrap">
                  <img src={user.avatarUrl} alt={user.name} className="thread-avatar" />
                  <span className="thread-online-dot" />
                </div>
                <div className="thread-info">
                  <div className="thread-top">
                    <span className="thread-name">{user.name}</span>
                    <span className="thread-time">{last ? formatTime(last.timestamp) : 'Новий'}</span>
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
                    <div className="chat-room-status">🟢 онлайн</div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Повідомлення */}
            <div className="chat-messages">
              {activeMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`chat-bubble-wrap ${msg.senderId === 'me' ? 'me' : 'them'}`}
                >
                  {msg.senderId !== 'me' && (
                    <img
                      src={getUserById(msg.senderId)?.avatarUrl}
                      className="bubble-avatar"
                      alt=""
                    />
                  )}
                  <div className={`chat-bubble ${msg.senderId === 'me' ? 'bubble-me' : 'bubble-them'}`}>
                    <p>{msg.text}</p>
                    <span className="bubble-time">{formatTime(msg.timestamp)}</span>
                  </div>
                </div>
              ))}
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