// Fetched once per build. Every request falls back to the last known value, so
// a rate-limited or offline build still ships sensible numbers.

import { GITHUB_TOKEN } from "astro:env/server";

const FALLBACK = {
  argentStars: 3083,
  argentDownloads: 498_829,
  argentPRs: 280,
  rnghStars: 6794,
  rnghDownloads: 34_194_908,
  rnghPRs: 80,
  radonStars: 1721,
  radonPRs: 33,
  swmPRs: 405,
};

export type Stats = Record<keyof typeof FALLBACK, string>;

const headers: Record<string, string> = {
  accept: "application/vnd.github+json",
  "user-agent": "latekvo.github.io",
};
if (GITHUB_TOKEN) headers.authorization = `Bearer ${GITHUB_TOKEN}`;

async function json(url: string): Promise<any> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function get(
  fetcher: () => Promise<unknown>,
  fallback: number,
): Promise<number> {
  try {
    const value = await fetcher();
    return typeof value === "number" && value > 0 ? value : fallback;
  } catch {
    return fallback;
  }
}

const stars = (repo: string) => async () =>
  (await json(`https://api.github.com/repos/${repo}`)).stargazers_count;

const downloads = (pkg: string) => async () =>
  (await json(`https://api.npmjs.org/downloads/point/last-month/${pkg}`))
    .downloads;

const mergedPRs = (scope: string) => async () =>
  (
    await json(
      `https://api.github.com/search/issues?per_page=1&q=${encodeURIComponent(
        `author:latekvo is:pr is:merged ${scope}`,
      )}`,
    )
  ).total_count;

export function compact(n: number): string {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(n);
}

let cached: Promise<Stats> | undefined;

export function getStats(): Promise<Stats> {
  cached ??= (async () => {
    const f = FALLBACK;
    const values = await Promise.all([
      get(stars("software-mansion/argent"), f.argentStars),
      get(downloads("@swmansion/argent"), f.argentDownloads),
      get(mergedPRs("repo:software-mansion/argent"), f.argentPRs),
      get(stars("software-mansion/react-native-gesture-handler"), f.rnghStars),
      get(downloads("react-native-gesture-handler"), f.rnghDownloads),
      get(
        mergedPRs("repo:software-mansion/react-native-gesture-handler"),
        f.rnghPRs,
      ),
      get(stars("software-mansion/radon-ide"), f.radonStars),
      get(mergedPRs("repo:software-mansion/radon-ide"), f.radonPRs),
      get(
        mergedPRs("is:public org:software-mansion org:software-mansion-labs"),
        f.swmPRs,
      ),
    ]);
    const keys = Object.keys(FALLBACK) as (keyof typeof FALLBACK)[];
    return Object.fromEntries(
      keys.map((key, i) => [
        key,
        /PRs$/.test(key) ? String(values[i]) : compact(values[i]!),
      ]),
    ) as Stats;
  })();
  return cached;
}
