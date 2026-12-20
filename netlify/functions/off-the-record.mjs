const spotifyOrigin = "https://open.spotify.com";

function spotifyShareUrl(value) {
  let url;
  try {
    url = new URL(value?.trim());
  } catch {
    return null;
  }
  if (url.origin !== spotifyOrigin || url.username || url.password) return null;
  const path = url.pathname.replace(/^\/intl-[a-z-]+(?=\/)/i, "");
  return /^\/(album|playlist|track)\/[a-zA-Z0-9]{22}$/.test(path) ? new URL(path, spotifyOrigin) : null;
}

async function loadSpotify() {
  const share = spotifyShareUrl(process.env.SPOTIFY_FEATURED_URL);
  if (!share) return null;
  const artist = process.env.SPOTIFY_FEATURED_ARTIST?.trim() || undefined;
  const endpoint = new URL("/oembed", spotifyOrigin);
  endpoint.searchParams.set("url", share.href);
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(5500) });
  if (!response.ok) return { url: share.href };
  const embed = await response.json();
  if (embed.provider_name !== "Spotify" || embed.type !== "rich") return { url: share.href };
  return {
    url: share.href,
    embedUrl: spotifyOrigin + "/embed" + share.pathname,
    title: typeof embed.title === "string" ? embed.title : undefined,
    artist: artist || (typeof embed.author_name === "string" ? embed.author_name : undefined),
    artwork: typeof embed.thumbnail_url === "string" ? embed.thumbnail_url : undefined
  };
}

export const config = {
  path: "/api/off-the-record",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip"] }
};

export default async function handler(request) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const spotify = await loadSpotify().catch(() => ({ unavailable: true }));
  return Response.json({
    spotify
  }, { headers: { "Cache-Control": "max-age=60, s-maxage=180" } });
}
