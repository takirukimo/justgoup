// The site: languages, pages (hash routes), header colour, start video, hands, mountains, feed, picture viewer, cart.
// 3D parts are loaded when they come near the screen; without WebGL the pictures in the page stay.
import { LANGS, TEXT } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'text') n.textContent = v;
    else if (k in n && k !== 'list') n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: works without */ } },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------------------------------------------------------------- languages */

const attrs = (n) => n.dataset.ta.split(';').map((p) => p.split(':'));
for (const n of $$('[data-t]')) TEXT.en[n.dataset.t] ??= n.textContent;
for (const n of $$('[data-ta]')) for (const [a, k] of attrs(n)) TEXT.en[k] ??= n.getAttribute(a);

let lang = 'en';
const t = (key, vars) => {
  let s = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
};
const onLang = [];

function setLang(id, save) {
  lang = LANGS.some((l) => l.id === id) ? id : 'en';
  document.documentElement.lang = LANGS.find((l) => l.id === lang).tag;
  for (const n of $$('[data-t]')) n.textContent = t(n.dataset.t);
  for (const n of $$('[data-ta]')) for (const [a, k] of attrs(n)) n.setAttribute(a, t(k));
  for (const b of $$('.langs button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  if (save) store.set('chiral.lang', lang);
  for (const fn of onLang) fn();
}
for (const box of $$('.langs')) {
  box.append(...LANGS.map((l) => el('button', { type: 'button', text: l.label, lang: l.tag, title: l.name, 'data-lang': l.id, onclick: () => setLang(l.id, true) })));
}

/* ---------------------------------------------------------------- 3D, only while near the screen */

const mounted = [];
let watcher = null;
const makers = {
  async tube(host) {
    const { mountTube } = await import('./tube.js');
    const item = host.dataset.tube === 'item';
    return () => {
      const tube = mountTube(host, { number: 47, angle: item ? 0 : -0.35, fit: item ? 0.9 : 0.94 });
      if (item) side.tube = tube;
      return tube;
    };
  },
  async peaks(host) {
    const { mountPeaks } = await import('./peaks.js');
    return async () => { peaks.api = await mountPeaks(host, { base: './data/', initial: peaks.id, onChange: (p) => peaks.mark(p.id) }); return peaks.api; };
  },
  async ibex(host) {
    const { mountIbex } = await import('./ibex.js');
    return () => mountIbex(host, { tone: 'chalk', angle: -0.5 });
  },
};
function watch3d(view) {
  watcher?.disconnect();
  for (const m of mounted.splice(0)) { m.gone = true; m.thing?.dispose?.(); m.host.classList.remove('has-3d'); }
  const near = (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      watcher.unobserve(e.target);
      const host = e.target;
      const kind = 'tube' in host.dataset ? 'tube' : 'peaks' in host.dataset ? 'peaks' : 'ibex';
      const m = { host, gone: false, thing: null };
      mounted.push(m);
      makers[kind](host).then(async (make) => {
        if (m.gone) return;
        m.thing = await make();
        if (m.gone) m.thing?.dispose?.(); else if (kind === 'ibex' && !host.classList.contains('no-3d')) host.classList.add('has-3d');
      }).catch(() => host.classList.add('no-3d'));
    }
  };
  watcher = new IntersectionObserver(near, { rootMargin: '700px 0px' });
  for (const h of $$('[data-tube], [data-peaks], [data-ibex]', view)) watcher.observe(h);
}

/* ---------------------------------------------------------------- pages */

const views = Object.fromEntries($$('.view').map((v) => [v.dataset.view, v]));
const spots = {};
let page = '';
let clicked = false;
history.scrollRestoration = 'manual';

const pageTitle = () => {
  const story = page.startsWith('story-') && $('h1', views[page]);
  document.title = story ? `${story.textContent}, CHIRAL SPORTS` : t(`title.${page}`);
};
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const next = views[id] ? id : 'home';
  const same = next === page;
  for (const d of $$('dialog[open]')) d.close();
  if (!same) {
    page = next;
    for (const [k, v] of Object.entries(views)) v.hidden = k !== page;
    for (const a of $$('.nav a, .menu nav a')) a.toggleAttribute('aria-current', false);
    for (const a of $$(`.nav a[href="#${page}"], .menu nav a[href="#${page}"]`)) a.setAttribute('aria-current', 'page');
    side.set('front');
    watch3d(views[page]);
    pageTitle();
  }
  scrollTo(0, clicked ? 0 : spots[page] || 0);
  if (clicked) $('#content').focus({ preventScroll: true });
  clicked = false;
  tone();
  hero.check();
}
addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip')) return;
  clicked = true;
  if (a.getAttribute('href') === (location.hash || '#home')) { e.preventDefault(); route(); }
});
$('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#content').focus(); });

