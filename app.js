{
/* ======================================================================
   GOODBAR SPORT — application
   Routing, i18n, scroll scenes, menu, events, reservations, admin (CMS).
   Shared content lives in the artifact database:
     site/config        hours, phone, whatsapp, promos
     site/menu          per-dish overrides (price, description, veg, hidden, photo) + added dishes
     events/<id>        broadcast schedule entries
     reservations/<uid> one document per guest: { items: [requests] }
   ====================================================================== */
const D = window.GB_DATA, I = window.GB_I18N;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth <= 820;
const PAGES = ['home', 'experience', 'sports', 'menu', 'gallery', 'location', 'contact', 'admin'];
const LOCALE = { es: 'es-ES', en: 'en-GB', eu: 'eu-ES', fr: 'fr-FR' };
const DEC_CATS = ['cafe', 'refrescos'];

let lang = LS.get('gb-lang'); if (!I[lang]) lang = 'es';
const t = (k, v) => { let s = (I[lang] && I[lang][k]) ?? I.es[k] ?? ''; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };

const S = {
  cfg: {}, menu: { items: {}, custom: [] }, events: [], evState: 'loading',
  db: null, user: null, uid: null, canEdit: false, assets: null,
  myRes: [], allRes: [], resSub: null,
  cat: null, q: '', veg: false, sport: 'all', gf: 'all', dp: null,
  rf: { step: 'edit', v: { guests: 2 }, err: {}, msg: '' },
  adm: { tab: 'events', editEv: null, mcat: 'hamburguesas', busy: false }
};

/* ---------------- helpers ---------------- */
const fmt = (n, cat) => {
  if (n == null || n === '' || isNaN(n)) return null;
  n = Number(n);
  const s = (DEC_CATS.includes(cat) || !Number.isInteger(n)) ? n.toFixed(2).replace('.', ',') : String(n);
  return s + ' €';
};
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const blob = id => (typeof id === 'string' && /^[\w.-]+$/.test(id)) ? '/_blob/' + id : null;
const toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };
const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

/* effective menu: base data + database overrides + dishes added by the admin */
function items() {
  const ov = S.menu.items || {};
  const base = D.items.map(it => {
    const o = ov[it.id] || {};
    return { ...it, price: o.price !== undefined ? o.price : it.price, veg: o.veg !== undefined ? !!o.veg : !!it.veg, hidden: !!o.hidden, img: o.img || null, dOv: o.desc || null };
  });
  const custom = (Array.isArray(S.menu.custom) ? S.menu.custom : []).filter(c => c && c.id && c.name && D.categories.some(k => k.id === c.cat))
    .map(c => ({ id: String(c.id), cat: c.cat, name: String(c.name), price: c.price, veg: !!c.veg, hidden: !!c.hidden, img: c.img || null, d: { es: String(c.desc || '') }, custom: true }));
  return base.concat(custom);
}
const visibleItems = () => items().filter(i => !i.hidden);
const descOf = it => {
  if (it.dOv && it.dOv[lang]) return it.dOv[lang];
  if (it.dOv && it.dOv.es && lang === 'es') return it.dOv.es;
  const d = it.d || {};
  return d[lang] || (lang !== 'es' ? '' : d.es) || (it.custom ? d.es : '') || '';
};
const phone = () => (S.cfg.phone && /^[+\d\s]{6,20}$/.test(S.cfg.phone)) ? S.cfg.phone : D.venue.phone;

/* ---------------- i18n ---------------- */
function applyI18n() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { const v = t(el.dataset.i18n); if (v) el.textContent = v; });
  $$('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
  $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $('#langcur').textContent = lang.toUpperCase();
  $$('#lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  renderAll();
  setMeta(cur || 'home');
}
function setLang(l) { if (!I[l]) return; lang = l; LS.set('gb-lang', l); applyI18n(); }

/* ---------------- static renders ---------------- */
function renderTicker() {
  const k = ['tk_football', 'tk_basket', 'tk_f1', 'tk_rugby', 'tk_major', 'tk_burgers', 'tk_bocatas', 'tk_breakfast', 'tk_terrace'];
  const one = k.map(x => `<span>${esc(t(x))}</span>`).join('');
  $('#ticker').innerHTML = one + one;
}

const SPORTS = [
  { id: 'football', cls: 'sp-foot', key: 'sp_football', n: '01', c: '#2fae4e' },
  { id: 'basket', cls: 'sp-bask', key: 'sp_basket', n: '02', c: '#E7A33E' },
  { id: 'f1', cls: 'sp-f1', key: 'sp_f1', n: '03', c: '#e8e8e8' },
  { id: 'rugby', cls: 'sp-rugby', key: 'sp_rugby', n: '04', c: '#CC7B44' },
  { id: 'major', cls: 'sp-major', key: 'sp_major', n: '05', c: '#F0141E' }
];
const SP_IMG = { football: 'img/terrace-match.webp', basket: 'img/sport-basket.webp', f1: 'img/sport-f1.webp', major: 'img/entrance.webp', rugby: 'img/sport-rugby-full.webp' };
const SP_POS = { football: 'xMidYMid slice', basket: 'xMidYMid slice', f1: 'xMidYMid slice', major: 'xMidYMid slice' };
const SP_TINT = { football: .5, basket: 0, f1: 0, major: .5 };
const SP_FULL = { basket: 'img/sport-basket-full.webp', f1: 'img/sport-f1-full.webp', rugby: 'img/sport-rugby-full.webp' };
const pimg = id => SP_FULL[id] ? `<span class="pimg" aria-hidden="true"><img class="b" src="${SP_FULL[id]}" alt="" loading="lazy"><img class="f" src="${SP_FULL[id]}" alt="" loading="lazy"></span>` : '';
function sportBg(id, u) {
  const shade = `<defs><linearGradient id="sh${u}" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient></defs>`;
  const photo = SP_FULL[id] ? '' : `<image href="${SP_IMG[id]}" width="800" height="500" preserveAspectRatio="${SP_POS[id]}"/>`;
  const end = `<rect width="800" height="500" fill="url(#sh${u})"/>`;
  let tint = '', lines = '';
  if (id === 'football') { tint = '#0e5a28'; lines = `<g fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2.5"><rect x="30" y="30" width="740" height="440" rx="6"/><line x1="400" y1="30" x2="400" y2="470"/><circle cx="400" cy="250" r="72"/><rect x="30" y="140" width="110" height="220"/><rect x="660" y="140" width="110" height="220"/></g>`; }
  else if (id === 'basket') { tint = '#b8662a'; lines = `<g fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"><rect x="30" y="30" width="740" height="440" rx="6"/><line x1="400" y1="30" x2="400" y2="470"/><circle cx="400" cy="250" r="60"/><rect x="30" y="180" width="150" height="140"/><rect x="620" y="180" width="150" height="140"/><path d="M30 60h60a190 190 0 0 1 0 380H30M770 60h-60a190 190 0 0 0 0 380h60"/></g>`; }
  else if (id === 'f1') { tint = '#141414'; lines = `<g opacity=".85">${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 60 - 40}" y="440" width="30" height="40" fill="${i % 2 ? '#fff' : '#F0141E'}" transform="skewX(-30)"/>`).join('')}</g>`; }
  else { tint = '#6D101B'; lines = `<g fill="#fff7e0">${Array.from({ length: 12 }, (_, i) => `<path d="M400 -10L${-200 + i * 100} 520L${-170 + i * 100} 520Z" opacity=".05"/>`).join('')}</g>`; }
  if (SP_FULL[id]) return `<svg class="bg" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true">${shade}${end}</svg>`;
  return `<svg class="bg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shade}${photo}<rect width="800" height="500" fill="${tint}" opacity="${SP_TINT[id]}" style="mix-blend-mode:multiply"/><rect width="800" height="500" fill="${tint}" opacity="${(SP_TINT[id] * .36).toFixed(2)}"/>${lines}${end}</svg>`;
}
function renderSports() {
  $('#track').innerHTML = SPORTS.map(s => `<a class="spanel ${s.cls}" href="#sports" data-sport="${s.id}">${pimg(s.id)}${sportBg(s.id, 'h' + s.id)}<span class="num">${s.n}</span><h3>${esc(t(s.key))}</h3><ul>${t(s.key + '_l').split('|').map(x => `<li>${esc(x)}</li>`).join('')}</ul></a>`).join('');
  $('#sp4').innerHTML = SPORTS.map(s => `<button class="spanel ${s.cls}" type="button" data-sp="${s.id}" aria-pressed="${S.sport === s.id}">${pimg(s.id)}${sportBg(s.id, 's' + s.id)}<span class="num" aria-hidden="true">${s.n}</span><span class="t3">${esc(t(s.key))}</span><span class="ls">${t(s.key + '_l').split('|').map(x => `<span>${esc(x)}</span>`).join('')}</span></button>`).join('');
  $('#evf').innerHTML = [{ id: 'all', key: 'ev_all' }].concat(SPORTS).map(s => `<button class="chip" type="button" data-sp="${s.id}" aria-pressed="${S.sport === s.id}">${esc(t(s.key))}</button>`).join('');
}
function renderFeats() {
  const f = [['tv', 'f_screens', 'interior-screen-sm'], ['flag', 'f_flags', 'interior-flags-sm'], ['wall', 'f_wall', 'entrance-sm'], ['umb', 'f_terr', 'terrace-day-sm'], ['burger', 'f_food', 'plate-sm']];
  $('#feats').innerHTML = f.map(([i, k, im]) => `<div class="feat gl rv"><img class="fimg" src="img/${im}.webp" alt="" loading="lazy">${icon(i)}<h3>${esc(t(k + '_t'))}</h3><p>${esc(t(k + '_p'))}</p></div>`).join('');
}

