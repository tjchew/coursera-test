# Image copy finder

Find where an image appears online: upload, paste, drop, or give an address.
Results are grouped by website and marked exact or partial, with side-by-side compare and CSV export.

It matches images, not faces. It does not identify people.

## Run it

Needs Node 22.18 or newer. There is nothing to install.

    npm start

Open http://127.0.0.1:3000. With no API key it runs in demo mode with sample results.

## Search for real

1. In Google Cloud, create a project, turn on billing, and enable the Cloud Vision API.
2. Create an API key and restrict it to the Cloud Vision API.
3. Copy `.env.example` to `.env`, paste the key in, and restart.

Google gives 1,000 searches a month free, then charges $3.50 per 1,000 (checked December 2026).
The app stops at 30 searches a day unless you change `DAILY_SEARCH_LIMIT`.

## Good to know

- "No copies found" is not proof. Private pages, most social media, and pages Google has not indexed are missed.
- Uploaded images are shrunk in the browser and sent to Google. This app does not store them.
- Previews load straight from the websites found, so those sites can see that someone viewed the image.
- There is no login. Keep it on your own computer, or put a login in front before hosting it.

## Develop

    npm install        # type checker only
    npm test
    npm run typecheck