/* ---------------------------------------------------------------- header takes the colour of what is under it */

const top = $('.top');
let ticking = false;
function tone() {
  ticking = false;
  const y = top.offsetHeight / 2;
  const zones = [...(views[page].dataset.tone ? [views[page]] : $$('[data-tone]', views[page])), $('.foot')];
  const now = zones.find((z) => { const r = z.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  if (now) top.dataset.tone = now.dataset.tone === 'clear' && scrollY > 24 ? 'white' : now.dataset.tone;
}
addEventListener('scroll', () => {
  spots[page] = scrollY;
  if (!ticking) { ticking = true; requestAnimationFrame(tone); }
}, { passive: true });
addEventListener('resize', () => { tone(); hero.check(); });

/* ---------------------------------------------------------------- start video */

const hero = {
  video: $('.hero video'), button: $('[data-play]'), want: !calm.matches && !navigator.connection?.saveData, seen: true,
  check() {
    if (page !== 'home') { this.video.pause(); return; }
    const src = matchMedia('(max-aspect-ratio: 1/1)').matches ? 'video/hero-tall.mp4' : 'video/hero-wide.mp4';
    if (this.want && this.video.getAttribute('src') !== src) { this.video.classList.remove('on'); this.video.src = src; }
    if (this.want && this.seen) this.video.play().catch(() => { this.want = false; this.show(); }); else this.video.pause();
    this.show();
  },
  show() {
    this.button.hidden = false;
    this.button.classList.toggle('off', !this.want);
    this.button.setAttribute('aria-label', t(this.want ? 'a.pause' : 'a.play'));
  },
};
hero.video.addEventListener('playing', () => hero.video.classList.add('on'));
hero.video.addEventListener('error', () => { hero.button.hidden = true; });
hero.button.addEventListener('click', () => { hero.want = !hero.want; hero.check(); });
new IntersectionObserver(([e]) => { hero.seen = e.isIntersecting; if (page) hero.check(); }).observe($('.hero'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) hero.check(); });
onLang.push(() => hero.show());

/* ---------------------------------------------------------------- hands */

const range = $('#hand-range');
const stage = $('.hands-stage');
const out = $('[data-hand-out]');
function slide() {
  const x = range.value / 100;
  stage.style.setProperty('--x', x);
  const say = x > 0.97 ? t('hands.end') : x > 0.55 ? t('hands.mid') : '';
  if (out.textContent !== say) out.textContent = say;
}
range.addEventListener('input', slide);
onLang.push(slide);
{
  const hand = $('.hand-l');
  let from = null;
  hand.addEventListener('pointerdown', (e) => { from = { x: e.clientX, v: +range.value }; hand.setPointerCapture(e.pointerId); });
  hand.addEventListener('pointermove', (e) => {
    if (!from) return;
    range.value = from.v + (e.clientX - from.x) / hand.offsetWidth * 100;
    slide();
  });
  for (const end of ['pointerup', 'pointercancel']) hand.addEventListener(end, () => { from = null; });
}

/* ---------------------------------------------------------------- sideways rows */

const step = (row, dir) => row.scrollBy({ left: dir * (row.firstElementChild?.getBoundingClientRect().width || row.clientWidth), behavior: calm.matches ? 'auto' : 'smooth' });
function arrows(row, box) {
  const [prev, next] = $$('[data-dir]', box);
  const mark = () => { prev.disabled = row.scrollLeft < 8; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; };
  for (const b of [prev, next]) b.addEventListener('click', () => step(row, +b.dataset.dir));
  row.addEventListener('scroll', mark, { passive: true });
  row.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step(row, e.key === 'ArrowLeft' ? -1 : 1);
  });
  new ResizeObserver(mark).observe(row);
  return mark;
}
arrows($('.row'), $('.trio .arrows'));

