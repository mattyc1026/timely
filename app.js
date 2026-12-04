import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc, deleteDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyAurstnHpNm3o9yY9OY8XW_Ur5qIoUQQHc",
  authDomain: "timely-6d75f.firebaseapp.com",
  projectId: "timely-6d75f",
  storageBucket: "timely-6d75f.firebasestorage.app",
  messagingSenderId: "122601059404",
  appId: "1:122601059404:web:e8f1871617dbb00710f0e9"
};

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb);
const db = initializeFirestore(fb, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const DAY = 864e5;
const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const weekStartOf = (d, ws) => { const m = midnight(d); return addDays(m, -((m.getDay() - ws + 7) % 7)); };
const timeVal = ms => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const atTime = (key, hhmm) => { const d = fromKey(key); const [h, m] = hhmm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
const fmtTime = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtDate = (d, o) => new Date(d).toLocaleDateString([], o);
const fmtHM = min => { min = Math.max(0, Math.round(min)); return `${Math.floor(min / 60)}:${pad(min % 60)}`; };
const fmtDur = min => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h ${pad(m)}m` : `${m}m`; };
const fmtClock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const hrs = min => (min / 60).toFixed(2);
const moneyF = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = n => moneyF.format(n || 0);
const uid8 = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 24);
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6', '#30B0C7', '#FF2D55', '#A2845E', '#8E8E93'];

const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l6 6-6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.5h17M3.5 15h17M9.5 3.5v17"/></svg>',
  person: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.2"/><path d="M4 20.5c0-4.2 3.6-7 8-7s8 2.8 8 7z"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V9h3.5A1.5 1.5 0 0 1 20 10.5V21zM7 7v2h2V7zm4 0v2h2V7zM7 11v2h2v-2zm4 0v2h2v-2zm5 1v2h2v-2zM7 15v2h2v-2zm4 0v2h2v-2zm5 1v2h2v-2z"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>',
  meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/></svg>',
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4M12 2.5v2M10 2h4"/></svg>',
};

/* ---------- state ---------- */
const DEFAULTS = {
  name: '', employer: '', rate: 0, dayTarget: 8, jobs: [],
  ot: { preset: 'ca', daily: true, dailyAt: 8, double: true, doubleAt: 12, weekly: true, weeklyAt: 40, seventh: true, otMult: 1.5, dtMult: 2 },
  period: 'weekly', weekStart: 0, anchor: '', rounding: 0,
  autoMeal: { on: false, after: 5, min: 30 },
  alert: 0,
};
const PRESETS = {
  ca: { daily: true, dailyAt: 8, double: true, doubleAt: 12, weekly: true, weeklyAt: 40, seventh: true, otMult: 1.5, dtMult: 2 },
  fed: { daily: false, dailyAt: 8, double: false, doubleAt: 12, weekly: true, weeklyAt: 40, seventh: false, otMult: 1.5, dtMult: 2 },
};
const S = {
  user: null, settings: structuredClone(DEFAULTS), entries: new Map(), shifts: new Map(),
  calc: new Map(), tab: 'clock', logDays: 30, tsDate: Date.now(), schedDate: Date.now(),
  pend: { u: false, e: false, s: false }, loaded: false, scroll: {},
  selJob: localStorage.getItem('timely.job') || '',
};
let unsubs = [];
let dataVer = 0;

/* ---------- pay engine ---------- */
const rnd = ms => { const r = S.settings.rounding; return r ? Math.round(ms / (r * 6e4)) * r * 6e4 : ms; };
const breakMs = (e, now = Date.now()) => (e.breaks || []).reduce((a, b) => a + ((b.e || now) - b.s), 0) + (e.breakMin || 0) * 6e4;
const onBreak = e => !!(e && !e.end && (e.breaks || []).some(b => !b.e));
function workMin(e, now = Date.now()) {
  const st = rnd(e.start), en = e.end ? rnd(e.end) : now;
  const bm = breakMs(e, now) / 6e4;
  let m = (en - st) / 6e4 - bm;
  const am = S.settings.autoMeal;
  if (am.on && bm < 1 && m > am.after * 60) m -= am.min;
  return Math.max(0, m);
}
const jobOf = id => S.settings.jobs.find(j => j.id === id);
const rateOf = e => { const j = jobOf(e.jobId); return j && j.rate !== '' && j.rate != null && !isNaN(+j.rate) && +j.rate > 0 ? +j.rate : +S.settings.rate || 0; };

function allocWeek(list, wsDate, now) {
  const o = S.settings.ot, out = new Map();
  const byDay = {};
  for (const e of list) (byDay[dayKey(e.start)] ||= []).push(e);
  const days = Object.keys(byDay).sort();
  const worked = days.filter(k => byDay[k].some(e => workMin(e, now) > 0));
  const seventh = o.seventh && worked.length === 7 ? dayKey(addDays(wsDate, 6).getTime()) : null;
  let weekReg = 0; const cap = o.weeklyAt * 60;
  for (const k of days) {
    let cum = 0;
    for (const e of byDay[k].sort((a, b) => a.start - b.start)) {
      const m = workMin(e, now);
      let reg = 0, ot = 0, dt = 0;
      if (k === seventh) { ot = Math.min(m, Math.max(0, o.dailyAt * 60 - cum)); dt = m - ot; if (!o.double) { ot += dt; dt = 0; } }
      else {
        const regCap = o.daily ? o.dailyAt * 60 : Infinity, dtAt = o.double ? o.doubleAt * 60 : Infinity;
        let rem = m, c = cum;
        reg = Math.max(0, Math.min(rem, regCap - c)); rem -= reg; c += reg;
        ot = Math.max(0, Math.min(rem, dtAt - c)); rem -= ot;
        dt = rem;
        if (o.weekly) {
          const before = weekReg; weekReg += reg;
          const over = Math.max(0, weekReg - cap) - Math.max(0, before - cap);
          reg -= over; ot += over;
        }
      }
      cum += m;
      const rate = rateOf(e);
      out.set(e.id, { m, reg, ot, dt, rate, pay: rate / 60 * (reg + ot * o.otMult + dt * o.dtMult) });
    }
  }
  return out;
}
function compute(list, now = Date.now()) {
  const ws = S.settings.weekStart, weeks = {};
  for (const e of list) { const w = weekStartOf(new Date(e.start), ws); (weeks[w.getTime()] ||= []).push(e); }
  const out = new Map();
  for (const [w, l] of Object.entries(weeks)) for (const [id, r] of allocWeek(l, new Date(+w), now)) out.set(id, r);
  return out;
}
const allEntries = () => [...S.entries.values()];
const running = () => allEntries().filter(e => !e.end).sort((a, b) => b.start - a.start)[0] || null;
const sumRes = (ids, map) => ids.reduce((a, id) => { const r = map.get(id); if (r) { a.m += r.m; a.reg += r.reg; a.ot += r.ot; a.dt += r.dt; a.pay += r.pay; } return a; }, { m: 0, reg: 0, ot: 0, dt: 0, pay: 0 });

function periodOf(d) {
  d = new Date(d); const st = S.settings, y = d.getFullYear(), mo = d.getMonth();
  let s, e;
  if (st.period === 'monthly') { s = new Date(y, mo, 1); e = new Date(y, mo + 1, 1); }
  else if (st.period === 'semimonthly') { if (d.getDate() <= 15) { s = new Date(y, mo, 1); e = new Date(y, mo, 16); } else { s = new Date(y, mo, 16); e = new Date(y, mo + 1, 1); } }
  else if (st.period === 'biweekly') {
    const anchor = weekStartOf(st.anchor ? fromKey(st.anchor) : new Date(2025, 0, 5), st.weekStart);
    const diff = Math.round((weekStartOf(d, st.weekStart) - anchor) / DAY);
    s = addDays(anchor, Math.floor(diff / 14) * 14); e = addDays(s, 14);
  } else { s = weekStartOf(d, st.weekStart); e = addDays(s, 7); }
  const last = addDays(e, -1), sameY = s.getFullYear() === last.getFullYear();
  const label = `${fmtDate(s, { month: 'short', day: 'numeric', ...(sameY ? {} : { year: 'numeric' }) })} – ${fmtDate(last, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  return { s, e, label };
}
const periodShift = (p, dir) => periodOf(dir > 0 ? p.e : addDays(p.s, -1));
const inRange = (e, s, en) => e.start >= s.getTime() && e.start < en.getTime();

/* ---------- firestore writes ---------- */
const uDoc = () => doc(db, 'users', S.user.uid);
const eRef = id => doc(db, 'users', S.user.uid, 'entries', id);
const sRef = id => doc(db, 'users', S.user.uid, 'shifts', id);
const newId = () => doc(collection(db, 'users', S.user.uid, 'entries')).id;
const fail = err => { console.error(err); toast('Could not save', true); };
let setTimer;
function saveSettings(now) {
  clearTimeout(setTimer);
  const go = () => { dataVer++; S.calc = compute(allEntries()); setDoc(uDoc(), { settings: S.settings }, { merge: true }).catch(fail); };
  now ? go() : (setTimer = setTimeout(go, 450));
}
const putEntry = (id, data) => setDoc(eRef(id), data, { merge: true }).catch(fail);

/* ---------- UI infra ---------- */
let toastT;
function toast(msg, bad) {
  const t = $('#toast');
  t.innerHTML = (bad ? '' : I.check) + esc(msg);
  t.classList.add('show'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 1900);
}
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
function roll(el, str) {
  if (!el || el._s === str) return; el._s = str;
  const pat = str.replace(/\d/g, '0');
  if (el._pat !== pat) {
    el._pat = pat;
    el.innerHTML = [...str].map(ch => /\d/.test(ch) ? `<span class="dg"><span class="col">${'0123456789'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>` : `<span class="sep">${ch}</span>`).join('');
  }
  const cols = el.querySelectorAll('.col'); let k = 0;
  const quiet = !el._init && !S.fresh; el._init = true;
  if (quiet) el.classList.add('noanim');
  for (const ch of str) if (/\d/.test(ch)) cols[k++].style.transform = `translateY(${-ch * 10}%)`;
  if (quiet) { el.getBoundingClientRect(); el.classList.remove('noanim'); }
}
const lastV = {};
function countTo(el, val, fmt, ms = 700) {
  if (!el) return;
  const key = el.id || el.parentNode.id;
  const from = el._v != null ? el._v : S.fresh ? 0 : (lastV[key] ?? 0); el._v = val; lastV[key] = val; cancelAnimationFrame(el._raf);
  if (REDUCE || Math.abs(val - from) < 1e-6) { el.textContent = fmt(val); return; }
  const t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (val - from) * e); if (p < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn-big,.btn,.chip'); if (!b || REDUCE) return;
  const r = b.getBoundingClientRect(), z = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
  sp.className = 'ripple'; sp.style.cssText = `width:${z}px;height:${z}px;left:${e.clientX - r.left - z / 2}px;top:${e.clientY - r.top - z / 2}px`;
  b.append(sp); setTimeout(() => sp.remove(), 750);
}, { passive: true });
function stagger(v) {
  [...v.children].slice(0, 18).forEach((k, i) => k.style.setProperty('--i', i));
  v.classList.remove('stagger'); void v.offsetWidth; v.classList.add('stagger');
  clearTimeout(v._st); v._st = setTimeout(() => v.classList.remove('stagger'), 1300);
}
function moveInd(instant) {
  const b = $('.tab.on'), ind = $('.tab-ind'); if (!b || !ind) return;
  if (instant) ind.style.transition = 'none';
  ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`;
  if (instant) { ind.getBoundingClientRect(); ind.style.transition = ''; }
}
addEventListener('resize', () => { moveInd(true); layoutSegs(); });
const haptic = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };

function seg(name, opts, val) {
  return `<div class="seg" data-seg="${name}"><div class="thumb"></div>${opts.map(([v, l]) => `<button data-v="${v}" class="${v == val ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function layoutSegs(root = document) {
  $$('.seg', root).forEach(s => {
    const on = $('button.on', s) || $('button', s), th = $('.thumb', s);
    th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft - 2}px)`; th.style.left = '2px';
  });
}
function bindSeg(root, name, fn) {
  const s = $(`[data-seg="${name}"]`, root); if (!s) return;
  $$('button', s).forEach(b => b.onclick = () => { $$('button', s).forEach(x => x.classList.toggle('on', x === b)); layoutSegs(s.parentNode); haptic(); fn(b.dataset.v); });
}
const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></label>`;

/* sheets */
function openSheet({ title, body, done = 'Save', onDone, cancel = 'Cancel', mount }) {
  const root = $('#sheetRoot'), main = $('#main');
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div class="sheet-grab"></div><div class="sheet-h"><button class="cancel">${cancel}</button><b>${esc(title)}</b><button class="done">${done || ''}</button></div><div class="sheet-b">${body}</div>`;
  root.append(bd, sh);
  document.body.style.overflow = 'hidden';
  main.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('show'); sh.classList.add('show'); document.body.classList.add('sheet-open'); layoutSegs(sh); }));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    bd.classList.remove('show'); sh.classList.remove('show'); sh.classList.remove('drag');
    sh.style.transform = ''; bd.style.opacity = ''; main.style.transform = ''; main.style.transition = '';
    if ($$('.sheet', root).length <= 1) document.body.classList.remove('sheet-open');
    setTimeout(() => { bd.remove(); sh.remove(); if (!$('.sheet', root)) document.body.style.overflow = ''; }, 520);
  };
  bd.onclick = close; $('.cancel', sh).onclick = close;
  if (done) $('.done', sh).onclick = () => { if (onDone && onDone(sh) === false) return; close(); };
  else $('.done', sh).style.visibility = 'hidden';
  // drag to dismiss with velocity, rubber band, and live parallax on the page behind
  let y0 = null, dy = 0, lastY = 0, lastT = 0, vel = 0;
  const hd = [$('.sheet-h', sh), $('.sheet-grab', sh)];
  const move = ev => {
    if (y0 == null) return;
    const d = ev.clientY - y0; dy = d > 0 ? d : d * 0.2;
    const t = performance.now(); vel = (ev.clientY - lastY) / Math.max(1, t - lastT); lastY = ev.clientY; lastT = t;
    const p = Math.max(0, Math.min(1, dy / sh.offsetHeight));
    sh.style.transform = `translateY(${dy}px)`; bd.style.opacity = 1 - p;
    main.style.transform = `scale(${0.94 + 0.06 * p})`;
  };
  hd.forEach(h => {
    h.addEventListener('pointerdown', ev => { if (ev.target.closest('button')) return; y0 = lastY = ev.clientY; lastT = performance.now(); dy = 0; vel = 0; sh.classList.add('drag'); main.style.transition = 'none'; h.setPointerCapture(ev.pointerId); });
    h.addEventListener('pointermove', move);
    const up = () => {
      if (y0 == null) return; y0 = null; sh.classList.remove('drag'); main.style.transition = '';
      if (dy > 130 || vel > 0.55) close(); else { sh.style.transform = ''; bd.style.opacity = ''; main.style.transform = ''; }
    };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
  mount && mount(sh, close);
  return { sh, close };
}
function confirmBtn(btn, label, fn) {
  btn.onclick = () => {
    if (btn.dataset.arm) { fn(); return; }
    btn.dataset.arm = 1; const old = btn.innerHTML; btn.innerHTML = label; haptic();
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.arm; btn.innerHTML = old; } }, 3000);
  };
}

