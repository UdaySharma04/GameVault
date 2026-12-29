import type { RelationshipType } from '@/lib/types';

export interface FranchiseMeta {
  slug: string;
  name: string;
  description: string;
  foundedYear: number;
  featuredAppId: number;
}

export const FRANCHISE_CATALOG: Record<string, FranchiseMeta> = {
  'elden-ring': {
    slug: 'elden-ring',
    name: 'Elden Ring',
    description:
      'FromSoftware’s monumental open-world dark fantasy mythos, sculpted in collaboration with George R. R. Martin across the fractured Lands Between.',
    foundedYear: 2022,
    featuredAppId: 1245620,
  },
  'dark-souls': {
    slug: 'dark-souls',
    name: 'Dark Souls',
    description:
      'The genre-defining action RPG series known for deliberate combat, interconnected architectural worlds, and haunting environmental storytelling.',
    foundedYear: 2011,
    featuredAppId: 374320,
  },
  cyberpunk: {
    slug: 'cyberpunk',
    name: 'Cyberpunk',
    description:
      'Neon-drenched dystopian epics set in Night City, blending high-stakes espionage, transhuman cyberware, and branching narrative freedom.',
    foundedYear: 2020,
    featuredAppId: 1091500,
  },
  'the-witcher': {
    slug: 'the-witcher',
    name: 'The Witcher',
    description:
      'Andrzej Sapkowski’s dark Slavic fantasy adapted into sweeping, morally ambiguous RPGs starring monster-hunter Geralt of Rivia.',
    foundedYear: 2007,
    featuredAppId: 292030,
  },
  'baldurs-gate': {
    slug: 'baldurs-gate',
    name: "Baldur's Gate",
    description:
      'The crown jewel of party-based CRPGs set in the Forgotten Realms, bringing tabletop role-playing freedom to breathtaking cinematic scale.',
    foundedYear: 1998,
    featuredAppId: 1086940,
  },
  'red-dead': {
    slug: 'red-dead',
    name: 'Red Dead',
    description:
      'Rockstar’s melancholic western epics chronicling the violent twilight of the American frontier and the outlaws left behind.',
    foundedYear: 2004,
    featuredAppId: 1174180,
  },
  hades: {
    slug: 'hades',
    name: 'Hades',
    description:
      'Supergiant Games’ razor-sharp mythic roguelikes pairing kinetic isometric combat with unforgettable character writing and Darren Korb’s scores.',
    foundedYear: 2020,
    featuredAppId: 1145350,
  },
  'hollow-knight': {
    slug: 'hollow-knight',
    name: 'Hollow Knight',
    description:
      'Hand-drawn subterranean kingdoms teeming with melancholic beauty, ferocious boss encounters, and masterclass interconnected level design.',
    foundedYear: 2017,
    featuredAppId: 1030300,
  },
  'god-of-war': {
    slug: 'god-of-war',
    name: 'God of War',
    description:
      'Kratos’s visceral odyssey from Greek vengeance to Norse redemption, told through seamless single-shot cinematography and brutal combat.',
    foundedYear: 2005,
    featuredAppId: 2322010,
  },
  'the-last-of-us': {
    slug: 'the-last-of-us',
    name: 'The Last of Us',
    description:
      'Intimate post-pandemic survival dramas acclaimed for unflinching humanity, meticulous world-building, and landmark performances.',
    foundedYear: 2013,
    featuredAppId: 1888930,
  },
  'ghost-of-tsushima': {
    slug: 'ghost-of-tsushima',
    name: 'Ghost of Tsushima',
    description:
      'A painterly samurai epic inspired by classic Kurosawa cinema, sweeping across wind-swept islands during the Mongol invasion of Japan.',
    foundedYear: 2020,
    featuredAppId: 2215430,
  },
  horizon: {
    slug: 'horizon',
    name: 'Horizon',
    description:
      'A vibrant post-post-apocalyptic Earth reclaimed by nature and titanic mechanical beasts, led by Nora outcast and hunter Aloy.',
    foundedYear: 2017,
    featuredAppId: 2420110,
  },
  'resident-evil': {
    slug: 'resident-evil',
    name: 'Resident Evil',
    description:
      'Capcom’s iconic survival horror pillar spanning bioweapon nightmares, claustrophobic mansions, and acclaimed modern remakes.',
    foundedYear: 1996,
    featuredAppId: 2050650,
  },
  doom: {
    slug: 'doom',
    name: 'DOOM',
    description:
      'The blueprint for first-person shooters: relentless push-forward combat, ferocious demon-slaying choreography, and thunderous soundscapes.',
    foundedYear: 1993,
    featuredAppId: 3017860,
  },
  persona: {
    slug: 'persona',
    name: 'Atlus RPG',
    description:
      'Stylish turn-based Japanese RPGs balancing unforgettable social bonds, kinetic UI artistry, and sweeping existential stakes.',
    foundedYear: 1996,
    featuredAppId: 2679460,
  },
  portal: {
    slug: 'portal',
    name: 'Portal',
    description:
      'Valve’s razor-witted spatial puzzle masterpieces set inside the sterile corridors of Aperture Science.',
    foundedYear: 2007,
    featuredAppId: 620,
  },
  'half-life': {
    slug: 'half-life',
    name: 'Half-Life',
    description:
      'Revolutionary first-person science fiction that reshaped narrative immersion, physics simulation, and interactive pacing forever.',
    foundedYear: 1998,
    featuredAppId: 220,
  },
  'monster-hunter': {
    slug: 'monster-hunter',
    name: 'Monster Hunter',
    description:
      'Living ecosystems where hunters track, study, and duel colossal apex predators alone or alongside a tightly coordinated squad.',
    foundedYear: 2004,
    featuredAppId: 2246340,
  },
  'final-fantasy': {
    slug: 'final-fantasy',
    name: 'Final Fantasy VII',
    description:
      'A sweeping reimagining of Square Enix’s landmark cyberpunk-fantasy epic, re-engineered across interconnected cinematic chapters.',
    foundedYear: 1997,
    featuredAppId: 2909400,
  },
  'death-stranding': {
    slug: 'death-stranding',
    name: 'Death Stranding',
    description:
      'Hideo Kojima’s hauntingly surreal sci-fi odyssey about connection, isolation, and forging pathways across shattered worlds.',
    foundedYear: 2019,
    featuredAppId: 3280350,
  },
  subnautica: {
    slug: 'subnautica',
    name: 'Subnautica',
    description:
      'Awe-inspiring alien ocean survival blending serene bioluminescent reefs with heart-pounding abyssal dread.',
    foundedYear: 2018,
    featuredAppId: 1962700,
  },
  'slay-the-spire': {
    slug: 'slay-the-spire',
    name: 'Slay the Spire',
    description:
      'The gold standard of roguelike deckbuilding, turning razor-sharp synergy crafting into endlessly replayable tactical runs.',
    foundedYear: 2019,
    featuredAppId: 2868840,
  },
  forza: {
    slug: 'forza',
    name: 'Forza',
    description:
      'Xbox’s flagship racing series spanning sun-drenched open-world festival driving and precision motorsport simulation.',
    foundedYear: 2005,
    featuredAppId: 1551360,
  },
  'silent-hill': {
    slug: 'silent-hill',
    name: 'Silent Hill',
    description:
      'Psychological survival horror drenched in fog, industrial sound design, and unforgettable guilt-ridden storytelling.',
    foundedYear: 1999,
    featuredAppId: 2124490,
  },
  civilization: {
    slug: 'civilization',
    name: 'Civilization',
    description:
      'Sid Meier’s legendary turn-based grand strategy franchise spanning from the dawn of agriculture to the stars.',
    foundedYear: 1991,
    featuredAppId: 289070,
  },
  'grand-theft-auto': {
    slug: 'grand-theft-auto',
    name: 'Grand Theft Auto',
    description:
      'Rockstar’s cultural juggernaut of sprawling satirical open worlds, cinematic heists, and emergent sandbox chaos.',
    foundedYear: 1997,
    featuredAppId: 271590,
  },
  'spider-man': {
    slug: 'spider-man',
    name: 'Marvel’s Spider-Man',
    description:
      'Insomniac’s kinetic, heartfelt superhero saga swinging smoothly through a breathtakingly detailed Manhattan.',
    foundedYear: 2018,
    featuredAppId: 1817070,
  },
  halo: {
    slug: 'halo',
    name: 'Halo',
    description:
      'The defining sci-fi FPS anthology charting Master Chief’s war for humanity across ancient ringworlds.',
    foundedYear: 2001,
    featuredAppId: 976730,
  },
  'elder-scrolls': {
    slug: 'elder-scrolls',
    name: 'The Elder Scrolls',
    description:
      'Bethesda’s monumental open-world fantasy sandboxes defined by boundless exploration, lore, and player freedom.',
    foundedYear: 1994,
    featuredAppId: 489830,
  },
  uncharted: {
    slug: 'uncharted',
    name: 'Uncharted',
    description:
      'Naughty Dog’s globe-trotting cinematic pulp adventures blending breathless set pieces with unforgettable treasure-hunting chemistry.',
    foundedYear: 2007,
    featuredAppId: 1659420,
  },
  'call-of-duty': {
    slug: 'call-of-duty',
    name: 'Call of Duty',
    description:
      'The blockbuster military first-person shooter franchise renowned for tightly choreographed campaigns and genre-defining multiplayer.',
    foundedYear: 2003,
    featuredAppId: 4435490,
  },
  'the-legend-of-zelda': {
    slug: 'the-legend-of-zelda',
    name: 'The Legend of Zelda',
    description:
      'Nintendo’s timeless action-adventure pinnacle exploring Hyrule through ingenious puzzles, boundless curiosity, and mythic wonder.',
    foundedYear: 1986,
    featuredAppId: 0,
  },
  'super-mario': {
    slug: 'super-mario',
    name: 'Super Mario',
    description:
      'The joyful blueprint for 3D platforming, precision movement, and kart-racing mastery across every Nintendo generation.',
    foundedYear: 1981,
    featuredAppId: 0,
  },
  'the-dark-pictures': {
    slug: 'the-dark-pictures',
    name: 'The Dark Pictures Anthology',
    description:
      'Supermassive Games’ cinematic branching-narrative horror anthology where every choice shapes who lives or dies.',
    foundedYear: 2019,
    featuredAppId: 1281590,
  },
  'a-plague-tale': {
    slug: 'a-plague-tale',
    name: 'A Plague Tale',
    description:
      'Asobo Studio’s acclaimed historical survival-stealth saga following siblings Amicia and Hugo de Rune through plague-ravaged medieval France.',
    foundedYear: 2019,
    featuredAppId: 1182900,
  },
};

