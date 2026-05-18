// src/pages/About.tsx
import React, { useState } from 'react';
import './About.css';

interface TeamMember {
  name: string;
  role: string;
  photo: string;
  bio: string;
}

type AboutTab = 'about' | 'support';

const team: TeamMember[] = [
  {
    name: 'Bohdan Kushnir',
    role: 'Frontend Engineer',
    photo: '/img/Bohdan.png',
    bio: 'Відповідає за інтерфейс, адаптивність і зручний користувацький досвід.',
  },
  {
    name: 'Valeria Sadkova',
    role: 'Backend Engineer',
    photo: '/img/Valeria.png',
    bio: 'Працює з базою даних, логікою профілів, метчів і безпекою акаунтів.',
  },
  {
    name: 'Andriy Lemeh',
    role: 'Backend Engineer',
    photo: '/img/AndriyPython.png',
    bio: 'Відповідає за API, обробку даних і стабільну роботу серверної частини.',
  },
  {
    name: 'Artem Malkovets',
    role: 'UI/UX Designer',
    photo: '/img/Artem.png',
    bio: 'Створює візуальну концепцію, структуру екранів і загальний стиль RoomMate.',
  },
  {
    name: 'Adriana Peniak',
    role: 'Business Analyst',
    photo: '/img/Adriana.png',
    bio: 'Аналізує потреби користувачів і допомагає перетворити ідеї на функції.',
  },
];

