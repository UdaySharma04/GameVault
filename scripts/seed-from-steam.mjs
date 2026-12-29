/**
 * Fetches REAL metadata, verified high-res CDN artwork, screenshots, trailers,
 * and store links directly from the official public Steam Store API.
 * Output: src/data/steam-catalog.json
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const STEAM_APPS = [
  { appId: 1245620, franchise: 'elden-ring', perspective: 'third_person', featured: true, trending: true, themes: ['Dark Fantasy', 'Mythology', 'Exploration'], hoursMain: 60, hoursComp: 135 },
  { appId: 2778580, franchise: 'elden-ring', perspective: 'third_person', featured: false, trending: true, themes: ['Dark Fantasy', 'Exploration'], hoursMain: 30, hoursComp: 55 },
  { appId: 814380, franchise: 'fromsoftware-action', perspective: 'third_person', featured: false, trending: false, themes: ['Samurai', 'Mythology', 'Stealth'], hoursMain: 30, hoursComp: 65 },
  { appId: 374320, franchise: 'dark-souls', perspective: 'third_person', featured: false, trending: false, themes: ['Dark Fantasy', 'Gothic'], hoursMain: 32, hoursComp: 96 },
  { appId: 1091500, franchise: 'cyberpunk', perspective: 'first_person', featured: true, trending: true, themes: ['Cyberpunk', 'Sci-Fi', 'Dystopian'], hoursMain: 26, hoursComp: 104 },
  { appId: 2138330, franchise: 'cyberpunk', perspective: 'first_person', featured: false, trending: true, themes: ['Cyberpunk', 'Espionage', 'Sci-Fi'], hoursMain: 13, hoursComp: 34 },
  { appId: 292030, franchise: 'the-witcher', perspective: 'third_person', featured: false, trending: true, themes: ['Dark Fantasy', 'Open World', 'Folklore'], hoursMain: 52, hoursComp: 173 },
  { appId: 1086940, franchise: 'baldurs-gate', perspective: 'isometric', featured: true, trending: true, themes: ['High Fantasy', 'Choices Matter', 'Tabletop'], hoursMain: 70, hoursComp: 168 },
  { appId: 1174180, franchise: 'red-dead', perspective: 'third_person', featured: true, trending: true, themes: ['Western', 'Open World', 'Drama'], hoursMain: 50, hoursComp: 185 },
  { appId: 2668510, franchise: 'red-dead', perspective: 'third_person', featured: false, trending: false, themes: ['Western', 'Open World'], hoursMain: 18, hoursComp: 46 },
  { appId: 1145360, franchise: 'hades', perspective: 'isometric', featured: false, trending: true, themes: ['Mythology', 'Roguelike', 'Action'], hoursMain: 23, hoursComp: 95 },
  { appId: 1145350, franchise: 'hades', perspective: 'isometric', featured: true, trending: true, themes: ['Mythology', 'Roguelike', 'Witchcraft'], hoursMain: 28, hoursComp: 90 },
  { appId: 367520, franchise: 'hollow-knight', perspective: 'side_scrolling', featured: false, trending: true, themes: ['Dark Fantasy', 'Atmospheric', 'Metroidvania'], hoursMain: 27, hoursComp: 64 },
  { appId: 1030300, franchise: 'hollow-knight', perspective: 'side_scrolling', featured: false, trending: true, themes: ['Dark Fantasy', 'Metroidvania', 'Atmospheric'], hoursMain: 25, hoursComp: 55 },
  { appId: 1593500, franchise: 'god-of-war', perspective: 'third_person', featured: false, trending: false, themes: ['Mythology', 'Father-Son', 'Action'], hoursMain: 21, hoursComp: 51 },
  { appId: 2322010, franchise: 'god-of-war', perspective: 'third_person', featured: false, trending: true, themes: ['Mythology', 'Action', 'Drama'], hoursMain: 26, hoursComp: 55 },
  { appId: 1888930, franchise: 'the-last-of-us', perspective: 'third_person', featured: false, trending: false, themes: ['Post-Apocalyptic', 'Survival', 'Drama'], hoursMain: 15, hoursComp: 24 },
  { appId: 2215430, franchise: 'ghost-of-tsushima', perspective: 'third_person', featured: false, trending: true, themes: ['Samurai', 'Open World', 'Historical'], hoursMain: 25, hoursComp: 62 },
  { appId: 1151640, franchise: 'horizon', perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Post-Apocalyptic', 'Open World'], hoursMain: 30, hoursComp: 61 },
  { appId: 2420110, franchise: 'horizon', perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Post-Apocalyptic', 'Open World'], hoursMain: 29, hoursComp: 88 },
  { appId: 2050650, franchise: 'resident-evil', perspective: 'third_person', featured: false, trending: true, themes: ['Survival Horror', 'Zombies', 'Action'], hoursMain: 16, hoursComp: 60 },
  { appId: 883710, franchise: 'resident-evil', perspective: 'third_person', featured: false, trending: false, themes: ['Survival Horror', 'Zombies', 'Mystery'], hoursMain: 9, hoursComp: 35 },
  { appId: 1196590, franchise: 'resident-evil', perspective: 'first_person', featured: false, trending: false, themes: ['Survival Horror', 'Gothic', 'Mystery'], hoursMain: 10, hoursComp: 38 },
  { appId: 782330, franchise: 'doom', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Demons', 'Fast-Paced'], hoursMain: 14, hoursComp: 28 },
  { appId: 3017860, franchise: 'doom', perspective: 'first_person', featured: false, trending: true, themes: ['Dark Fantasy', 'Sci-Fi', 'Fast-Paced'], hoursMain: 16, hoursComp: 30 },
  { appId: 632470, franchise: null, perspective: 'isometric', featured: false, trending: false, themes: ['Mystery', 'Psychological', 'Noir'], hoursMain: 23, hoursComp: 46 },
  { appId: 1687950, franchise: 'persona', perspective: 'third_person', featured: false, trending: false, themes: ['Anime', 'Supernatural', 'Social Sim'], hoursMain: 101, hoursComp: 135 },
  { appId: 2679460, franchise: 'persona', perspective: 'third_person', featured: false, trending: true, themes: ['High Fantasy', 'Political', 'Turn-Based'], hoursMain: 65, hoursComp: 100 },
  { appId: 620, franchise: 'portal', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Puzzle', 'Comedy'], hoursMain: 9, hoursComp: 23 },
  { appId: 400, franchise: 'portal', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Puzzle', 'Atmospheric'], hoursMain: 3, hoursComp: 10 },
  { appId: 220, franchise: 'half-life', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Dystopian', 'Atmospheric'], hoursMain: 13, hoursComp: 20 },
  { appId: 504230, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Precision', 'Emotional', 'Pixel Art'], hoursMain: 8, hoursComp: 38 },
  { appId: 413150, franchise: null, perspective: 'top_down', featured: false, trending: true, themes: ['Cozy', 'Farming', 'Life Sim'], hoursMain: 53, hoursComp: 165 },
  { appId: 753640, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Space', 'Mystery', 'Exploration'], hoursMain: 17, hoursComp: 26 },
  { appId: 2379780, franchise: null, perspective: 'mixed', featured: false, trending: true, themes: ['Card Game', 'Roguelike', 'Replayable'], hoursMain: 15, hoursComp: 120 },
  { appId: 2358720, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Mythology', 'Action', 'Boss Rush'], hoursMain: 35, hoursComp: 65 },
  { appId: 1903340, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Fantasy', 'Turn-Based', 'Atmospheric'], hoursMain: 30, hoursComp: 62 },
  { appId: 2246340, franchise: 'monster-hunter', perspective: 'third_person', featured: false, trending: true, themes: ['Hunting', 'Co-op', 'Open World'], hoursMain: 35, hoursComp: 120 },
  { appId: 582010, franchise: 'monster-hunter', perspective: 'third_person', featured: false, trending: false, themes: ['Hunting', 'Co-op', 'Action'], hoursMain: 48, hoursComp: 300 },
  { appId: 1462040, franchise: 'final-fantasy', perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Fantasy', 'Cyberpunk'], hoursMain: 33, hoursComp: 88 },
  { appId: 2909400, franchise: 'final-fantasy', perspective: 'third_person', featured: false, trending: true, themes: ['Fantasy', 'Open World', 'Drama'], hoursMain: 48, hoursComp: 130 },
  { appId: 1693980, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Survival Horror', 'Space'], hoursMain: 12, hoursComp: 30 },
  { appId: 870780, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Mystery', 'Supernatural'], hoursMain: 12, hoursComp: 26 },
  { appId: 1850570, franchise: 'death-stranding', perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Atmospheric', 'Exploration'], hoursMain: 40, hoursComp: 112 },
  { appId: 264710, franchise: 'subnautica', perspective: 'first_person', featured: false, trending: false, themes: ['Underwater', 'Survival', 'Exploration'], hoursMain: 30, hoursComp: 55 },
  { appId: 1962700, franchise: 'subnautica', perspective: 'first_person', featured: false, trending: true, themes: ['Underwater', 'Survival', 'Co-op'], hoursMain: 35, hoursComp: 70 },
  { appId: 2868840, franchise: 'slay-the-spire', perspective: 'mixed', featured: false, trending: true, themes: ['Card Game', 'Roguelike', 'Strategy'], hoursMain: 20, hoursComp: 110 },
  { appId: 646570, franchise: 'slay-the-spire', perspective: 'mixed', featured: false, trending: false, themes: ['Card Game', 'Roguelike', 'Strategy'], hoursMain: 12, hoursComp: 190 },
  { appId: 4115450, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Martial Arts', 'Dark Fantasy', 'Fast-Paced'], hoursMain: 20, hoursComp: 40 },
  { appId: 3764200, franchise: 'resident-evil', perspective: 'third_person', featured: true, trending: true, themes: ['Survival Horror', 'Mystery', 'Psychological'], hoursMain: 14, hoursComp: 35 },
  { appId: 3321460, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Open World', 'Fantasy', 'Action'], hoursMain: 45, hoursComp: 95 },
  { appId: 2719590, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Open World', 'Exploration', 'Fantasy'], hoursMain: 40, hoursComp: 100 },
  { appId: 1941540, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Crime', 'Historical', 'Drama'], hoursMain: 16, hoursComp: 28 },
  { appId: 3280350, franchise: 'death-stranding', perspective: 'third_person', featured: false, trending: true, themes: ['Sci-Fi', 'Atmospheric', 'Exploration'], hoursMain: 40, hoursComp: 95 },
  { appId: 3768760, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Espionage', 'Stealth', 'Action'], hoursMain: 15, hoursComp: 30 },
  { appId: 2638890, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Samurai', 'Dark Fantasy', 'Action'], hoursMain: 18, hoursComp: 38 },
  { appId: 3357650, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Sci-Fi', 'Space', 'Action'], hoursMain: 15, hoursComp: 28 },
  { appId: 388860, franchise: null, perspective: 'first_person', featured: false, trending: true, themes: ['Sci-Fi', 'Space', 'Narrative'], hoursMain: 18, hoursComp: 35 },
  { appId: 2769570, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['High Fantasy', 'Comedy', 'Open World'], hoursMain: 35, hoursComp: 70 },
  { appId: 1340720, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Survival', 'Zombies', 'Co-op'], hoursMain: 30, hoursComp: 65 },
  { appId: 3292470, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Arthurian', 'Dark Fantasy', 'Action'], hoursMain: 22, hoursComp: 40 },
  { appId: 2439280, franchise: null, perspective: 'first_person', featured: false, trending: true, themes: ['Steampunk', 'Time Travel', 'Choices Matter'], hoursMain: 25, hoursComp: 55 },
  { appId: 1884870, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Noir', 'Mystery', 'Choices Matter'], hoursMain: 10, hoursComp: 16 },
  { appId: 1328670, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Space Opera', 'Choices Matter'], hoursMain: 60, hoursComp: 115 },
  // Expanded catalog: Racing, Horror, Strategy, Simulation, Classics, PS/Xbox/PC Icons
  { appId: 1551360, franchise: 'forza', perspective: 'third_person', featured: false, trending: true, themes: ['Racing', 'Open World', 'Cars'], hoursMain: 20, hoursComp: 90 },
  { appId: 2440510, franchise: 'forza', perspective: 'first_person', featured: false, trending: false, themes: ['Racing', 'Motorsport', 'Simulation'], hoursMain: 25, hoursComp: 80 },
  { appId: 2124490, franchise: 'silent-hill', perspective: 'third_person', featured: false, trending: true, themes: ['Psychological Horror', 'Survival Horror', 'Mystery'], hoursMain: 16, hoursComp: 24 },
  { appId: 418370, franchise: 'resident-evil', perspective: 'first_person', featured: false, trending: false, themes: ['Survival Horror', 'Horror', 'Mystery'], hoursMain: 9, hoursComp: 22 },
  { appId: 214490, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Horror', 'Sci-Fi', 'Stealth'], hoursMain: 18, hoursComp: 34 },
  { appId: 289070, franchise: 'civilization', perspective: 'top_down', featured: false, trending: true, themes: ['Strategy', 'Turn-Based', 'Historical'], hoursMain: 40, hoursComp: 200 },
  { appId: 1142710, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Strategy', 'Fantasy', 'War'], hoursMain: 50, hoursComp: 180 },
  { appId: 268500, franchise: null, perspective: 'isometric', featured: false, trending: false, themes: ['Strategy', 'Sci-Fi', 'Tactical'], hoursMain: 34, hoursComp: 95 },
  { appId: 227300, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Simulation', 'Driving', 'Relaxing'], hoursMain: 30, hoursComp: 150 },
  { appId: 255710, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Simulation', 'City Builder', 'Sandbox'], hoursMain: 40, hoursComp: 140 },
  { appId: 427520, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Simulation', 'Automation', 'Strategy'], hoursMain: 50, hoursComp: 220 },
  { appId: 294100, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Simulation', 'Sci-Fi', 'Colony Sim'], hoursMain: 60, hoursComp: 250 },
  { appId: 271590, franchise: 'grand-theft-auto', perspective: 'third_person', featured: false, trending: true, themes: ['Open World', 'Crime', 'Action'], hoursMain: 32, hoursComp: 85 },
  { appId: 1817070, franchise: 'spider-man', perspective: 'third_person', featured: false, trending: false, themes: ['Superhero', 'Open World', 'Action'], hoursMain: 17, hoursComp: 36 },
  { appId: 1659420, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Adventure', 'Cinematics', 'Action'], hoursMain: 15, hoursComp: 32 },
  { appId: 976730, franchise: 'halo', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Shooter', 'Classic'], hoursMain: 48, hoursComp: 120 },
  { appId: 1716740, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Space', 'Open World'], hoursMain: 23, hoursComp: 100 },
  { appId: 489830, franchise: 'elder-scrolls', perspective: 'first_person', featured: false, trending: true, themes: ['High Fantasy', 'Open World', 'Classic'], hoursMain: 34, hoursComp: 232 },
  { appId: 22380, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Post-Apocalyptic', 'Classic', 'Choices Matter'], hoursMain: 28, hoursComp: 130 },
  { appId: 409710, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Classic', 'Sci-Fi', 'Dystopian'], hoursMain: 12, hoursComp: 20 },
  { appId: 8870, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Narrative', 'Steampunk'], hoursMain: 11, hoursComp: 25 },
  { appId: 570940, franchise: 'dark-souls', perspective: 'third_person', featured: false, trending: false, themes: ['Dark Fantasy', 'Classic', 'Remaster'], hoursMain: 42, hoursComp: 105 },
  { appId: 524220, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Philosophical', 'Action'], hoursMain: 21, hoursComp: 60 },
  { appId: 287700, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Stealth', 'Tactical', 'Military'], hoursMain: 45, hoursComp: 165 },
  { appId: 208650, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Superhero', 'Noir', 'Open World'], hoursMain: 17, hoursComp: 52 },
  { appId: 379720, franchise: 'doom', perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Demons', 'Fast-Paced'], hoursMain: 11, hoursComp: 26 },
  { appId: 70, franchise: 'half-life', perspective: 'first_person', featured: false, trending: false, themes: ['Classic', 'Sci-Fi', 'Shooter'], hoursMain: 12, hoursComp: 16 },
  { appId: 550, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Co-op', 'Zombies', 'Classic'], hoursMain: 10, hoursComp: 40 },
  { appId: 105600, franchise: null, perspective: 'side_scrolling', featured: false, trending: true, themes: ['Sandbox', 'Indie', 'Classic'], hoursMain: 50, hoursComp: 200 },
  { appId: 391540, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Indie', 'Story Rich', 'Classic'], hoursMain: 7, hoursComp: 22 },
  { appId: 268910, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Indie', 'Boss Rush', 'Hand-Drawn'], hoursMain: 10, hoursComp: 28 },
  { appId: 1057090, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Metroidvania', 'Atmospheric', 'Indie'], hoursMain: 12, hoursComp: 19 },
  { appId: 1426210, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Co-op', 'Adventure', 'Family'], hoursMain: 14, hoursComp: 16 },
  { appId: 2001120, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Co-op', 'Sci-Fi', 'Fantasy'], hoursMain: 14, hoursComp: 18 },
  { appId: 588650, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Roguelike', 'Indie', 'Action'], hoursMain: 14, hoursComp: 80 },
  { appId: 1794680, franchise: null, perspective: 'top_down', featured: false, trending: false, themes: ['Indie', 'Roguelike', 'Action'], hoursMain: 15, hoursComp: 55 },
  { appId: 275850, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Space', 'Exploration', 'Simulation'], hoursMain: 30, hoursComp: 100 },
  { appId: 1113000, franchise: 'persona', perspective: 'third_person', featured: false, trending: false, themes: ['Anime', 'Mystery', 'Classic'], hoursMain: 68, hoursComp: 115 },
  // Mandatory games (GTA series, Spider-Man, Resident Evil 3, Hogwarts Legacy, TLOU2, COD MW4)
  { appId: 1546970, franchise: 'grand-theft-auto', perspective: 'third_person', featured: false, trending: false, themes: ['Open World', 'Crime', 'Classic'], hoursMain: 15, hoursComp: 38 },
  { appId: 1546990, franchise: 'grand-theft-auto', perspective: 'third_person', featured: false, trending: false, themes: ['Open World', 'Crime', '80s'], hoursMain: 18, hoursComp: 40 },
  { appId: 1547000, franchise: 'grand-theft-auto', perspective: 'third_person', featured: false, trending: false, themes: ['Open World', 'Crime', 'Classic'], hoursMain: 32, hoursComp: 74 },
  { appId: 12210, franchise: 'grand-theft-auto', perspective: 'third_person', featured: false, trending: false, themes: ['Open World', 'Crime', 'Drama'], hoursMain: 28, hoursComp: 60 },
  { appId: 1817190, franchise: 'spider-man', perspective: 'third_person', featured: false, trending: true, themes: ['Superhero', 'Open World', 'Winter'], hoursMain: 8, hoursComp: 18 },
  { appId: 2651280, franchise: 'spider-man', perspective: 'third_person', featured: true, trending: true, themes: ['Superhero', 'Open World', 'Action'], hoursMain: 18, hoursComp: 30 },
  { appId: 952060, franchise: 'resident-evil', perspective: 'third_person', featured: false, trending: false, themes: ['Survival Horror', 'Zombies', 'Remake'], hoursMain: 6, hoursComp: 20 },
  { appId: 990080, franchise: null, perspective: 'third_person', featured: true, trending: true, themes: ['Fantasy', 'Open World', 'Magic'], hoursMain: 27, hoursComp: 69 },
  { appId: 2531310, franchise: 'the-last-of-us', perspective: 'third_person', featured: true, trending: true, themes: ['Post-Apocalyptic', 'Survival', 'Drama'], hoursMain: 25, hoursComp: 45 },
  { appId: 4435490, franchise: 'call-of-duty', perspective: 'first_person', featured: false, trending: true, themes: ['Military', 'Shooter', 'Multiplayer'], hoursMain: 8, hoursComp: 40 },
  // Broad cross-generation catalogue expansion (AAA, Indie, Classics, Remakes)
  { appId: 1888160, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Mecha', 'Action', 'Sci-Fi'], hoursMain: 18, hoursComp: 55 },
  { appId: 1627720, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Dark Fantasy', 'Steampunk', 'Soulslike'], hoursMain: 30, hoursComp: 60 },
  { appId: 2161700, franchise: 'persona', perspective: 'third_person', featured: false, trending: true, themes: ['Anime', 'Supernatural', 'Remake'], hoursMain: 65, hoursComp: 105 },
  { appId: 2515020, franchise: 'final-fantasy', perspective: 'third_person', featured: false, trending: true, themes: ['Dark Fantasy', 'Action', 'Summons'], hoursMain: 38, hoursComp: 80 },
  { appId: 1771300, franchise: null, perspective: 'first_person', featured: false, trending: true, themes: ['Medieval', 'Historical', 'Open World'], hoursMain: 55, hoursComp: 140 },
  { appId: 553850, franchise: null, perspective: 'third_person', featured: false, trending: true, themes: ['Co-op', 'Sci-Fi', 'Shooter'], hoursMain: 25, hoursComp: 100 },
  { appId: 2054970, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Fantasy', 'Open World', 'Action'], hoursMain: 30, hoursComp: 80 },
  { appId: 601150, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Stylish Action', 'Demons', 'Fast-Paced'], hoursMain: 11, hoursComp: 40 },
  { appId: 1868140, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Indie', 'Cozy', 'Adventure'], hoursMain: 24, hoursComp: 55 },
  { appId: 1562430, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Horror', 'Fishing', 'Indie'], hoursMain: 10, hoursComp: 22 },
  { appId: 1649240, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Roguelike', 'Shooter'], hoursMain: 20, hoursComp: 60 },
  { appId: 1895880, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Adventure', 'Family'], hoursMain: 11, hoursComp: 18 },
  { appId: 1222140, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Sci-Fi', 'Choices Matter', 'Drama'], hoursMain: 12, hoursComp: 32 },
  { appId: 1237970, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Sci-Fi', 'Mecha', 'Shooter'], hoursMain: 6, hoursComp: 14 },
  { appId: 546560, franchise: 'half-life', perspective: 'vr', featured: false, trending: false, themes: ['VR', 'Sci-Fi', 'Horror'], hoursMain: 12, hoursComp: 18 },
  { appId: 377160, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Post-Apocalyptic', 'Open World', 'Sandbox'], hoursMain: 27, hoursComp: 155 },
  { appId: 435150, franchise: null, perspective: 'isometric', featured: false, trending: false, themes: ['Fantasy', 'Turn-Based', 'Choices Matter'], hoursMain: 60, hoursComp: 150 },
  { appId: 2138710, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Martial Arts', 'Action', 'Indie'], hoursMain: 6, hoursComp: 20 },
  { appId: 1325200, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Samurai', 'Soulslike', 'Co-op'], hoursMain: 45, hoursComp: 120 },
  { appId: 1182900, franchise: 'a-plague-tale', perspective: 'third_person', featured: false, trending: false, themes: ['Historical', 'Stealth', 'Drama'], hoursMain: 17, hoursComp: 26 },
  { appId: 752590, franchise: 'a-plague-tale', perspective: 'third_person', featured: false, trending: false, themes: ['Historical', 'Stealth', 'Drama'], hoursMain: 11, hoursComp: 18 },
  { appId: 35140, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Superhero', 'Stealth', 'Classic'], hoursMain: 12, hoursComp: 24 },
  { appId: 200260, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Superhero', 'Open World', 'Classic'], hoursMain: 12, hoursComp: 38 },
  { appId: 387290, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Metroidvania', 'Emotional', 'Indie'], hoursMain: 8, hoursComp: 12 },
  { appId: 460950, franchise: null, perspective: 'side_scrolling', featured: false, trending: false, themes: ['Indie', 'Noir', 'Fast-Paced'], hoursMain: 5, hoursComp: 10 },
  { appId: 638970, franchise: null, perspective: 'third_person', featured: false, trending: false, themes: ['Crime', 'Drama', 'Open World'], hoursMain: 32, hoursComp: 135 },
  { appId: 20920, franchise: 'the-witcher', perspective: 'third_person', featured: false, trending: false, themes: ['Dark Fantasy', 'Choices Matter', 'Classic'], hoursMain: 24, hoursComp: 55 },
  { appId: 304240, franchise: 'resident-evil', perspective: 'third_person', featured: false, trending: false, themes: ['Survival Horror', 'Zombies', 'Classic'], hoursMain: 11, hoursComp: 30 },
  { appId: 21690, franchise: 'resident-evil', perspective: 'third_person', featured: false, trending: false, themes: ['Survival Horror', 'Co-op', 'Action'], hoursMain: 12, hoursComp: 35 },
  { appId: 730, franchise: null, perspective: 'first_person', featured: false, trending: true, themes: ['Tactical', 'Competitive', 'Online PvP'], hoursMain: 20, hoursComp: 500 },
  { appId: 1446780, franchise: 'monster-hunter', perspective: 'third_person', featured: false, trending: false, themes: ['Hunting', 'Co-op', 'Action'], hoursMain: 25, hoursComp: 120 },
  { appId: 1533420, franchise: null, perspective: 'first_person', featured: false, trending: false, themes: ['Indie', 'Fast-Paced', 'Platformer'], hoursMain: 10, hoursComp: 24 },
  { appId: 335300, franchise: 'dark-souls', perspective: 'third_person', featured: false, trending: false, themes: ['Dark Fantasy', 'Classic', 'RPG'], hoursMain: 46, hoursComp: 115 },
  // The Dark Pictures Anthology (Supermassive Games)
  { appId: 939850, franchise: 'the-dark-pictures', perspective: 'third_person', featured: false, trending: false, themes: ['Horror', 'Choices Matter', 'Interactive Drama', 'Co-op'], hoursMain: 5, hoursComp: 18 },
  { appId: 1194630, franchise: 'the-dark-pictures', perspective: 'third_person', featured: false, trending: false, themes: ['Horror', 'Choices Matter', 'Interactive Drama', 'Psychological'], hoursMain: 5, hoursComp: 18 },
  { appId: 1281590, franchise: 'the-dark-pictures', perspective: 'third_person', featured: false, trending: false, themes: ['Horror', 'Choices Matter', 'Interactive Drama', 'Sci-Fi'], hoursMain: 6, hoursComp: 20 },
  { appId: 1567020, franchise: 'the-dark-pictures', perspective: 'third_person', featured: false, trending: false, themes: ['Horror', 'Choices Matter', 'Interactive Drama', 'Mystery'], hoursMain: 7, hoursComp: 22 },
  { appId: 2255370, franchise: 'the-dark-pictures', perspective: 'third_person', featured: false, trending: true, themes: ['Sci-Fi', 'Horror', 'Choices Matter', 'Space'], hoursMain: 8, hoursComp: 22 },
];

function stripHtml(input = '') {
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/['’®™:]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
    return res.ok && (res.headers.get('content-type') || '').startsWith('image/');
  } catch {
    return false;
  }
}

function parseReleaseDate(dateStr, comingSoon) {
  if (!dateStr) return { iso: null, year: null, status: comingSoon ? 'upcoming' : 'released' };
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    const iso = d.toISOString().slice(0, 10);
    const year = d.getUTCFullYear();
    const isFuture = d.getTime() > Date.now();
    return { iso, year, status: comingSoon || isFuture ? 'upcoming' : 'released' };
  }
  const yearMatch = dateStr.match(/\b(19|20)\d{2}\b/);
  return {
    iso: null,
    year: yearMatch ? Number(yearMatch[0]) : null,
    status: comingSoon ? 'upcoming' : 'released',
  };
}

async function fetchApp(entry) {
  const { appId } = entry;
  const url = `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=en`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) {
      console.warn(`FAIL ${appId}: HTTP ${res.status}`);
      return null;
    }
    const json = await res.json();
    const payload = json[String(appId)];
    if (!payload?.success || !payload.data) {
      console.warn(`SKIP ${appId}: success=false`);
      return null;
    }
    const d = payload.data;

    // Verify high-res Steam CDN artwork URLs
    const base = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}`;
    const [hasHero, hasCover2x, hasCover1x, hasLogo] = await Promise.all([
      headOk(`${base}/library_hero.jpg`),
      headOk(`${base}/library_600x900_2x.jpg`),
      headOk(`${base}/library_600x900.jpg`),
      headOk(`${base}/logo.png`),
    ]);

    const coverUrl = hasCover2x
      ? `${base}/library_600x900_2x.jpg`
      : hasCover1x
        ? `${base}/library_600x900.jpg`
        : d.header_image;

    const heroUrl = hasHero
      ? `${base}/library_hero.jpg`
      : d.background_raw || d.screenshots?.[0]?.path_full || d.header_image;

    const { iso, year, status } = parseReleaseDate(d.release_date?.date, d.release_date?.coming_soon);

    const categories = (d.categories || []).map((c) => c.description);
    const isMultiplayer = categories.some((c) => /multi-player|co-op|pvp/i.test(c));
    const gameModes = [];
    if (categories.some((c) => /single-player/i.test(c))) gameModes.push('Single-player');
    if (categories.some((c) => /co-op/i.test(c))) gameModes.push('Co-op');
    if (categories.some((c) => /multi-player|pvp/i.test(c))) gameModes.push('Multiplayer');
    if (categories.some((c) => /online pvp/i.test(c))) gameModes.push('Online PvP');
    if (categories.some((c) => /split\/shared screen/i.test(c))) gameModes.push('Local Co-op');
    if (gameModes.length === 0) gameModes.push('Single-player');

    const platforms = [];
    if (d.platforms?.windows) platforms.push('PC');
    if (d.platforms?.mac) platforms.push('macOS');
    if (d.platforms?.linux) platforms.push('Linux');
    if (d.controller_support === 'full' || !platforms.includes('PlayStation 5')) {
      // Steam API only reports desktop platforms; real console availability added carefully via genre/publisher?
      // Better: keep Steam-verified platforms accurately!
    }

    const screenshots = (d.screenshots || []).slice(0, 10).map((s, idx) => ({
      url: s.path_full,
      thumbnailUrl: s.path_thumbnail,
      sortOrder: idx,
    }));

    const videos = (d.movies || [])
      .map((m, idx) => ({
        title: m.name,
        thumbnailUrl: m.thumbnail || null,
        videoUrl: m.mp4?.max || m.mp4?.['480'] || m.webm?.max || m.webm?.['480'] || null,
        hlsUrl: m.hls_h264 || null,
        sortOrder: idx,
      }))
      .filter((v) => Boolean(v.videoUrl || v.hlsUrl))
      .slice(0, 4);

    const ageRating = d.ratings?.esrb?.rating
      ? `ESRB ${d.ratings.esrb.rating.toUpperCase()}`
      : d.required_age && Number(d.required_age) >= 17
        ? 'M (17+)'
        : d.required_age && Number(d.required_age) >= 13
          ? 'T (13+)'
          : null;

    return {
      slug: slugify(d.name),
      title: d.name,
      alternativeTitles: [],
      shortDescription: stripHtml(d.short_description || ''),
      description: stripHtml(d.about_the_game || d.detailed_description || d.short_description || ''),
      releaseDate: iso,
      releaseYear: year,
      releaseDateDisplay: d.release_date?.date || 'TBA',
      releaseStatus: status,
      developers: d.developers || [],
      publishers: d.publishers || [],
      genres: (d.genres || []).map((g) => g.description),
      themes: entry.themes || [],
      platforms: platforms.length ? platforms : ['PC'],
      gameModes,
      isMultiplayer,
      perspective: entry.perspective,
      ageRating,
      ageRatingDescription: d.ratings?.esrb?.descriptors || null,
      officialWebsite: d.website || `https://store.steampowered.com/app/${appId}/`,
      steamAppId: appId,
      criticScore: d.metacritic?.score ?? null,
      criticSource: d.metacritic?.score ? 'Metacritic' : null,
      criticUrl: d.metacritic?.url || null,
      recommendations: d.recommendations?.total || 0,
      estimatedHoursMain: entry.hoursMain,
      estimatedHoursCompletionist: entry.hoursComp,
      franchiseSlug: entry.franchise,
      isFeatured: entry.featured,
      isTrending: entry.trending,
      artwork: {
        cover: coverUrl,
        hero: heroUrl,
        header: d.header_image,
        logo: hasLogo ? `${base}/logo.png` : null,
        hasPortraitCover: hasCover2x || hasCover1x,
      },
      screenshots,
      videos,
      purchaseLinks: [
        {
          storeName: 'Steam',
          url: `https://store.steampowered.com/app/${appId}/`,
          priceDisplay: d.is_free ? 'Free to Play' : d.price_overview?.final_formatted || null,
        },
      ],
      dataSource: 'steam',
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn(`ERR ${appId}:`, err.message);
    return null;
  }
}

async function main() {
  const outDir = path.resolve(process.cwd(), process.env.SEED_OUT_DIR || path.join('src', 'data'));
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, 'steam-catalog.json');

  let existing = [];
  const forceRefresh = process.argv.includes('--refresh');
  if (!forceRefresh) {
    try {
      existing = JSON.parse(await fs.readFile(outPath, 'utf8'));
    } catch {
      existing = [];
    }
  }
  const existingByAppId = new Map(existing.map((g) => [g.steamAppId, g]));
  const toFetch = STEAM_APPS.filter((a) => !existingByAppId.has(a.appId));

  console.log(
    `Existing: ${existing.length} | New to fetch: ${toFetch.length} | Total target: ${STEAM_APPS.length}`
  );
  const results = [...existing];
  const seenIds = new Set(existing.map((g) => g.steamAppId));
  // Fetch in parallel batches with short timeouts so transient stalls never hang
  const batchSize = 6;
  for (let i = 0; i < toFetch.length; i += batchSize) {
    const batch = toFetch.slice(i, i + batchSize);
    const items = await Promise.all(batch.map(fetchApp));
    for (const item of items) {
      if (item && !seenIds.has(item.steamAppId)) {
        seenIds.add(item.steamAppId);
        results.push(item);
        console.log(
          `OK [${item.steamAppId}] ${item.title} (${item.releaseDateDisplay}) | cover=${item.artwork.hasPortraitCover ? '2:3' : 'hdr'} logo=${Boolean(item.artwork.logo)} mc=${item.criticScore ?? '-'}`
        );
      }
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  await fs.writeFile(outPath, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\nSaved ${results.length} verified Steam games to ${outPath}`);
}

main();
