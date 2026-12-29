const BACKEND_URL = "https://random-deck-permutation.onrender.com";

export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL}/health`, { signal: AbortSignal.timeout(100000) });
    return Response.json({ awake: res.ok }, { status: res.ok ? 200 : 502 });
  } catch {
    return Response.json({ awake: false }, { status: 504 });
  }
}
