// src/components/WelcomeScreen.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface WelcomeScreenProps {
  name: string;
  matchCount: number;
  profileCount: number;
  likesCount: number;
  onComplete: () => void;
}

const STEPS = [
  'Завантажуємо ваші вподобання...',
  'Аналізуємо бюджет та райони...',
  'Перевіряємо сумісність стилю життя...',
  'Підбираємо найкращі профілі для вас...',
  'Готово! Натисніть Enter, щоб продовжити.',
];

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  name,
  matchCount,
  profileCount,
  likesCount,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [showStats, setShowStats] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const isReadyRef = useRef(false);
  const exitingRef = useRef(false);

  const displayName = name && name !== 'User' ? name : 'друже';

  const finishWelcome = useCallback(() => {
    if (!isReadyRef.current || exitingRef.current) return;

    exitingRef.current = true;
    setExiting(true);

    window.setTimeout(() => {
      onComplete();
    }, 650);
  }, [onComplete]);

  useEffect(() => {
    isReadyRef.current = isReady;

    if (isReady) {
      rootRef.current?.focus();
    }
  }, [isReady]);

  useEffect(() => {
    exitingRef.current = exiting;
  }, [exiting]);

  useEffect(() => {
    const totalMs = 2500;
    const interval = 28;
    const stepSize = (100 / totalMs) * interval;

    let current = 0;

    const timer = window.setInterval(() => {
      current = Math.min(current + stepSize, 100);

      setProgress(current);

      setStepIndex(
        Math.min(
          Math.floor((current / 100) * STEPS.length),
          STEPS.length - 1
        )
      );

      if (current >= 100) {
        window.clearInterval(timer);
        setProgress(100);
        setStepIndex(STEPS.length - 1);
        setIsReady(true);
        isReadyRef.current = true;

        window.setTimeout(() => {
          rootRef.current?.focus();
        }, 50);
      }
    }, interval);

    const statsTimer = window.setTimeout(() => {
      setShowStats(true);
    }, 500);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(statsTimer);
    };
  }, []);

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      const isContinueKey =
        event.key === 'Enter' ||
        event.code === 'Enter' ||
        event.code === 'NumpadEnter' ||
        event.key === ' ' ||
        event.code === 'Space' ||
        event.keyCode === 13 ||
        event.which === 13;

      if (!isContinueKey) return;

      event.preventDefault();
      event.stopPropagation();

      finishWelcome();
    };

    document.addEventListener('keydown', handleKeyboard, true);
    document.addEventListener('keyup', handleKeyboard, true);
    window.addEventListener('keydown', handleKeyboard, true);
    window.addEventListener('keyup', handleKeyboard, true);

    return () => {
      document.removeEventListener('keydown', handleKeyboard, true);
      document.removeEventListener('keyup', handleKeyboard, true);
      window.removeEventListener('keydown', handleKeyboard, true);
      window.removeEventListener('keyup', handleKeyboard, true);
    };
  }, [finishWelcome]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          ref={rootRef}
          className="ws-root"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Welcome screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05, filter: 'blur(16px)' }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="ws-blob ws-blob-1" />
          <div className="ws-blob ws-blob-2" />
          <div className="ws-blob ws-blob-3" />
          <div className="ws-grid" />

          <motion.div
            className="ws-card"
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.97 }}
            transition={{
              delay: 0.08,
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <motion.div
              className="ws-logo"
              initial={{ scale: 0.5, opacity: 0, rotate: -15 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{
                delay: 0.18,
                duration: 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="ws-logo-ring ws-logo-ring-1" />
              <div className="ws-logo-ring ws-logo-ring-2" />

              <div className="ws-logo-core">
                <span>R</span>
              </div>
            </motion.div>

            <motion.p
              className="ws-kicker"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.4 }}
            >
              Welcome to RoomMate Finder
            </motion.p>

            <motion.h1
              className="ws-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42, duration: 0.5 }}
            >
              Вітаємо, <span className="ws-name">{displayName}</span> 👋
            </motion.h1>

            <motion.p
              className="ws-subtitle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.54, duration: 0.45 }}
            >
              Ми вже підготували список співмешканців, відібраних за вашим
              бюджетом, районами та стилем&nbsp;життя.
            </motion.p>

            <AnimatePresence>
              {showStats && (
                <motion.div
                  className="ws-stats"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {[
                    { value: profileCount, label: 'Профілів', icon: '👥' },
                    { value: matchCount, label: 'Метчів', icon: '💜' },
                    { value: likesCount, label: 'Лайків', icon: '⭐' },
                  ].map((stat, index) => (
                    <motion.div
                      key={stat.label}
                      className="ws-stat"
                      initial={{ opacity: 0, scale: 0.8, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        delay: index * 0.09,
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <span className="ws-stat-icon">{stat.icon}</span>
                      <strong>{stat.value}</strong>
                      <span>{stat.label}</span>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              className="ws-divider"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.8, duration: 0.5 }}
            />

            <div className="ws-progress-area">
              <div className="ws-progress-bar-track">
                <motion.div
                  className="ws-progress-bar-fill"
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: 'linear' }}
                />

                <div
                  className="ws-progress-glow"
                  style={{ left: `calc(${progress}% - 10px)` }}
                />
              </div>

              <div className="ws-progress-meta">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={stepIndex}
                    className="ws-step-text"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.22 }}
                  >
                    {STEPS[stepIndex]}
                  </motion.p>
                </AnimatePresence>

                <span className="ws-progress-pct">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>

            <AnimatePresence>
              {isReady && (
                <motion.button
                  type="button"
                  className="ws-enter-btn"
                  onClick={finishWelcome}
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  Натисніть Enter або продовжити
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>

          <motion.p
            className="ws-footer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            transition={{ delay: 1 }}
          >
            RoomMate Finder · AI-powered matching for Lviv
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WelcomeScreen;