/* ---------------- events ---------------- */
function publicEvents() {
  const td = todayISO();
  return S.events.filter(e => e && e.date && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && (e.date >= td))
    .filter(e => !(e.status === 'finished' && e.date < td))
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
function evRow(e, big) {
  const sp = SPORTS.find(s => s.id === e.sport) || SPORTS[3];
  const d = new Date(e.date + 'T12:00:00');
  let wd = '', dm = '', mo = '';
  try { wd = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short' }).format(d); dm = d.getDate(); mo = new Intl.DateTimeFormat(LOCALE[lang], { month: 'short' }).format(d); } catch (x) { dm = e.date; }
  const td = todayISO();
  const st = ['scheduled', 'live', 'finished', 'cancelled'].includes(e.status) ? e.status : 'scheduled';
  const tags = [];
  if (st === 'live') tags.push(`<span class="tag live">${esc(t('st_live'))}</span>`);
  else if (e.date === td && st === 'scheduled') tags.push(`<span class="tag today">${esc(t('st_today'))}</span>`);
  if (st === 'cancelled') tags.push(`<span class="tag off">${esc(t('st_cancelled'))}</span>`);
  if (st === 'finished') tags.push(`<span class="tag">${esc(t('st_finished'))}</span>`);
  if (e.featured && big) tags.push(`<span class="tag feat">${esc(t('ev_featured'))}</span>`);
  const time = /^\d{1,2}:\d{2}$/.test(e.time || '') ? e.time : '';
  return `<article class="ev${e.featured && big ? ' featured' : ''}" style="--sc:${sp.c}">
    <div class="when">${esc(wd)} · ${esc(mo)}<b>${esc(dm)}</b>${time ? esc(time) + ' h' : ''}</div>
    <div><div class="comp"><span>${esc(t(sp.key))}</span>${e.comp ? `<span>· ${esc(e.comp)}</span>` : ''}</div><h4>${esc(e.title || e.comp || t(sp.key))}</h4>${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}</div>
    <div class="side">${tags.join('')}${st !== 'cancelled' && st !== 'finished' ? `<a class="link" href="#contact" data-ev="${esc(e.id)}">${esc(t('ev_reserve'))} ${icon('i-arrow')}</a>` : ''}</div></article>`;
}
function evEmpty(msg) {
  return `<div class="empty bc"><div class="bc-l"><span class="bc-tag">GOODBAR TV</span><b class="bc-clock" data-clock>${esc(clockNow())}</b><small>Donostia</small></div><p>${esc(msg)}</p><a class="btn sm ghost tel" href="tel:${esc(phone().replace(/\s/g, ''))}">${icon('i-phone')}<span class="phone-txt">${esc(phone())}</span></a></div>`;
}
function clockNow() { try { return new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(new Date()); } catch (e) { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } }
setInterval(() => { const v = clockNow(); document.querySelectorAll('[data-clock]').forEach(el => { if (el.textContent !== v) el.textContent = v; }); }, 10000);
function renderEvents() {
  const all = publicEvents();
  const list = S.sport === 'all' ? all : all.filter(e => e.sport === S.sport);
  const state = S.evState;
  const msg = state === 'loading' ? t('ev_loading') : state === 'offline' ? t('ev_offline') : t('ev_empty');
  const sorted = list.slice().sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const feat = sorted.filter(e => e.featured).slice(0, 1);
  const rest = list.filter(e => !feat.includes(e));
  $('#events').innerHTML = list.length ? feat.map(e => evRow(e, true)).join('') + rest.map(e => evRow(e, false)).join('') + (state === 'slow' ? `<p class="fine">${esc(t('ev_slow'))}</p>` : '') : evEmpty(msg);
  $('#homeEvents').innerHTML = all.length ? all.slice(0, 3).map(e => evRow(e, false)).join('') : evEmpty(msg);
  $$('#sp4 [data-sp],#evf [data-sp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sp === S.sport));
}

/* ---------------- menu ---------------- */
function catCount(id) { return visibleItems().filter(i => i.cat === id).length + (id === 'desayunos' ? 1 : 0); }
function tilesHTML() {
  const TIMG = { hamburguesas: 'img/burger/63.webp', cafe: 'img/interior-screen-sm.webp', refrescos: 'img/terrace-day-sm.webp' };
  return D.categories.map(c => { const im = c.img || TIMG[c.id]; return `<button class="tile" type="button" data-cat="${c.id}">${im ? `<img src="${im}" alt="" loading="lazy">` : ''}<span class="cnt">${esc(t('n_items', { n: catCount(c.id) }))}</span>${icon(c.icon, 'ic')}<span><b>${esc(t('cat_' + c.id))}</b><small>${esc(t('cd_' + c.id))}</small></span></button>`; }).join('');
}
function tagsHTML(it) {
  const tg = [];
  if (it.veg) tg.push(`<span class="vg">${esc(t('veg'))}</span>`);
  if (it.vegOption) tg.push(`<span class="vg">${esc(t('veg_opt'))}</span>`);
  if (it.fries) tg.push(`<span>${esc(t('fries'))}</span>`);
  return tg.length ? `<div class="tags">${tg.join('')}</div>` : '';
}
function priceHTML(it) {
  const p = fmt(it.price, it.cat);
  return p ? `<span class="price">${esc(p)}</span>` : `<span class="price na">${esc(t('price_ask'))}</span>`;
}
function dishHTML(it) {
  const im = blob(it.img);
  const d = descOf(it);
  return `<article class="dish gl">${im ? `<div class="ph"><img src="${im}" alt="${esc(it.name)}" loading="lazy"></div>` : ''}<h4>${esc(it.name)}</h4>${priceHTML(it)}${d ? `<p>${esc(d)}</p>` : ''}${tagsHTML(it)}</article>`;
}
function burgerHTML(it, i) {
  const im = blob(it.img);
  const parts = descOf(it).replace(/\.$/, '').split(/,\s*|\s+(?:y|and|eta|et)\s+/).filter(Boolean);
  return `<article class="bcard gl">${im ? `<div class="ph"><img src="${im}" alt="${esc(it.name)}" loading="lazy"></div>` : `<span class="n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`}<h4>${esc(it.name)}</h4>${priceHTML(it)}<ul>${parts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>${tagsHTML(it)}</article>`;
}
function comboHTML() {
  const p = fmt(S.menu.comboPrice !== undefined && S.menu.comboPrice !== null ? S.menu.comboPrice : D.breakfastCombo.price);
  return `<div class="combo"><img src="img/toast.webp" alt="Tostadas del desayuno de Goodbar con jamón y tomate" loading="lazy"><div class="c"><p class="k">${esc(t('cat_desayunos'))}</p><h3 class="h3">${esc(D.breakfastCombo.name)}</h3>${p ? `<span class="price">${esc(p)}</span>` : ''}<p style="margin:0 0 12px;font:600 16px var(--cond);color:var(--muted)">${esc(t('combo_inc'))}</p><ul><li>${esc(t('combo_1'))}</li><li>${esc(t('combo_2'))}</li><li>${esc(t('combo_3'))}</li></ul></div></div>`;
}
function renderMenu() {
  const chips = [`<button class="chip" type="button" data-cat="" aria-pressed="${!S.cat && !S.q}">${esc(t('all_cats'))}</button>`]
    .concat(D.categories.map(c => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${S.cat === c.id && !S.q}">${esc(t('cat_' + c.id))}</button>`));
  $('#mchips').innerHTML = chips.join('');
  $('#vegT').setAttribute('aria-pressed', S.veg);
  const body = $('#mbody');
  let all = visibleItems();
  if (S.veg) all = all.filter(i => i.veg || i.vegOption);
  if (S.q) {
    const q = norm(S.q);
    const res = all.filter(i => norm(i.name + ' ' + Object.values(i.d || {}).join(' ') + ' ' + Object.values(i.dOv || {}).join(' ') + ' ' + t('cat_' + i.cat)).includes(q));
    body.innerHTML = `<section class="mcat"><div class="wrap"><div class="mhead"><div><p class="k">${esc(t('results'))}</p><h2 class="h2">${esc(t('n_items', { n: res.length }))}</h2></div></div>${res.length ? D.categories.filter(c => res.some(r => r.cat === c.id)).map(c => `<h3 class="h3" style="margin:34px 0 14px">${esc(t('cat_' + c.id))}</h3><div class="grid">${res.filter(r => r.cat === c.id).map(dishHTML).join('')}</div>`).join('') : `<div class="empty"><span>${esc(t('no_results', { q: S.q }))}</span><button class="btn sm ghost" type="button" data-clear>${esc(t('back_cats'))}</button></div>`}</div></section>`;
    return;
  }
  if (!S.cat) {
    if (S.veg) {
      body.innerHTML = `<section class="mcat"><div class="wrap"><div class="mhead"><div><p class="k">${esc(t('veg_only'))}</p><h2 class="h2">${esc(t('n_items', { n: all.length }))}</h2></div></div><div class="grid">${all.map(dishHTML).join('')}</div></div></section>`;
      return;
    }
    body.innerHTML = `<section class="mcat"><div class="wrap"><h2 class="h2">${esc(t('all_cats'))}</h2><div class="tiles">${tilesHTML()}</div></div></section>`;
    return;
  }
  const c = S.cat, list = all.filter(i => i.cat === c);
  const idx = D.categories.findIndex(x => x.id === c), nxt = D.categories[(idx + 1) % D.categories.length];
  const isB = c === 'hamburguesas';
  const head = isB ? `<div><p class="k">${esc(t('cat_hamburguesas'))}</p><h2 class="h2">${esc(t('burger_h'))}</h2><p class="sub2">${esc(t('burger_sub'))}</p></div>`
    : `<div><p class="k">${esc(t('n_items', { n: list.length + (c === 'desayunos' ? 1 : 0) }))}</p><h2 class="h2">${esc(t('cat_' + c))}</h2><p class="sub2">${esc(t('cd_' + c))}</p></div>`;
  const content = isB ? `<div class="bgrid">${list.map(burgerHTML).join('')}</div>` : (c === 'desayunos' && !S.veg ? comboHTML() : '') + `<div class="grid">${list.map(dishHTML).join('')}</div>`;
  body.innerHTML = `<section class="mcat" data-c="${c}"><div class="wrap"><div class="mhead">${head}</div>${list.length || c === 'desayunos' ? content : `<div class="empty">${esc(t('no_results', { q: t('veg_only') }))}</div>`}
    <div class="back btns"><button class="btn ghost" type="button" data-cat="">${icon('i-left')}<span>${esc(t('back_cats'))}</span></button><button class="btn" type="button" data-cat="${nxt.id}"><span>${esc(t('cat_' + nxt.id))}</span>${icon('i-arrow')}</button></div></div></section>`;
  if (isB) tiltCards();
}
function tiltCards() {
  if (reduce || !matchMedia('(pointer:fine)').matches) return;
  $$('.bcard').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--tx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); c.style.setProperty('--ty', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }));
}
function setCat(c) { S.cat = c || null; S.q = ''; $('#q').value = ''; renderMenu(); const top = $('#mbody').getBoundingClientRect().top + scrollY - 140; if (scrollY > top || c) scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' }); }

/* ---------------- daypart (drinks from morning to night) ---------------- */
function autoDp() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 19 ? 'afternoon' : 'night'; }
function renderDp() {
  const dp = S.dp || autoDp();
  const it = id => items().find(i => i.id === id);
  const L = {
    morning: [['combo'], ['k3'], ['s7'], ['k6'], ['d5']],
    afternoon: [['s1'], ['s4'], ['s5'], ['r1'], ['r2']],
    night: [['bar'], ['r3'], ['r5'], ['h1'], ['b2']]
  }[dp];
  const rows = L.map(([id]) => {
    if (id === 'combo') return `<li><span>${esc(D.breakfastCombo.name)}</span><b>${esc(fmt(D.breakfastCombo.price))}</b></li>`;
    if (id === 'bar') return `<li><span>${esc(t('drinks_bar'))}</span><b></b></li>`;
    const x = it(id); if (!x || x.hidden) return '';
    const p = fmt(x.price, x.cat);
    return `<li><span>${esc(x.name)}</span><b>${p ? esc(p) : ''}</b></li>`;
  }).join('');
  $$('.dp').forEach((el, n) => {
    el.dataset.d = dp;
    const hid = n ? 'dp-h2' : 'dp-h';
    el.innerHTML = `<div class="sunmoon" aria-hidden="true"></div><div class="wrap dp-in"><div><p class="k" style="color:inherit">${esc(t('nav_menu'))}</p><h2 class="h2" id="${hid}">${esc(t('drinks_h'))}</h2><p class="lead" style="color:inherit;opacity:.85">${esc(t('drinks_p'))}</p>
      <div class="dp-tabs" role="group" aria-labelledby="${hid}">${['morning', 'afternoon', 'night'].map(d => `<button type="button" data-dp="${d}" aria-pressed="${d === dp}"><span>${esc(t('dp_' + d))}</span></button>`).join('')}</div></div>
      <div class="dp-card"><h3>${esc(t('dp_' + dp))}</h3><p style="margin:0">${esc(t('dp_' + dp + '_p'))}</p><ul>${rows}</ul></div></div>`;
  });
}

/* ---------------- promos ---------------- */
function renderPromo() {
  const ps = (Array.isArray(S.cfg.promos) ? S.cfg.promos : []).filter(p => p && p.active);
  const html = ps.map(p => {
    const title = (p.title && (p.title[lang] || p.title.es)) || '';
    const text = (p.text && (p.text[lang] || p.text.es)) || '';
    const pr = fmt(p.price);
    return `<section class="promo"><div class="wrap"><div><span class="pl">${esc(t('promo'))}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></div>${pr ? `<span class="big">${esc(pr)}</span>` : ''}</div></section>`;
  }).join('');
  $('#promoHome').innerHTML = html;
}

/* ---------------- gallery + lightbox ---------------- */
let gList = [], gIdx = 0;
function renderGallery() {
  $('#gf').innerHTML = ['all', 'out', 'in', 'food'].map(g => `<button class="chip" type="button" data-gf="${g}" aria-pressed="${S.gf === g}">${esc(t('g_' + g))}</button>`).join('');
  gList = D.gallery.filter(g => S.gf === 'all' || g.g === S.gf);
  $('#gstrip').innerHTML = gList.map((g, i) => `<figure style="margin:0"><button class="gitem" type="button" data-gi="${i}" style="aspect-ratio:${g.w}/${g.h}"><img src="${g.sm}" srcset="${g.sm} 640w, ${g.src} 1400w" sizes="(max-width:820px) 90vw, 60vw" alt="${esc(t(g.k))}" loading="lazy" width="${g.w}" height="${g.h}"><span class="cap">${esc(t(g.k))}</span></button></figure>`).join('');
}
function openLb(i) { gIdx = (i + gList.length) % gList.length; const g = gList[gIdx]; const im = $('#lbimg'); im.src = g.src; im.alt = t(g.k); $('#lbcap').textContent = t(g.k) + ' · ' + (gIdx + 1) + '/' + gList.length; $('#lb').classList.add('open'); $('#lbx').focus(); document.body.style.overflow = 'hidden'; }
function closeLb() { $('#lb').classList.remove('open'); document.body.style.overflow = ''; }

/* ---------------- hours ---------------- */
function renderHours() {
  const h = Array.isArray(S.cfg.hours) ? S.cfg.hours : [];
  const has = h.some(d => d && (d.closed || d.a));
  const el = $('#hours');
  if (!has) { el.innerHTML = `<p style="margin:0;color:var(--muted)">${esc(t('hours_pending'))}</p>`; return; }
  const now = (new Date().getDay() + 6) % 7;
  const ok = v => /^\d{2}:\d{2}$/.test(v || '');
  el.innerHTML = `<table class="hours"><tbody>${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = h[i] || {}; const txt = d.closed ? t('closed') : ok(d.a) && ok(d.b) ? d.a + '–' + d.b + (ok(d.a2) && ok(d.b2) ? ' · ' + d.a2 + '–' + d.b2 : '') : '—'; return `<tr class="${i === now ? 'now' : ''}"><td>${esc(t('d' + (i + 1)))}</td><td>${esc(txt)}</td></tr>`; }).join('')}</tbody></table>`;
}

/* ---------------- contact details from config ---------------- */
function renderContact() {
  const p = phone(), tel = 'tel:' + p.replace(/\s/g, '');
  $$('a.tel').forEach(a => a.href = tel);
  $$('.phone-txt').forEach(s => s.textContent = p);
  const wa = String(S.cfg.whatsapp || '').replace(/\D/g, '');
  $('#waBox').hidden = wa.length < 9;
  if (wa.length >= 9) $('#waBtn').href = 'https://wa.me/' + wa;
  $('#dirBtn').href = D.venue.directions;
}

/* ---------------- reservations ---------------- */
const depAmt = () => { const n = Number(S.cfg.deposit); return n > 0 && n < 100 ? n : 5; };
const payLink = () => { const u = String(S.cfg.payLink || ''); return /^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\//.test(u) ? u : ''; };
const mkCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let i = 0; i < 4; i++) o += c[Math.random() * c.length | 0]; return 'GB-' + o; };
const WALLET = {
  apple: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8C7 7.4 5.6 8.3 4.8 9.7c-1.6 2.8-.4 6.9 1.1 9.1.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.7zM14.2 5.8c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.2z"/></svg>`,
  google: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.8 19.9 8.1 22 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1C2.4 8.8 2 10.4 2 12s.4 3.2 1.1 4.6L6.4 14z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.8 4.1 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z"/></svg>`,
  card: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 9.5h19" stroke="currentColor" stroke-width="2.2"/><path d="M6 15h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
};
function depositHTML(mode, code) {
  const amt = fmt(depAmt(), 'cafe'), link = payLink();
  const pm = S.rf.pm || 'apple';
  const wallets = [['apple', 'Apple Pay'], ['google', 'Google Pay'], ['card', t('pay_card')]];
  const head = `<div class="dep-top"><div><span class="dep-k">${esc(t('dep_k'))}</span><b class="dep-amt">${esc(amt)}</b></div><p>${esc(t('dep_p', { a: amt }))}</p></div><p class="dep-note">${esc(t('dep_note', { a: amt }))}</p>`;
  if (mode === 'info') return `<div class="dep full">${head}<ul class="dep-steps"><li><i>1</i>${esc(t('dep_s1'))}</li><li><i>2</i>${esc(t('dep_s2', { a: amt }))}</li><li><i>3</i>${esc(t('dep_s3', { a: amt }))}</li></ul><div class="dep-logos" aria-label="Apple Pay · Google Pay · ${esc(t('pay_card'))}">${wallets.map(([k, l]) => `<span>${WALLET[k]}${esc(l)}</span>`).join('')}</div></div>`;
  return `<div class="dep full">${head}
    <div class="pm" role="radiogroup" aria-label="${esc(t('pay_how'))}">${wallets.map(([k, l]) => `<button type="button" class="pm-o pm-${k}" role="radio" aria-checked="${pm === k}" data-pm="${k}">${WALLET[k]}<span>${esc(l)}</span></button>`).join('')}</div>
    ${link ? `<a class="paybtn pay-${pm}" href="${esc(link)}?client_reference_id=${encodeURIComponent(code || '')}" target="_blank" rel="noopener">${WALLET[pm]}<span>${esc(t('pay_now', { a: amt }))}</span></a><p class="dep-fine">${esc(t('pay_after'))}</p>`
      : `<div class="paybtn off pay-${pm}" aria-disabled="true">${WALLET[pm]}<span>${esc(t('pay_now', { a: amt }))}</span><em>${esc(t('pay_soon'))}</em></div><p class="dep-fine">${esc(t('pay_soon_p'))}</p>`}
    <p class="dep-fine">${esc(t('dep_rules'))}</p></div>`;
}
function resForm() {
  const f = S.rf, v = f.v, e = f.err;
  const fld = (id, type, extra = '', full = false) => `<div class="fld${e[id] ? ' bad' : ''}${full ? ' full' : ''}"><label for="r_${id}">${esc(t('f_' + id))}</label><input id="r_${id}" name="${id}" type="${type}" value="${esc(v[id] ?? '')}" ${extra} aria-invalid="${!!e[id]}" aria-describedby="e_${id}"><span class="err" id="e_${id}">${e[id] ? esc(t(e[id])) : ''}</span></div>`;
  const evs = publicEvents().filter(x => x.status !== 'cancelled' && x.status !== 'finished');
  const steps = `<div class="steps" aria-hidden="true"><span class="on"></span><span class="${f.step !== 'edit' ? 'on' : ''}"></span><span class="${f.step === 'sent' ? 'on' : ''}"></span></div>`;
  const form = $('#rform');
  if (f.step === 'sent') {
    const r = f.last || {};
    form.innerHTML = steps + `<div class="ticket full" role="status"><div class="tk-l"><img src="img/mascot.webp" alt=""><div><span class="dep-k">${esc(t('tk_k'))}</span><b class="tk-code">${esc(r.code || '')}</b></div></div>
      <dl class="tk-d"><div><dt>${esc(t('f_date'))}</dt><dd>${esc(r.date || '')}</dd></div><div><dt>${esc(t('f_time'))}</dt><dd>${esc(r.time || '')}</dd></div><div><dt>${esc(t('f_guests'))}</dt><dd>${esc(r.guests || '')}</dd></div><div><dt>${esc(t('dep_k'))}</dt><dd>${esc(fmt(r.deposit || depAmt(), 'cafe'))}</dd></div></dl>
      <p class="tk-p">${esc(t('tk_p', { a: fmt(r.deposit || depAmt(), 'cafe') }))}</p></div>
      ${depositHTML('pay', r.code)}
      <div class="msg okm full"><strong>${esc(t('ok_h'))}.</strong> ${esc(t('ok_p'))}</div><div class="full btns" style="margin:0"><button class="btn ghost" type="button" data-rnew>${esc(t('f_new'))}</button></div>`;
    return;
  }
  if (f.step === 'review') {
    const ev = evs.find(x => x.id === v.event);
    form.innerHTML = steps + `<h2 class="h3 full">${esc(t('rev_h'))}</h2><dl class="review">${['name', 'phone', 'email', 'date', 'time', 'guests'].map(k => `<dt>${esc(t('f_' + k))}</dt><dd>${esc(v[k] || '—')}</dd>`).join('')}${ev ? `<dt>${esc(t('f_event'))}</dt><dd>${esc(ev.title || ev.comp)}</dd>` : ''}${v.notes ? `<dt>${esc(t('f_notes'))}</dt><dd>${esc(v.notes)}</dd>` : ''}</dl>${f.msg ? `<div class="msg bad" role="alert">${esc(f.msg)}</div>` : ''}${depositHTML('info')}<div class="full btns" style="margin:0"><button class="btn" type="submit" ${f.sending ? 'disabled' : ''}>${esc(f.sending ? t('sending') : t('f_confirm'))}</button><button class="btn ghost" type="button" data-redit>${esc(t('f_edit'))}</button></div>`;
    return;
  }
  form.innerHTML = steps + fld('name', 'text', 'autocomplete="name" maxlength="80" required') + fld('phone', 'tel', 'autocomplete="tel" maxlength="20" required') + fld('email', 'email', 'autocomplete="email" maxlength="120"') +
    fld('guests', 'number', 'min="1" max="40" inputmode="numeric" required') + fld('date', 'date', `min="${todayISO()}" required`) + fld('time', 'time', 'step="900" required') +
    (evs.length ? `<div class="fld full"><label for="r_event">${esc(t('f_event'))}</label><select id="r_event" name="event"><option value="">—</option>${evs.map(x => `<option value="${esc(x.id)}" ${v.event === x.id ? 'selected' : ''}>${esc(x.date + ' · ' + (x.title || x.comp || ''))}</option>`).join('')}</select></div>` : '') +
    `<div class="fld full"><label for="r_notes">${esc(t('f_notes'))}</label><textarea id="r_notes" name="notes" maxlength="500" placeholder="${esc(t('f_notes_ph'))}">${esc(v.notes || '')}</textarea></div>` +
    depositHTML('info') + (f.msg ? `<div class="msg bad" role="alert">${esc(f.msg)}</div>` : '') + `<div class="full btns" style="margin:0"><button class="btn" type="submit">${esc(t('f_submit'))}${icon('i-arrow')}</button></div>`;
}
function readForm() { const fd = new FormData($('#rform')); for (const [k, v] of fd.entries()) S.rf.v[k] = String(v).trim(); }
function validate() {
  const v = S.rf.v, e = {};
  if (!v.name || v.name.length < 2) e.name = 'err_name';
  if (!/^\+?[\d\s().-]{9,20}$/.test(v.phone || '') || (v.phone || '').replace(/\D/g, '').length < 9) e.phone = 'err_phone';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = 'err_email';
  if (!v.date || v.date < todayISO()) e.date = 'err_date';
  if (!/^\d{2}:\d{2}$/.test(v.time || '')) e.time = 'err_time';
  const g = Number(v.guests); if (!(g >= 1 && g <= 40)) e.guests = 'err_guests';
  S.rf.err = e; return !Object.keys(e).length;
}
async function sendRes() {
  const f = S.rf;
  if (!S.db || !S.uid) { f.msg = t('res_offline') + ' ' + phone(); resForm(); return; }
  f.sending = true; f.msg = ''; resForm();
  const v = f.v, item = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: v.name.slice(0, 80), phone: v.phone.slice(0, 20), email: (v.email || '').slice(0, 120), date: v.date, time: v.time, guests: Number(v.guests), notes: (v.notes || '').slice(0, 500), event: v.event || '', status: 'pending', code: mkCode(), deposit: depAmt(), paid: false, used: false, created: new Date().toISOString(), lang };
  try {
    const ref = S.db.doc('reservations/' + S.uid);
    const snap = await ref.get();
    const prev = snap.exists && Array.isArray(snap.data().items) ? snap.data().items : [];
    await ref.set({ items: prev.concat(item).slice(-30) });
    f.last = item; f.step = 'sent'; f.sending = false; S.rf.v = { guests: 2 }; resForm(); $('#rform').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  } catch (err) {
    f.sending = false;
    f.msg = (err && err.code === 'invalid_argument') ? t('res_offline') + ' ' + phone() : t('res_fail');
    resForm();
  }
}
function renderMyRes() {
  const box = $('#myBox'), list = S.myRes.filter(r => r && r.date >= todayISO()).slice(-6).reverse();
  box.hidden = !list.length;
  $('#myres').innerHTML = list.map(r => `<div><span>${r.code ? `<b class="tk-mini">${esc(r.code)}</b> ` : ''}${esc(r.date)} · ${esc(r.time)} · ${esc(r.guests)}p${r.code ? ` · ${esc(t(r.used ? 'dep_used' : r.paid ? 'dep_paid' : 'dep_unpaid'))}` : ''}</span><b class="tag ${r.status === 'confirmed' ? 'today' : r.status === 'declined' ? 'off' : ''}">${esc(t('rs_' + (['pending', 'confirmed', 'declined'].includes(r.status) ? r.status : 'pending')))}</b></div>`).join('');
}

