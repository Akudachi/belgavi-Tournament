export const TOURNAMENT = {
  name: 'Belgavi Battlegrounds',
  organiser: 'Team Farretic Esports',
  tagline: 'Play • Compete • Win',
  location: 'Belgavi',
  maxTeams: 34,
  entryFee: 300,
  prizePool: 6000,
  prizes: [
    { place: '1st', amount: 3000, label: 'Champion', accent: 'gold' },
    { place: '2nd', amount: 1800, label: 'Runner-Up', accent: 'silver' },
    { place: '3rd', amount: 1200, label: '2nd Runner-Up', accent: 'bronze' },
  ],
  registrationClosesAt: '2027-01-13T23:59:59+05:30',
  registrationClosesLabel: '13 Jan 2027, 11:59 PM IST',
  dates: [
    { date: '22 Jan 2027', stage: 'Group Stage', detail: '2 Groups • 17 Teams Each • 3 Matches Each' },
    { date: '23 Jan 2027', stage: 'Last Chance Qualifiers (LCQ)', detail: '22 Teams • 3 Matches • Top 4 Qualify' },
    { date: '24 Jan 2027', stage: 'Grand Finals', detail: '16 Teams (12 Direct + 4 LCQ) • 3 Matches • Start From Zero' },
  ],
  contacts: [
    { display: '99457 20256', tel: '+919945720256' },
    { display: '72047 85420', tel: '+917204785420' },
    { display: '78296 06988', tel: '+917829606988' },
  ],
  instagramUrl: 'https://www.instagram.com/team_farretic_esports',
  instagramHandle: '@team_farretic_esports',
  whatsappUrl: 'https://chat.whatsapp.com/LyGY7T0kE1nAJ0Q5ZnyLwl',
  paymentQrUrl: import.meta.env.VITE_PAYMENT_QR_URL || '/assets/payment-qr.jpg',
  paymentUpiId: import.meta.env.VITE_PAYMENT_UPI_ID || '',
};

export const LOADING_QUOTES = [
  'Drop in. Gear up. Stand out.',
  'One squad. One goal. One chicken dinner.',
  'Zone is closing. Are you ready?',
  'Legends are made in the final circle.',
  'Revive your team. Never your excuses.',
];

export const ASSETS = {
  logo: '/assets/logo-farretic.jpg',
  posterHero: '/assets/poster-hero.jpg?v=2',
  posterRoadmap: '/assets/poster-roadmap.jpg?v=2',
  posterPrizes: '/assets/poster-prizes.jpg?v=2',
};

export const POSTERS = [
  {
    id: 'hero',
    src: ASSETS.posterHero,
    title: 'Official Tournament Poster',
    subtitle: 'Belgavi Battlegrounds • 34 Teams • ₹6,000 Prize Pool',
  },
  {
    id: 'roadmap',
    src: ASSETS.posterRoadmap,
    title: 'Tournament Roadmap Poster',
    subtitle: 'Group Stage → Last Chance Qualifiers → Grand Finals',
  },
  {
    id: 'prizes',
    src: ASSETS.posterPrizes,
    title: 'Prize Pool Distribution',
    subtitle: '1st ₹3,000 • 2nd ₹1,800 • 3rd ₹1,200',
  },
];

// Placeholders ONLY — organiser will fill official rules later (no invented rules).
export const RULES_PLACEHOLDERS = [
  {
    title: 'General & Eligibility',
    items: [
      '[Placeholder — Official eligibility, age, and BGMI client version rules will be published here by Team Farretic Esports.]',
    ],
  },
  {
    title: 'Squad & Roster Rules',
    items: [
      '[Placeholder — Official rules regarding roster lock, IGN/UID verification, and substitute usage will be added here.]',
    ],
  },
  {
    title: 'Lobby, Maps & Room Rules',
    items: [
      '[Placeholder — Official map order, lobby join window, and rematch criteria will be updated here.]',
      'Room ID and Password are sent on WhatsApp to confirmed teams only — never posted on the website.',
    ],
  },
  {
    title: 'Scoring System',
    items: [
      '[Placeholder — Official placement points breakdown and per-kill point value will be added here.]',
      'Match total is calculated automatically as Kills + Position Points. Tie-break order: Total → WWCD → Position Points → Kills.',
    ],
  },
  {
    title: 'Fair Play & Anti-Cheat',
    items: [
      '[Placeholder — Official device restrictions, screen/POV recording rules, and disqualification policies will be added here.]',
    ],
  },
];

// Placeholders ONLY — organiser will fill exact match start times later.
export const MATCH_TIMING_PLACEHOLDERS = [
  { stage: 'GROUP_A', label: 'Group A (Matches 1–3)', date: '22 Jan 2027', time: 'TBD (Placeholder)' },
  { stage: 'GROUP_B', label: 'Group B (Matches 1–3)', date: '22 Jan 2027', time: 'TBD (Placeholder)' },
  { stage: 'LCQ', label: 'Last Chance Qualifiers (Matches 1–3)', date: '23 Jan 2027', time: 'TBD (Placeholder)' },
  { stage: 'GRAND_FINALS', label: 'Grand Finals (Matches 1–3)', date: '24 Jan 2027', time: 'TBD (Placeholder)' },
];

export const STAGE_LABELS = {
  GROUP_A: 'Group A',
  GROUP_B: 'Group B',
  LCQ: 'LCQ',
  GRAND_FINALS: 'Grand Finals',
};

export const CURRENT_STAGE_LABELS = {
  pending_verification: 'Pending Verification',
  group_stage: 'Group Stage',
  lcq: 'LCQ',
  grand_finals: 'Grand Finals',
  eliminated: 'Eliminated',
  rejected: 'Rejected',
};
