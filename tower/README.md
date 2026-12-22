# Tower ride (homepage preview)

Scroll-driven homepage. Rendered Blender frames sit behind ordinary HTML sections; `tower.js` maps scroll position to a frame.
No build step: edit `index.html`, `tower.css`, `tower.js` directly.

- Frames: `make_frames.sh SOURCE` (an mp4 of all 240 frames, or `C:/tj/frames/f_%04d.png` for full quality). The current set comes from the 4 MB check video.
- `BOARD` in `tower.js` holds the billboard's four corners in the first frame. Re-measure them if the rooftop camera or billboard changes.
- `LIGHT` in `tower.js` tints each floor from sunrise to dusk (the render itself is lit like midday indoors).
- Not deployed. To serve it at newlaunch.rsvp/building/, publish this folder on the Pages branch, point `BUILD_ORIGIN` in `cloudflare/home-page.js` at `/tower/` and redeploy the Worker. The form posts to that same route.