/* ---------- tabs / nav ---------- */
const TITLES = { clock: 'Today', log: 'Log', sheet: 'Timesheet', sched: 'Schedule', settings: 'Settings' };
const ORDER = ['clock', 'log', 'sheet', 'sched', 'settings'];
function setTab(t) {
  if (t === S.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const dir = ORDER.indexOf(t) - ORDER.indexOf(S.tab);
  S.scroll[S.tab] = scrollY; S.tab = t; haptic();
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); moveInd();
  $$('.view').forEach(v => v.hidden = v.id !== 'v-' + t);
  const v = $('#v-' + t);
  v.classList.remove('from-right', 'from-left'); void v.offsetWidth; v.classList.add(dir > 0 ? 'from-right' : 'from-left');
  S.fresh = true; render(t); stagger(v); S.fresh = false; window.scrollTo(0, S.scroll[t] || 0); onScroll();
}
function navActions(t) {
  const r = $('#navRight'); $('#navTitle').textContent = TITLES[t];
  if (t === 'log') { r.innerHTML = `<button class="icon-btn" id="navAdd" aria-label="Add entry">${I.plus}</button>`; $('#navAdd').onclick = () => entrySheet(null); }
  else if (t === 'sched') { r.innerHTML = `<button class="icon-btn" id="navAdd" aria-label="Add shift">${I.plus}</button>`; $('#navAdd').onclick = () => shiftSheet(null); }
  else if (t === 'sheet') { r.innerHTML = `<button class="icon-btn" id="navExp" aria-label="Export">${I.share}</button>`; $('#navExp').onclick = exportSheet; }
  else r.innerHTML = '';
}
let navSolid = null, scrollQ = false;
const onScroll = () => {
  const y = scrollY, v = y > 40;
  if (v !== navSolid) { navSolid = v; $('#navbar').classList.toggle('solid', v); }
  const lt = $('#v-' + S.tab + ' .large-title'); if (!lt) return;
  if (y <= 0) { lt.style.transform = `scale(${1 + Math.min(-y, 120) / 600})`; lt.style.opacity = 1; }
  else { const p = Math.min(y / 70, 1); lt.style.transform = `translateY(${y * 0.3}px) scale(${1 - p * 0.06})`; lt.style.opacity = 1 - p; }
};
addEventListener('scroll', () => { if (scrollQ) return; scrollQ = true; requestAnimationFrame(() => { scrollQ = false; onScroll(); }); }, { passive: true });
$$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.tab));

