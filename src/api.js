export const API_URL = import.meta.env.VITE_API_URL || "https://random-deck-permutation.onrender.com";
export const CACHED_LEADERBOARD_URL = import.meta.env.DEV ? `${API_URL}/api/leaderboard` : "/api/leaderboard";
