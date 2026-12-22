# Tower ride (homepage preview)

Scroll-driven homepage. Rendered Blender frames sit behind ordinary HTML sections; `tower.js` maps scroll position to a frame.
No build step: edit `index.html`, `tower.css`, `tower.js` directly.

- Frames: `make_frames.sh SOURCE` (an mp4 of all 240 frames, or `C:/tj/frames/f_%04d.png` for full quality). The current set comes from the 4 MB check video.
- `BOARD` in `tower.js` holds the billboard's four corners in the first frame. Re-measure them if the rooftop camera or billboard changes.
- `LIGHT` in `tower.js` tints each floor from sunrise to dusk (the render itself is lit like midday indoors).
- Not deployed. To serve it at newlaunch.rsvp/building/, publish this folder on the Pages branch, point `BUILD_ORIGIN` in `cloudflare/home-page.js` at `/tower/` and redeploy the Worker. The form posts to that same route.

## Round 2 (22 Dec 2026)
- Opening shot: `playIntro()` in tower.js zooms from `img/skyline.webp` into the billboard using cut-outs of the first frame (`roof.webp`, `roof-soft.webp`, `floors.webp`). No extra rendered frames. Any scroll, click or key skips it; it is off for reduced motion and for links with a #floor.
- Award photos were pasted into the rendered picture frames on level 5 by `tools/awards_in_frames.py` (one-off script with local paths). A fresh render from the PC scene already contains award photos, so skip that script then.
- Videos: `VIDEOS` in tower.js is a fixed list (22 Dec 2026) with covers in `img/tt/`. Add a line and a cover for each new video.
- `rideTo()` moves one floor per press of the "Down to level…" button.
