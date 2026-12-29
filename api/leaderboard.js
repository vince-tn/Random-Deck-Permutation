const BACKEND_URL = "https://random-deck-permutation.onrender.com";

export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/leaderboard`, { signal: AbortSignal.timeout(100000) });
    if (!res.ok) throw new Error(`Backend returned ${res.status}`);
    return Response.json(await res.json(), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=2592000" }
    });
  } catch {
    return Response.json({ error: "Failed to fetch leaderboard" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