/* ---------------- SEO: structured data ---------------- */
function jsonLD() {
  const secs = D.categories.map(c => ({ '@type': 'MenuSection', name: I.es['cat_' + c.id], hasMenuItem: visibleItems().filter(i => i.cat === c.id).map(i => { const o = { '@type': 'MenuItem', name: i.name }; const d = descOf({ ...i, dOv: i.dOv }) || (i.d && i.d.es) || ''; if (d) o.description = d; if (i.price != null && i.price !== '') o.offers = { '@type': 'Offer', price: Number(i.price).toFixed(2), priceCurrency: 'EUR' }; if (i.veg) o.suitableForDiet = 'https://schema.org/VegetarianDiet'; return o; }) }));
  const ld = { '@context': 'https://schema.org', '@type': ['BarOrPub', 'Restaurant'], name: 'Goodbar Sport', telephone: phone(), hasMap: D.venue.maps,
    address: { '@type': 'PostalAddress', streetAddress: 'Alfonso VIII Kalea, 8', postalCode: '20005', addressLocality: 'Donostia-San Sebastián', addressRegion: 'Gipuzkoa', addressCountry: 'ES' },
    servesCuisine: ['Hamburguesas', 'Bocadillos', 'Raciones', 'Desayunos'], image: 'img/og.jpg', acceptsReservations: true,
    hasMenu: { '@type': 'Menu', name: 'Carta Goodbar Sport', inLanguage: 'es', hasMenuSection: secs } };
  const h = Array.isArray(S.cfg.hours) ? S.cfg.hours : [];
  const DN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const spec = []; h.forEach((d, i) => { if (d && !d.closed && /^\d{2}:\d{2}$/.test(d.a || '') && /^\d{2}:\d{2}$/.test(d.b || '')) { spec.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: DN[i], opens: d.a, closes: d.b }); if (/^\d{2}:\d{2}$/.test(d.a2 || '') && /^\d{2}:\d{2}$/.test(d.b2 || '')) spec.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: DN[i], opens: d.a2, closes: d.b2 }); } });
  if (spec.length) ld.openingHoursSpecification = spec;
  let s = $('#ld'); if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld'; document.head.appendChild(s); }
  s.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
}