/* ---------------------------------------------------------------- mountains */

const peaks = {
  id: 'matterhorn', api: null, box: $('.peak-list'), host: $('[data-peaks]'), tag: $('.peak-tag'),
  list: [
    { id: 'matterhorn', height: 4478, names: { en: 'Matterhorn', de: 'Matterhorn', zh: '马特洪峰', ko: '마터호른' } },
    { id: 'eiger', height: 3967, names: { en: 'Eiger', de: 'Eiger', zh: '艾格峰', ko: '아이거' } },
    { id: 'piz-albris', height: 3166, names: { en: 'Piz Albris', de: 'Piz Albris', zh: 'Piz Albris', ko: 'Piz Albris' } },
  ],
  draw() {
    this.box.replaceChildren(...this.list.map((p) => el('button', { type: 'button', 'data-peak': p.id, 'aria-pressed': p.id === this.id, onclick: () => { this.mark(p.id); this.api?.show?.(p.id); } },
      p.names[lang] || p.names.en, el('small', { text: `${p.height} m` }))));
    this.mark(this.id);
  },
  mark(id) {
    this.id = id;
    for (const b of this.box.children) b.setAttribute('aria-pressed', b.dataset.peak === id);
    const p = this.list.find((q) => q.id === id);
    this.tag.textContent = `${p.height} m`;
    this.host.style.backgroundImage = this.host.classList.contains('no-3d') ? `url("data/${id}-relief.webp")` : '';
  },
};
peaks.host.addEventListener('peak-label', ({ detail: d }) => {
  peaks.tag.hidden = false;
  peaks.tag.style.opacity = d.visible ? 1 : 0;
  const w = peaks.tag.offsetWidth;
  const x = Math.min(peaks.host.clientWidth - w - 8, Math.max(8, d.tipX - w / 2));
  peaks.tag.style.transform = `translate(${x.toFixed(1)}px, ${(Math.max(0, d.tipY - 28)).toFixed(1)}px)`;
});
new MutationObserver(() => { if (peaks.host.classList.contains('no-3d') && !peaks.host.style.backgroundImage) peaks.mark(peaks.id); }).observe(peaks.host, { attributes: true, attributeFilter: ['class'] });
onLang.push(() => peaks.draw());

/* ---------------------------------------------------------------- front and back of the tube */

