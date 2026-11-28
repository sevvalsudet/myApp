// Aesthetic placeholder data for UI and Navigation prototyping
export const MOCK_NOTEBOOKS = [
  {
    id: 'nb-1',
    title: 'daily things',
    noteCount: 22,
    coverColor: '#E6DCBF',
    subtitle: 'Everyday reflections & notes',
    pattern: 'minimal',
  },
  {
    id: 'nb-2',
    title: 'i dont know',
    noteCount: 1,
    coverColor: '#DCE6DC',
    subtitle: 'Wandering thoughts & doodles',
    pattern: 'pastel',
  },
  {
    id: 'nb-3',
    title: 'movie / book',
    noteCount: 5,
    coverColor: '#E8D2C2',
    subtitle: 'Quotes, reviews & films',
    pattern: 'vintage',
  },
  {
    id: 'nb-4',
    title: 'travel & fragments',
    noteCount: 8,
    coverColor: '#CFDBEC',
    subtitle: 'Moments from quiet places',
    pattern: 'soft',
  },
];

export const MOCK_MOODS = [
  { id: 'calm', label: 'Calm', emoji: '☁️', face: '˘◡˘', color: '#D1E5F8' },
  { id: 'happy', label: 'Happy', emoji: '✨', face: '◠‿◠', color: '#FDE5B5' },
  { id: 'sleepy', label: 'Sleepy', emoji: '🌙', face: '—‿—', color: '#E7DBF8' },
  { id: 'thoughtful', label: 'Thinking', emoji: '☕', face: '•‿•', color: '#D3EBD5' },
  { id: 'tired', label: 'Tired', emoji: '🕯️', face: '·_·', color: '#F9D4BE' },
  { id: 'peaceful', label: 'Peaceful', emoji: '🌿', face: 'ᵕ̈', color: '#D9D5D0' },
];

export const MOCK_ENTRIES = [
  {
    id: '1',
    title: 'calm day',
    time: '00:03',
    date: '2026-11-28',
    notebookId: 'nb-1',
    notebookTitle: 'daily things',
    location: 'istanbul',
    mood: 'calm',
    imagePlaceholder: true,
    content:
      'derse gitmedim ve istediğim kadar uyudum, kitap okudum, biraz çalıştım, film izledim ve küçük bir çizim yaptım. güzel sakin bir gün olmuş. sonucun ne olduğundan önemsiz çizim falan yapmanın kortizolü düşürdüğünü söyleyen bir video görüp bugün biraz yazmaya ve çizim yapmaya karar vermiştim. daha çok yapmalıyım. gerçekten iyi geliyor.',
  },
  {
    id: '2',
    title: 'rainy morning coffee',
    time: '10:15',
    date: '2026-11-27',
    notebookId: 'nb-1',
    notebookTitle: 'daily things',
    location: 'home',
    mood: 'peaceful',
    imagePlaceholder: false,
    content:
      'The sound of rain against the window with warm hazelnut coffee. Started reading the new book I bought last week. Time feels so gentle and slow today.',
  },
  {
    id: '3',
    title: 'midnight playlist',
    time: '23:40',
    date: '2026-11-25',
    notebookId: 'nb-3',
    notebookTitle: 'movie / book',
    location: 'pendik',
    mood: 'thoughtful',
    imagePlaceholder: false,
    content:
      'Re-listened to acoustic songs while organizing my desk. Writing down all the little things that brought me quiet peace this week.',
  },
];