function render(t = S.tab) {
  if (!S.user) return;
  navActions(t);
  const v = $('#v-' + t);
  if (v.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea')) { if (t === 'clock') tick(true); return; }
  ({ clock: renderClock, log: renderLog, sheet: renderSheet, sched: renderSched, settings: renderSettings })[t](v);
  layoutSegs(v);
}
function syncUI() {
  const el = $('#sync'), off = !navigator.onLine, pend = S.pend.u || S.pend.e || S.pend.s;
  el.className = 'sync' + (off ? ' off' : pend ? ' pend' : '');
  $('span', el).textContent = off ? 'Offline' : pend ? 'Syncing' : 'Synced';
}
addEventListener('online', syncUI); addEventListener('offline', syncUI);

/* ---------- Clock view ---------- */
const RC = 2 * Math.PI * 112;
const TICKS = [...Array(60)].map((_, i) => { const a = i * Math.PI / 30, big = i % 5 === 0, r1 = big ? 124 : 127, r2 = 133, sn = Math.sin(a), cs = Math.cos(a);
  return `<line class="ring-tick${big ? ' big' : ''}" x1="${(140 + r1 * sn).toFixed(1)}" y1="${(140 - r1 * cs).toFixed(1)}" x2="${(140 + r2 * sn).toFixed(1)}" y2="${(140 - r2 * cs).toFixed(1)}" stroke-width="${big ? 2.4 : 1.4}"/>`; }).join('');
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
function renderClock(v) {
  const R = running(), st = S.settings, now = Date.now();
  const jobs = st.jobs;
  const curJob = R ? R.jobId || '' : S.selJob;
  const nextShift = [...S.shifts.values()].filter(s => s.end > now).sort((a, b) => a.start - b.start)[0];
  const last7 = [...Array(7)].map((_, i) => addDays(new Date(), i - 6));
  v.innerHTML = `
  <div class="large-title"><div><div class="eyebrow">${fmtDate(now, { weekday: 'long', month: 'long', day: 'numeric' })}</div><h1>${greet()}</h1></div></div>
  <div id="longBanner"></div>
  <div class="hero ${R ? 'live' : ''}">
    <div class="ring-wrap">
      <svg viewBox="0 0 280 280"><defs>
        <linearGradient id="gRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8BEFFF"/><stop offset=".5" stop-color="#3D8BFF"/><stop offset="1" stop-color="#7A5CFF"/></linearGradient>
        <linearGradient id="gOT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
        <linearGradient id="gDT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB0B8"/><stop offset="1" stop-color="#E8384F"/></linearGradient>
      </defs>${TICKS}
      <circle class="ring-track" cx="140" cy="140" r="112" fill="none" stroke-width="14"/>
      <circle id="ringP" class="ring-prog" cx="140" cy="140" r="112" fill="none" stroke-width="14" stroke-linecap="round" stroke="url(#gRing)" transform="rotate(-90 140 140)" stroke-dasharray="${RC}" stroke-dashoffset="${S.fresh || S.lastRing == null ? RC : S.lastRing}"/>
      <g id="orbit" style="opacity:0"><circle cx="140" cy="28" r="12" fill="rgba(139,239,255,.22)"/><circle cx="140" cy="28" r="5.5" fill="#fff"/></g></svg>
      <div class="ring-center"><div class="big-time" id="tTime"></div><div class="sub" id="tSub"></div></div>
    </div>
    <div class="earn" id="tEarn"></div>
    ${jobs.length ? `<div class="chips" id="jobChips">${[{ id: '', name: 'No job', color: 'var(--ter)' }, ...jobs].map(j => `<button class="chip ${j.id === curJob ? 'on' : ''}" data-j="${j.id}"><span class="dot" style="background:${j.color};width:9px;height:9px"></span>${esc(j.name)}</button>`).join('')}</div>` : ''}
    <div class="actions">
      <button class="btn-big ${R ? 'red' : 'green'}" id="btnClock">${R ? 'Clock Out' : 'Clock In'}</button>
      ${R ? `<button class="btn-big ${onBreak(R) ? 'orange' : 'gray'}" id="btnBreak">${onBreak(R) ? 'End Break' : 'Break'}</button>` : ''}
    </div>
  </div>
  ${R ? `<div class="section-h">Notes</div><div class="group"><div class="row"><textarea id="curNotes" rows="2">${esc(R.notes || '')}</textarea></div></div>` : ''}
  <div class="tiles">
    <div class="tile"><div class="t"><span class="ico g-blue">${I.clock}</span>Today</div><div class="v" id="sToday">0:00</div><div class="s" id="sTodayP"></div></div>
    <div class="tile"><div class="t"><span class="ico g-indigo">${I.cal}</span>This Week</div><div class="v" id="sWeek">0:00</div><div class="s" id="sWeekP"></div></div>
    <div class="tile"><div class="t"><span class="ico g-orange">${I.bolt}</span>Overtime</div><div class="v" id="sOT">0:00</div><div class="s" id="sOTs"></div></div>
    <div class="tile"><div class="t"><span class="ico g-green">${I.cash}</span>Pay Period</div><div class="v" id="sPer">$0</div><div class="s" id="sPerL"></div></div>
  </div>
  ${nextShift ? (() => {
    const j = jobOf(nextShift.jobId), live = nextShift.start <= now;
    return `<div class="section-h">${live ? 'Current Shift' : 'Next Shift'}</div><div class="group"><button class="shift" id="nextShift"><span class="bar-c" style="background:${j ? j.color : 'var(--accent)'}"></span><div style="flex:1"><div style="font-weight:600">${fmtDate(nextShift.start, { weekday: 'long', month: 'short', day: 'numeric' })}</div><div class="sub small num">${fmtTime(nextShift.start)} – ${fmtTime(nextShift.end)}${j ? ' · ' + esc(j.name) : ''}</div></div><div class="sub num">${fmtDur((nextShift.end - nextShift.start) / 6e4)}</div></button></div>`;
  })() : ''}
  <div class="section-h">Last 7 Days</div>
  <div class="card"><div class="bars" id="bars">${last7.map(() => '<div class="bar"><span></span><i class="zero"></i></div>').join('')}</div>
  <div class="bar-labels">${last7.map((d, i) => `<span class="${i === 6 ? 'today' : ''}">${fmtDate(d, { weekday: 'narrow' })}</span>`).join('')}</div></div>`;

  $('#btnClock', v).onclick = clockToggle;
  const bb = $('#btnBreak', v); if (bb) bb.onclick = breakToggle;
  $$('#jobChips .chip', v).forEach(c => c.onclick = () => {
    const id = c.dataset.j; haptic();
    $$('#jobChips .chip', v).forEach(x => x.classList.toggle('on', x === c));
    const r = running();
    if (r) { r.jobId = id; putEntry(r.id, { jobId: id }); } else { S.selJob = id; localStorage.setItem('timely.job', id); }
    tick();
  });
  const ns = $('#nextShift', v); if (ns) ns.onclick = () => shiftSheet(nextShift);
  const n = $('#curNotes', v);
  if (n) { let t; n.oninput = () => { clearTimeout(t); t = setTimeout(() => { const r = running(); if (r) { r.notes = n.value; putEntry(r.id, { notes: n.value }); } }, 600); }; }
  tick(true);
}
function clockToggle() {
  const R = running(), now = Date.now(); haptic();
  if (R) {
    const breaks = (R.breaks || []).map(b => b.e ? b : { ...b, e: now });
    R.end = now; R.breaks = breaks;
    putEntry(R.id, { end: now, breaks });
    toast(`Clocked out · ${fmtDur(workMin(R))}`);
  } else {
    const id = newId();
    let jobId = S.selJob;
    const sh = [...S.shifts.values()].find(s => s.start - 30 * 6e4 <= now && s.end > now);
    if (sh && sh.jobId) jobId = sh.jobId;
    const e = { start: now, end: null, breaks: [], jobId: jobId || '', notes: '', created: now };
    S.entries.set(id, { id, ...e });
    putEntry(id, e);
    toast('Clocked in');
  }
  dataVer++; S.calc = compute(allEntries());
  renderClock($('#v-clock'));
  const h = $('#v-clock .hero'); if (h) { h.classList.add('burst'); setTimeout(() => h.classList.remove('burst'), 1000); }
}
function breakToggle() {
  const R = running(); if (!R) return; const now = Date.now(); haptic();
  let breaks = [...(R.breaks || [])];
  if (onBreak(R)) breaks = breaks.map(b => b.e ? b : { ...b, e: now });
  else breaks.push({ s: now, e: null });
  R.breaks = breaks; dataVer++; putEntry(R.id, { breaks });
  renderClock($('#v-clock'));
}
let tickCache = { ver: -1, day: '', list: null, map: null };
function tick(force) {
  if (!S.user || (document.hidden && !force)) return;
  const now = Date.now(), st = S.settings;
  if (S.tab === 'clock' || force) {
    const v = $('#v-clock'); if (!$('#tTime', v)) return;
    const R = running(), per = periodOf(now), today = dayKey(now);
    const ws = weekStartOf(new Date(now), st.weekStart);
    const lo = Math.min(weekStartOf(per.s, st.weekStart).getTime(), ws.getTime(), addDays(new Date(), -6).getTime() - 7 * DAY);
    let list, map;
    if (!R && tickCache.ver === dataVer && tickCache.day === today && tickCache.map) ({ list, map } = tickCache);
    else { list = allEntries().filter(e => e.start >= lo); map = compute(list, now); tickCache = { ver: dataVer, day: today, list, map }; }
    const ids = f => list.filter(f).map(e => e.id);
    const tday = sumRes(ids(e => dayKey(e.start) === today), map);
    const week = sumRes(ids(e => e.start >= ws.getTime() && e.start < addDays(ws, 7).getTime()), map);
    const perR = sumRes(ids(e => inRange(e, per.s, per.e)), map);
    const orbit = $('#orbit');
    if (R) {
      const ob = onBreak(R), b = ob && R.breaks.find(x => !x.e);
      const ms = ob ? now - b.s : now - R.start - breakMs(R, now);
      roll($('#tTime'), fmtClock(ms));
      $('#tSub').innerHTML = ob ? `<span class="live-dot brk"></span>On break` : `<span class="live-dot"></span>Since ${fmtTime(R.start)}`;
      const deg = Math.floor(ms / 1000) * 6;
      if (force) { orbit.style.transition = 'none'; orbit.style.transform = `rotate(${deg}deg)`; orbit.getBoundingClientRect(); orbit.style.transition = ''; }
      else orbit.style.transform = `rotate(${deg}deg)`;
      orbit.style.opacity = ob ? .35 : 1;
    } else {
      roll($('#tTime'), fmtClock(tday.m * 6e4));
      $('#tSub').textContent = tday.m ? 'Worked today' : 'Clocked out';
      orbit.style.opacity = 0;
    }
    const p = tday.m / ((+st.dayTarget || 8) * 60);
    const ring = $('#ringP');
    S.lastRing = RC * (1 - Math.min(1, Math.max(p, 0.0001)));
    if (force && S.fresh) requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.strokeDashoffset = S.lastRing; })); else ring.style.strokeDashoffset = S.lastRing;
    ring.setAttribute('stroke', tday.dt > 0 ? 'url(#gDT)' : tday.ot > 0 ? 'url(#gOT)' : 'url(#gRing)');
    const earn = $('#tEarn'), hasRate = st.rate || st.jobs.some(j => +j.rate);
    if (hasRate) { if (!earn.firstChild) earn.innerHTML = '<span></span><small>today</small>'; countTo(earn.firstChild, tday.pay, money, force ? 900 : 600); } else earn.innerHTML = '';
    const dur = force ? 900 : 600, hm = v => fmtHM(v);
    countTo($('#sToday'), tday.m, hm, dur); $('#sTodayP').textContent = money(tday.pay);
    countTo($('#sWeek'), week.m, hm, dur); $('#sWeekP').textContent = money(week.pay);
    countTo($('#sOT'), week.ot + week.dt, hm, dur); $('#sOTs').textContent = `${st.ot.otMult}x ${fmtHM(week.ot)} · ${st.ot.dtMult}x ${fmtHM(week.dt)}`;
    countTo($('#sPer'), perR.pay, money, dur); $('#sPerL').textContent = per.label;
    // long shift banner
    const lb = $('#longBanner');
    const long = R && now - R.start > 14 * 3600e3;
    if (!!lb.firstChild !== !!long) lb.innerHTML = long ? `<button class="banner" id="fixLong" style="width:100%;text-align:left"><b>${I.bolt.replace('<svg', '<svg width="18" height="18"')}</b><span style="flex:1">Clocked in since ${fmtDate(R.start, { weekday: 'short' })} ${fmtTime(R.start)}</span>${I.chev}</button>` : '';
    const fl = $('#fixLong'); if (fl) fl.onclick = () => entrySheet(running());
    // bars, refreshed every 30s or on force
    if (force || now - (tick.lastBars || 0) > 30e3) {
      tick.lastBars = now;
      const days = [...Array(7)].map((_, i) => dayKey(addDays(new Date(), i - 6).getTime()));
      const vals = days.map(k => sumRes(ids(e => dayKey(e.start) === k), map).m);
      const max = Math.max((+st.dayTarget || 8) * 60, ...vals);
      $$('#bars .bar').forEach((b, i) => {
        const iEl = $('i', b); iEl.className = vals[i] ? (i === 6 ? 'today' : '') : 'zero';
        const hgt = Math.max(6, vals[i] / max * 92) + 'px';
        if (force && S.fresh) { iEl.style.height = '6px'; iEl.style.transitionDelay = (i * 45) + 'ms'; requestAnimationFrame(() => requestAnimationFrame(() => { iEl.style.height = hgt; })); }
        else { iEl.style.transitionDelay = '0ms'; iEl.style.height = hgt; }
        $('span', b).textContent = vals[i] ? (vals[i] / 60).toFixed(1) : '';
      });
    }
  }
}
setInterval(() => tick(), 1000);
setInterval(() => { if (!document.hidden && running() && (S.tab === 'sheet' || S.tab === 'log')) { S.calc = compute(allEntries()); render(); } }, 60e3);

