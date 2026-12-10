// Reads a user's public GitHub contribution count for a calendar year.
// Shared by the build (number baked into the HTML) and /api/contributions.
// Source: the HTML fragment behind the profile calendar, no token needed. It counts
// "contributions" (commits, PRs, issues, reviews, private work), not only commits.

export const USER = "vvazquezcolina";

export const contributionsUrl = (user, year) =>
  `https://github.com/users/${user}/contributions?from=${year}-01-01&to=${year}-12-31`;

// Returns { year, total }. Prefers the "8,980 contributions in 2026" heading and falls
// back to adding up the per-day tooltips ("9 contributions on January 25th.").
export function parseContributions(html, expectedYear) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const heading = text.match(/([\d,]+) contributions? in (\d{4})/i);
  if (heading) return { year: Number(heading[2]), total: Number(heading[1].replace(/,/g, "")) };

  let total = 0;
  let days = 0;
  for (const day of html.matchAll(/>\s*(No|[\d,]+) contributions? on [^<]+</gi)) {
    days++;
    if (day[1].toLowerCase() !== "no") total += Number(day[1].replace(/,/g, ""));
  }
  if (days > 0 && expectedYear) return { year: expectedYear, total };

  throw new Error("No contribution count found in the GitHub response");
}

export async function fetchContributions({ user = USER, year = new Date().getUTCFullYear(), timeoutMs = 8000 } = {}) {
  const response = await fetch(contributionsUrl(user, year), {
    headers: { "User-Agent": "victor-vazquez-portfolio", Accept: "text/html" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { total } = parseContributions(await response.text(), year);
  return { year, total, updatedAt: new Date().toISOString() };
}