function renderAll() {
  if (S.rf.step === 'edit') readFormSafe();
  renderTicker(); renderMarquees(); renderSports(); renderFeats(); renderEvents(); renderMenu(); renderDp(); renderPromo(); renderGallery(); renderHours(); renderContact(); resForm(); renderMyRes();
  $('#homeTiles').innerHTML = tilesHTML();
  if (cur === 'admin') renderAdmin();
  observeReveals(); measure();
}

/* ======================================================================
   ROUTER + TRANSITIONS
   ====================================================================== */
let cur = null;
function setMeta(p) {
  document.title = t('t_' + p) || t('t_home');
  const m = { menu: 'm_menu', sports: 'm_sports', location: 'm_location', contact: 'm_location' }[p] || 'm_home';
  $('meta[name=description]').setAttribute('content', t(m));
}
function route(first) {
  let h = location.hash.slice(1) || 'home';
  if (!PAGES.includes(h)) h = 'home';
  if (h === cur) return;
  const go = () => {
    $$('.page').forEach(p => p.classList.toggle('on', p.dataset.page === h));
    const prev = cur; cur = h;
    scrollTo(0, 0);
    $$('.nav ul a,.drawer a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    setMeta(h); closeDrawer();
    if (h === 'home') intro();
    if (h === 'admin') renderAdmin();
    observeReveals(); measure(); onScroll();
    if (!first && prev) { const hd = $('.page.on h1, .page.on h2'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); } }
  };
  if (first || reduce) go();
  else { const w = $('#wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); setTimeout(go, 380); }
}
addEventListener('hashchange', () => route(false));

/* hero intro: floodlights switch on, the logo screen powers up */
function intro() {
  const h = $('#hero'), bg = $('.hero-bg img');
  h.classList.remove('lit'); bg.style.transition = 'none'; h.style.setProperty('--intro', 0);
  requestAnimationFrame(() => requestAnimationFrame(() => { bg.style.transition = ''; h.classList.add('lit'); h.style.setProperty('--intro', 1); setTimeout(() => { bg.style.transition = 'none'; }, 2700); }));
}

/* ======================================================================
   SCROLL ENGINE: sticky scenes, parallax, nav state
   ====================================================================== */
function measure() {
  const tr = $('#track'), hsc = $('#hsc');
  if (tr && hsc) { const d = Math.max(0, tr.scrollWidth - innerWidth); tr.style.setProperty('--dist', d); }
}
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const vh = innerHeight, y = scrollY, pg = $('.page.on'); if (!pg) return;
    pg.querySelectorAll('[data-scene]').forEach(s => {
      if (s.hasAttribute('data-h') && (isMobile() || reduce)) { s.style.setProperty('--p', 0); return; }
      if (reduce) { s.style.setProperty('--p', 1); return; }
      const r = s.getBoundingClientRect(), total = r.height - vh;
      if (r.bottom < -50 || r.top > vh + 50) return;
      s.style.setProperty('--p', (total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0).toFixed(4));
    });
    if (cur === 'home') $('#hero').style.setProperty('--hs', Math.min(1, y / vh).toFixed(3));
    if (!reduce) {
      pg.querySelectorAll('[data-ph]').forEach(im => im.style.setProperty('--sy', y));
      pg.querySelectorAll('[data-par]').forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; el.style.translate = `0 ${((r.top + r.height / 2 - vh / 2) * Number(el.dataset.par)).toFixed(1)}px`; });
    }
    const nav = $('#nav');
    const max = document.documentElement.scrollHeight - vh;
    $('#prog').style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
    if (isMobile()) { const d = y - (onScroll.ly || 0); if (y > 260 && d > 6 && !$('#drawer').classList.contains('open')) nav.classList.add('hide'); else if (d < -6 || y < 120) nav.classList.remove('hide'); } else nav.classList.remove('hide');
    onScroll.ly = y;
    if (!reduce) pg.querySelectorAll('[data-vmq]').forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return; const w = el.scrollWidth / 3, dir = Number(el.dataset.dir) || 1; const off = ((y * .45) % w + w) % w; el.style.transform = `translate3d(${dir > 0 ? -off : off - w}px,0,0)`; });
    nav.classList.toggle('solid', y > 40 || cur === 'admin');
    let light = false;
    const els = document.elementsFromPoint(innerWidth / 2, 74);
    const under = els.find(e => !e.closest('#nav'));
    if (under && under.closest('.mcat[data-c=desayunos],.mcat[data-c=cafe],.dp[data-d=morning],.adm')) light = true;
    nav.classList.toggle('light', light && y > 40);
    $('#fab').classList.toggle('show', y > vh * .6 && !['contact', 'admin'].includes(cur));
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); });

