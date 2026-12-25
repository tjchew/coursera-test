// Serves the Huat Happens game page at newlaunch.rsvp/huathappens, always the latest version from GitHub Pages.
// The leaderboard API (/huathappens/api/*) and the rest of the site stay on the "huathappens" Worker.
// Cloudflare Web Analytics, added by us so tj's own visits can be left out (25 Dec 2026). The zone's automatic injection is OFF.
// Skipped for automated browsers, and for any browser that opened a page once with ?notrack=1 (undo with ?notrack=0).
const ANALYTICS = `<script>(function(){try{if(navigator.webdriver)return;var q=new URLSearchParams(location.search).get("notrack");if(q==="1")localStorage.setItem("nl_notrack","1");if(q==="0")localStorage.removeItem("nl_notrack");if(localStorage.getItem("nl_notrack"))return}catch(e){}var s=document.createElement("script");s.defer=true;s.src="https://static.cloudflareinsights.com/beacon.min.js";s.setAttribute("data-cf-beacon",'{"token": "63c74e55ab7e44b38b3764dfec3eb5de"}');document.head.appendChild(s)})()</script>`;
const GAME_SRC = "https://tjchew.github.io/coursera-test/huathappens/";
export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const r = await fetch(GAME_SRC, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!r.ok) return new Response("The game is updating. Please try again in a minute.", { status: 503, headers: { "retry-after": "60" } });
    const res = new Response(request.method === "HEAD" ? null : r.body, { status: 200, headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60"
    } });
    if (request.method !== "GET") return res;
    return new HTMLRewriter().on("head", { element(e) { e.append(ANALYTICS, { html: true }); } }).transform(res);
  }
};
