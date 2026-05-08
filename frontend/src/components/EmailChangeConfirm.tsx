// src/components/EmailChangeConfirm.tsx

import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

type Status = 'loading' | 'success' | 'error';

const EmailChangeConfirm: React.FC = () => {
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState(
    'Перевіряємо підтвердження зміни email...'
  );

  useEffect(() => {
    const verifyEmailChange = async () => {
      try {
        const hash = window.location.hash;

        if (!hash.includes('access_token')) {
          setStatus('error');
          setMessage(
            'Посилання недійсне або прострочене.'
          );
          return;
        }

        const { data, error } =
          await supabase.auth.getSession();

        if (error || !data.session) {
          setStatus('error');
          setMessage(
            'Не вдалося підтвердити зміну email.'
          );
          return;
        }

        setStatus('success');
        setMessage(
          'Email успішно підтверджено та оновлено.'
        );
      } catch (error) {
        console.error(error);

        setStatus('error');
        setMessage(
          'Виникла помилка під час підтвердження email.'
        );
      }
    };

    verifyEmailChange();
  }, []);

  return (
    <div className="email-confirm-page">
      <div className="email-confirm-card">
        {status === 'loading' && (
          <>
            <Loader2
              className="email-confirm-icon spinning"
              size={64}
            />

            <h1>Підтвердження email</h1>

            <p>{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2
              className="email-confirm-icon success"
              size={72}
            />

            <h1>Email оновлено</h1>

            <p>{message}</p>

            <button
              type="button"
              className="email-confirm-button"
              onClick={() => {
                window.location.href = '/';
              }}
            >
              Повернутися в додаток
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle
              className="email-confirm-icon error"
              size={72}
            />

            <h1>Помилка підтвердження</h1>

            <p>{message}</p>

            <button
              type="button"
              className="email-confirm-button"
              onClick={() => {
                window.location.href = '/';
              }}
            >
              Повернутися назад
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default EmailChangeConfirm;