function splitHeads() {
  $$('.page.on .h1, .page.on .h2, .foot .h2').forEach(h => {
    if (h.closest('#hero') || h.children.length && !h.classList.contains('sp')) return;
    const txt = h.textContent.replace(/\s+/g, ' ').trim();
    if (h.dataset.split === txt) return;
    h.innerHTML = txt.split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');
    h.dataset.split = txt; h.classList.add('sp'); h.classList.remove('in');
    if (reduce || !('IntersectionObserver' in window)) h.classList.add('in'); else { io = io || mkIO(); io.observe(h); }
  });
}
function mkIO() { return new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' }); }
function renderMarquees() {
  const W = { sports: [['tk_football', ''], ['tk_basket', 'f'], ['tk_f1', ''], ['tk_rugby', 'f'], ['tk_major', 'r']], food: [['tk_burgers', 'r'], ['tk_bocatas', ''], ['tk_breakfast', 'f'], ['tk_terrace', '']] };
  $$('[data-vmq]').forEach(el => { const one = W[el.dataset.vmq].map(([k, c]) => `<span class="${c}">${esc(t(k))}</span><i></i>`).join(''); el.innerHTML = one + one + one; });
}
let io;
function observeReveals() {
  splitHeads();
  if (!('IntersectionObserver' in window) || reduce) { $$('.rv,.mask').forEach(e => e.classList.add('in')); return; }
  io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.page.on .rv:not(.in),.page.on .mask:not(.in)').forEach(e => io.observe(e));
}

/* burger: builds itself when it comes into view; tap to replay */
{
  const cv = $('#bxc'), cx = cv.getContext('2d'), box = $('#bxv'), N = 64, frames = [];
  let playing = false, played = false;
  const ready = i => frames[i] && frames[i].complete && frames[i].naturalWidth;
  const loadAll = () => new Promise(res => {
    let left = N;
    for (let i = 0; i < N; i++) { if (frames[i]) { if (--left === 0) res(); continue; } const im = new Image(); im.decoding = 'async'; im.onload = im.onerror = () => { if (--left === 0) res(); }; im.src = `img/burger/${String(i).padStart(2, '0')}.webp`; frames[i] = im; }
  });
  const draw = i => { if (ready(i)) cx.drawImage(frames[i], 0, 0, cv.width, cv.height); };
  const play = async () => {
    if (playing) return; playing = true; box.classList.remove('done');
    await loadAll();
    if (reduce) { draw(N - 1); playing = false; box.classList.add('done'); return; }
    const t0 = performance.now(), dur = 3200;
    const step = now => { const u = Math.min(1, (now - t0) / dur); draw(Math.min(N - 1, Math.floor(u * N))); if (u < 1) requestAnimationFrame(step); else { playing = false; played = true; box.classList.add('done'); } };
    requestAnimationFrame(step);
  };
  const first = new Image(); first.onload = () => { if (!playing) cx.drawImage(first, 0, 0, cv.width, cv.height); }; first.src = 'img/burger/00.webp'; frames[0] = first;
  new IntersectionObserver(es => { if (es[0].isIntersecting) loadAll(); }, { rootMargin: '200% 0px' }).observe($('#bx'));
  new IntersectionObserver(es => { const e = es[0]; if (e.isIntersecting && e.intersectionRatio >= .55 && cur === 'home') play(); else if (!e.isIntersecting && played && !playing) { played = false; draw(0); box.classList.remove('done'); } }, { threshold: [0, .55] }).observe(box);
  box.addEventListener('click', play);
}

/* hero screen follows the pointer */
const scr = $('#screen');
addEventListener('pointermove', e => {
  if (reduce || cur !== 'home') return;
  const fr = scr.querySelector('.screen-frame');
  fr.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
  fr.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
}, { passive: true });

/* magnetic buttons (desktop only) */
if (matchMedia('(pointer:fine)').matches && !reduce) {
  document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn');
    if (magnetic.last && magnetic.last !== b) { magnetic.last.style.removeProperty('--bx'); magnetic.last.style.removeProperty('--by'); }
    magnetic.last = b; if (!b) return;
    const r = b.getBoundingClientRect(); b.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px'); b.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px');
  }, { passive: true });
}
function magnetic() {}
/* custom cursor (desktop only) */
const cursor = $('#cur');
if (matchMedia('(pointer:fine)').matches && !reduce) {
  addEventListener('pointermove', e => { cursor.style.opacity = 1; cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, { passive: true });
  addEventListener('pointerover', e => cursor.classList.toggle('big', !!e.target.closest('a,button,.gitem,input,select,textarea')));
}

/* ======================================================================
   SOUND: only the owner's clip. Speaker button plays it once; it stops when it ends.
   ====================================================================== */
const CLIP_SRC = 'encara-messi-2.mp3', CLIP_GOL = 14.45;
let clipEl = null;
function clip() {
  if (!clipEl) {
    clipEl = new Audio(CLIP_SRC); clipEl.preload = 'auto';
    clipEl.addEventListener('ended', () => setSnd(false));
    clipEl.addEventListener('pause', () => { if (!goalBusy) setSnd(false); });
  }
  return clipEl;
}
function setSnd(on) { const b = $('#snd'); b.setAttribute('aria-pressed', on); b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute'); }
$('#snd').addEventListener('click', () => {
  const a = clip();
  if (!a.paused) { a.pause(); a.currentTime = 0; setSnd(false); return; }
  if (goalBusy) return;
  try { a.currentTime = 0; a.volume = 1; const p = a.play(); setSnd(true); if (p && p.catch) p.catch(() => setSnd(false)); } catch (e) { setSnd(false); }
});

/* ======================================================================
   THE GOAL: the clip's last "Encara Messi!" and the ball lands top corner
   ====================================================================== */
let goalBusy = false;
function bez(p0, p1, p2, p3, u) { const a = 1 - u; return a * a * a * p0 + 3 * a * a * u * p1 + 3 * a * u * u * p2 + u * u * u * p3; }
function ballSVG() {
  const pent = (cx, cy, r, rot) => Array.from({ length: 5 }, (_, i) => { const a = rot + i * 72 * Math.PI / 180 - Math.PI / 2; return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`; }).join(' ');
  const parts = [`<polygon points="${pent(0, 0, 15, 0)}" fill="#151515"/>`];
  const seams = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * Math.PI / 180, b = (i * 72 + 90) * Math.PI / 180;
    const ox = 41 * Math.cos(a), oy = 41 * Math.sin(a);
    parts.push(`<polygon points="${pent(ox, oy, 15, Math.PI + i * 72 * Math.PI / 180)}" fill="#151515"/>`);
    const vx = 15 * Math.cos(a), vy = 15 * Math.sin(a);
    seams.push(`M${vx.toFixed(1)} ${vy.toFixed(1)}L${(ox * .63).toFixed(1)} ${(oy * .63).toFixed(1)}`);
    const mx = 34 * Math.cos(b), my = 34 * Math.sin(b);
    seams.push(`M${mx.toFixed(1)} ${my.toFixed(1)}L${(50 * Math.cos(b)).toFixed(1)} ${(50 * Math.sin(b)).toFixed(1)}`);
    const c1 = (i * 72 - 90 + 36) * Math.PI / 180;
    seams.push(`M${(26 * Math.cos(c1)).toFixed(1)} ${(26 * Math.sin(c1)).toFixed(1)}L${(34 * Math.cos(b - Math.PI)).toFixed(1)} ${(34 * Math.sin(b - Math.PI)).toFixed(1)}`);
  }
  return parts.join('') + `<path d="${seams.join('')}" stroke="rgba(0,0,0,.35)" stroke-width="1.6" fill="none"/>`;
}
function shoot() {
  if (goalBusy) return; goalBusy = true;
  const W = innerWidth, H = innerHeight, mob = W < 700;
  /* a real goal is 7.32 m × 2.44 m: 3 to 1 */
  const gw = mob ? W * .84 : Math.min(W * .38, 560), gh = gw / 3, gx = (mob ? (W - gw) / 2 : W - gw - W * .08), gy = H * (mob ? .2 : .16);
  const post = Math.max(5, gw * .016), depth = gw * .07;
  const sx = mob ? W * .28 : W * .2, sy = H * .84;
  const tx = gx + gw * .88, ty = gy + gh * .2;
  const c1x = mob ? W * .05 : W * .32, c1y = H * .3, c2x = mob ? W * 1.1 : W * 1.02, c2y = H * .62;
  const r0 = Math.min(W, H) * (mob ? .06 : .05), r1 = Math.max(9, gw * .035);
  /* net with perspective: back frame set back and up */
  const bx0 = gx + depth, bx1 = gx + gw - depth, by = gy - depth * .45, bb = gy + gh - depth * .2;
  const net = [];
  for (let i = 0; i <= 18; i++) { const f = i / 18; net.push(`<line x1="${bx0 + (bx1 - bx0) * f}" y1="${by}" x2="${bx0 + (bx1 - bx0) * f}" y2="${bb}"/>`); }
  for (let i = 0; i <= 6; i++) { const f = i / 6; net.push(`<line x1="${bx0}" y1="${by + (bb - by) * f}" x2="${bx1}" y2="${by + (bb - by) * f}"/>`); }
  for (let i = 0; i <= 5; i++) { const f = i / 5; net.push(`<line x1="${gx}" y1="${gy + gh * f}" x2="${bx0}" y2="${by + (bb - by) * f}"/><line x1="${gx + gw}" y1="${gy + gh * f}" x2="${bx1}" y2="${by + (bb - by) * f}"/>`); }
  for (let i = 0; i <= 18; i++) { const f = i / 18; net.push(`<line x1="${gx + gw * f}" y1="${gy}" x2="${bx0 + (bx1 - bx0) * f}" y2="${by}"/>`); }
  const svg = $('#goalsvg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs>
      <radialGradient id="gbg" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#140a07" stop-opacity=".72"/><stop offset="1" stop-color="#140a07" stop-opacity=".95"/></radialGradient>
      <radialGradient id="bshade" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity=".06"/><stop offset=".85" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
      <radialGradient id="gshadow"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <clipPath id="bclip"><circle r="50"/></clipPath>
      <g id="rb"><circle r="50" fill="#f6f6f4"/><g clip-path="url(#bclip)"><g id="panels">${ballSVG()}</g></g><circle r="50" fill="url(#bshade)"/><ellipse cx="-17" cy="-21" rx="13" ry="8" fill="#fff" opacity=".75" transform="rotate(-30 -17 -21)"/><circle r="49.5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/></g>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#gbg)"/>
    <line x1="0" y1="${gy + gh}" x2="${W}" y2="${gy + gh}" stroke="rgba(255,255,255,.12)" stroke-width="2"/>
    <g class="net" style="transform-box:view-box;transform-origin:${tx}px ${ty}px"><g stroke="rgba(255,255,255,.28)" stroke-width="1">${net.join('')}</g></g>
    <g fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width="1"><rect x="${gx - post / 2}" y="${gy - post / 2}" width="${gw + post}" height="${post}" rx="${post / 2}"/><rect x="${gx - post / 2}" y="${gy - post / 2}" width="${post}" height="${gh + post / 2}" rx="${post / 2}"/><rect x="${gx + gw - post / 2}" y="${gy - post / 2}" width="${post}" height="${gh + post / 2}" rx="${post / 2}"/></g>
    <ellipse id="gsh" cx="${sx}" cy="${sy + r0 * .95}" rx="${r0 * 1.1}" ry="${r0 * .28}" fill="url(#gshadow)"/>
    <g id="gball" transform="translate(${sx} ${sy}) scale(${r0 / 50})"><use href="#rb"/></g>`;
  const g = $('#goal'), ball = $('#gball'), panels = $('#panels'), sh = $('#gsh');
  g.classList.remove('hit'); g.classList.add('on');
  $('#goalword').textContent = t('goal_word');
  const FLIGHT = 1000, hist = [];
  let launched = false;
  const place = (el, x, y, r, rot) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 50).toFixed(4)})`);
  const finish = () => setTimeout(() => { g.classList.remove('on', 'hit'); $('#confetti').innerHTML = ''; goalBusy = false; setSnd(false); }, 2600);
  const launch = () => {
    if (launched) return; launched = true;
    const t0 = performance.now(), dur = reduce ? 10 : FLIGHT;
    const fly = now => {
      const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 1.7);
      const x = bez(sx, c1x, c2x, tx, e), y = bez(sy, c1y, c2y, ty, e), r = r0 + (r1 - r0) * Math.pow(e, .8);
      place(ball, x, y, r); panels.setAttribute('transform', `rotate(${(-e * 1260).toFixed(1)})`);
      sh.setAttribute('opacity', Math.max(0, 1 - e * 4).toFixed(2));
      if (u < 1) requestAnimationFrame(fly);
      else {
        g.classList.add('hit');
        const cf = $('#confetti'), cols = ['#75AADB', '#ffffff', '#F0141E', '#F2B25B'];
        cf.innerHTML = reduce ? '' : Array.from({ length: mob ? 46 : 90 }, () => `<i style="left:${Math.random() * 100}vw;background:${cols[Math.random() * 4 | 0]};--d:${(1.8 + Math.random() * 1.6).toFixed(2)}s;--dl:${(Math.random() * .4).toFixed(2)}s;--dx:${(Math.random() * 30 - 15).toFixed(1)}vw;--rot:${(Math.random() * 900 - 450) | 0}deg"></i>`).join('');
        /* the ball dies in the net and drops to the ground behind the line */
        const d0 = performance.now(), fy = bb - r1;
        const drop = now => { const v = Math.min(1, (now - d0) / 520), q = v * v; place(ball, tx - depth * .4 * v, ty + (fy - ty) * q, r1); panels.setAttribute('transform', `rotate(${(-1260 - v * 120).toFixed(1)})`); if (v < 1) requestAnimationFrame(drop); };
        requestAnimationFrame(drop);
        finish();
      }
    };
    requestAnimationFrame(fly);
  };
  /* the owner's clip only: it plays from "Encara Messi" and the ball lands as it ends */
  const a = clip(), lead = (FLIGHT + 200) / 1000;
  try {
    a.pause(); a.currentTime = CLIP_GOL - 4.6; a.volume = 1; setSnd(true);
    const p = a.play();
    const watch = () => { if (launched) return; if (a.currentTime >= CLIP_GOL - lead || a.ended) launch(); else requestAnimationFrame(watch); };
    (p && p.then ? p : Promise.resolve()).then(() => { requestAnimationFrame(watch); setTimeout(launch, 5000); }, () => { setSnd(false); launch(); });
  } catch (e) { launch(); }
}
{ const sym = $('#ball'); if (sym) { sym.setAttribute('viewBox', '-52 -52 104 104'); sym.innerHTML = `<defs><clipPath id="kclip"><circle r="50"/></clipPath><radialGradient id="kshade" cx="36%" cy="30%" r="78%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs><circle r="50" fill="#f6f6f4"/><g clip-path="url(#kclip)">${ballSVG()}</g><circle r="50" fill="url(#kshade)"/><circle r="49" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="2"/>`; } }
$('#kick').addEventListener('click', shoot);

/* ======================================================================
   HERO FIELD: floodlight dust and a pitch grid running to the horizon
   ====================================================================== */
{
  const cv = $('#fx'), cx = cv.getContext('2d');
  let W = 0, H = 0, P = [], raf = 0, visible = true, mx = 0, my = 0;
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); const n = isMobile() ? 45 : 110; P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random() * .8 + .2, v: Math.random() * .3 + .1 })); };
  const draw = time => {
    cx.clearRect(0, 0, W, H);
    const hy = H * .62, vx = W * .5 + mx * 40;
    cx.lineWidth = 1;
    for (let i = -14; i <= 14; i++) { const g = cx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, 'rgba(240,20,30,0)'); g.addColorStop(1, 'rgba(240,20,30,.22)'); cx.strokeStyle = g; cx.beginPath(); cx.moveTo(vx + i * 6, hy); cx.lineTo(W * .5 + i * W * .09, H); cx.stroke(); }
    const off = (time / 60) % 40;
    for (let k = 0; k < 9; k++) { const z = (k * 40 + off) / 360, y = hy + (H - hy) * z * z; cx.strokeStyle = `rgba(240,20,30,${(.22 * z).toFixed(3)})`; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    for (const p of P) {
      p.y -= p.v * p.z; p.x += Math.sin((time / 1200) + p.z * 10) * .15; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
      const x = p.x + mx * 30 * p.z, y = p.y + my * 20 * p.z;
      cx.fillStyle = `rgba(255,242,225,${(.15 + p.z * .45).toFixed(2)})`; cx.beginPath(); cx.arc(x, y, p.z * 1.6, 0, 6.283); cx.fill();
    }
    raf = visible && cur === 'home' ? requestAnimationFrame(draw) : 0;
  };
  const start = () => { if (!raf && visible && cur === 'home' && !reduce) raf = requestAnimationFrame(draw); };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe($('#hero'));
  addEventListener('hashchange', () => setTimeout(() => { size(); start(); }, 500));
  if (reduce) { draw(0); } else start();
}