/* ---------- Log view ---------- */
function renderLog(v) {
  const list = allEntries().sort((a, b) => b.start - a.start);
  if (!list.length) { v.innerHTML = `<div class="large-title"><h1>Log</h1></div><div class="card empty">${I.empty}<div>No hours logged</div><button class="btn" style="margin-top:16px" id="addFirst">${I.plus}Add Entry</button></div>`; $('#addFirst', v).onclick = () => entrySheet(null); return; }
  const groups = []; let cur;
  for (const e of list) { const k = dayKey(e.start); if (!cur || cur.k !== k) { if (groups.length >= S.logDays) break; cur = { k, items: [] }; groups.push(cur); } cur.items.push(e); }
  const today = dayKey(Date.now()), yest = dayKey(addDays(new Date(), -1).getTime());
  v.innerHTML = `<div class="large-title"><h1>Log</h1></div>` + groups.map(g => {
    const tot = sumRes(g.items.map(e => e.id), S.calc);
    const lbl = g.k === today ? 'Today' : g.k === yest ? 'Yesterday' : fmtDate(fromKey(g.k), { weekday: 'long', month: 'short', day: 'numeric' });
    return `<div class="day-h"><span>${lbl}</span><span class="num" style="text-transform:none">${fmtDur(tot.m)}${tot.pay ? ' · ' + money(tot.pay) : ''}</span></div><div class="group">${g.items.map(entryRow).join('')}</div>`;
  }).join('') + (list.length && groups.length >= S.logDays ? `<button class="more" id="more">Show More</button>` : '');
  $$('.entry', v).forEach(b => b.onclick = () => entrySheet(S.entries.get(b.dataset.id)));
  const m = $('#more', v); if (m) m.onclick = () => { S.logDays += 30; render(); };
}
function entryRow(e) {
  const r = S.calc.get(e.id) || { m: workMin(e), ot: 0, dt: 0, pay: 0 }, j = jobOf(e.jobId);
  const bm = Math.round(breakMs(e) / 6e4);
  const sub = [j && esc(j.name), bm ? `${bm}m break` : '', e.notes && esc(e.notes)].filter(Boolean).join(' · ');
  return `<button class="entry" data-id="${e.id}"><span class="bar-c" style="background:${j ? j.color : 'var(--accent)'}"></span>
  <div class="main"><div class="t1">${fmtTime(e.start)} – ${e.end ? fmtTime(e.end) : 'Now'}${!e.end ? '<span class="badge live">LIVE</span>' : ''}${r.dt > 0.5 ? '<span class="badge dt">2x</span>' : r.ot > 0.5 ? '<span class="badge ot">OT</span>' : ''}</div>${sub ? `<div class="t2">${sub}</div>` : ''}</div>
  <div class="r"><div class="d">${fmtDur(r.m)}</div>${r.pay ? `<div class="p">${money(r.pay)}</div>` : ''}</div></button>`;
}

