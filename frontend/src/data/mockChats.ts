import { ChatThread } from './types';

export const MOCK_CHATS: ChatThread[] = [
  {
    userId: '1',
    lastSeen: new Date(),
    messages: [
      { id: 'm1', senderId: '1',  text: 'Привіт! Бачила твій профіль 😊', timestamp: new Date(Date.now() - 3600000) },
      { id: 'm2', senderId: 'me', text: 'Привіт! Дуже приємно!', timestamp: new Date(Date.now() - 3500000) },
      { id: 'm3', senderId: '1',  text: 'Ти справді шукаєш кімнату у Франківському?', timestamp: new Date(Date.now() - 3400000) },
      { id: 'm4', senderId: 'me', text: 'Так, бажано до 12 тисяч', timestamp: new Date(Date.now() - 3300000) },
      { id: 'm5', senderId: '1',  text: 'Чудово, у мене якраз є варіант 🏠', timestamp: new Date(Date.now() - 60000) },
    ],
  },
  {
    userId: '2',
    lastSeen: new Date(),
    messages: [
      { id: 'm6', senderId: 'me', text: 'Привіт Артеме! Як справи?', timestamp: new Date(Date.now() - 86400000) },
      { id: 'm7', senderId: '2',  text: 'Все добре! Ти нормально ставишся до собак?', timestamp: new Date(Date.now() - 82000000) },
      { id: 'm8', senderId: 'me', text: 'Звісно, обожнюю! 🐕', timestamp: new Date(Date.now() - 80000000) },
    ],
  },
  {
    userId: '4',
    lastSeen: new Date(),
    messages: [
      { id: 'm9', senderId: '4',  text: 'Хей! Ми матч 🎉', timestamp: new Date(Date.now() - 172800000) },
      { id: 'm10', senderId: 'me', text: 'Привіт Валеріє!', timestamp: new Date(Date.now() - 170000000) },
    ],
  },
];

export const MOCK_MATCHES = ['1', '2', '4']; // userId тих хто лайкнув нас