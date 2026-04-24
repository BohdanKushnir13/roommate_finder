// src/pages/About.tsx
import React, { useState } from 'react';
import './About.css';

interface TeamMember {
  name: string;
  role: string;
  photo: string;
  bio: string;
}

const team: TeamMember[] = [
  {
    name: 'Bohdan Kushnir',
    role: 'Frontend Engineer',
    photo: '/img/Bohdan.png',
    bio: 'Відповідає за магію інтерфейсу та щоб футер зникав, коли треба. Група OI-24.'
  },
  {
    name: 'Valeria Sadkova',
    role: 'Backend Engineer',
    photo: '/img/Valeria.png',
    bio: 'Архітектор серверної логіки та баз даних. Тримає всі метчі під контролем.'
  },
  {
    name: 'Andriy Lemeh',
    role: 'Backend Engineer',
    photo: '/img/AndriyPython.png',
    bio: 'Майстер Python та API. Забезпечує швидку та надійну роботу нашого бекенду.'
  },
  {
    name: 'Artem Malkovets',
    role: 'UI/UX Designer',
    photo: '/img/Artem.png',
    bio: 'Творець візуального стилю RoomMate. Glassmorphism та темна тема — його парафія.'
  },
  {
    name: 'Adriana Peniak',
    role: 'Business Analyst',
    photo: '/img/Adriana.png',
    bio: 'Зєднує вимоги користувачів з технічними задачами. Визначає вектор розвитку.'
  },
];

type AboutTab = 'about' | 'support';

const About: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<AboutTab>('about');

  return (
    <div className="about-container-new">

      {/* Таб-перемикач */}
      <div className="about-tabs">
        <button
          className={`about-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
        >
          About Us
        </button>
        <button
          className={`about-tab-btn ${activeTab === 'support' ? 'active' : ''}`}
          onClick={() => setActiveTab('support')}
        >
          Support
        </button>
      </div>

      {/* ===== ABOUT TAB ===== */}
      {activeTab === 'about' && (
        <>
          <header className="about-header-new">
            <h1 className="about-title-main">Meet the RoomMate Crew</h1>
            <p className="about-subtitle-main">Ми — команда студентів OI-24, які вирішили змінити спосіб пошуку співмешканців.</p>
          </header>

          <section className="about-section-new mission-section-new">
            <div className="glass-card mission-card">
              <div className="mission-icon">🎯</div>
              <h2>Our Mission</h2>
              <p>Створити прозору, безпечну та технологічну платформу, де кожен студент зможе знайти не просто співмешканця, а справжнього однодумця. Ми віримо, що правильне оточення — це 50% успіху у навчанні.</p>
            </div>
          </section>

          <section className="about-section-new team-section-new">
            <h2 className="section-title-alt">Our Team</h2>
            <div className="team-grid-new">
              {team.map((member, index) => (
                <div key={index} className="glass-card team-card-new">
                  <div className="team-photo-wrap">
                    <div className="photo-ring">
                      <img src={member.photo} alt={member.name} className="team-photo-img" />
                    </div>
                  </div>
                  <div className="team-info-new">
                    <h3 className="member-name-new">{member.name}</h3>
                    <p className="member-role-new">{member.role}</p>
                    <p className="member-bio-new">{member.bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="about-section-new facts-section-new">
            <h2 className="section-title-alt">Frequently Asked Questions</h2>
            <div className="faq-list-new">
              <details className="faq-item-new glass-card">
                <summary>Як працює алгоритм підбору (Match)?</summary>
                <p>Наш алгоритм аналізує ваші вподобання щодо бюджету, району, звичок (паління, тварини, графік) та розраховує відсоток сумісності (Compatibility Score).</p>
              </details>
              <details className="faq-item-new glass-card">
                <summary>Чи це безкоштовно для студентів?</summary>
                <p>Так! Проект розробляється як студентська ініціатива, тому базовий пошук та спілкування завжди будуть безкоштовними.</p>
              </details>
            </div>
          </section>
        </>
      )}

      {/* ===== SUPPORT TAB ===== */}
      {activeTab === 'support' && (
        <div className="support-container">
          <header className="about-header-new">
            <h1 className="about-title-main">Support Center</h1>
            <p className="about-subtitle-main">Ми завжди готові допомогти. Обери зручний спосіб зв'язку.</p>
          </header>

          {/* Канали зв'язку */}
          <section className="about-section-new">
            <div className="support-channels">

              <div className="glass-card support-card">
                <div className="support-icon">✉️</div>
                <h3>Email</h3>
                <p>Напиши нам на пошту — відповідаємо протягом 24 годин.</p>
                <a href="mailto:support@roommate.ua" className="support-link">support@roommate.ua</a>
              </div>

              <div className="glass-card support-card">
                <div className="support-icon">💬</div>
                <h3>Telegram</h3>
                <p>Швидкий зв'язок з командою підтримки у Telegram.</p>
                <a href="https://t.me/roommate_support" target="_blank" rel="noreferrer" className="support-link">@roommate_support</a>
              </div>

              <div className="glass-card support-card">
                <div className="support-icon">🐛</div>
                <h3>Повідомити про баг</h3>
                <p>Знайшов проблему? Розкажи нам — ми виправимо якомога швидше.</p>
                <a href="mailto:bugs@roommate.ua" className="support-link">bugs@roommate.ua</a>
              </div>

            </div>
          </section>

          {/* FAQ для підтримки */}
          <section className="about-section-new">
            <h2 className="section-title-alt">Часті питання</h2>
            <div className="faq-list-new">
              <details className="faq-item-new glass-card">
                <summary>Як видалити акаунт?</summary>
                <p>Перейди в Налаштування → Акаунт → Видалити акаунт. Усі твої дані будуть повністю видалені протягом 7 днів.</p>
              </details>
              <details className="faq-item-new glass-card">
                <summary>Не можу увійти в акаунт — що робити?</summary>
                <p>Спробуй скинути пароль через "Забув пароль" на сторінці входу. Якщо проблема залишається — напиши на support@roommate.ua.</p>
              </details>
              <details className="faq-item-new glass-card">
                <summary>Як поскаржитися на користувача?</summary>
                <p>Відкрий профіль користувача, натисни "⋯" і обери "Поскаржитись". Ми розглянемо скаргу протягом 48 годин.</p>
              </details>
              <details className="faq-item-new glass-card">
                <summary>Мої повідомлення не надсилаються</summary>
                <p>Перевір підключення до інтернету. Якщо проблема залишається — очисти кеш браузера або напиши нам на bugs@roommate.ua.</p>
              </details>
            </div>
          </section>

        </div>
      )}

    </div>
  );
};

export default About;