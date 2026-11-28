// Serves the Huat Happens game page at newlaunch.rsvp/huathappens, always the latest version from GitHub Pages.
// The leaderboard API (/huathappens/api/*) and the rest of the site stay on the "huathappens" Worker.
const GAME_SRC = "https://tjchew.github.io/coursera-test/huathappens/";
export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const r = await fetch(GAME_SRC, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!r.ok) return new Response("The game is updating. Please try again in a minute.", { status: 503, headers: { "retry-after": "60" } });
    return new Response(request.method === "HEAD" ? null : r.body, { status: 200, headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60"
    } });
  }
};
