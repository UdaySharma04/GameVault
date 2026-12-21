import fs from 'node:fs';

const base = 'http://localhost:3000';
const steam = JSON.parse(fs.readFileSync('src/data/steam-catalog.json', 'utf8'));
const cons = JSON.parse(fs.readFileSync('src/data/console-catalog.json', 'utf8'));
const all = [...steam, ...cons];

async function verify() {
  // 1. Duplicate check
  const slugs = new Set();
  const dupSlugs = [];
  for (const g of all) {
    if (slugs.has(g.slug)) dupSlugs.push(g.slug);
    slugs.add(g.slug);
  }
  const appIds = new Set();
  const dupIds = [];
  for (const g of steam) {
    if (appIds.has(g.steamAppId)) dupIds.push(g.steamAppId);
    appIds.add(g.steamAppId);
  }
  console.log(`TOTAL CATALOG: ${all.length} (steam=${steam.length}, console=${cons.length})`);
  console.log(`DUPLICATES: slugs=${dupSlugs.length} steamIds=${dupIds.length}`);

  // Warm server once so .gamevault-data/store.json is bootstrapped before parallel tests
  await fetch(`${base}/api/trending?limit=3`, { signal: AbortSignal.timeout(8000) });

  // 2. Mandatory game search check (batched 6 at a time)
  const mandatoryQueries = [
    'Grand Theft Auto III', 'Grand Theft Auto: Vice City', 'Grand Theft Auto: San Andreas',
    'Grand Theft Auto IV', 'Grand Theft Auto V', 'Grand Theft Auto VI',
    'Spider-Man Remastered', 'Miles Morales', 'Spider-Man 2',
    'Resident Evil 2', 'Resident Evil 3', 'Resident Evil 4',
    'Resident Evil 7', 'Resident Evil Village',
    'Ghost of Tsushima', 'Hogwarts Legacy', 'God of War',
    'God of War Ragnarök', 'Last of Us', 'Black Myth: Wukong',
    'Uncharted 4', 'Modern Warfare'
  ];
  const searchResults = [];
  for (let i = 0; i < mandatoryQueries.length; i += 6) {
    const batch = await Promise.all(
      mandatoryQueries.slice(i, i + 6).map(async (q) => {
        const r = await fetch(`${base}/api/search?q=${encodeURIComponent(q)}`, {
          signal: AbortSignal.timeout(8000),
        }).then((x) => x.json());
        return { q, count: r.games?.length || 0, top: r.games?.[0]?.title, slug: r.games?.[0]?.slug };
      })
    );
    searchResults.push(...batch);
  }
  let missingMandatory = 0;
  for (const sr of searchResults) {
    if (sr.count === 0) {
      missingMandatory++;
      console.log('MISSING:', sr.q);
    }
  }
  console.log(`MANDATORY SEARCH: ${mandatoryQueries.length - missingMandatory}/${mandatoryQueries.length} found`);
  const mw4 = searchResults.find((x) => x.q === 'Modern Warfare');
  console.log('COD MW4 CHECK:', mw4);

  // 3. Homepage check (Dev Fav heading, tagline, label, all 16 titles, section order)
  const home = await fetch(`${base}/`, { signal: AbortSignal.timeout(5000) }).then((r) => r.text());
  console.log('HOME Dev Fav heading:', home.includes("Website's Dev Fav") || home.includes('Website&#x27;s Dev Fav'));
  console.log('HOME Dev Fav label:', home.includes('CURATED BY THE DEVELOPERS'));
  console.log('HOME Dev Fav tagline:', home.includes('revisit a thousand times'));

  const devFavTitles = [
    'Ghost of Tsushima', 'Resident Evil 2', 'Resident Evil 3', 'Resident Evil 4',
    'Resident Evil 7: Biohazard', 'Resident Evil Village',
    'Spider-Man Remastered', 'Miles Morales', 'Spider-Man 2',
    'Hogwarts Legacy', 'God of War (2018)', 'God of War Ragnarök',
    'The Last of Us Part I', 'The Last of Us Part II',
    'Black Myth: Wukong', 'Uncharted 4'
  ];
  const missingDevFav = devFavTitles.filter((t) => !home.includes(t));
  console.log(
    `DEV FAV IN HOME: ${devFavTitles.length - missingDevFav.length}/16`,
    missingDevFav.length ? `MISSING: ${missingDevFav.join(', ')}` : 'ALL PRESENT'
  );

  const posTrending = home.indexOf('Trending Games');
  const posNew = home.indexOf('New Releases');
  const posDevFav = home.indexOf('CURATED BY THE DEVELOPERS');
  const posFranchises = home.indexOf('Popular Franchises');
  const posGenres = home.indexOf('Explore by Genre');
  const posUpcoming = home.indexOf('Upcoming Releases');
  const posCommunity = home.indexOf('Community Activity');
  const ordered =
    posTrending > 0 &&
    posTrending < posNew &&
    posNew < posDevFav &&
    posDevFav < posFranchises &&
    posFranchises < posGenres &&
    posGenres < posUpcoming &&
    posUpcoming < posCommunity;
  console.log('SECTION ORDER OK:', ordered);

  // 4. Verify key routes + new detail pages (parallel)
  const routes = [
    '/', '/discover', '/games', '/genres', '/platforms', '/franchises',
    '/franchises/grand-theft-auto', '/franchises/spider-man', '/franchises/the-legend-of-zelda',
    '/games/grand-theft-auto-vi', '/games/uncharted-4-a-thiefs-end',
    '/games/hogwarts-legacy', '/games/marvels-spider-man-2',
    '/games/the-last-of-us-part-ii-remastered', '/games/resident-evil-3',
    '/games/call-of-duty-modern-warfare-4', '/games/bloodborne',
    '/games/the-legend-of-zelda-breath-of-the-wild', '/library', '/community', '/login', '/signup', '/admin'
  ];
  const routeChecks = [];
  for (let i = 0; i < routes.length; i += 6) {
    const batch = await Promise.all(
      routes.slice(i, i + 6).map(async (r) => {
        const res = await fetch(`${base}${r}`, { signal: AbortSignal.timeout(8000) });
        return { r, status: res.status };
      })
    );
    routeChecks.push(...batch);
  }
  const badRoutes = routeChecks.filter((x) => x.status !== 200);
  console.log(`ROUTES: ${routes.length - badRoutes.length}/${routes.length} HTTP 200`, badRoutes.length ? badRoutes : '');

  // 5. Verify artwork HEAD for newly added mandatory games
  const sampleSlugs = [
    'grand-theft-auto-vi', 'uncharted-4-a-thiefs-end', 'call-of-duty-modern-warfare-4',
    'marvels-spider-man-2', 'marvels-spider-man-miles-morales', 'hogwarts-legacy',
    'the-last-of-us-part-ii-remastered', 'resident-evil-3', 'bloodborne',
    'the-legend-of-zelda-breath-of-the-wild', 'grand-theft-auto-iii-the-definitive-edition',
    'grand-theft-auto-vice-city-the-definitive-edition', 'grand-theft-auto-san-andreas-the-definitive-edition',
    'grand-theft-auto-iv-the-complete-edition'
  ];
  const artChecks = await Promise.all(
    sampleSlugs.map(async (slug) => {
      const g = all.find((x) => x.slug === slug);
      if (!g) return { slug, status: 'NOT_IN_JSON' };
      try {
        const r = await fetch(g.artwork.cover, {
          method: 'HEAD',
          signal: AbortSignal.timeout(4500),
          headers: { 'User-Agent': 'GameVault/1.0' },
        });
        return { slug, status: r.status };
      } catch {
        return { slug, status: 'ERR' };
      }
    })
  );
  const badArt = artChecks.filter((a) => a.status !== 200);
  console.log(`MANDATORY ARTWORK: ${artChecks.length - badArt.length}/${artChecks.length} OK`, badArt.length ? badArt : '');

  // 6. Verify Auth + Library persistence
  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'elena@gamevault.local', password: 'gamevault-demo-1' }),
    signal: AbortSignal.timeout(4000),
  });
  const cookie = loginRes.headers.get('set-cookie')?.split(';')[0];
  const libRes = await fetch(`${base}/api/library`, {
    headers: { Cookie: cookie },
    signal: AbortSignal.timeout(4000),
  }).then((r) => r.json());
  console.log(`AUTH & LIBRARY: status=${loginRes.status} entries=${libRes.entries?.length ?? 0}`);

  if (dupSlugs.length || dupIds.length || missingMandatory || missingDevFav.length || badRoutes.length || !ordered) {
    process.exit(1);
  }
}

verify().catch((e) => {
  console.error(e);
  process.exit(1);
});
