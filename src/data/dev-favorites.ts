/**
 * Website's Dev Fav — Personally curated collection by GameVault's developers.
 * Stored strictly separately from algorithmically computed Weekly Trending rankings.
 */
export interface DevFavEntry {
  order: number;
  label: string;
  /** Exact preferred slug or fallback search matchers against the real normalized catalog */
  slugCandidates: string[];
  steamAppId?: number;
  shortNote: string;
}

export const DEV_FAV_META = {
  eyebrow: 'CURATED BY THE DEVELOPERS',
  heading: "Website's Dev Fav",
  tagline: "Not just games. These are the worlds we'd revisit a thousand times.",
};

export const DEV_FAV_LIST: DevFavEntry[] = [
  {
    order: 1,
    label: 'Ghost of Tsushima',
    slugCandidates: ['ghost-of-tsushima-directors-cut', 'ghost-of-tsushima'],
    steamAppId: 2215430,
    shortNote: 'Guiding winds, crimson leaves, and pure Kurosawa serenity.',
  },
  {
    order: 2,
    label: 'Resident Evil 2',
    slugCandidates: ['resident-evil-2'],
    steamAppId: 883710,
    shortNote: 'The definitive blueprint for modern survival horror remakes.',
  },
  {
    order: 3,
    label: 'Resident Evil 3',
    slugCandidates: ['resident-evil-3'],
    steamAppId: 952060,
    shortNote: 'Relentless Raccoon City escape tension from frame one.',
  },
  {
    order: 4,
    label: 'Resident Evil 4',
    slugCandidates: ['resident-evil-4'],
    steamAppId: 2050650,
    shortNote: 'Razor-sharp combat pacing that reshaped action horror.',
  },
  {
    order: 5,
    label: 'Resident Evil 7: Biohazard',
    slugCandidates: ['resident-evil-7-biohazard'],
    steamAppId: 418370,
    shortNote: 'First-person claustrophobic terror at the Baker estate.',
  },
  {
    order: 6,
    label: 'Resident Evil Village',
    slugCandidates: ['resident-evil-village'],
    steamAppId: 1196590,
    shortNote: 'Gothic fairytale dread draped in snow and candlelight.',
  },
  {
    order: 7,
    label: "Marvel's Spider-Man Remastered",
    slugCandidates: ['marvels-spider-man-remastered'],
    steamAppId: 1817070,
    shortNote: 'Effortless web-swinging joy and a deeply human Peter Parker.',
  },
  {
    order: 8,
    label: "Marvel's Spider-Man: Miles Morales",
    slugCandidates: ['marvels-spider-man-miles-morales'],
    steamAppId: 1817190,
    shortNote: 'Winter Harlem magic, electric venom flair, and pure heart.',
  },
  {
    order: 9,
    label: "Marvel's Spider-Man 2",
    slugCandidates: ['marvels-spider-man-2'],
    steamAppId: 2651280,
    shortNote: 'Twin heroes, symbiote intensity, and soaring NYC spectacle.',
  },
  {
    order: 10,
    label: 'Hogwarts Legacy',
    slugCandidates: ['hogwarts-legacy'],
    steamAppId: 990080,
    shortNote: 'Living, breathing wizarding wonder around every corridor.',
  },
  {
    order: 11,
    label: 'God of War (2018)',
    slugCandidates: ['god-of-war'],
    steamAppId: 1593500,
    shortNote: 'An unforgettable single-shot odyssey of fatherhood and myth.',
  },
  {
    order: 12,
    label: 'God of War Ragnarök',
    slugCandidates: ['god-of-war-ragnarok', 'god-of-war-ragnarök'],
    steamAppId: 2322010,
    shortNote: 'Operatic Norse finale delivered with staggering craft.',
  },
  {
    order: 13,
    label: 'The Last of Us Part I',
    slugCandidates: ['the-last-of-us-part-i'],
    steamAppId: 1888930,
    shortNote: 'Unflinching storytelling and landmark emotional resonance.',
  },
  {
    order: 14,
    label: 'The Last of Us Part II',
    slugCandidates: ['the-last-of-us-part-ii-remastered', 'the-last-of-us-part-ii'],
    steamAppId: 2531310,
    shortNote: 'Audacious, haunting, and breathtakingly realized.',
  },
  {
    order: 15,
    label: 'Black Myth: Wukong',
    slugCandidates: ['black-myth-wukong'],
    steamAppId: 2358720,
    shortNote: 'Mythic artistry and ferocious boss choreography.',
  },
  {
    order: 16,
    label: "Uncharted 4: A Thief's End",
    slugCandidates: ['uncharted-4-a-thiefs-end', 'uncharted-legacy-of-thieves-collection'],
    shortNote: 'The gold standard for cinematic adventure storytelling.',
  },
  {
    order: 17,
    label: '007 First Light',
    slugCandidates: ['007-first-light'],
    steamAppId: 3768760,
    shortNote: 'A sleek, high-stakes origin story for a young James Bond at MI6.',
  },
];
