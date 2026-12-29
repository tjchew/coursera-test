// Serves the Huat Happens game page at newlaunch.rsvp/huathappens, always the latest version from GitHub Pages.
// The leaderboard API (/huathappens/api/*) and the rest of the site stay on the "huathappens" Worker.
// Cloudflare's own Web Analytics counter stays on (zone automatic setup). This small script only BLOCKS its report in browsers that opened a page once with ?notrack=1
// (undo with ?notrack=0) and in automated browsers, so tj's own visits are not counted (25 Dec 2026).
const ANALYTICS = `<script>(function(){try{var q=new URLSearchParams(location.search).get("notrack");if(q==="1")localStorage.setItem("nl_notrack","1");if(q==="0")localStorage.removeItem("nl_notrack");if(!(navigator.webdriver||localStorage.getItem("nl_notrack")))return;var rx=/cdn-cgi\\/rum/,sb=navigator.sendBeacon&&navigator.sendBeacon.bind(navigator),of=window.fetch,xo=XMLHttpRequest.prototype.open;navigator.sendBeacon=function(u,d){return rx.test(String(u))||(sb?sb(u,d):false)};window.fetch=function(u){return rx.test(String(u&&u.url||u))?Promise.resolve(new Response("",{status:204})):of.apply(this,arguments)};XMLHttpRequest.prototype.open=function(m,u){if(rx.test(String(u)))this.send=function(){};return xo.apply(this,arguments)}}catch(e){}})()</script>`;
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
