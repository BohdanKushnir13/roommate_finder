import { UserProfile } from './types';

export const MOCK_USERS: UserProfile[] = [
  {
    id: '1',
    name: 'Олена',
    age: 21,
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330',
    districts: ['Frankivsky'],
    budget: { min: 8000, max: 12000 },
    dealbreakers: ['No smoking'],
    hasPet: false,
    bio: 'Шукаю спокійну сусідку, люблю котів, але своїх не маю. Навчаюсь на IT.'
  },
  {
    id: '2',
    name: 'Артем',
    age: 23,
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e',
    districts: ['Sykhiv', 'Halychyna'],
    budget: { min: 10000, max: 15000 },
    dealbreakers: ['Pet Allergy'],
    hasPet: true,
    bio: 'Маю золотистого ретривера. Працюю віддалено, тому шукаю простору квартиру.'
  },
  {
  id: '3',
  name: 'Андрій',
  age: 19,
  avatarUrl: '/img/AndriyPython.png', 
  districts: ['Sykhiv'],
  budget: { min: 5000, max: 8000 }, 
  dealbreakers: ['Loud Music'], 
    hasPet: false,
    bio: 'Студент, обожнюю Python і шукаю спокійне житло.'
  },
  {
    id: '4',
    name: 'Валерія',
    age: 19,
    avatarUrl: 'img/Valeria.png',
    districts: ['Frankivsky'],
    budget: { min: 8000, max: 12000 },
    dealbreakers: ['Parties'],
    hasPet: false,
    bio: 'Шукаю спокійну сусідку, люблю котів, своїх маю. Навчаюсь на IT.'
  }
];