/* cursor spotlight on glass surfaces */
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.gl,.tile'); if (!el) return;
  const r = el.getBoundingClientRect(); el.style.setProperty('--x', (e.clientX - r.left) + 'px'); el.style.setProperty('--y', (e.clientY - r.top) + 'px');
}, { passive: true });

/* ======================================================================
   EVENTS (UI)
   ====================================================================== */
function closeDrawer() { $('#drawer').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
$('#burger').addEventListener('click', () => { $('#drawer').classList.add('open'); $('#burger').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; setTimeout(() => $('#dclose').focus(), 200); });
$('#dclose').addEventListener('click', closeDrawer);
const lg = $('#lang');
lg.querySelector('button').addEventListener('click', e => { e.stopPropagation(); const o = !lg.classList.contains('open'); lg.classList.toggle('open', o); lg.querySelector('button').setAttribute('aria-expanded', o); });
addEventListener('click', e => { if (!e.target.closest('#lang')) { lg.classList.remove('open'); lg.querySelector('button').setAttribute('aria-expanded', 'false'); } });

document.addEventListener('click', e => {
  const l = e.target.closest('[data-lang]'); if (l) { setLang(l.dataset.lang); lg.classList.remove('open'); return; }
  const sc = e.target.closest('[data-scroll]'); if (sc) { e.preventDefault(); const el = document.getElementById(sc.dataset.scroll); if (el) scrollTo({ top: el.offsetTop + innerHeight * .2, behavior: reduce ? 'auto' : 'smooth' }); return; }
  const c = e.target.closest('[data-cat]');
  if (c) {
    if (c.tagName === 'A') { S.cat = c.dataset.cat || null; S.q = ''; if (cur === 'menu') { e.preventDefault(); setCat(S.cat); } else renderMenu(); return; }
    if (cur !== 'menu') { S.cat = c.dataset.cat || null; location.hash = 'menu'; renderMenu(); return; }
    setCat(c.dataset.cat); return;
  }
  if (e.target.closest('[data-clear]')) { setCat(null); return; }
  const sp = e.target.closest('[data-sport]'); if (sp) { S.sport = sp.dataset.sport; renderEvents(); return; }
  const sb = e.target.closest('#sp4 [data-sp],#evf [data-sp]'); if (sb) { S.sport = (S.sport === sb.dataset.sp && sb.closest('#sp4')) ? 'all' : sb.dataset.sp; renderEvents(); if (sb.closest('#sp4')) $('#ev-h').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
  const dp = e.target.closest('[data-dp]'); if (dp) { const sec = dp.closest('.dp'); S.dp = dp.dataset.dp; renderDp(); onScroll(); const btn = sec && sec.querySelector(`[data-dp="${S.dp}"]`); if (btn) btn.focus(); return; }
  const gf = e.target.closest('[data-gf]'); if (gf) { S.gf = gf.dataset.gf; renderGallery(); return; }
  const gi = e.target.closest('[data-gi]'); if (gi) { openLb(Number(gi.dataset.gi)); return; }
  const ev = e.target.closest('[data-ev]'); if (ev) { S.rf.v.event = ev.dataset.ev; S.rf.step = 'edit'; resForm(); return; }
  const pmb = e.target.closest('[data-pm]'); if (pmb) { S.rf.pm = pmb.dataset.pm; resForm(); const nb = $(`[data-pm="${S.rf.pm}"]`); if (nb) nb.focus(); return; }
  if (e.target.closest('[data-redit]')) { S.rf.step = 'edit'; S.rf.msg = ''; resForm(); return; }
  if (e.target.closest('[data-rnew]')) { S.rf.step = 'edit'; S.rf.msg = ''; resForm(); return; }
});
let qT; $('#q').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value.trim().slice(0, 60); renderMenu(); }, 140); });
$('#vegT').addEventListener('click', () => { S.veg = !S.veg; renderMenu(); });
$('#rform').addEventListener('submit', e => {
  e.preventDefault();
  if (S.rf.step === 'edit') { readForm(); if (validate()) { S.rf.step = 'review'; S.rf.msg = ''; } resForm(); const bad = $('#rform [aria-invalid=true]'); if (bad) bad.focus(); else $('#rform').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); return; }
  if (S.rf.step === 'review' && !S.rf.sending) sendRes();
});
$('#gprev').addEventListener('click', () => $('#gstrip').scrollBy({ left: -innerWidth * .6, behavior: reduce ? 'auto' : 'smooth' }));
$('#gnext').addEventListener('click', () => $('#gstrip').scrollBy({ left: innerWidth * .6, behavior: reduce ? 'auto' : 'smooth' }));
$('#gstrip').addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('#gnext').click(); if (e.key === 'ArrowLeft') $('#gprev').click(); });
$('#lbx').addEventListener('click', closeLb);
$('#lbp').addEventListener('click', () => openLb(gIdx - 1));
$('#lbn').addEventListener('click', () => openLb(gIdx + 1));
let tx0 = null; $('#lb').addEventListener('touchstart', e => tx0 = e.touches[0].clientX, { passive: true });
$('#lb').addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 50) openLb(gIdx + (dx < 0 ? 1 : -1)); tx0 = null; });
addEventListener('keydown', e => {
  if ($('#lb').classList.contains('open')) { if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowRight') openLb(gIdx + 1); if (e.key === 'ArrowLeft') openLb(gIdx - 1); return; }
  if (e.key === 'Escape') { closeDrawer(); lg.classList.remove('open'); }
});
$('#yr').textContent = new Date().getFullYear();

/* ======================================================================
   ADMIN (content management) — only for the artifact's editors
   ====================================================================== */
const A = { el: () => $('#admin') };
async function save(path, data, okMsg) {
  if (!S.db || S.adm.busy) return false;
  S.adm.busy = true;
  try { await S.db.doc(path).set(JSON.parse(JSON.stringify(data))); toast(okMsg || 'Guardado'); return true; }
  catch (e) { toast(e && e.code === 'quota_exceeded' ? 'Base de datos llena: borra contenido antiguo.' : 'No se pudo guardar. Inténtalo de nuevo.'); return false; }
  finally { S.adm.busy = false; }
}
function renderAdmin() {
  const el = A.el();
  if (!S.db || !S.canEdit) {
    el.innerHTML = `<h1>Administración</h1><p class="note" style="margin-top:20px">${S.user === null && S.db === null ? 'Cargando… Si no cambia, abre esta página desde tu cuenta de Claude (propietario o editor).' : 'Esta zona es solo para el equipo de Goodbar. Necesitas permiso de edición en esta página.'}</p><a class="btn" href="#home">Volver a la web</a>`;
    return;
  }
  const tabs = [['events', 'Emisiones'], ['res', 'Reservas'], ['menu', 'Carta y precios'], ['hours', 'Horario'], ['promos', 'Promociones'], ['contact', 'Contacto y pagos']];
  const pend = S.allRes.filter(r => r.status === 'pending').length;
  el.innerHTML = `<h1>Panel Goodbar</h1><p style="margin:6px 0 0;color:var(--muted)">Los cambios se publican al momento en la web.</p>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${S.adm.tab === k}">${l}${k === 'res' && pend ? ` (${pend})` : ''}</button>`).join('')}</div><div id="admBody"></div>`;
  ({ events: admEvents, res: admRes, menu: admMenu, hours: admHours, promos: admPromos, contact: admContact })[S.adm.tab]();
}
function admEvents() {
  const e = S.adm.editEv || { sport: 'football', status: 'scheduled', date: todayISO() };
  const evs = S.events.slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  $('#admBody').innerHTML = `<p class="note">Publica solo lo que vais a poner en pantalla. La web nunca muestra marcadores; el estado «En pantalla ahora» lo activas tú.</p>
  <form class="box" id="evForm"><h3 style="margin:0 0 12px;font:400 26px var(--disp)">${e.id ? 'Editar emisión' : 'Nueva emisión'}</h3><div class="row">
    <label>Deporte<select name="sport">${SPORTS.map(s => `<option value="${s.id}" ${e.sport === s.id ? 'selected' : ''}>${esc(I.es[s.key])}</option>`).join('')}</select></label>
    <label>Competición<input name="comp" maxlength="80" value="${esc(e.comp || '')}" placeholder="Ej.: LaLiga"></label>
    <label style="grid-column:span 2">Partido o título<input name="title" maxlength="120" value="${esc(e.title || '')}" placeholder="Ej.: Equipo A – Equipo B" required></label>
    <label>Fecha<input type="date" name="date" value="${esc(e.date || '')}" required></label>
    <label>Hora<input type="time" name="time" value="${esc(e.time || '')}"></label>
    <label>Estado<select name="status">${[['scheduled', 'Programado'], ['live', 'En pantalla ahora'], ['finished', 'Finalizado'], ['cancelled', 'Cancelado']].map(([v, l]) => `<option value="${v}" ${e.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="chk"><input type="checkbox" name="featured" ${e.featured ? 'checked' : ''}> Destacado</label>
    <label style="grid-column:1/-1">Nota (opcional)<input name="note" maxlength="160" value="${esc(e.note || '')}" placeholder="Ej.: también en la terraza"></label></div>
    <div class="btns" style="margin-top:16px"><button class="btn sm" type="submit">${e.id ? 'Guardar cambios' : 'Publicar emisión'}</button>${e.id ? '<button class="btn sm ghost" type="button" data-evcancel>Cancelar</button>' : ''}</div></form>
  <div class="box"><table><thead><tr><th>Fecha</th><th>Emisión</th><th>Estado</th><th></th></tr></thead><tbody>${evs.length ? evs.map(x => `<tr><td>${esc(x.date)} ${esc(x.time || '')}</td><td><b>${esc(x.title || '')}</b><br><small>${esc((I.es[(SPORTS.find(s => s.id === x.sport) || SPORTS[3]).key]) + (x.comp ? ' · ' + x.comp : ''))}${x.featured ? ' · ★' : ''}</small></td><td><span class="st">${esc(x.status || 'scheduled')}</span></td><td><div class="mini"><button type="button" data-eved="${esc(x.id)}">Editar</button><button type="button" class="r" data-evdel="${esc(x.id)}">Borrar</button></div></td></tr>`).join('') : '<tr><td colspan="4">Aún no hay emisiones.</td></tr>'}</tbody></table></div>`;
  $('#evForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(ev.target).entries());
    if (!fd.title || !fd.date) { toast('Falta el título o la fecha'); return; }
    const data = { sport: fd.sport, comp: (fd.comp || '').trim(), title: fd.title.trim(), date: fd.date, time: fd.time || '', status: fd.status, featured: !!fd.featured, note: (fd.note || '').trim(), updated: new Date().toISOString() };
    const id = e.id || ('e' + Date.now().toString(36));
    if (await save('events/' + id, data, 'Emisión publicada')) { S.adm.editEv = null; admEvents(); }
  });
}
function admRes() {
  const rs = S.allRes.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const up = rs.filter(r => r.date >= todayISO()), past = rs.filter(r => r.date < todayISO()).reverse().slice(0, 20);
  const row = r => `<tr><td>${esc(r.date)}<br>${esc(r.time)}</td><td><b>${esc(r.name)}</b> · ${esc(r.guests)} pers.<br><a href="tel:${esc(String(r.phone).replace(/[^\d+]/g, ''))}">${esc(r.phone)}</a>${r.email ? ' · ' + esc(r.email) : ''}${r.notes ? `<br><small>${esc(r.notes)}</small>` : ''}${r.event ? `<br><small>Evento: ${esc((S.events.find(e => e.id === r.event) || {}).title || r.event)}</small>` : ''}</td><td>${r.code ? `<b style="font:700 14px var(--body)">${esc(r.code)}</b><br><small>${esc(fmt(r.deposit || 5, 'cafe'))} · ${r.used ? 'Usado' : r.paid ? 'Pagado' : 'Sin pagar'}</small><br>` : ''}<span class="st ${esc(r.status)}">${esc({ pending: 'Pendiente', confirmed: 'Confirmada', declined: 'Rechazada' }[r.status] || r.status)}</span></td><td><div class="mini"><button type="button" data-rs="confirmed" data-rid="${esc(r.id)}" data-rdoc="${esc(r._doc)}">Confirmar</button><button type="button" class="r" data-rs="declined" data-rid="${esc(r.id)}" data-rdoc="${esc(r._doc)}">Rechazar</button>${r.code ? `<button type="button" data-rflag="paid" data-rid="${esc(r.id)}" data-rdoc="${esc(r._doc)}">${r.paid ? 'Quitar pagado' : 'Marcar pagado'}</button><button type="button" data-rflag="used" data-rid="${esc(r.id)}" data-rdoc="${esc(r._doc)}">${r.used ? 'Quitar usado' : 'Descontado en barra'}</button>` : ''}</div></td></tr>`;
  $('#admBody').innerHTML = `<p class="note">Una solicitud no es una reserva hasta que la confirmas. Llama o escribe al cliente y marca el estado: el cliente lo verá en su página de contacto.</p>
  <div class="box"><h3 style="margin:0 0 10px;font:400 26px var(--disp)">Próximas</h3><table><thead><tr><th>Cuándo</th><th>Cliente</th><th>Estado</th><th></th></tr></thead><tbody>${up.length ? up.map(row).join('') : '<tr><td colspan="4">No hay solicitudes próximas.</td></tr>'}</tbody></table></div>
  ${past.length ? `<details class="box"><summary style="cursor:pointer;font:600 17px var(--cond)">Anteriores (${past.length})</summary><table><tbody>${past.map(row).join('')}</tbody></table></details>` : ''}`;
}
function admMenu() {
  const c = S.adm.mcat, its = items().filter(i => i.cat === c);
  $('#admBody').innerHTML = `<p class="note">Los nombres y precios vienen de vuestra carta. Deja el precio vacío para mostrar «Precio en barra». Las fotos que subas aparecen en la tarjeta del plato.</p>
  <div class="box row"><label>Categoría<select id="mc">${D.categories.map(k => `<option value="${k.id}" ${k.id === c ? 'selected' : ''}>${esc(I.es['cat_' + k.id])}</option>`).join('')}</select></label>${c === 'desayunos' ? `<label>Precio Desayuno Clásico (€)<input id="comboP" type="number" step="0.05" min="0" value="${esc(S.menu.comboPrice ?? D.breakfastCombo.price)}"></label><button class="btn sm" type="button" data-savecombo>Guardar precio</button>` : ''}</div>
  <div class="box" style="overflow-x:auto"><table><thead><tr><th>Foto</th><th>Plato</th><th>Precio €</th><th>Descripción (ES)</th><th>Veg.</th><th>Oculto</th><th></th></tr></thead><tbody>${its.map(it => { const im = blob(it.img); return `<tr data-mid="${esc(it.id)}"><td>${im ? `<img class="thumb" src="${im}" alt="">` : ''}<div class="mini" style="margin-top:4px">${S.assets ? `<label class="mini" style="display:inline"><span style="display:inline-flex;align-items:center;min-height:38px;padding:0 10px;border:1.5px solid #1b1a18;cursor:pointer;font:600 14px var(--cond)">Subir</span><input type="file" accept="image/*" data-up="${esc(it.id)}" class="sr"></label>` : ''}${im ? `<button type="button" class="r" data-unimg="${esc(it.id)}">Quitar</button>` : ''}</div></td><td><b>${esc(it.name)}</b>${it.custom ? '<br><small>Añadido</small>' : ''}</td><td><input type="number" step="0.05" min="0" style="width:100px" value="${it.price == null ? '' : esc(it.price)}" data-f="price"></td><td><textarea data-f="desc" rows="2" style="min-width:220px">${esc(it.dOv && it.dOv.es != null ? it.dOv.es : (it.d && it.d.es) || '')}</textarea></td><td><input type="checkbox" data-f="veg" ${it.veg ? 'checked' : ''}></td><td><input type="checkbox" data-f="hidden" ${it.hidden ? 'checked' : ''}></td><td><div class="mini"><button type="button" data-msave="${esc(it.id)}">Guardar</button>${it.custom ? `<button type="button" class="r" data-mdel="${esc(it.id)}">Borrar</button>` : ''}</div></td></tr>`; }).join('')}</tbody></table></div>
  <form class="box" id="addDish"><h3 style="margin:0 0 12px;font:400 26px var(--disp)">Añadir plato a ${esc(I.es['cat_' + c])}</h3><div class="row"><label>Nombre<input name="name" maxlength="80" required></label><label>Precio €<input name="price" type="number" step="0.05" min="0"></label><label style="grid-column:span 2">Descripción (ES)<input name="desc" maxlength="200"></label><label class="chk"><input type="checkbox" name="veg"> Vegetariano</label></div><div class="btns" style="margin-top:14px"><button class="btn sm" type="submit">Añadir</button></div></form>`;
  $('#mc').addEventListener('change', e => { S.adm.mcat = e.target.value; admMenu(); });
  $('#addDish').addEventListener('submit', async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target).entries());
    if (!fd.name.trim()) return;
    const custom = (Array.isArray(S.menu.custom) ? S.menu.custom : []).concat({ id: 'u' + Date.now().toString(36), cat: c, name: fd.name.trim(), price: fd.price === '' ? null : Number(fd.price), desc: (fd.desc || '').trim(), veg: !!fd.veg });
    if (await save('site/menu', { ...S.menu, custom }, 'Plato añadido')) e.target.reset();
  });
}
async function saveDish(id, patch) {
  const m = { items: { ...(S.menu.items || {}) }, custom: (Array.isArray(S.menu.custom) ? S.menu.custom : []).slice(), comboPrice: S.menu.comboPrice ?? null };
  const ci = m.custom.findIndex(x => x.id === id);
  if (ci >= 0) { const c = { ...m.custom[ci] }; if ('price' in patch) c.price = patch.price; if ('desc' in patch) c.desc = patch.desc; if ('veg' in patch) c.veg = patch.veg; if ('hidden' in patch) c.hidden = patch.hidden; if ('img' in patch) c.img = patch.img; m.custom[ci] = c; }
  else { const o = { ...(m.items[id] || {}) }; if ('price' in patch) o.price = patch.price; if ('desc' in patch) o.desc = { ...(o.desc || {}), es: patch.desc }; if ('veg' in patch) o.veg = patch.veg; if ('hidden' in patch) o.hidden = patch.hidden; if ('img' in patch) o.img = patch.img; m.items[id] = o; }
  return save('site/menu', m, 'Carta actualizada');
}
function admHours() {
  const h = Array.isArray(S.cfg.hours) ? S.cfg.hours : [];
  $('#admBody').innerHTML = `<p class="note">Mientras no guardes un horario, la web dice «Horario pendiente de publicar» e invita a llamar. El segundo turno es opcional (por ejemplo, si cerráis a mediodía).</p>
  <form class="box" id="hForm"><table><thead><tr><th>Día</th><th>Cerrado</th><th>Abre</th><th>Cierra</th><th>Abre (2º)</th><th>Cierra (2º)</th></tr></thead><tbody>${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = h[i] || {}; return `<tr><td>${I.es['d' + (i + 1)]}</td><td><input type="checkbox" name="c${i}" ${d.closed ? 'checked' : ''}></td><td><input type="time" name="a${i}" value="${esc(d.a || '')}"></td><td><input type="time" name="b${i}" value="${esc(d.b || '')}"></td><td><input type="time" name="a2${i}" value="${esc(d.a2 || '')}"></td><td><input type="time" name="b2${i}" value="${esc(d.b2 || '')}"></td></tr>`; }).join('')}</tbody></table><div class="btns"><button class="btn sm" type="submit">Guardar horario</button><button class="btn sm ghost" type="button" data-hclear>Vaciar horario</button></div></form>`;
  $('#hForm').addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target); const hours = [0, 1, 2, 3, 4, 5, 6].map(i => ({ closed: !!fd.get('c' + i), a: fd.get('a' + i) || '', b: fd.get('b' + i) || '', a2: fd.get('a2' + i) || '', b2: fd.get('b2' + i) || '' })); save('site/config', { ...S.cfg, hours }, 'Horario publicado'); });
}
function admPromos() {
  const ps = Array.isArray(S.cfg.promos) ? S.cfg.promos : [];
  const L = ['es', 'en', 'eu', 'fr'];
  $('#admBody').innerHTML = `<p class="note">Las promociones activas aparecen en la portada. Si dejas un idioma vacío se muestra el texto en español.</p>${ps.map((p, n) => `<form class="box" data-pf="${n}"><div class="row">${L.map(l => `<label>Título ${l.toUpperCase()}<input name="t_${l}" maxlength="80" value="${esc((p.title || {})[l] || '')}"></label>`).join('')}${L.map(l => `<label>Texto ${l.toUpperCase()}<input name="x_${l}" maxlength="160" value="${esc((p.text || {})[l] || '')}"></label>`).join('')}<label>Precio €<input name="price" type="number" step="0.05" min="0" value="${p.price == null ? '' : esc(p.price)}"></label><label class="chk"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> Activa</label></div><div class="btns"><button class="btn sm" type="submit">Guardar</button><button class="btn sm ghost" type="button" data-pdel="${n}">Borrar</button></div></form>`).join('')}<div class="btns"><button class="btn sm" type="button" data-padd>Nueva promoción</button></div>`;
  $$('[data-pf]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f).entries()); const n = Number(f.dataset.pf);
    const p = { id: ps[n].id || 'p' + n, title: {}, text: {}, price: fd.price === '' ? null : Number(fd.price), active: !!fd.active };
    L.forEach(l => { p.title[l] = (fd['t_' + l] || '').trim(); p.text[l] = (fd['x_' + l] || '').trim(); });
    const promos = ps.slice(); promos[n] = p; save('site/config', { ...S.cfg, promos }, 'Promoción guardada');
  }));
}
function admContact() {
  $('#admBody').innerHTML = `<p class="note">El botón de WhatsApp solo aparece cuando guardáis aquí un número verificado (con prefijo de país, por ejemplo 34…).</p>
  <form class="box" id="cForm"><div class="row"><label>Teléfono público<input name="phone" maxlength="20" value="${esc(S.cfg.phone || D.venue.phone)}"></label><label>WhatsApp (opcional)<input name="whatsapp" maxlength="20" value="${esc(S.cfg.whatsapp || '')}" placeholder="34600000000"></label><label>Depósito de reserva (€)<input name="deposit" type="number" min="1" max="99" step="0.5" value="${esc(depAmt())}"></label><label style="grid-column:1/-1">Enlace de pago de Stripe (Payment Link)<input name="payLink" maxlength="200" value="${esc(S.cfg.payLink || '')}" placeholder="https://buy.stripe.com/..."></label></div><p class="note" style="margin:12px 0 0">Mientras no haya enlace de Stripe, la web muestra Apple Pay, Google Pay y tarjeta como «Disponible muy pronto» y no cobra nada.</p><div class="btns"><button class="btn sm" type="submit">Guardar</button></div></form>`;
  $('#cForm').addEventListener('submit', e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target).entries()); if (fd.phone && !/^[+\d\s]{6,20}$/.test(fd.phone)) { toast('Teléfono no válido'); return; } if (fd.payLink && !/^https:\/\/(buy|checkout)\.stripe\.com\//.test(fd.payLink.trim())) { toast('El enlace debe empezar por https://buy.stripe.com/'); return; } save('site/config', { ...S.cfg, phone: fd.phone.trim(), whatsapp: fd.whatsapp.replace(/\D/g, ''), deposit: Number(fd.deposit) || 5, payLink: (fd.payLink || '').trim() }, 'Contacto guardado'); });
}
document.addEventListener('click', async e => {
  if (cur !== 'admin' || !S.canEdit) return;
  const tb = e.target.closest('[data-tab]'); if (tb) { S.adm.tab = tb.dataset.tab; renderAdmin(); return; }
  const ed = e.target.closest('[data-eved]'); if (ed) { S.adm.editEv = S.events.find(x => x.id === ed.dataset.eved) || null; admEvents(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (e.target.closest('[data-evcancel]')) { S.adm.editEv = null; admEvents(); return; }
  const dl = e.target.closest('[data-evdel]'); if (dl) { if (dl.dataset.sure !== '1') { dl.dataset.sure = '1'; dl.textContent = '¿Seguro?'; return; } try { await S.db.doc('events/' + dl.dataset.evdel).delete(); toast('Emisión borrada'); } catch (x) { toast('No se pudo borrar'); } return; }
  const rf = e.target.closest('[data-rflag]'); if (rf) {
    try { const ref = S.db.doc('reservations/' + rf.dataset.rdoc); const sn = await ref.get(); if (!sn.exists) return; const k = rf.dataset.rflag; const its = (sn.data().items || []).map(x => x.id === rf.dataset.rid ? { ...x, [k]: !x[k] } : x); await ref.set({ items: its }); toast('Actualizado'); } catch (x) { toast('No se pudo actualizar'); }
    return;
  }
  const rs = e.target.closest('[data-rs]'); if (rs) {
    try { const ref = S.db.doc('reservations/' + rs.dataset.rdoc); const sn = await ref.get(); if (!sn.exists) return; const its = (sn.data().items || []).map(x => x.id === rs.dataset.rid ? { ...x, status: rs.dataset.rs, handled: new Date().toISOString() } : x); await ref.set({ items: its }); toast('Estado actualizado'); } catch (x) { toast('No se pudo actualizar'); }
    return;
  }
  const ms = e.target.closest('[data-msave]'); if (ms) { const tr = ms.closest('tr'); const pv = $('[data-f=price]', tr).value; saveDish(ms.dataset.msave, { price: pv === '' ? null : Number(pv), desc: $('[data-f=desc]', tr).value.trim(), veg: $('[data-f=veg]', tr).checked, hidden: $('[data-f=hidden]', tr).checked }); return; }
  const md = e.target.closest('[data-mdel]'); if (md) { if (md.dataset.sure !== '1') { md.dataset.sure = '1'; md.textContent = '¿Seguro?'; return; } save('site/menu', { ...S.menu, custom: (S.menu.custom || []).filter(x => x.id !== md.dataset.mdel) }, 'Plato borrado'); return; }
  const ui = e.target.closest('[data-unimg]'); if (ui) { saveDish(ui.dataset.unimg, { img: null }); return; }
  if (e.target.closest('[data-savecombo]')) { const v = $('#comboP').value; save('site/menu', { ...S.menu, comboPrice: v === '' ? null : Number(v) }, 'Precio guardado'); return; }
  if (e.target.closest('[data-hclear]')) { save('site/config', { ...S.cfg, hours: [] }, 'Horario vaciado'); return; }
  if (e.target.closest('[data-padd]')) { const promos = (Array.isArray(S.cfg.promos) ? S.cfg.promos : []).concat({ id: 'p' + Date.now().toString(36), title: { es: 'Nueva promoción' }, text: {}, price: null, active: false }); save('site/config', { ...S.cfg, promos }, 'Promoción creada'); return; }
  const pd = e.target.closest('[data-pdel]'); if (pd) { if (pd.dataset.sure !== '1') { pd.dataset.sure = '1'; pd.textContent = '¿Seguro?'; return; } const promos = (S.cfg.promos || []).filter((_, i) => i !== Number(pd.dataset.pdel)); save('site/config', { ...S.cfg, promos }, 'Promoción borrada'); return; }
});
document.addEventListener('change', async e => {
  const up = e.target.closest('[data-up]'); if (!up || !S.assets || !up.files[0]) return;
  const f = up.files[0]; if (!/^image\//.test(f.type) || f.size > 8e6) { toast('Usa una imagen de menos de 8 MB'); return; }
  toast('Subiendo foto…');
  try { const r = await S.assets.upload(f); await saveDish(up.dataset.up, { img: r.id }); } catch (x) { toast('No se pudo subir la foto'); }
});

/* ======================================================================
   DATA: connect to the artifact database (absent => static content)
   ====================================================================== */
(async () => {
  if (!window.claude || typeof window.claude.use !== 'function') { S.evState = 'offline'; S.db = false; S.user = false; renderEvents(); if (cur === 'admin') renderAdmin(); return; }
  let db = null, user = null;
  try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) {}
  S.db = db || false; S.user = user || false;
  if (!db) { S.evState = 'offline'; renderEvents(); if (cur === 'admin') renderAdmin(); return; }
  const timer = setTimeout(() => { if (S.evState === 'loading') { S.evState = 'slow'; renderEvents(); } }, 10000);
  db.doc('site/config').onSnapshot(s => { S.cfg = s.exists ? (s.data() || {}) : {}; renderHours(); renderContact(); renderPromo(); jsonLD(); if (cur === 'admin') renderAdmin(); }, () => {});
  db.doc('site/menu').onSnapshot(s => { const d = s.exists ? (s.data() || {}) : {}; S.menu = { items: d.items && typeof d.items === 'object' ? d.items : {}, custom: Array.isArray(d.custom) ? d.custom : [], comboPrice: d.comboPrice }; renderMenu(); renderDp(); $('#homeTiles').innerHTML = tilesHTML(); jsonLD(); if (cur === 'admin' && S.adm.tab === 'menu') admMenu(); }, () => {});
  db.collection('events').onSnapshot(s => {
    if (!s.metadata.fromCache) clearTimeout(timer);
    S.events = s.docs.map(d => ({ ...(d.data() || {}), id: d.id }));
    S.evState = s.metadata.fromCache ? (S.evState === 'slow' ? 'slow' : 'loading') : 'ok';
    if (!S.events.length && s.metadata.fromCache) S.evState = 'loading';
    renderEvents(); if (S.rf.step === 'edit' && !$('#rform').contains(document.activeElement)) { readFormSafe(); resForm(); }
    if (cur === 'admin' && S.adm.tab === 'events') admEvents();
  }, () => { clearTimeout(timer); S.evState = 'offline'; renderEvents(); });
  if (user) {
    try { S.canEdit = !!(await user.canEdit()); } catch (e) {}
    try { S.uid = await user.id(); } catch (e) {}
    if (S.uid) {
      try { db.doc('reservations/' + S.uid).onSnapshot(s => { S.myRes = s.exists && Array.isArray(s.data().items) ? s.data().items : []; renderMyRes(); }, () => {}); } catch (e) {}
    }
    if (S.canEdit) {
      try { S.assets = await window.claude.use('assets'); } catch (e) {}
      db.collection('reservations').onSnapshot(s => {
        S.allRes = []; s.docs.forEach(d => { const its = (d.data() || {}).items; if (Array.isArray(its)) its.forEach(x => x && S.allRes.push({ ...x, _doc: d.id })); });
        if (cur === 'admin') { if (S.adm.tab === 'res') admRes(); else { const b = $(`[data-tab=res]`); if (b) { const p = S.allRes.filter(r => r.status === 'pending' && r.date >= todayISO()).length; b.textContent = 'Reservas' + (p ? ` (${p})` : ''); } } }
      }, () => {});
    }
  }
  if (cur === 'admin') renderAdmin();
})();
function readFormSafe() { if ($('#rform input')) readForm(); }

/* ---------------- boot ---------------- */
document.documentElement.lang = lang;
route(true);
applyI18n();
jsonLD();
}