/* ---------- Entry sheet ---------- */
function jobSelect(id, val) {
  const jobs = S.settings.jobs; if (!jobs.length) return '';
  return `<div class="row"><span class="lbl">Job</span><select id="${id}"><option value="">None</option>${jobs.map(j => `<option value="${j.id}" ${j.id === val ? 'selected' : ''}>${esc(j.name)}</option>`).join('')}</select></div>`;
}
function entrySheet(e, presetKey) {
  const isNew = !e, now = Date.now();
  const k = e ? dayKey(e.start) : presetKey || dayKey(now);
  const defStart = e ? timeVal(e.start) : '09:00', defEnd = e ? (e.end ? timeVal(e.end) : '') : '17:00';
  const bm = e ? Math.round(breakMs(e) / 6e4) : 30;
  openSheet({
    title: isNew ? 'New Entry' : 'Edit Entry', done: isNew ? 'Add' : 'Save',
    body: `<div class="group" style="margin-top:8px">
      <div class="row"><span class="lbl">Date</span><input type="date" id="fDate" value="${k}"></div>
      <div class="row"><span class="lbl">Start</span><input type="time" id="fStart" value="${defStart}"></div>
      <div class="row"><span class="lbl">End</span>${e && !e.end ? '<span class="val" style="color:var(--green);font-weight:600">Running</span><input type="time" id="fEnd" value="" hidden>' : `<input type="time" id="fEnd" value="${defEnd}">`}</div>
      <div class="row"><span class="lbl">Break</span><input type="number" inputmode="numeric" min="0" id="fBreak" value="${bm}" style="max-width:70px"><span class="sub">min</span></div>
      ${jobSelect('fJob', e ? e.jobId : S.selJob)}
    </div>
    <div class="section-h">Notes</div>
    <div class="group"><div class="row"><textarea id="fNotes" rows="3">${esc(e ? e.notes : '')}</textarea></div></div>
    <div class="section-h" id="fCalcH">Summary</div>
    <div class="group" id="fCalc"></div>
    ${isNew ? '' : `<div class="group" style="margin-top:22px">${e && !e.end ? '<button class="row center accent" id="fStop" style="font-weight:600">Clock Out Now</button>' : ''}<button class="row center danger" id="fDel">Delete Entry</button></div>`}`,
    mount(sh, close) {
      const calc = () => {
        const d = read(); const tmp = { ...(e || {}), ...d, id: '__tmp' };
        if (!d.start) return;
        const r = workMin(tmp), rate = rateOf(tmp);
        $('#fCalc', sh).innerHTML = `<div class="row"><span class="lbl">Worked</span><span class="val num">${fmtDur(r)}</span></div><div class="row"><span class="lbl">Rate</span><span class="val num">${money(rate)}/hr</span></div>`;
      };
      const read = () => {
        const date = $('#fDate', sh).value, s = $('#fStart', sh).value, en = $('#fEnd', sh).value;
        if (!date || !s) return {};
        const start = atTime(date, s);
        let end = en ? atTime(date, en) : null;
        if (end != null && end <= start) end += DAY;
        const b = Math.max(0, +$('#fBreak', sh).value || 0);
        const o = { start, end: e && !e.end && !en ? null : end, jobId: $('#fJob', sh) ? $('#fJob', sh).value : (e ? e.jobId || '' : ''), notes: $('#fNotes', sh).value };
        if (b !== bm || isNew) { o.breaks = (e && e.breaks || []).filter(x => !x.e); o.breakMin = b; }
        return o;
      };
      $$('input,select', sh).forEach(i => i.addEventListener('input', calc)); calc();
      sh._read = read;
      const del = $('#fDel', sh); if (del) confirmBtn(del, 'Tap Again to Delete', () => { deleteDoc(eRef(e.id)).catch(fail); S.entries.delete(e.id); S.calc = compute(allEntries()); render(); close(); toast('Deleted'); });
      const stop = $('#fStop', sh); if (stop) stop.onclick = () => { close(); clockToggle(); };
    },
    onDone(sh) {
      const d = sh._read();
      if (!d.start) { toast('Add a start time', true); return false; }
      if (d.end == null && (isNew || e.end)) { toast('Add an end time', true); return false; }
      if (d.end != null && d.end - d.start > 24 * 3600e3) { toast('Entry is over 24 hours', true); return false; }
      const id = isNew ? newId() : e.id;
      const data = isNew ? { breaks: [], ...d, created: Date.now() } : d;
      S.entries.set(id, { ...(e || {}), ...data, id });
      putEntry(id, data); S.calc = compute(allEntries()); render(); toast(isNew ? 'Entry added' : 'Saved');
    },
  });
}

