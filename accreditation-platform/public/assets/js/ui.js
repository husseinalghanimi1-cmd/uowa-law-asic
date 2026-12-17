/* أدوات الواجهة: قوالب آمنة، أيقونات، تنبيهات، نوافذ، ورسوم SVG */
'use strict';

/** يهرّب النص قبل وضعه في HTML (حماية من XSS). */
export const esc = (v) => String(v ?? '').replace(/[&<>"'`]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));

/** HTML موثوق لا يُهرَّب (يُستعمل فقط لما نولّده نحن). */
export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);

/** قالب HTML: كل قيمة مُدرجة تُهرَّب تلقائياً إلا إذا كانت Raw أو مصفوفة من Raw. */
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => {
    if (Array.isArray(v)) out += v.map((x) => (x instanceof Raw ? x.s : esc(x))).join('');
    else out += v instanceof Raw ? v.s : esc(v);
    out += strings[i + 1];
  });
  return raw(out);
}

/** رابط آمن: يقبل https فقط. */
export const safeUrl = (u) => (/^https:\/\//i.test(String(u || '')) ? String(u) : '#');

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const PATHS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  check: 'M20 6 9 17l-5-5',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  plus: 'M12 5v14M5 12h14', x: 'M18 6 6 18M6 6l12 12',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4',
  undo: 'M3 7v6h6M21 17a9 9 0 0 0-15-6.7L3 13',
  menu: 'M3 6h18M3 12h18M3 18h18', print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 6-6', trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  ban: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
};
export const icon = (n, cls = 'icon') => raw(`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n] || ''}"/></svg>`);

export function toast(msg, type = '', ms = 4200) {
  let box = $('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg; box.append(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
}

/** نافذة منبثقة. body: Raw. تعيد العنصر وتغلق بـ Escape أو بالنقر خارجها. */
export function modal(body, { onMount } = {}) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal glass" role="dialog" aria-modal="true">${body}</div>`;
  const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  document.addEventListener('keydown', key);
  document.body.append(ov);
  ov.close = close;
  onMount?.(ov);
  ov.querySelector('input,select,textarea,button')?.focus();
  return ov;
}

