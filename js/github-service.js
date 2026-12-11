/* ==========================================================================
   GITHUB LIVE DATA SERVICE — https://github.com/yathaarthj03-blip
   Fetches live contribution calendar + profile metrics (CORS-enabled) with
   instant fallback to ./js/github-fallback.json so 2D bar, 3D bar, and 3D
   GitHub City share the exact same live 1-to-1 data.
   ========================================================================== */

export const GITHUB_USERNAME = 'yathaarthj03-blip';
export const GITHUB_PROFILE_URL = 'https://github.com/yathaarthj03-blip';

const CONTRIB_API = `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`;
const USER_API = `https://api.github.com/users/${GITHUB_USERNAME}`;
const FALLBACK_URL = './js/github-fallback.json';

function normalizeDataset(rawContribs, total, publicRepos) {
  // Align strictly to GitHub's Sunday-to-Saturday 53×7 calendar columns (pad trailing days of last week, never shift rows!)
  const list = Array.isArray(rawContribs) ? rawContribs.slice(-371) : [];
  const totalCells = 53 * 7;
  const padded = [];

  // Only add leading blanks if the first date isn't already a Sunday
  let leadPad = 0;
  if (list.length > 0 && list[0].date) {
    const dt = new Date(`${list[0].date}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      leadPad = dt.getUTCDay(); // 0 for Sunday
    }
  }
  for (let i = 0; i < leadPad; i++) {
    padded.push({ date: '', count: 0, level: 0 });
  }
  for (let i = 0; i < list.length && padded.length < totalCells; i++) {
    const c = list[i];
    padded.push({
      date: c.date || '',
      count: Number(c.count) || 0,
      level: Math.max(0, Math.min(4, Number(c.level) || 0)),
    });
  }
  // Right-pad remaining days of the final incomplete week cleanly
  while (padded.length < totalCells) {
    padded.push({ date: '', count: 0, level: 0 });
  }

  // Organize into 53 weeks × 7 days (Sunday..Saturday rows)
  const weeks = [];
  let activeDays = 0;
  let maxCount = 0;
  let bestDay = null;
  let currentStreak = 0;
  let longestStreak = 0;
  const levelCounts = [0, 0, 0, 0, 0];

  for (let w = 0; w < 53; w++) {
    const col = [];
    let weekTotal = 0;
    let weekMaxLevel = 0;
    for (let d = 0; d < 7; d++) {
      const cell = padded[w * 7 + d] || { date: '', count: 0, level: 0 };
      col.push(cell);
      weekTotal += cell.count;
      if (cell.level > weekMaxLevel) weekMaxLevel = cell.level;
      levelCounts[cell.level]++;
      if (cell.count > 0) {
        activeDays++;
        currentStreak++;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
        if (cell.count > maxCount) {
          maxCount = cell.count;
          bestDay = cell;
        }
      } else {
        currentStreak = 0;
      }
    }
    weeks.push({ index: w, days: col, total: weekTotal, maxLevel: weekMaxLevel });
  }

  return {
    username: GITHUB_USERNAME,
    profileUrl: GITHUB_PROFILE_URL,
    totalContributions: typeof total === 'number' ? total : padded.reduce((s, c) => s + c.count, 0),
    publicRepos: typeof publicRepos === 'number' ? publicRepos : 7,
    activeDays,
    longestStreak,
    maxCount,
    bestDay,
    levelCounts,
    days: padded,
    weeks,
  };
}

export async function fetchGitHubTreasuryData() {
  // Always try live GitHub endpoints first, with graceful fallback to local cached live snapshot
  try {
    const [contribRes, userRes] = await Promise.all([
      fetch(CONTRIB_API, { cache: 'no-store' }),
      fetch(USER_API, { cache: 'no-store' }).catch(() => null),
    ]);

    if (contribRes && contribRes.ok) {
      const contribJson = await contribRes.json();
      let publicRepos = 7;
      if (userRes && userRes.ok) {
        const userJson = await userRes.json();
        if (typeof userJson.public_repos === 'number') {
          publicRepos = userJson.public_repos;
        }
      }
      const total = contribJson?.total?.lastYear;
      return normalizeDataset(contribJson.contributions, total, publicRepos);
    }
  } catch (err) {
    // Fall through cleanly to local fallback snapshot
  }

  try {
    const fbRes = await fetch(FALLBACK_URL);
    if (fbRes.ok) {
      const fb = await fbRes.json();
      return normalizeDataset(fb.contributions, fb.total, fb.publicRepos);
    }
  } catch (err) {
    // Minimal synthetic safety fallback if even local JSON fails
  }

  return normalizeDataset([], 0, 7);
}