const About: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<AboutTab>('about');

  const [supportForm, setSupportForm] = useState({
    name: '',
    email: '',
    message: '',
  });

  const openGmail = (to: string, subjectText: string, bodyText: string) => {
    const subject = encodeURIComponent(subjectText);
    const body = encodeURIComponent(bodyText);

    window.open(
      `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`,
      '_blank'
    );
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    openGmail(
      'support@roommate.ua',
      'RoomMate Support Request',
      `Ім'я: ${supportForm.name}
Email: ${supportForm.email}

Повідомлення:
${supportForm.message}`
    );
  };

  return (
    <div className="about-pro-page">
      <div className="about-pro-shell">
        <button className="about-mobile-back" onClick={onBack} aria-label="Назад">
          ← Назад
        </button>
        <div className="about-pro-tabs">
          <button
            type="button"
            className={`about-pro-tab ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => setActiveTab('about')}
          >
            About Us
          </button>

          <button
            type="button"
            className={`about-pro-tab ${activeTab === 'support' ? 'active' : ''}`}
            onClick={() => setActiveTab('support')}
          >
            Support
          </button>
        </div>

        {activeTab === 'about' && (
          <>
            <section className="about-pro-hero">
              <span className="about-pro-kicker">RoomMate Team</span>
              <h1>Meet the RoomMate Crew</h1>
              <p>
                Ми — команда студентів OI-24, які створюють сучасну платформу
                для безпечного, зручного та розумного пошуку співмешканців.
              </p>

              <div className="about-pro-stats">
                <div>
                  <strong>5</strong>
                  <span>Team members</span>
                </div>
                <div>
                  <strong>OI-24</strong>
                  <span>Student group</span>
                </div>
                <div>
                  <strong>RoomMate</strong>
                  <span>Startup project</span>
                </div>
              </div>
            </section>

            <section className="about-pro-mission">
              <div className="about-pro-mission-icon">🎯</div>
              <div>
                <span className="about-pro-kicker">Our Mission</span>
                <h2>Зробити пошук співмешканця безпечним і комфортним</h2>
                <p>
                  Ми хочемо створити прозору технологічну платформу, де студент
                  може знайти не просто людину для оренди житла, а справді
                  сумісного співмешканця за стилем життя, бюджетом, районом,
                  звичками та очікуваннями.
                </p>
              </div>
            </section>

            <section className="about-pro-section">
              <div className="about-pro-section-head">
                <span className="about-pro-kicker">Our Team</span>
                <h2>Команда проєкту</h2>
              </div>

              <div className="about-pro-team-grid">
                {team.map(member => (
                  <article key={member.name} className="about-pro-team-card">
                    <div className="about-pro-photo-ring">
                      <img src={member.photo} alt={member.name} />
                    </div>
                    <h3>{member.name}</h3>
                    <span>{member.role}</span>
                    <p>{member.bio}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="about-pro-section">
              <div className="about-pro-section-head">
                <span className="about-pro-kicker">FAQ</span>
                <h2>Frequently Asked Questions</h2>
              </div>

              <div className="about-pro-faq-list">
                <details className="about-pro-faq">
                  <summary>Як працює алгоритм підбору Match?</summary>
                  <p>
                    Система аналізує бюджет, райони, стиль життя, звички,
                    наявність тварин, red flags і налаштування сумісності, після
                    чого формує compatibility score. Це допомагає швидше
                    зрозуміти, наскільки людина підходить для спільного
                    проживання.
                  </p>
                </details>

                <details className="about-pro-faq">
                  <summary>
                    Як система визначає, наскільки легко буде знайти співмешканця?
                  </summary>
                  <p>
                    RoomMate враховує місто, район, бюджет, бажаний вік, стать,
                    стиль життя, ставлення до тварин, куріння, вечірок, роботи з
                    дому та небажані риси. На основі цих параметрів система
                    показує орієнтовний відсоток складності пошуку: чим гнучкіші
                    критерії, тим вищий шанс швидко знайти сумісного
                    співмешканця. Якщо параметри занадто вузькі, сервіс підказує,
                    що пошук може бути складнішим, і допомагає зрозуміти, що
                    можна розширити: район, бюджет або частину фільтрів.
                  </p>
                </details>

                <details className="about-pro-faq">
                  <summary>Чи можна приховати точну адресу житла?</summary>
                  <p>
                    Так. У профілі може відображатися лише приблизна адреса, а
                    точна адреса відкривається тільки після метчу, переписки та
                    згоди власника житла.
                  </p>
                </details>

                <details className="about-pro-faq">
                  <summary>Чи проєкт безкоштовний для студентів?</summary>
                  <p>
                    Так, базовий пошук співмешканців, перегляд профілів і
                    спілкування залишаються безкоштовними.
                  </p>
                </details>
              </div>
            </section>
          </>
        )}

        {activeTab === 'support' && (
          <>
            <section className="about-pro-hero support-hero">
              <span className="about-pro-kicker">Support Center</span>
              <h1>How can we help?</h1>
              <p>
                Напиши нам, якщо маєш питання, знайшла баг або хочеш
                запропонувати покращення для RoomMate.
              </p>
            </section>

            <section className="support-pro-grid">
              <article className="support-pro-card">
                <div className="support-pro-icon">✉️</div>
                <h3>Email Support</h3>
                <p>Найкращий спосіб для детального опису проблеми.</p>
                <button
                  type="button"
                  onClick={() =>
                    openGmail(
                      'support@roommate.ua',
                      'RoomMate Support',
                      'Привіт! У мене є питання:'
                    )
                  }
                >
                  support@roommate.ua
                </button>
              </article>

              <article className="support-pro-card">
                <div className="support-pro-icon">💬</div>
                <h3>Telegram</h3>
                <p>Швидкий зв’язок із командою підтримки.</p>
                <a
                  href="https://t.me/roommate_support"
                  target="_blank"
                  rel="noreferrer"
                >
                  @roommate_support
                </a>
              </article>

              <article className="support-pro-card">
                <div className="support-pro-icon">🐛</div>
                <h3>Bug Report</h3>
                <p>Повідом про помилку, і ми виправимо її якнайшвидше.</p>
                <button
                  type="button"
                  onClick={() =>
                    openGmail(
                      'bugs@roommate.ua',
                      'Bug Report',
                      `Опишіть проблему:

Кроки відтворення:
1.
2.
3.`
                    )
                  }
                >
                  bugs@roommate.ua
                </button>
              </article>
            </section>

            <section className="support-pro-form-card">
              <div>
                <span className="about-pro-kicker">Contact Form</span>
                <h2>Написати в підтримку</h2>
                <p>Заповни форму — ми відкриємо Gmail з уже готовим листом.</p>
              </div>

              <form className="support-pro-form" onSubmit={handleSupportSubmit}>
                <div className="support-pro-row">
                  <input
                    type="text"
                    placeholder="Твоє ім’я"
                    value={supportForm.name}
                    onChange={e =>
                      setSupportForm({ ...supportForm, name: e.target.value })
                    }
                    required
                  />

                  <input
                    type="email"
                    placeholder="Твій email"
                    value={supportForm.email}
                    onChange={e =>
                      setSupportForm({ ...supportForm, email: e.target.value })
                    }
                    required
                  />
                </div>

                <textarea
                  placeholder="Опиши своє питання або проблему..."
                  value={supportForm.message}
                  onChange={e =>
                    setSupportForm({ ...supportForm, message: e.target.value })
                  }
                  required
                />

                <button type="submit">✉️ Відкрити Gmail</button>
              </form>
            </section>

            <section className="about-pro-section">
              <div className="about-pro-section-head">
                <span className="about-pro-kicker">Help</span>
                <h2>Часті питання</h2>
              </div>

              <div className="about-pro-faq-list">
                <details className="about-pro-faq">
                  <summary>Як видалити акаунт?</summary>
                  <p>
                    Перейди в Settings → Security & Delete Account → Delete
                    Account і підтвердь дію.
                  </p>
                </details>

                <details className="about-pro-faq">
                  <summary>Не можу увійти в акаунт — що робити?</summary>
                  <p>
                    Перевір email і пароль. Якщо проблема залишається — напиши
                    в підтримку.
                  </p>
                </details>

                <details className="about-pro-faq">
                  <summary>Як поскаржитися на користувача?</summary>
                  <p>
                    У майбутньому це можна буде зробити через профіль
                    користувача або чат.
                  </p>
                </details>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default About;