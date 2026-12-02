import type { AppEntry } from "@/types/ipc";

/**
 * Scores a candidate string against a fuzzy query.
 * Returns null if the query characters do not appear in order.
 */
export function fuzzyScore(query: string, target: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = target.toLowerCase();

  const exactIdx = t.indexOf(q);
  if (exactIdx !== -1) {
    // Prefix or exact substring match gets a strong boost
    return 100 - exactIdx * 2 + (exactIdx === 0 ? 40 : 0);
  }

  let qi = 0;
  let score = 0;
  let consecutive = 0;

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      consecutive += 1;
      const atBoundary = ti === 0 || t[ti - 1] === " " || t[ti - 1] === "-" || t[ti - 1] === "_";
      score += consecutive * 4 + (atBoundary ? 8 : 1);
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  return qi === q.length ? score : null;
}

export function rankApps(apps: AppEntry[], query: string): AppEntry[] {
  const q = query.trim();
  const nowSec = Math.floor(Date.now() / 1000);

  const scored: Array<{ app: AppEntry; score: number }> = [];
  for (const app of apps) {
    const nameScore = fuzzyScore(q, app.name);
    const pathScore = q ? fuzzyScore(q, app.executablePath) : 0;
    const matchScore =
      nameScore !== null
        ? nameScore * 2
        : pathScore !== null
          ? pathScore * 0.5
          : null;

    if (matchScore === null) continue;

    const pinBonus = app.pinned ? 60 : 0;
    const freqBonus = Math.min(app.launchCount * 6, 48);
    const recencyBonus =
      app.lastLaunchedAt && nowSec - app.lastLaunchedAt < 86_400
        ? 20
        : app.lastLaunchedAt && nowSec - app.lastLaunchedAt < 604_800
          ? 10
          : 0;

    scored.push({
      app,
      score: matchScore + pinBonus + freqBonus + recencyBonus,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.app.name.localeCompare(b.app.name));
  return scored.map((s) => s.app);
}