const side = {
  tube: null,
  set(s, turn) {
    for (const b of $$('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === s);
    const flat = $('[data-tube=item] img');
    flat.src = `img/tube-${s}.webp`;
    if (turn) { this.tube?.setAutoRotate(false); this.tube?.setAngle(s === 'back' ? Math.PI : 0, true); }
  },
};
for (const b of $$('[data-side]')) b.addEventListener('click', () => side.set(b.dataset.side, true));

/* ---------------------------------------------------------------- feed */

// size: l = two columns wide. w, h = the full picture; s = width of the small one.
const PICS = {
  'ibex-wall': { size: 'l', cat: 'mount', w: 2048, h: 1360, s: 1000, story: 'story-ibex' },
  handstand: { cat: 'cali', w: 1638, h: 2048, s: 800 },
  portrait: { cat: 'climb', w: 1638, h: 2048, s: 800 },
  squeeze: { cat: 'chalk', w: 1638, h: 2048, s: 800, story: 'story-liquid-chalk' },
  clap: { size: 'l', cat: 'chalk', w: 2048, h: 1360, s: 1000, story: 'story-liquid-chalk' },
  'climb-arete': { cat: 'climb', w: 1638, h: 2048, s: 800 },
  approach: { size: 'l', cat: 'mount', w: 2048, h: 1360, s: 1000 },
  'real-pair': { cat: 'chalk', w: 904, h: 986, s: 825 },
  'boulder-forest': { cat: 'boulder', w: 1638, h: 2048, s: 800 },
  gym: { size: 'l', cat: 'boulder', w: 2048, h: 1360, s: 1000 },
  'ibex-dawn': { size: 'l', cat: 'mount', w: 2048, h: 1152, s: 1000, story: 'story-ibex' },
  'lever-lake': { cat: 'cali', w: 1638, h: 2048, s: 800 },
  brush: { cat: 'boulder', w: 1638, h: 2048, s: 800, story: 'story-clean-rock' },
  still: { cat: 'chalk', w: 1638, h: 2048, s: 800 },
  'real-flatlay': { cat: 'chalk', w: 1392, h: 1684, s: 744 },
  'hero-tall': { cat: 'boulder', w: 1152, h: 2048, s: 563 },
};
const STORIES = { 'story-ibex': ['s3.title', 'mount'], 'story-liquid-chalk': ['s1.title', 'chalk'], 'story-clean-rock': ['s2.title', 'boulder'] };
const FEED = ['ibex-wall', 'story-ibex', 'handstand', 'portrait', 'squeeze', 'clap', 'story-liquid-chalk', 'climb-arete', 'approach', 'real-pair', 'boulder-forest', 'gym',
  'ibex-dawn', 'lever-lake', 'story-clean-rock', 'brush', 'still', 'real-flatlay', 'hero-tall'];
const HOME = ['ibex-wall', 'story-ibex', 'portrait', 'real-pair', 'story-liquid-chalk', 'gym'];
let filter = 'all';

function picture(id, sizes) {
  const p = PICS[id];
  return el('img', { alt: '', width: p.w, height: p.h, loading: 'lazy', decoding: 'async', sizes, srcset: `img/${id}-s.webp ${p.s}w, img/${id}.webp ${p.w}w`, src: `img/${id}-s.webp` });
}
function tiles(ids) {
  const pics = ids.filter((id) => PICS[id]);
  return ids.map((id) => {
    if (STORIES[id]) return el('a', { className: 'tile word', href: `#${id}` }, el('b', { text: t(STORIES[id][0]) }), el('span', { text: t('story.read') }));
    const p = PICS[id];
    const wide = p.size === 'l';
    return el('button', { type: 'button', className: `tile ${wide ? 'l' : ''}`, 'aria-label': t('a.open', { a: t(`cap.${id}`) }), onclick: () => box.open(pics, id) },
      picture(id, wide ? '(min-width: 600px) 50vw, 100vw' : '(min-width: 600px) 25vw, 50vw'));
  });
}
function drawFeed() {
  const cats = ['all', 'climb', 'boulder', 'cali', 'mount', 'chalk'];
  $('.filters').replaceChildren(...cats.map((c) => el('button', { type: 'button', text: t(`f.${c}`), 'aria-pressed': c === filter, 'data-cat': c, onclick: () => { filter = c; drawFeed(); $(`.filters [data-cat=${c}]`).focus({ preventScroll: true }); } })));
  const show = FEED.filter((id) => filter === 'all' || (PICS[id]?.cat || STORIES[id][1]) === filter);
  $('[data-grid=feed]').replaceChildren(...tiles(show));
  $('[data-grid=home]').replaceChildren(...tiles(HOME));
}
onLang.push(drawFeed);

const box = {
  dlg: $('#box'), track: $('.track'), n: $('[data-box-n]'), ids: [], mark: null,
  open(ids, id) {
    this.ids = ids;
    this.track.replaceChildren(...ids.map((i) => {
      const img = picture(i, '100vw');
      img.alt = t(`cap.${i}`);
      const cap = el('figcaption', { text: t(`cap.${i}`) });
      if (PICS[i].story) cap.append(' ', el('a', { href: `#${PICS[i].story}`, text: t('story.read') }));
      return el('figure', {}, img, cap);
    }));
    this.dlg.showModal();
    this.track.scrollLeft = this.track.clientWidth * ids.indexOf(id);
    this.track.focus({ preventScroll: true });
    this.count();
  },
  count() {
    const i = Math.round(this.track.scrollLeft / Math.max(1, this.track.clientWidth));
    this.n.textContent = t('box.of', { a: i + 1, b: this.ids.length });
    this.mark?.();
  },
};
box.mark = arrows(box.track, $('.arrows', box.dlg));
box.track.addEventListener('scroll', () => box.count(), { passive: true });

/* ---------------------------------------------------------------- dialogs */

for (const b of $$('[data-open]')) b.addEventListener('click', () => { if (b.dataset.open === 'cart') cart.open(); else $(`#${b.dataset.open}`).showModal(); });
for (const b of $$('[data-close]')) b.addEventListener('click', () => b.closest('dialog').close());
for (const d of $$('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
matchMedia('(min-width: 900px)').addEventListener('change', () => $('#menu').open && $('#menu').close());

/* ---------------------------------------------------------------- cart: kept on this device, no payment yet */

const MAX = 20;
const cart = {
  qty: Math.min(MAX, Math.max(0, Math.floor(Number(store.get('chiral.cart.v1')?.['edition-00']) || 0))), asked: false, pick: 1,
  set(n) {
    this.qty = Math.min(MAX, Math.max(0, n));
    store.set('chiral.cart.v1', { 'edition-00': this.qty });
    this.draw();
  },
  open() { this.asked = false; this.draw(); $('#cart').showModal(); },
  stepper(n, min, change) {
    const b = (d, label, sign) => el('button', { type: 'button', text: sign, 'aria-label': t(label), disabled: d < 0 ? n <= min : n >= MAX, onclick: () => change(n + d, d) });
    return el('div', { className: 'step' }, b(-1, 'a.less', '−'), el('output', { text: n }), b(1, 'a.more', '+'));
  },
  draw() {
    for (const c of $$('[data-count]')) c.textContent = this.qty;
    $('.cart-button').setAttribute('aria-label', t('a.cart', { a: this.qty }));
    const body = $('.cart-body');
    if (!this.qty) {
      body.replaceChildren(el('div', { className: 'empty' }, el('p', { text: t('cart.empty') }), el('a', { className: 'btn', href: '#edition-00', text: t('cart.go') })));
      return;
    }
    const row = this.stepper(this.qty, 1, (n, d) => { this.set(n); $$('.cart-body .step button')[d < 0 ? 0 : 1]?.focus(); });
    row.append();
    const line = el('div', { className: 'line' }, el('img', { src: 'img/tube-front.webp', alt: '', width: 900, height: 1500 }),
      el('div', {}, el('b', { text: 'Edition 00' }), el('span', { text: t('cart.item') }), el('p', { text: t('cart.number') }), row,
        el('button', { type: 'button', className: 'plain', text: t('cart.remove'), onclick: () => { this.set(0); $('.cart-body a')?.focus(); } })));
    const end = el('div', { className: 'cart-end' });
    if (this.asked) {
      end.append(el('div', { className: 'closed', role: 'status' }, el('p', { text: t('cart.closed') }),
        el('a', { href: 'https://www.instagram.com/chiralsports/', target: '_blank', rel: 'noopener', text: t('cart.follow') })));
    } else {
      end.append(el('p', { text: t('buy.price') }), el('button', { type: 'button', className: 'btn', text: t('cart.out'), onclick: () => { this.asked = true; this.draw(); const c = $('.closed'); c.tabIndex = -1; c.focus(); } }));
    }
    body.replaceChildren(line, end);
  },
};
onLang.push(() => cart.draw());
for (const b of $$('[data-add]')) b.addEventListener('click', () => { cart.set(cart.qty + (b.dataset.add === 'item' ? cart.pick : 1)); cart.open(); });
function pick(n) {
  cart.pick = Math.min(MAX, Math.max(1, n));
  for (const s of $$('[data-step=item]')) {
    $('[data-qty]', s).textContent = cart.pick;
    $('[data-d="-1"]', s).disabled = cart.pick <= 1;
    $('[data-d="1"]', s).disabled = cart.pick >= MAX;
  }
}
for (const s of $$('[data-step=item] button')) s.addEventListener('click', () => pick(cart.pick + +s.dataset.d));
pick(1);

/* ---------------------------------------------------------------- go */

onLang.push(() => { if (page) pageTitle(); });
const wish = store.get('chiral.lang') || (navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase()).find((l) => TEXT[l]) || 'en';
setLang(wish);
route();
