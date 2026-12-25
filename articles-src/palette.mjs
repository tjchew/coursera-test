// Site palette (red, pink and gold on a cream page), live from 25 Dec 2026 on tj's OK of the red preview.
// build.mjs converts the olive palette its templates and posts still use (after LEGACY_COLOURS) to this one
// while writing every .html, and adds the page-level styles below. Edit the palette here, not in the posts.
// Charts: the walk-away line stays the only red inside a price chart (its olive-era colour #a8402f maps to #E43D12;
// chart series map to gold, ink, pink and wine-brown).
const RED = {
 "#14221a": "#170d0f",
 "#17231c": "#1e1214",
 "#1f2c25": "#2a1a1d",
 "#2f4838": "#2a1a1d",
 "#3a4540": "#4a3a3c",
 "#3d5a4e": "#2a1a1d",
 "#4a615b": "#7a4a52",
 "#5b6560": "#6f6366",
 "#6b5f2a": "#7a4a52",
 "#6f8a82": "#FFA2B6",
 "#837538": "#EFB11D",
 "#8a8273": "#8f7f7a",
 "#9b8e5c": "#FFA2B6",
 "#a8402f": "#E43D12",
 "#a9bdb7": "#f9bccb",
 "#b5603a": "#c9741a",
 "#b5a566": "#EFB11D",
 "#b9c7bd": "#f9bccb",
 "#c3d0cc": "#f9c0cf",
 "#c9c5ba": "#f0d68a",
 "#cfc59a": "#EFB11D",
 "#cfdad6": "#fbd3dd",
 "#d0ccc3": "#f6e2a8",
 "#d5ddd9": "#fde1e8",
 "#d7d0b2": "#EFB11D",
 "#dcd3a8": "#e3d5c6",
 "#dcd8cf": "#f6e2a8",
 "#dfe6e1": "#fddfe6",
 "#e1ddd4": "#f8e9bd",
 "#e1e8e3": "#fdeaee",
 "#e2ddd3": "#eae4da",
 "#e6dfc0": "#e6d9cc",
 "#e9e6e0": "#EBE9E1",
 "#ebe6d3": "#efe8df",
 "#ece6cf": "#ece3d9",
 "#efeadb": "#efe8df",
 "#f1eedf": "#f3eee6",
 "#f6f4f0": "#F7F5EF"
};
const RGBA = [["rgba(31,44,37", "rgba(42,26,29"], ["rgba(47,72,56", "rgba(40,72,67"], ["rgba(155,142,92", "rgba(255,162,182"]];

const WASH = `<style>
body{background:#EBE9E1!important}
.card{border-top:6px solid #E43D12!important}.card:nth-child(3n+2){border-top-color:#D6536D!important}.card:nth-child(3n){border-top-color:#EFB11D!important}
.chip{border:2px solid #2a1a1d!important;font-weight:700!important}.chip.on,.chip.active{background:#E43D12!important;border-color:#E43D12!important;color:#2a1a1d!important}
.pill{background:#FFA2B6!important;color:#2a1a1d!important}.search.big{border:3px solid #2a1a1d!important}
.grad{background:none!important;-webkit-text-fill-color:currentColor!important}
</style>`;

// Article and list pages: cream background, pink circle in the corner, red headline (tj, 25 Dec 2026).
const ART_CSS = `<style>body::before{content:"";position:absolute;left:0;right:0;top:0;height:var(--bh,470px);background:#EBE9E1;z-index:-1}body::after{content:"";position:absolute;right:-90px;top:60px;width:340px;height:340px;border-radius:50%;background:#FFA2B6;z-index:-2}body:has(.lede)::before{--bh:560px}.top .logo,.top a,.top summary{color:#2a1a1d!important}.top .logo span{color:#2a1a1d!important}article>h1,main h1{color:#E43D12!important;font-size:clamp(40px,5.4vw,68px)!important;line-height:1.04!important;font-family:Inter,Helvetica,Arial,sans-serif!important;font-weight:800!important;letter-spacing:-.035em!important}.lede,.projects .lbl{color:#2a1a1d!important}.grad{-webkit-text-fill-color:#E43D12!important;color:#E43D12!important}</style>`;

export const redTheme = html => {
  let s = html.replace(/#([0-9a-fA-F]{6})\b/g, m => RED[m.toLowerCase()] || m);
  for (const [a, b] of RGBA) s = s.split(a).join(b);
  if (!s.includes("</head>")) return s;
  const isArticle = s.includes("<article") || s.includes('class="lede"');
  return s.replace("</head>", WASH + (isArticle ? ART_CSS : "") + "</head>");
};
