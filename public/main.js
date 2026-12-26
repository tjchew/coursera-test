import { KIND_LABEL, groupBySite, toCsv } from '/results.js';

const $ = id => document.getElementById(id);
const app = $('app');
const MAX_SIDE = 1600;

let matches = [];
let filter = 'all';
let current = null; // AbortController of the search in progress
let previewUrl = null;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 'es'}`;

function showNote({ demo, remaining }) {
  $('note').textContent = demo
    ? 'Demo mode. Images are not searched, and results are samples.'
    : `Your image is sent to Google to search, and this app keeps no copy. ${count(remaining, 'search')} left today.`;
}

function setStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

function showPreview(src) {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = src.startsWith('blob:') ? src : null;
  $('preview').src = src;
  $('preview').hidden = false;
}

/** Shrinks to a JPEG. Redrawing also drops hidden data such as GPS location. */
async function toJpeg(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = el('canvas', {
    width: Math.max(1, Math.round(img.naturalWidth * scale)),
    height: Math.max(1, Math.round(img.naturalHeight * scale)),
  });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
}

/** Clears the last search and returns a signal that a newer search will abort. */
function begin() {
  current?.abort();
  current = new AbortController();
  matches = [];
  filter = 'all';
  $('demo').hidden = true;
  $('preview').hidden = true;
  $('drop-title').textContent = 'Choose another image';
  app.dataset.state = 'searching';
  render();
  setStatus('Searching the web…');
  return current.signal;
}

function fail(message) {
  app.dataset.state = 'done';
  setStatus(message, true);
}

async function search(payload, signal) {
  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    const data = await res.json();
    if (signal.aborted) return;
    if (!res.ok) return fail(data.error);
    matches = data.matches;
    $('demo').hidden = !data.demo;
    app.dataset.state = 'done';
    showNote(data);
    render();
  } catch {
    if (!signal.aborted) fail('The app did not answer. Check that it is still running, then try again.');
  }
}

async function searchFile(file) {
  const signal = begin();
  const src = URL.createObjectURL(file);
  let image;
  try {
    image = await toJpeg(src);
  } catch {
    URL.revokeObjectURL(src);
    if (!signal.aborted) fail('This file could not be opened as an image. Try a JPEG, PNG or WebP.');
    return;
  }
  if (signal.aborted) return URL.revokeObjectURL(src);
  showPreview(src);
  await search({ image }, signal);
}

function searchUrl(text) {
  const url = URL.parse(text.trim());
  const signal = begin();
  if (!url || !/^https?:$/.test(url.protocol))
    return fail('Enter an image address that starts with https:// or http://.');
  showPreview(url.href);
  search({ url: url.href }, signal);
}

function matchRow(match) {
  const thumb = el('button', { type: 'button', className: `thumb ${match.kind === 'exact' ? 'frame' : 'crop-marks'}` });
  thumb.setAttribute('aria-label', `Compare with ${match.title}`);
  if (match.imageUrl) {
    const img = el('img', { alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
    img.onerror = () => { thumb.replaceChildren('No preview'); thumb.disabled = true; };
    img.src = match.imageUrl;
    thumb.append(img);
    thumb.onclick = () => openCompare(match);
  } else {
    thumb.textContent = 'No preview';
    thumb.disabled = true;
  }
  const link = el('a', { href: match.pageUrl, target: '_blank', rel: 'noopener noreferrer', textContent: match.title });
  return el('li', {}, thumb, el('div', {},
    link,
    el('p', { className: 'address', textContent: match.pageUrl.replace(/^https?:\/\/(www\.)?/, '') }),
    el('p', { className: `kind ${match.kind}`, textContent: KIND_LABEL[match.kind] })));
}

function render() {
  const total = { all: matches.length, exact: 0, partial: 0 };
  for (const m of matches) total[m.kind]++;
  for (const button of document.querySelectorAll('[data-kind]')) {
    const kind = button.dataset.kind;
    button.textContent = `${KIND_LABEL[kind] ?? 'All'} ${total[kind]}`;
    button.setAttribute('aria-pressed', String(kind === filter));
    button.disabled = total[kind] === 0;
  }
  $('tools').hidden = matches.length === 0;

  const groups = groupBySite(matches.filter(m => filter === 'all' || m.kind === filter));
  $('list').replaceChildren(...groups.map(g =>
    el('section', { className: 'site' }, el('h2', { textContent: g.site }), el('ul', {}, ...g.matches.map(matchRow)))));

  if (app.dataset.state !== 'done') return;
  const sites = new Set(matches.map(m => m.site)).size;
  setStatus(matches.length
    ? `${count(matches.length, 'match')} on ${sites} website${sites === 1 ? '' : 's'}`
    : 'No copies found. The image could still be on private pages, social media, or sites Google has not indexed.');
}

function openCompare(match) {
  $('compare-title').textContent = match.title;
  $('compare-mine').src = $('preview').src;
  $('compare-found').src = match.imageUrl;
  $('compare-site').textContent = `${match.site}, ${KIND_LABEL[match.kind].toLowerCase()} match`;
  $('compare-visit').href = match.pageUrl;
  $('compare').showModal();
}

$('file').onchange = event => {
  const [file] = event.target.files;
  event.target.value = ''; // lets the same file be chosen again
  if (file) searchFile(file);
};
$('url-form').onsubmit = event => {
  event.preventDefault();
  searchUrl($('url').value);
};
document.onpaste = event => {
  const [file] = event.clipboardData.files;
  if (file) { event.preventDefault(); searchFile(file); }
};
// The whole window accepts drops, so a near miss does not navigate away.
let dragDepth = 0;
const dragging = depth => { dragDepth = Math.max(0, depth); $('drop').classList.toggle('over', dragDepth > 0); };
document.ondragenter = () => dragging(dragDepth + 1);
document.ondragleave = () => dragging(dragDepth - 1);
document.ondragover = event => event.preventDefault();
document.ondrop = event => {
  event.preventDefault();
  dragging(0);
  const [file] = event.dataTransfer.files;
  const link = event.dataTransfer.getData('text/uri-list');
  if (file) searchFile(file);
  else if (link) searchUrl(link);
};
document.querySelector('.filters').onclick = event => {
  const kind = event.target.dataset.kind;
  if (kind) { filter = kind; render(); }
};
$('csv').onclick = () => {
  const href = URL.createObjectURL(new Blob(['\ufeff' + toCsv(matches)], { type: 'text/csv' }));
  el('a', { href, download: 'image-matches.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
};
$('compare').onclick = event => { if (event.target === $('compare')) $('compare').close(); };

fetch('/api/status').then(r => r.json()).then(showNote).catch(() => {});