// Explicit directional relationship graph indexed by Steam App ID
export const GAME_RELATIONSHIPS_BY_APP_ID: Array<{
  sourceAppId: number;
  targetAppId: number;
  relationship: RelationshipType;
}> = [
  { sourceAppId: 1245620, targetAppId: 2778580, relationship: 'expansion' },
  { sourceAppId: 2778580, targetAppId: 1245620, relationship: 'prequel' },
  { sourceAppId: 1091500, targetAppId: 2138330, relationship: 'expansion' },
  { sourceAppId: 2138330, targetAppId: 1091500, relationship: 'prequel' },
  { sourceAppId: 1174180, targetAppId: 2668510, relationship: 'sequel' },
  { sourceAppId: 2668510, targetAppId: 1174180, relationship: 'prequel' },
  { sourceAppId: 1145360, targetAppId: 1145350, relationship: 'sequel' },
  { sourceAppId: 1145350, targetAppId: 1145360, relationship: 'prequel' },
  { sourceAppId: 367520, targetAppId: 1030300, relationship: 'sequel' },
  { sourceAppId: 1030300, targetAppId: 367520, relationship: 'prequel' },
  { sourceAppId: 1593500, targetAppId: 2322010, relationship: 'sequel' },
  { sourceAppId: 2322010, targetAppId: 1593500, relationship: 'prequel' },
  { sourceAppId: 1151640, targetAppId: 2420110, relationship: 'sequel' },
  { sourceAppId: 2420110, targetAppId: 1151640, relationship: 'prequel' },
  { sourceAppId: 883710, targetAppId: 2050650, relationship: 'sequel' },
  { sourceAppId: 2050650, targetAppId: 1196590, relationship: 'sequel' },
  { sourceAppId: 1196590, targetAppId: 3764200, relationship: 'sequel' },
  { sourceAppId: 3764200, targetAppId: 1196590, relationship: 'prequel' },
  { sourceAppId: 782330, targetAppId: 3017860, relationship: 'prequel' },
  { sourceAppId: 3017860, targetAppId: 782330, relationship: 'sequel' },
  { sourceAppId: 400, targetAppId: 620, relationship: 'sequel' },
  { sourceAppId: 620, targetAppId: 400, relationship: 'prequel' },
  { sourceAppId: 582010, targetAppId: 2246340, relationship: 'sequel' },
  { sourceAppId: 2246340, targetAppId: 582010, relationship: 'prequel' },
  { sourceAppId: 1462040, targetAppId: 2909400, relationship: 'sequel' },
  { sourceAppId: 2909400, targetAppId: 1462040, relationship: 'prequel' },
  { sourceAppId: 1850570, targetAppId: 3280350, relationship: 'sequel' },
  { sourceAppId: 3280350, targetAppId: 1850570, relationship: 'prequel' },
  { sourceAppId: 264710, targetAppId: 1962700, relationship: 'sequel' },
  { sourceAppId: 1962700, targetAppId: 264710, relationship: 'prequel' },
  { sourceAppId: 646570, targetAppId: 2868840, relationship: 'sequel' },
  { sourceAppId: 2868840, targetAppId: 646570, relationship: 'prequel' },
  { sourceAppId: 1245620, targetAppId: 374320, relationship: 'spin_off' },
  { sourceAppId: 1687950, targetAppId: 2679460, relationship: 'spin_off' },
  { sourceAppId: 570940, targetAppId: 374320, relationship: 'sequel' },
  { sourceAppId: 374320, targetAppId: 570940, relationship: 'prequel' },
  { sourceAppId: 70, targetAppId: 220, relationship: 'sequel' },
  { sourceAppId: 220, targetAppId: 70, relationship: 'prequel' },
  { sourceAppId: 379720, targetAppId: 782330, relationship: 'sequel' },
  { sourceAppId: 782330, targetAppId: 379720, relationship: 'prequel' },
  { sourceAppId: 418370, targetAppId: 1196590, relationship: 'sequel' },
  { sourceAppId: 1196590, targetAppId: 418370, relationship: 'prequel' },
  { sourceAppId: 1113000, targetAppId: 1687950, relationship: 'sequel' },
  { sourceAppId: 1687950, targetAppId: 1113000, relationship: 'prequel' },
  { sourceAppId: 1426210, targetAppId: 2001120, relationship: 'spin_off' },
  { sourceAppId: 1546970, targetAppId: 1546990, relationship: 'sequel' },
  { sourceAppId: 1546990, targetAppId: 1547000, relationship: 'sequel' },
  { sourceAppId: 1547000, targetAppId: 12210, relationship: 'sequel' },
  { sourceAppId: 12210, targetAppId: 271590, relationship: 'sequel' },
  { sourceAppId: 271590, targetAppId: 12210, relationship: 'prequel' },
  { sourceAppId: 1817070, targetAppId: 1817190, relationship: 'sequel' },
  { sourceAppId: 1817190, targetAppId: 2651280, relationship: 'sequel' },
  { sourceAppId: 2651280, targetAppId: 1817190, relationship: 'prequel' },
  { sourceAppId: 883710, targetAppId: 952060, relationship: 'sequel' },
  { sourceAppId: 952060, targetAppId: 2050650, relationship: 'sequel' },
  { sourceAppId: 1888930, targetAppId: 2531310, relationship: 'sequel' },
  { sourceAppId: 2531310, targetAppId: 1888930, relationship: 'prequel' },
  { sourceAppId: 335300, targetAppId: 374320, relationship: 'sequel' },
  { sourceAppId: 570940, targetAppId: 335300, relationship: 'sequel' },
  { sourceAppId: 387290, targetAppId: 1057090, relationship: 'sequel' },
  { sourceAppId: 1057090, targetAppId: 387290, relationship: 'prequel' },
  { sourceAppId: 35140, targetAppId: 200260, relationship: 'sequel' },
  { sourceAppId: 200260, targetAppId: 208650, relationship: 'sequel' },
  { sourceAppId: 208650, targetAppId: 200260, relationship: 'prequel' },
  { sourceAppId: 1113000, targetAppId: 2161700, relationship: 'spin_off' },
  // The Dark Pictures Anthology (chronological anthology entries)
  { sourceAppId: 939850, targetAppId: 1194630, relationship: 'sequel' },
  { sourceAppId: 1194630, targetAppId: 1281590, relationship: 'sequel' },
  { sourceAppId: 1281590, targetAppId: 1567020, relationship: 'sequel' },
  { sourceAppId: 1567020, targetAppId: 2255370, relationship: 'sequel' },
  // Resident Evil (verified timeline)
  { sourceAppId: 304240, targetAppId: 883710, relationship: 'sequel' },
  { sourceAppId: 2050650, targetAppId: 21690, relationship: 'sequel' },
  { sourceAppId: 21690, targetAppId: 418370, relationship: 'sequel' },
  // Half-Life
  { sourceAppId: 220, targetAppId: 546560, relationship: 'spin_off' },
  // The Witcher
  { sourceAppId: 20920, targetAppId: 292030, relationship: 'sequel' },
  // Persona (series entries)
  { sourceAppId: 2161700, targetAppId: 1113000, relationship: 'sequel' },
  // Monster Hunter
  { sourceAppId: 582010, targetAppId: 1446780, relationship: 'sequel' },
  { sourceAppId: 1446780, targetAppId: 2246340, relationship: 'sequel' },
  // Forza
  { sourceAppId: 1551360, targetAppId: 2440510, relationship: 'spin_off' },
  // A Plague Tale
  { sourceAppId: 752590, targetAppId: 1182900, relationship: 'sequel' },
];
