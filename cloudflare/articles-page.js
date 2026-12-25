// Serves newlaunch.rsvp/articles and /articles/* from GitHub Pages (this repo, branch claude/interactive-game-link-m6mbl5, folder articles/).
// Route: newlaunch.rsvp/articles*  (the homepage and /huathappens stay on their own Workers).
// Cloudflare Web Analytics, added by us so tj's own visits can be left out (25 Dec 2026). The zone's automatic injection is OFF.
// Skipped for automated browsers, and for any browser that opened a page once with ?notrack=1 (undo with ?notrack=0).
const ANALYTICS = `<script>(function(){try{if(navigator.webdriver)return;var q=new URLSearchParams(location.search).get("notrack");if(q==="1")localStorage.setItem("nl_notrack","1");if(q==="0")localStorage.removeItem("nl_notrack");if(localStorage.getItem("nl_notrack"))return}catch(e){}var s=document.createElement("script");s.defer=true;s.src="https://static.cloudflareinsights.com/beacon.min.js";s.setAttribute("data-cf-beacon",'{"token": "63c74e55ab7e44b38b3764dfec3eb5de"}');document.head.appendChild(s)})()</script>`;
const ORIGIN = "https://tjchew.github.io/coursera-test";
export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const url = new URL(request.url);
    let path = url.pathname;
    if (path === "/articles") return Response.redirect(url.origin + "/articles/", 301);
    if (!path.startsWith("/articles/")) return new Response("Not found", { status: 404 });
    if (path.endsWith("/")) path += "index.html";
    else if (!/\.[a-z0-9]+$/i.test(path)) return Response.redirect(url.origin + path + "/", 301);
    const r = await fetch(ORIGIN + path, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (r.status === 404) return new Response("Article not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    if (!r.ok) return new Response("Articles are updating. Please try again in a minute.", { status: 503, headers: { "retry-after": "60" } });
    const headers = new Headers({ "cache-control": "public, max-age=300", "content-type": r.headers.get("content-type") || "text/html; charset=utf-8" });
    const res = new Response(request.method === "HEAD" ? null : r.body, { status: 200, headers });
    // The github.io copy may carry <meta name="robots" content="noindex" data-origin-only> (ORIGIN_NOINDEX in build.mjs)
    // so Google does not index it as a duplicate. Strip it here so newlaunch.rsvp stays indexable.
    if (request.method === "GET" && headers.get("content-type").includes("text/html"))
      return new HTMLRewriter().on("meta[data-origin-only]", { element(el) { el.remove(); } }).on("head", { element(e) { e.append(ANALYTICS, { html: true }); } }).transform(res);
    return res;
  }
};
