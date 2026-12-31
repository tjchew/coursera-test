// Cover and 2027 timeline for the "top new launches 2027" article (31 Dec 2026).
// Usage: node articles-src/make-top-launches-2027-graphics.cjs   (writes img/top-new-launches-2027-cover.jpg and -timeline.jpg)
const { chromium } = require("playwright");
const path = require("path");
const font = 'Inter,"Helvetica Neue",Arial,sans-serif';
const picks = [["Dorset Gardens","RCR"],["One Chuan Grove","OCR"],["Solano Grand","EC"]];
const cover = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1600px;height:900px;font-family:${font};background:linear-gradient(135deg,#3a2025,#512b31);color:#fff;position:relative}
.k{position:absolute;left:90px;top:80px;margin:0;font-size:26px;font-weight:800;letter-spacing:.16em;color:#F2A8A0}
h1{position:absolute;left:90px;top:135px;margin:0;font-size:104px;line-height:1.02;font-weight:800;letter-spacing:-.03em}
h1 span{color:#F2A8A0}
.s{position:absolute;left:90px;top:400px;margin:0;font-size:36px;color:#f3e6e4}
.row{position:absolute;left:90px;top:500px;display:flex;gap:22px}
.p{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.1);border-radius:40px;padding:16px 30px;font-size:34px;font-weight:700}
.p i{width:26px;height:26px;border-radius:50%;background:#E43D12;display:block}
.p em{font-style:normal;font-weight:400;font-size:28px;color:#f3c9c4}
.u{position:absolute;left:90px;bottom:56px;font-size:28px;font-weight:700;color:#F2A8A0}
</style></head><body><p class="k">2027 · TEN LAUNCHES · ABOUT 5,500 HOMES</p>
<h1>Ten launches.<br><span>Three I would look at first.</span></h1>
<p class="s">None has a full price list yet, so each pick comes with a walk-away price.</p>
<div class="row">${picks.map(p=>`<div class="p"><i></i>${p[0]} <em>${p[1]}</em></div>`).join("")}</div>
<div class="u">newlaunch.rsvp</div></body></html>`;

// timeline: day-of-year 1..181 (Jan 1 - Jun 30)
const months=[["Jan",31],["Feb",28],["Mar",31],["Apr",30],["May",31],["Jun",30]];
const L=330,R=1540,W=1600; const X=(d)=>L+(d-1)/181*(R-L);
const doy=(m,d)=>months.slice(0,m-1).reduce((a,b)=>a+b[1],0)+d;
// [name, group, kind, items]  items: {t:'bar',a,b,solid?} {t:'dot',d,label}
const T=[
["Wynwood Grand (EC)",0,[{t:"dot",d:doy(1,16),l:"Booking 16 Jan"}]],
["Chencharu Central",0,[{t:"bar",a:doy(1,16),b:doy(1,30)},{t:"dot",d:doy(1,30),l:"Booking 30 Jan"}]],
["Solano Grand (EC)",1,[{t:"bar",a:doy(2,11),b:doy(2,13)},{t:"dot",d:doy(2,13),l:"Booking 13 Feb"}]],
["One Chuan Grove",1,[{t:"bar",a:doy(2,13),b:doy(2,27)},{t:"dot",d:doy(2,27),l:"Booking 27 Feb"}]],
["Lentor Signature",2,[{t:"tbc",a:doy(2,1),b:doy(2,28),l:"Feb, TBC"}]],
["The River Opus",2,[{t:"bar",a:doy(2,19),b:doy(3,6)},{t:"dot",d:doy(3,6),l:"Booking 6 Mar (listing)"}]],
["Fablewoode (EC)",2,[{t:"tbc",a:doy(3,1),b:doy(3,31),l:"Mar, TBC"}]],
["Dorset Gardens",1,[{t:"tbc",a:doy(3,1),b:doy(3,31),l:"Mar, TBC"}]],
["Langdon Heights",3,[{t:"tbc",a:doy(4,1),b:doy(5,31),l:"Apr to May, TBC"}]],
["Upper Thomson Pcl A",3,[{t:"tbc",a:doy(1,1),b:doy(6,30),l:"1H 2027, TBC"}]],
];
const colr={0:"#B8860B",1:"#E43D12",2:"#D6536D",3:"#8a7a7c"};
const top3=new Set(["Dorset Gardens","One Chuan Grove","Solano Grand (EC)"]);
const rowH=84,top=210;
let svg="";
let cx=L;months.forEach(([m,n],i)=>{const x=X(doy(i+1,1));const w=n/181*(R-L);
 svg+=`<rect x="${x}" y="${top-40}" width="${w}" height="${T.length*rowH+30}" fill="${i%2?"#fff":"#f6f1ea"}"/><text x="${x+w/2}" y="${top-8}" text-anchor="middle" font-size="26" font-weight="800" fill="#3a2025">${m}</text>`;});
T.forEach((r,i)=>{const y=top+i*rowH+30;const c=top3.has(r[0])?"#E43D12":"#8a7a7c";
 svg+=`<text x="30" y="${y+9}" font-size="27" font-weight="${top3.has(r[0])?800:600}" fill="#3a2025">${r[0]}</text>`;
 r[2].forEach(it=>{
  if(it.t==="bar")svg+=`<rect x="${X(it.a)}" y="${y-9}" width="${X(it.b)-X(it.a)}" height="18" rx="9" fill="${c}" opacity=".35"/>`;
  if(it.t==="tbc"){svg+=`<rect x="${X(it.a)}" y="${y-14}" width="${X(it.b)-X(it.a)}" height="28" rx="14" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="9 7"/>`;
   const w=X(it.b)-X(it.a); svg+=`<text x="${X(it.a)+w/2}" y="${y+8}" text-anchor="middle" font-size="22" font-weight="600" fill="#3a2025">${it.l}</text>`;}
  if(it.t==="dot"){svg+=`<circle cx="${X(it.d)}" cy="${y}" r="15" fill="${c}"/>`;
   const right=X(it.d)>1180; svg+=`<text x="${X(it.d)+(right?-26:26)}" y="${y+8}" text-anchor="${right?"end":"start"}" font-size="23" font-weight="700" fill="#3a2025">${it.l}</text>`;}
 });});
const H=top+T.length*rowH+130;
const tl=`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;width:${W}px;height:${H}px;background:#FFFBF0;font-family:${font};position:relative}
h2{margin:0;position:absolute;left:30px;top:30px;font-size:50px;font-weight:800;letter-spacing:-.02em;color:#3a2025}
p{margin:0;position:absolute;left:30px;font-size:24px;color:#6b5a5c}</style></head><body>
<h2>The ten launches across 2027</h2><p style="top:98px">Solid dots: booking days. Pale bars: preview period. Dashed outlines: target month, not confirmed. Red: my top three.</p>
<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0">${svg}</svg>
<p style="bottom:26px;font-size:21px">Sources: developers' launch schedules and listings as at early January 2027; subject to change. Preview bars are shown only where a preview date is known.</p></body></html>`;
(async()=>{const b=await chromium.launch();
 for(const [html,w,h,out] of [[cover,1600,900,"img/top-new-launches-2027-cover.jpg"],[tl,W,H,"img/top-new-launches-2027-timeline.jpg"]]){
  const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(html);await p.waitForTimeout(300);
  await p.screenshot({path:path.join(__dirname,out),type:"jpeg",quality:90});await p.close();console.log("wrote",out);}
 await b.close();})();
