export interface PresetAvatar {
  id: string;
  name: string;
  role: string;
  category: 'Sci-Fi' | 'Fantasy' | 'Stealth' | 'Retro';
  src: string;
  accent: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  {
    id: 'cyber-ronin',
    name: 'Cyber Ronin',
    role: 'Neon Blade',
    category: 'Sci-Fi',
    src: '/avatars/cyber-ronin.svg',
    accent: '#FF7A45',
  },
  {
    id: 'void-knight',
    name: 'Void Knight',
    role: 'Astral Vanguard',
    category: 'Fantasy',
    src: '/avatars/void-knight.svg',
    accent: '#38BDF8',
  },
  {
    id: 'neon-valkyrie',
    name: 'Neon Valkyrie',
    role: 'Skyline Ace',
    category: 'Sci-Fi',
    src: '/avatars/neon-valkyrie.svg',
    accent: '#C084FC',
  },
  {
    id: 'arcane-mage',
    name: 'Arcane Weaver',
    role: 'Runic Scholar',
    category: 'Fantasy',
    src: '/avatars/arcane-mage.svg',
    accent: '#67E8F9',
  },
  {
    id: 'apex-ranger',
    name: 'Apex Ranger',
    role: 'Recon Ghost',
    category: 'Stealth',
    src: '/avatars/apex-ranger.svg',
    accent: '#10B981',
  },
  {
    id: 'mecha-pilot',
    name: 'Mecha Pilot',
    role: 'Titan Commander',
    category: 'Sci-Fi',
    src: '/avatars/mecha-pilot.svg',
    accent: '#FBBF24',
  },
  {
    id: 'shadow-assassin',
    name: 'Shadow Assassin',
    role: 'Night Stalker',
    category: 'Stealth',
    src: '/avatars/shadow-assassin.svg',
    accent: '#FB7185',
  },
  {
    id: 'crimson-berserker',
    name: 'Crimson Berserker',
    role: 'Warlord',
    category: 'Fantasy',
    src: '/avatars/crimson-berserker.svg',
    accent: '#EF4444',
  },
  {
    id: 'astral-nomad',
    name: 'Astral Nomad',
    role: 'Starfarer',
    category: 'Sci-Fi',
    src: '/avatars/astral-nomad.svg',
    accent: '#818CF8',
  },
  {
    id: 'pixel-legend',
    name: 'Pixel Legend',
    role: '8-Bit Champion',
    category: 'Retro',
    src: '/avatars/pixel-legend.svg',
    accent: '#D4A853',
  },
  {
    id: 'obsidian-paladin',
    name: 'Obsidian Paladin',
    role: 'Oathkeeper',
    category: 'Fantasy',
    src: '/avatars/obsidian-paladin.svg',
    accent: '#D4A853',
  },
  {
    id: 'chrono-hacker',
    name: 'Chrono Hacker',
    role: 'Netrunner',
    category: 'Stealth',
    src: '/avatars/chrono-hacker.svg',
    accent: '#22D3EE',
  },
];