export const initials = (name) => String(name || '؟').replace(/^(د\.|م\.د\.|أ\.د\.|م\.م\.|م\.)\s*/, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(' ');
export const fmtNum = (n) => new Intl.NumberFormat('en-US').format(n ?? 0);
export function ago(s) {
  if (!s) return '—';
  const d = (Date.now() - new Date(String(s).replace(' ', 'T')).getTime()) / 1000;
  if (d < 60) return 'الآن'; if (d < 3600) return `قبل ${Math.floor(d / 60)} د`;
  if (d < 86400) return `قبل ${Math.floor(d / 3600)} س`; if (d < 86400 * 30) return `قبل ${Math.floor(d / 86400)} يوم`;
  return String(s).slice(0, 10);
}
export const CONF = { full: 'مطابق كلياً', partial: 'مطابق جزئياً', none: 'غير مطابق' };
export const EVS = { approved: 'معتمد', pending: 'بانتظار المراجعة', returned: 'مُعاد' };
export const USTATUS = { active: 'نشط', pending: 'بانتظار الموافقة', suspended: 'موقوف' };

/* ---------- رسوم SVG ---------- */
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

export function sparkline(values, color = '#7468F0') {
  const w = 92, h = 38, max = Math.max(1, ...values), n = values.length;
  const pts = values.map((v, i) => [(i / Math.max(1, n - 1)) * w, h - 4 - (v / max) * (h - 8)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  return raw(`<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`);
}

/** مخطط مساحي مع محاور وتلميح عند المرور. points: [{label, value}] */
export function areaChart(el, points, { color = '#7468F0', label = '' } = {}) {
  const W = el.clientWidth || 600, H = 240, P = { l: 10, r: 34, t: 14, b: 26 };
  const max = Math.max(4, ...points.map((p) => p.value)) * 1.15;
  const x = (i) => W - P.r - (i / Math.max(1, points.length - 1)) * (W - P.l - P.r);   // من اليمين لليسار (RTL)
  const y = (v) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = points.map((p, i) => [x(i), y(p.value)]);
  const smooth = pts.map((p, i) => {
    if (!i) return `M${p[0]} ${p[1]}`;
    const q = pts[i - 1], cx = (q[0] + p[0]) / 2;
    return `C${cx} ${q[1]} ${cx} ${p[1]} ${p[0]} ${p[1]}`;
  }).join(' ');
  const grid = [0, .25, .5, .75, 1].map((f) => {
    const v = Math.round(max * f), yy = y(v);
    return `<line x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}" stroke="${css('--glass-line')}" stroke-dasharray="3 5"/>
            <text x="${W - P.r + 6}" y="${yy + 4}" font-size="11" fill="${css('--ink-3')}">${v}</text>`;
  }).join('');
  const ticks = points.map((p, i) => (i % 5 === 0 || i === points.length - 1)
    ? `<text x="${x(i)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="${css('--ink-3')}">${esc(p.label)}</text>` : '').join('');
  el.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${smooth} L${pts.at(-1)[0]} ${H - P.b} L${pts[0][0]} ${H - P.b}Z" fill="url(#ag)"/>
    <path d="${smooth}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" class="draw"/>
    ${ticks}<line class="vline" y1="${P.t}" y2="${H - P.b}" stroke="${css('--ink-3')}" stroke-dasharray="2 4" opacity="0"/>
    <circle class="hdot" r="5" fill="${color}" stroke="#fff" stroke-width="2" opacity="0"/></svg>
    <div class="tip glass" style="position:absolute;pointer-events:none;padding:6px 10px;font-size:12.5px;opacity:0;transition:opacity .15s"></div>`;
  el.style.position = 'relative';
  const path = el.querySelector('.draw'); const len = path.getTotalLength?.() || 1000;
  path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
  path.getBoundingClientRect(); path.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)'; path.style.strokeDashoffset = 0;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), vl = el.querySelector('.vline'), hd = el.querySelector('.hdot');
  svg.addEventListener('mousemove', (e) => {
    const r = svg.getBoundingClientRect(); const mx = (e.clientX - r.left) * (W / r.width);
    let best = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - mx) < Math.abs(pts[best][0] - mx)) best = i; });
    const [px, py] = pts[best];
    vl.setAttribute('x1', px); vl.setAttribute('x2', px); vl.setAttribute('opacity', '1');
    hd.setAttribute('cx', px); hd.setAttribute('cy', py); hd.setAttribute('opacity', '1');
    tip.textContent = `${points[best].label}: ${points[best].value}`; tip.style.opacity = 1;
    tip.style.left = Math.min(r.width - 120, Math.max(0, px * r.width / W - 50)) + 'px'; tip.style.top = Math.max(0, py * r.height / H - 46) + 'px';
  });
  svg.addEventListener('mouseleave', () => { tip.style.opacity = 0; vl.setAttribute('opacity', '0'); hd.setAttribute('opacity', '0'); });
}

/** حلقة (Donut). parts: [{value, color, label}] */
export function donut(parts, size = 190, stroke = 22) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1, r = (size - stroke) / 2, C = 2 * Math.PI * r;
  let off = 0;
  const segs = parts.map((p, i) => {
    const len = (p.value / total) * C; const gap = parts.filter((q) => q.value).length > 1 ? 3 : 0;
    const s = `<circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${p.color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}" style="transition:stroke-dasharray 1s ${i * .15}s">
      <title>${esc(p.label)}: ${p.value}</title></circle>`;
    off += len; return s;
  }).join('');
  return raw(`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)" role="img" aria-label="${esc(parts.map((p) => p.label + ' ' + p.value).join('، '))}">
    <circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${css('--glass-line')}" stroke-width="${stroke}"/>${segs}</svg>`);
}

export function ring(pct, size = 54, color = '#7468F0') {
  const s = 6, r = (size - s) / 2, C = 2 * Math.PI * r;
  return raw(`<svg class="ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="${pct}%"><circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${css('--glass-line')}" stroke-width="${s}"/>
    <circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${color}" stroke-width="${s}" stroke-linecap="round" stroke-dasharray="${(pct / 100) * C} ${C}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="800" fill="${css('--ink')}">${Math.round(pct)}%</text></svg>`);
}

/** عدّاد يتصاعد إلى القيمة. */
export function countUp(el, to, suffix = '') {
  const from = 0, t0 = performance.now(), dur = 900, dec = String(to).includes('.') ? 1 : 0;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (from + (to - from) * e).toFixed(dec) + suffix; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/** تبديل الوضع الفاتح/الداكن بدائرة تنتشر من نقطة النقر. */
export function toggleTheme(ev) {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { document.documentElement.dataset.theme = next; try { localStorage.setItem('uowa-theme', next); } catch {} };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
  const x = ev?.clientX ?? innerWidth / 2, y = ev?.clientY ?? 0;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  });
}
