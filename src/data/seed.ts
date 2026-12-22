// Read-only bundled content: synthetic, generic and stable. No Date.now() here;
// every timestamp is a numeric literal with its ISO-8601 value beside it.
import type {
  FutureLetter,
  JarMessage,
  OpenWhenCategory,
  OpenWhenMessage,
} from './types';

export const SEED_VERSION = 1;

export const SEED_OPEN_WHEN_CATEGORIES: readonly OpenWhenCategory[] = [
  { id: 'seed-owc-stress', label: 'Simt mult stres', icon: '/assets/open_when/stress_icon.png', sortOrder: 1 },
  { id: 'seed-owc-overwhelmed', label: 'E prea mult deodată', icon: '/assets/open_when/overwhelmed_icon.png', sortOrder: 2 },
  { id: 'seed-owc-study-done', label: 'Am terminat de învățat', icon: '/assets/open_when/study_icon.png', sortOrder: 3 },
  { id: 'seed-owc-pause', label: 'Am nevoie de o pauză', icon: '/assets/open_when/moon_icon.png', sortOrder: 4 },
  { id: 'seed-owc-last-exam', label: 'După ultimul examen', icon: '/assets/open_when/letter_icon.png', sortOrder: 5 },
];

export const SEED_OPEN_WHEN_MESSAGES: readonly OpenWhenMessage[] = [
  {
    id: 'seed-ow-stress-1',
    categoryId: 'seed-owc-stress',
    title: 'Respiră',
    content: 'Inspiră patru secunde, ține patru, expiră patru. Repetă de trei ori. Restul poate aștepta un minut.',
  },
  {
    id: 'seed-ow-stress-2',
    categoryId: 'seed-owc-stress',
    title: 'Un pas mic',
    content: 'Alege un singur lucru mic pe care îl poți face acum. Doar unul.',
  },
  {
    id: 'seed-ow-overwhelmed-1',
    categoryId: 'seed-owc-overwhelmed',
    title: 'Fă o listă',
    content: 'Scrie tot ce ai în minte. Taie ce nu e urgent azi. Lista devine mai scurtă decât pare.',
  },
  {
    id: 'seed-ow-overwhelmed-2',
    categoryId: 'seed-owc-overwhelmed',
    title: 'Suficient e bine',
    content: 'Pentru azi, suficient de bine chiar e suficient. Mâine e o zi nouă.',
  },
  {
    id: 'seed-ow-study-done-1',
    categoryId: 'seed-owc-study-done',
    title: 'Bravo pentru azi',
    content: 'Ai muncit cu adevărat azi. Închide cărțile și fă ceva ce îți place.',
  },
  {
    id: 'seed-ow-study-done-2',
    categoryId: 'seed-owc-study-done',
    title: 'Încă o cărămidă',
    content: 'Fiecare sesiune de învățat adaugă ceva. Azi ai mai pus o cărămidă.',
  },
  {
    id: 'seed-ow-pause-1',
    categoryId: 'seed-owc-pause',
    title: 'Cinci minute',
    content: 'Ridică-te, întinde-te și bea un pahar cu apă. Ecranul te așteaptă.',
  },
  {
    id: 'seed-ow-pause-2',
    categoryId: 'seed-owc-pause',
    title: 'Aer curat',
    content: 'O plimbare scurtă limpezește mintea mai bine decât încă o oră de efort.',
  },
  {
    id: 'seed-ow-last-exam-1',
    categoryId: 'seed-owc-last-exam',
    title: 'Gata!',
    content: 'Ultimul examen e în urmă. E timpul de sărbătoare, oricum ar fi ieșit.',
  },
  {
    id: 'seed-ow-last-exam-2',
    categoryId: 'seed-owc-last-exam',
    title: 'Odihnă meritată',
    content: 'Ai dus o sesiune întreagă până la capăt. Ia-ți timp să te odihnești.',
  },
];

export const SEED_JAR_MESSAGES: readonly JarMessage[] = [
  { id: 'seed-jar-care-1', category: 'care', text: 'Nu uita să bei apă 💧' },
  { id: 'seed-jar-care-2', category: 'care', text: 'Ai mâncat ceva bun azi?' },
  { id: 'seed-jar-motivation-1', category: 'motivation', text: 'Un pas mic tot e un pas.' },
  { id: 'seed-jar-motivation-2', category: 'motivation', text: 'Poți face lucruri grele.' },
  { id: 'seed-jar-kindness-1', category: 'kindness', text: 'Ai grijă de tine azi.' },
  { id: 'seed-jar-kindness-2', category: 'kindness', text: 'E în regulă să te odihnești.' },
  { id: 'seed-jar-funny-1', category: 'funny', text: 'Pisica de pe pervaz crede în tine. 🐱' },
  { id: 'seed-jar-funny-2', category: 'funny', text: 'Cafeaua a zis că e de partea ta. ☕' },
  { id: 'seed-jar-study-1', category: 'study', text: 'Ai mai bifat o zi de învățat! 📚' },
  { id: 'seed-jar-study-2', category: 'study', text: 'Pauza de acum e meritată.' },
  { id: 'seed-jar-study-3', category: 'study', text: 'Fiecare pagină contează. ✨' },
];

export const SEED_FUTURE_LETTERS: readonly FutureLetter[] = [
  {
    id: 'seed-fl-welcome',
    title: 'O scrisoare de bun venit',
    content:
      'Bine ai venit! Aici poți scrie scrisori pentru mai târziu: alegi o dată, scrii ce gândești acum și o deschizi când vine momentul.',
    createdAt: 1735689600000, // 2025-01-01T00:00:00Z
    unlockAt: 1735732800000, // 2025-01-01T12:00:00Z (always unlocked)
    origin: 'seed',
  },
  {
    id: 'seed-fl-later',
    title: 'Pentru mai târziu',
    content: 'Scrisoarea asta rămâne sigilată până în 2099. Unele lucruri merită așteptate.',
    createdAt: 1735689660000, // 2025-01-01T00:01:00Z
    unlockAt: 4070952000000, // 2099-01-01T12:00:00Z (always locked)
    origin: 'seed',
  },
];
