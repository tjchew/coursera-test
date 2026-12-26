# Image copy finder: design

**Intent:** let someone find where one of their own images (listing photos, marketing images)
has been reused online, in one clean page.

**Goals**
- Drop, paste, pick, or give the URL of an image. No account. Works on a phone.
- Results grouped by website, each labelled exact or partial, filterable.
- Side-by-side compare, and CSV export for takedown requests.
- Demo mode with clearly labelled sample results when no key is configured.
- A daily search cap protects the bill (default 30/day, inside 1,000 free searches a month).

**Non-goals:** our own web crawler or index; accounts; monitoring; sending takedowns.

**Anti-goals:** face matching or naming people. The provider's entity and label guesses,
which can name a person, are dropped on the server and never reach the page.

**Approaches**
1. *Rent a web index: Google Cloud Vision web detection* (picked). 1,000 free/month, then $3.50 per 1,000.
2. *TinEye API*: the paid upgrade. The provider is one function, so it can be swapped.
3. *Our own index of supplied images*: free and private, but cannot see the web.

**Builder's calls**
- TypeScript server on Node's built-ins, no runtime dependencies. Plain browser JS.
- The browser shrinks uploads to 1600px JPEG before sending, which also strips GPS metadata.
- Image URLs are passed to Google to fetch; our server never fetches them, so the form cannot
  be used to probe private networks.
- Uploads are never written to disk. Only a daily count is.
- Listens on localhost by default, because there is no login.