/* ---------- Timesheet ---------- */
function sheetData(p) {
  const list = allEntries().filter(e => inRange(e, p.s, p.e)).sort((a, b) => a.start - b.start);
  return { list, tot: sumRes(list.map(e => e.id), S.calc) };
}
function renderSheet(v) {
  const p = periodOf(S.tsDate), { list, tot } = sheetData(p), o = S.settings.ot;
  const days = []; for (let d = p.s; d < p.e; d = addDays(d, 1)) days.push(d);
  const multiWeek = days.length > 7;
  let rows = '', wk = [];
  const flushWeek = () => {
    if (!multiWeek || !wk.length) return;
    const t = sumRes(wk, S.calc); wk = [];
    rows += `<tr class="wk"><td>Week total</td><td></td><td></td><td></td><td>${hrs(t.reg)}</td><td>${hrs(t.ot)}</td><td>${hrs(t.dt)}</td><td>${hrs(t.m)}</td><td>${money(t.pay)}</td></tr>`;
  };
  days.forEach((d, i) => {
    if (i && d.getDay() === S.settings.weekStart) flushWeek();
    const k = dayKey(d.getTime()), items = list.filter(e => dayKey(e.start) === k);
    const dn = `<div class="dname">${fmtDate(d, { weekday: 'short' })}</div><div class="dsub">${fmtDate(d, { month: 'numeric', day: 'numeric' })}</div>`;
    if (!items.length) { rows += `<tr class="off click" data-k="${k}"><td>${dn}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`; return; }
    items.forEach((e, j) => {
      const r = S.calc.get(e.id) || { m: 0, reg: 0, ot: 0, dt: 0, pay: 0 }; wk.push(e.id);
      rows += `<tr class="click" data-id="${e.id}"><td>${j ? '' : dn}</td><td>${fmtTime(e.start)}</td><td>${e.end ? fmtTime(e.end) : 'Now'}</td><td>${Math.round(breakMs(e) / 6e4) || ''}</td><td>${hrs(r.reg)}</td><td class="${r.ot ? 'ot' : ''}">${r.ot ? hrs(r.ot) : ''}</td><td class="${r.dt ? 'dt' : ''}">${r.dt ? hrs(r.dt) : ''}</td><td><b>${hrs(r.m)}</b></td><td>${money(r.pay)}</td></tr>`;
    });
  });
  flushWeek();
  v.innerHTML = `<div class="large-title"><h1>Timesheet</h1></div>
  <div class="pnav"><button class="icon-btn" id="pPrev">${I.left}</button><div class="lbl">${p.label}<small>${({ weekly: 'Weekly', biweekly: 'Every 2 weeks', semimonthly: 'Twice a month', monthly: 'Monthly' })[S.settings.period]}</small></div><button class="icon-btn" id="pNext">${I.right}</button></div>
  <div class="sum-hero">
    <div class="lab">Gross Pay</div><div class="big" id="tsPay">${money(tot.pay)}</div>
    <div class="stats">
      <div><b>${hrs(tot.m)}</b><span>Total Hrs</span></div>
      <div><b>${hrs(tot.reg)}</b><span>Regular</span></div>
      <div><b style="color:#FFC46B">${hrs(tot.ot)}</b><span>OT ${o.otMult}x</span></div>
      <div><b style="color:#FF9AA5">${hrs(tot.dt)}</b><span>Double ${o.dtMult}x</span></div>
    </div>
  </div>
  <div class="section-h">Hours</div>
  <div class="ts-wrap"><table class="ts"><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Break</th><th>Reg</th><th>OT</th><th>DT</th><th>Total</th><th>Pay</th></tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td>${hrs(tot.reg)}</td><td>${hrs(tot.ot)}</td><td>${hrs(tot.dt)}</td><td>${hrs(tot.m)}</td><td>${money(tot.pay)}</td></tr></tfoot></table></div>
  <div class="btn-row" style="margin-top:16px"><button class="btn tint" id="xPdf">${I.doc}PDF</button><button class="btn tint" id="xCsv">${I.grid}Spreadsheet</button></div>
  ${S.tsDate && periodOf(Date.now()).s.getTime() !== p.s.getTime() ? '<button class="more" id="pNow">Current Period</button>' : ''}`;
  $('#pPrev', v).onclick = () => { S.tsDate = periodShift(p, -1).s.getTime(); haptic(); render(); };
  $('#pNext', v).onclick = () => { S.tsDate = periodShift(p, 1).s.getTime(); haptic(); render(); };
  const pn = $('#pNow', v); if (pn) pn.onclick = () => { S.tsDate = Date.now(); render(); };
  $$('tr.click', v).forEach(r => r.onclick = () => r.dataset.id ? entrySheet(S.entries.get(r.dataset.id)) : entrySheet(null, r.dataset.k));
  countTo($('#tsPay', v), tot.pay, money, 800);
  $('#xPdf', v).onclick = () => printSheet(p);
  $('#xCsv', v).onclick = () => csvSheet(p);
}
function exportSheet() {
  const p = periodOf(S.tsDate);
  openSheet({
    title: 'Export', done: '', cancel: 'Close',
    body: `<div class="section-h">${p.label}</div><div class="group"><button class="row" id="ePdf"><span class="accent" style="width:22px">${I.doc}</span><span class="lbl">PDF Timesheet</span>${I.chev}</button><button class="row" id="eCsv"><span class="accent" style="width:22px">${I.grid}</span><span class="lbl">Spreadsheet (CSV)</span>${I.chev}</button></div>
    <div class="section-h">All Time</div><div class="group"><button class="row" id="eAll"><span class="accent" style="width:22px">${I.grid}</span><span class="lbl">All Entries (CSV)</span>${I.chev}</button></div>`,
    mount(sh, close) {
      $('#ePdf', sh).onclick = () => { close(); setTimeout(() => printSheet(p), 450); };
      $('#eCsv', sh).onclick = () => { close(); csvSheet(p); };
      $('#eAll', sh).onclick = () => { close(); csvAll(); };
    },
  });
}
function csvRows(list) {
  const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const head = ['Date', 'Day', 'Job', 'In', 'Out', 'Break (min)', 'Regular Hrs', 'OT Hrs', 'Double Hrs', 'Total Hrs', 'Rate', 'Pay', 'Notes'];
  const rows = list.map(e => { const r = S.calc.get(e.id) || { m: 0, reg: 0, ot: 0, dt: 0, rate: 0, pay: 0 }, j = jobOf(e.jobId);
    return [dayKey(e.start), DOW[new Date(e.start).getDay()], j ? j.name : '', fmtTime(e.start), e.end ? fmtTime(e.end) : '', Math.round(breakMs(e) / 6e4), hrs(r.reg), hrs(r.ot), hrs(r.dt), hrs(r.m), r.rate.toFixed(2), r.pay.toFixed(2), e.notes || ''].map(q).join(','); });
  const t = sumRes(list.map(e => e.id), S.calc);
  rows.push(['Total', '', '', '', '', '', hrs(t.reg), hrs(t.ot), hrs(t.dt), hrs(t.m), '', t.pay.toFixed(2), ''].map(q).join(','));
  return [head.map(q).join(','), ...rows].join('\r\n');
}
async function shareFile(name, text, type) {
  const blob = new Blob(['﻿' + text], { type });
  const file = new File([blob], name, { type });
  if (navigator.canShare && /iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Exported');
}
const fileStamp = p => `${dayKey(p.s.getTime())}_to_${dayKey(addDays(p.e, -1).getTime())}`;
function csvSheet(p) { const { list } = sheetData(p); shareFile(`Timely Timesheet ${fileStamp(p)}.csv`, csvRows(list), 'text/csv'); }
function csvAll() { const list = allEntries().sort((a, b) => a.start - b.start); shareFile(`Timely All Entries.csv`, csvRows(list), 'text/csv'); }
function printSheet(p) {
  const { list, tot } = sheetData(p), st = S.settings;
  $('#printArea').innerHTML = `<h1>Timesheet</h1>
  <div class="meta"><div>${st.name ? `<b>${esc(st.name)}</b><br>` : ''}${esc(st.employer)}</div><div style="text-align:right"><b>${p.label}</b><br>${st.rate ? `Rate ${money(st.rate)}/hr` : ''}</div></div>
  <table><thead><tr><th>Date</th><th class="l">Job</th><th>In</th><th>Out</th><th>Break</th><th>Reg</th><th>OT ${st.ot.otMult}x</th><th>DT ${st.ot.dtMult}x</th><th>Total</th><th>Pay</th><th class="l">Notes</th></tr></thead><tbody>
  ${list.map(e => { const r = S.calc.get(e.id) || { m: 0, reg: 0, ot: 0, dt: 0, pay: 0 }, j = jobOf(e.jobId);
    return `<tr><td>${fmtDate(e.start, { weekday: 'short', month: 'numeric', day: 'numeric' })}</td><td class="l">${j ? esc(j.name) : ''}</td><td>${fmtTime(e.start)}</td><td>${e.end ? fmtTime(e.end) : ''}</td><td>${Math.round(breakMs(e) / 6e4) || ''}</td><td>${hrs(r.reg)}</td><td>${r.ot ? hrs(r.ot) : ''}</td><td>${r.dt ? hrs(r.dt) : ''}</td><td>${hrs(r.m)}</td><td>${money(r.pay)}</td><td class="l">${esc(e.notes || '')}</td></tr>`; }).join('')}
  </tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td></td><td>${hrs(tot.reg)}</td><td>${hrs(tot.ot)}</td><td>${hrs(tot.dt)}</td><td>${hrs(tot.m)}</td><td>${money(tot.pay)}</td><td></td></tr></tfoot></table>
  <div class="sig"><div>Employee signature</div><div>Supervisor signature</div><div>Date</div></div>`;
  const old = document.title; document.title = `Timesheet ${fileStamp(p)}`;
  setTimeout(() => { window.print(); document.title = old; }, 60);
}

/* ---------- Schedule ---------- */
function renderSched(v) {
  const st = S.settings, ws = weekStartOf(new Date(S.schedDate), st.weekStart), we = addDays(ws, 7), now = Date.now();
  const shifts = [...S.shifts.values()].filter(s => s.start >= ws.getTime() && s.start < we.getTime()).sort((a, b) => a.start - b.start);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const total = shifts.reduce((a, s) => a + (s.end - s.start) / 6e4, 0);
  const today = dayKey(now);
  const thisWeek = weekStartOf(new Date(), st.weekStart).getTime() === ws.getTime();
  v.innerHTML = `<div class="large-title"><h1>Schedule</h1></div>
  <div class="pnav"><button class="icon-btn" id="wPrev">${I.left}</button><div class="lbl">${fmtDate(ws, { month: 'short', day: 'numeric' })} – ${fmtDate(addDays(we, -1), { month: 'short', day: 'numeric' })}<small class="num">${fmtDur(total)} scheduled</small></div><button class="icon-btn" id="wNext">${I.right}</button></div>
  <div class="week-strip">${days.map(d => { const k = dayKey(d.getTime()), m = shifts.filter(s => dayKey(s.start) === k).reduce((a, s) => a + (s.end - s.start) / 6e4, 0);
    return `<div class="ws-day ${k === today ? 'today' : ''} ${m ? 'has' : ''}"><span class="n">${fmtDate(d, { weekday: 'short' })}</span><span class="d">${d.getDate()}</span><span class="h">${m ? (m / 60).toFixed(m % 60 ? 1 : 0) + 'h' : ''}</span></div>`; }).join('')}</div>
  ${days.map(d => { const k = dayKey(d.getTime()), ss = shifts.filter(s => dayKey(s.start) === k);
    return `<div class="day-h"><span>${k === today ? 'Today' : fmtDate(d, { weekday: 'long', month: 'short', day: 'numeric' })}</span></div><div class="group">${ss.length ? ss.map(s => { const j = jobOf(s.jobId);
      return `<button class="shift" data-id="${s.id}"><span class="bar-c" style="background:${j ? j.color : 'var(--accent)'}"></span><div style="flex:1;min-width:0"><div style="font-weight:600" class="num">${fmtTime(s.start)} – ${fmtTime(s.end)}</div>${j || s.notes ? `<div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${[j && esc(j.name), s.notes && esc(s.notes)].filter(Boolean).join(' · ')}</div>` : ''}</div><div class="sub num">${fmtDur((s.end - s.start) / 6e4)}</div></button>`; }).join('') : `<button class="shift off-day" data-k="${k}">Off</button>`}</div>`; }).join('')}
  ${thisWeek ? '' : '<button class="more" id="wNow">This Week</button>'}
  <div class="section-h">Apple Calendar</div>
  <div class="group">
    <button class="row" id="calWeek" ${shifts.length ? '' : 'disabled style="opacity:.4"'}><span class="accent" style="width:22px">${I.cal}</span><span class="lbl accent">Add This Week to Calendar</span><span class="val num">${shifts.length || ''}</span></button>
    <div class="row"><span class="lbl">Alert</span><select id="fAlert">${[[0, 'None'], [15, '15 min before'], [30, '30 min before'], [60, '1 hour before'], [120, '2 hours before']].map(([v, l]) => `<option value="${v}" ${+st.alert === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  </div>`;
  $('#wPrev', v).onclick = () => { S.schedDate = addDays(ws, -7).getTime(); haptic(); render(); };
  $('#wNext', v).onclick = () => { S.schedDate = addDays(ws, 7).getTime(); haptic(); render(); };
  const wn = $('#wNow', v); if (wn) wn.onclick = () => { S.schedDate = Date.now(); render(); };
  $$('.shift[data-id]', v).forEach(b => b.onclick = () => shiftSheet(S.shifts.get(b.dataset.id)));
  $$('.shift[data-k]', v).forEach(b => b.onclick = () => shiftSheet(null, b.dataset.k));
  const cw = $('#calWeek', v); if (cw && shifts.length) cw.onclick = () => openICS(shifts, `Timely Shifts ${dayKey(ws.getTime())}.ics`);
  const al = $('#fAlert', v); if (al) al.onchange = () => { st.alert = +al.value; saveSettings(true); };
}
function icsText(list) {
  const p2 = n => String(n).padStart(2, '0');
  const z = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}00Z`; };
  const e = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const alert = +S.settings.alert || 0, now = z(Date.now());
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timely//Shifts//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const s of list) {
    const j = jobOf(s.jobId);
    L.push('BEGIN:VEVENT', `UID:${s.id}@timely`, `DTSTAMP:${now}`, `DTSTART:${z(s.start)}`, `DTEND:${z(s.end)}`, `SUMMARY:${e(j ? 'Work · ' + j.name : 'Work')}`);
    if (s.notes) L.push(`DESCRIPTION:${e(s.notes)}`);
    if (alert) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Shift starting', `TRIGGER:-PT${alert}M`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}
function openICS(list, name) {
  const blob = new Blob([icsText(list)], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url;
  if (!/iPhone|iPad|iPod/i.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
function shiftSheet(s, presetKey) {
  const isNew = !s, k = s ? dayKey(s.start) : presetKey || dayKey(Date.now());
  const wd = new Date(fromKey(k)).getDay();
  openSheet({
    title: isNew ? 'New Shift' : 'Edit Shift', done: isNew ? 'Add' : 'Save',
    body: `<div class="group" style="margin-top:8px">
      <div class="row"><span class="lbl">Date</span><input type="date" id="sDate" value="${k}"></div>
      <div class="row"><span class="lbl">Start</span><input type="time" id="sStart" value="${s ? timeVal(s.start) : '09:00'}"></div>
      <div class="row"><span class="lbl">End</span><input type="time" id="sEnd" value="${s ? timeVal(s.end) : '17:00'}"></div>
      ${jobSelect('sJob', s ? s.jobId : S.selJob)}
    </div>
    <div class="section-h">Notes</div><div class="group"><div class="row"><textarea id="sNotes" rows="2">${esc(s ? s.notes : '')}</textarea></div></div>
    ${isNew ? `<div class="group" style="margin-top:22px"><div class="row"><span class="lbl">Repeat Weekly</span>${sw('sRep', false)}</div>
      <div id="repBox" hidden><div class="dows">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((l, i) => `<button data-d="${i}" class="${i === wd ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="row"><span class="lbl">Until</span><input type="date" id="sUntil" value="${dayKey(addDays(fromKey(k), 28).getTime())}"></div></div></div>` : ''}
    ${isNew ? '' : `<div class="group" style="margin-top:22px"><button class="row center accent" id="sClock" style="font-weight:600">Clock In for This Shift</button><button class="row center accent" id="sCal">Add to Calendar</button></div><div class="group" style="margin-top:22px"><button class="row center danger" id="sDel">Delete Shift</button>${s.seriesId ? '<button class="row center danger" id="sDelAll">Delete This and Following</button>' : ''}</div>`}`,
    mount(sh, close) {
      const rep = $('#sRep', sh); if (rep) rep.onchange = () => { $('#repBox', sh).hidden = !rep.checked; };
      $$('.dows button', sh).forEach(b => b.onclick = () => { b.classList.toggle('on'); haptic(); });
      const del = $('#sDel', sh); if (del) confirmBtn(del, 'Tap Again to Delete', () => { deleteDoc(sRef(s.id)).catch(fail); S.shifts.delete(s.id); render(); close(); toast('Deleted'); });
      const da = $('#sDelAll', sh); if (da) confirmBtn(da, 'Tap Again to Delete All', () => {
        const b = writeBatch(db); let n = 0;
        for (const x of S.shifts.values()) if (x.seriesId === s.seriesId && x.start >= s.start) { b.delete(sRef(x.id)); S.shifts.delete(x.id); n++; }
        b.commit().catch(fail); render(); close(); toast(`Deleted ${n} shifts`);
      });
      const sc = $('#sCal', sh); if (sc) sc.onclick = () => openICS([s], 'Timely Shift.ics');
      const cl = $('#sClock', sh); if (cl) cl.onclick = () => {
        close(); if (running()) { toast('Already clocked in', true); return; }
        S.selJob = s.jobId || ''; setTab('clock'); clockToggle();
      };
    },
    onDone(sh) {
      const date = $('#sDate', sh).value, a = $('#sStart', sh).value, b = $('#sEnd', sh).value;
      if (!date || !a || !b) { toast('Add a date and times', true); return false; }
      const jobId = $('#sJob', sh) ? $('#sJob', sh).value : (s ? s.jobId || '' : ''), notes = $('#sNotes', sh).value;
      const mk = key => { const st = atTime(key, a); let en = atTime(key, b); if (en <= st) en += DAY; return { start: st, end: en, jobId, notes }; };
      if (!isNew) { const d = mk(date); S.shifts.set(s.id, { ...s, ...d }); setDoc(sRef(s.id), d, { merge: true }).catch(fail); render(); toast('Saved'); return; }
      const rep = $('#sRep', sh).checked;
      const dows = $$('.dows button.on', sh).map(x => +x.dataset.d);
      const batch = writeBatch(db); let n = 0;
      const seriesId = rep ? uid8() : '';
      if (rep && dows.length) {
        const until = fromKey($('#sUntil', sh).value || date), lim = addDays(fromKey(date), 366);
        for (let d = fromKey(date); d <= until && d < lim; d = addDays(d, 1)) if (dows.includes(d.getDay())) {
          const id = newId(), data = { ...mk(dayKey(d.getTime())), seriesId }; S.shifts.set(id, { id, ...data }); batch.set(sRef(id), data); n++;
        }
      } else { const id = newId(), data = mk(date); S.shifts.set(id, { id, ...data }); batch.set(sRef(id), data); n = 1; }
      batch.commit().catch(fail); render(); toast(n > 1 ? `${n} shifts added` : 'Shift added');
    },
  });
}

/* ---------- Settings ---------- */
function renderSettings(v) {
  const st = S.settings, o = st.ot;
  const num = (id, val, step = 'any', w = 90) => `<input type="number" inputmode="decimal" step="${step}" id="${id}" value="${val}" style="max-width:${w}px">`;
  v.innerHTML = `<div class="large-title"><h1>Settings</h1></div>
  <div class="section-h">Profile</div>
  <div class="group">
    <div class="row"><span class="ico g-blue">${I.person}</span><span class="lbl">Name</span><input id="xName" value="${esc(st.name)}" autocomplete="name"></div>
    <div class="row"><span class="ico g-indigo">${I.building}</span><span class="lbl">Employer</span><input id="xEmp" value="${esc(st.employer)}"></div>
  </div>
  <div class="section-h">Pay</div>
  <div class="group">
    <div class="row"><span class="ico g-green">${I.cash}</span><span class="lbl">Hourly Rate</span><span class="sub">$</span>${num('xRate', st.rate || '', '0.01')}</div>
    <div class="row"><span class="ico g-cyan">${I.cal}</span><span class="lbl">Pay Period</span><select id="xPeriod">${[['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['semimonthly', 'Twice a month'], ['monthly', 'Monthly']].map(([a, b]) => `<option value="${a}" ${st.period === a ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
    ${st.period === 'biweekly' ? `<div class="row"><span class="ico g-cyan">${I.cal}</span><span class="lbl">Period Starts</span><input type="date" id="xAnchor" value="${st.anchor || dayKey(weekStartOf(new Date(), st.weekStart).getTime())}"></div>` : ''}
    <div class="row"><span class="ico g-gray">${I.cal}</span><span class="lbl">Week Starts</span><select id="xWS">${DOW.map((d, i) => `<option value="${i}" ${+st.weekStart === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
  </div>
  <div class="section-h">Jobs</div>
  <div class="group">
    ${st.jobs.map(j => `<button class="row indent" data-job="${j.id}"><span class="dot" style="background:${j.color}"></span><span class="lbl">${esc(j.name)}</span><span class="val num">${+j.rate ? money(j.rate) + '/hr' : ''}</span>${I.chev}</button>`).join('')}
    <button class="row indent" id="addJob"><span class="accent" style="width:12px;display:grid;place-items:center">${I.plus.replace('<svg', '<svg width="16" height="16"')}</span><span class="lbl accent">Add Job</span></button>
  </div>
  <div class="section-h">Overtime</div>
  <div class="group">
    <div class="row">${seg('otp', [['ca', 'California'], ['fed', 'Federal'], ['custom', 'Custom']], o.preset)}</div>
    <div class="row"><span class="lbl">Daily Overtime</span>${sw('oD', o.daily)}</div>
    ${o.daily ? `<div class="row"><span class="lbl sub">After</span>${num('oDA', o.dailyAt, '0.5', 60)}<span class="sub">hrs/day</span></div>` : ''}
    <div class="row"><span class="lbl">Daily Double Time</span>${sw('oX', o.double)}</div>
    ${o.double ? `<div class="row"><span class="lbl sub">After</span>${num('oXA', o.doubleAt, '0.5', 60)}<span class="sub">hrs/day</span></div>` : ''}
    <div class="row"><span class="lbl">Weekly Overtime</span>${sw('oW', o.weekly)}</div>
    ${o.weekly ? `<div class="row"><span class="lbl sub">After</span>${num('oWA', o.weeklyAt, '0.5', 60)}<span class="sub">hrs/week</span></div>` : ''}
    <div class="row"><span class="lbl">7th Consecutive Day</span>${sw('o7', o.seventh)}</div>
    <div class="row"><span class="lbl">Overtime Rate</span>${num('oM1', o.otMult, '0.05', 60)}<span class="sub">x</span></div>
    <div class="row"><span class="lbl">Double Time Rate</span>${num('oM2', o.dtMult, '0.05', 60)}<span class="sub">x</span></div>
  </div>
  <div class="section-h">Tracking</div>
  <div class="group">
    <div class="row"><span class="ico g-orange">${I.clock}</span><span class="lbl">Round Times</span><select id="xRound">${[[0, 'Off'], [1, '1 min'], [5, '5 min'], [6, '6 min'], [10, '10 min'], [15, '15 min']].map(([a, b]) => `<option value="${a}" ${+st.rounding === a ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
    <div class="row"><span class="ico g-blue">${I.target}</span><span class="lbl">Daily Goal</span>${num('xGoal', st.dayTarget, '0.5', 60)}<span class="sub">hrs</span></div>
    <div class="row"><span class="ico g-red">${I.meal}</span><span class="lbl">Auto Meal Break</span>${sw('mOn', st.autoMeal.on)}</div>
    ${st.autoMeal.on ? `<div class="row"><span class="lbl sub">Deduct</span>${num('mMin', st.autoMeal.min, '1', 60)}<span class="sub">min</span></div><div class="row"><span class="lbl sub">Shifts Over</span>${num('mAft', st.autoMeal.after, '0.5', 60)}<span class="sub">hrs</span></div>` : ''}
  </div>
  <div class="section-h">Account</div>
  <div class="group">
    <div class="row"><span class="ico g-gray">${I.person}</span><span class="lbl">Signed In</span><span class="val" style="max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(S.user.email)}</span></div>
    <button class="row" id="xAll"><span class="ico g-green">${I.grid}</span><span class="lbl">Export All Entries</span>${I.chev}</button>
    <button class="row center danger" id="xOut">Sign Out</button>
  </div>
  <p class="section-f center" style="margin-top:22px"><img src="logo.png" width="28" height="28" style="vertical-align:middle;margin-right:6px" alt="">Timely</p>`;

  const bindText = (id, fn) => { const el = $('#' + id, v); if (el) el.oninput = () => { fn(el.value); saveSettings(); }; };
  const bindSel = (id, fn) => { const el = $('#' + id, v); if (el) el.onchange = () => { fn(el.value); saveSettings(true); render(); }; };
  const bindSw = (id, fn) => { const el = $('#' + id, v); if (el) el.onchange = () => { haptic(); fn(el.checked); saveSettings(true); setTimeout(render, 220); }; };
  const custom = () => { o.preset = 'custom'; };
  bindText('xName', x => st.name = x); bindText('xEmp', x => st.employer = x);
  bindText('xRate', x => st.rate = +x || 0);
  bindSel('xPeriod', x => { st.period = x; S.tsDate = Date.now(); });
  bindSel('xWS', x => st.weekStart = +x);
  const an = $('#xAnchor', v); if (an) an.onchange = () => { st.anchor = an.value; saveSettings(true); };
  bindSel('xRound', x => st.rounding = +x);
  bindText('xGoal', x => st.dayTarget = +x || 8);
  bindSw('oD', x => { o.daily = x; custom(); }); bindSw('oX', x => { o.double = x; custom(); });
  bindSw('oW', x => { o.weekly = x; custom(); }); bindSw('o7', x => { o.seventh = x; custom(); });
  const otNum = (id, key) => bindText(id, x => { if (x !== '' && !isNaN(+x)) { o[key] = +x; if (o.preset !== 'custom') { custom(); $$('[data-seg="otp"] button', v).forEach(b => b.classList.toggle('on', b.dataset.v === 'custom')); layoutSegs(v); } } });
  otNum('oDA', 'dailyAt'); otNum('oXA', 'doubleAt'); otNum('oWA', 'weeklyAt'); otNum('oM1', 'otMult'); otNum('oM2', 'dtMult');
  bindSeg(v, 'otp', p => { o.preset = p; if (PRESETS[p]) Object.assign(o, PRESETS[p]); saveSettings(true); setTimeout(render, 250); });
  bindSw('mOn', x => st.autoMeal.on = x);
  bindText('mMin', x => st.autoMeal.min = +x || 0); bindText('mAft', x => st.autoMeal.after = +x || 0);
  $$('[data-job]', v).forEach(b => b.onclick = () => jobSheet(st.jobs.find(j => j.id === b.dataset.job)));
  $('#addJob', v).onclick = () => jobSheet(null);
  $('#xAll', v).onclick = csvAll;
  confirmBtn($('#xOut', v), 'Tap Again to Sign Out', () => signOut(auth));
}
function jobSheet(j) {
  const isNew = !j; let color = j ? j.color : COLORS[S.settings.jobs.length % COLORS.length];
  openSheet({
    title: isNew ? 'New Job' : 'Edit Job', done: isNew ? 'Add' : 'Save',
    body: `<div class="group" style="margin-top:8px"><div class="row"><span class="lbl">Name</span><input id="jName" value="${esc(j ? j.name : '')}"></div>
    <div class="row"><span class="lbl">Hourly Rate</span><span class="sub">$</span><input type="number" inputmode="decimal" step="0.01" id="jRate" value="${j && +j.rate ? j.rate : ''}" style="max-width:90px"></div></div>
    <div class="section-h">Color</div><div class="group"><div class="colors">${COLORS.map(c => `<button data-c="${c}" style="background:${c};color:${c}" class="${c === color ? 'on' : ''}"></button>`).join('')}</div></div>
    ${isNew ? '' : '<div class="group" style="margin-top:22px"><button class="row center danger" id="jDel">Delete Job</button></div>'}`,
    mount(sh, close) {
      $$('.colors button', sh).forEach(b => b.onclick = () => { color = b.dataset.c; $$('.colors button', sh).forEach(x => x.classList.toggle('on', x === b)); haptic(); });
      const d = $('#jDel', sh); if (d) confirmBtn(d, 'Tap Again to Delete', () => { S.settings.jobs = S.settings.jobs.filter(x => x.id !== j.id); saveSettings(true); render(); close(); });
      if (isNew) setTimeout(() => $('#jName', sh).focus(), 450);
    },
    onDone(sh) {
      const name = $('#jName', sh).value.trim(); if (!name) { toast('Add a name', true); return false; }
      const rate = $('#jRate', sh).value;
      if (isNew) S.settings.jobs.push({ id: uid8().slice(0, 10), name, rate: rate === '' ? '' : +rate, color });
      else Object.assign(j, { name, rate: rate === '' ? '' : +rate, color });
      saveSettings(true); render();
    },
  });
}

/* ---------- auth + data ---------- */
$('#signIn').onclick = async () => {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  $('#authMsg').textContent = '';
  try { await signInWithPopup(auth, p); }
  catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) signInWithRedirect(auth, p);
    else if (e.code !== 'auth/popup-closed-by-user') $('#authMsg').textContent = navigator.onLine ? 'Sign in failed. Try again.' : 'Connect to the internet to sign in.';
  }
};
getRedirectResult(auth).catch(() => {});

function mergeSettings(x = {}) {
  return { ...structuredClone(DEFAULTS), ...x, ot: { ...DEFAULTS.ot, ...(x.ot || {}) }, autoMeal: { ...DEFAULTS.autoMeal, ...(x.autoMeal || {}) }, jobs: x.jobs || [] };
}
let rTimer;
const rerender = () => { dataVer++; clearTimeout(rTimer); rTimer = setTimeout(() => { S.calc = compute(allEntries()); S.fresh = performance.now() - (S.loginAt || 0) < 1500; render(); S.fresh = false; syncUI(); }, 40); };

onAuthStateChanged(auth, user => {
  unsubs.forEach(u => u()); unsubs = [];
  S.user = user; S.loaded = false; S.uLast = ''; S.loginAt = performance.now();
  $('#auth').hidden = !!user; $('#app').hidden = !user;
  if (!user) { S.entries.clear(); S.shifts.clear(); return; }
  const base = ['users', user.uid];
  unsubs.push(onSnapshot(doc(db, ...base), { includeMetadataChanges: true }, snap => {
    S.pend.u = snap.metadata.hasPendingWrites;
    if (snap.metadata.hasPendingWrites) { syncUI(); return; }
    if (!snap.exists()) {
      if (!snap.metadata.fromCache) { S.settings = mergeSettings({ name: user.displayName || '' }); setDoc(doc(db, ...base), { settings: S.settings, created: Date.now() }, { merge: true }).catch(fail); }
      else { syncUI(); return; }
    } else {
      const json = JSON.stringify(snap.data().settings || {});
      if (json === S.uLast) { syncUI(); return; }
      const active = document.activeElement;
      if (S.tab === 'settings' && active && $('#v-settings').contains(active) && active.matches('input')) { syncUI(); return; }
      S.uLast = json; S.settings = mergeSettings(snap.data().settings);
    }
    rerender();
  }));
  unsubs.push(onSnapshot(collection(db, ...base, 'entries'), { includeMetadataChanges: true }, snap => {
    S.pend.e = snap.metadata.hasPendingWrites;
    if (S.loaded && !snap.docChanges().length) { syncUI(); return; }
    S.entries = new Map(snap.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
    rerender();
  }, err => console.error(err)));
  unsubs.push(onSnapshot(collection(db, ...base, 'shifts'), { includeMetadataChanges: true }, snap => {
    S.pend.s = snap.metadata.hasPendingWrites;
    if (S.loaded && !snap.docChanges().length) { syncUI(); return; }
    S.shifts = new Map(snap.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
    rerender();
  }, err => console.error(err)));
  S.fresh = true; render(); S.fresh = false; moveInd(true); stagger($('#v-' + S.tab)); syncUI();
  setTimeout(() => { S.loaded = true; }, 0);
});

document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(true); } });
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
