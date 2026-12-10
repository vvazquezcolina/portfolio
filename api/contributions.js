// GET /api/contributions -> { year, total, updatedAt }
// Cached at the edge for an hour. If GitHub fails, answers 502 with the last known value:
// the one this instance saw last, or the one baked into the build (/contributions.json).
import { fetchContributions } from "../lib/contributions.mjs";

let lastKnown = null;

export async function GET(request) {
  try {
    lastKnown = await fetchContributions();
    return Response.json(lastKnown, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    let fallback = lastKnown;
    if (!fallback) {
      try {
        const response = await fetch(new URL("/contributions.json", request.url), { signal: AbortSignal.timeout(3000) });
        if (response.ok) fallback = await response.json();
      } catch {}
    }
    return Response.json(
      { error: `Could not read GitHub contributions: ${error.message}`, ...(fallback && { ...fallback, stale: true }) },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
