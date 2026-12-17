/* منصة وارث للاعتماد المؤسسي — هيكل التطبيق والصفحات */
'use strict';
import { html, raw, $, $$, icon, toast, modal, initials, fmtNum, ago, CONF, EVS, USTATUS, sparkline, areaChart, donut, ring, countUp, toggleTheme, safeUrl } from './ui.js';
import { api, boot } from './api.js';
import { renderAuth, renderMustChange, pwField, bindPw } from './auth.js';

const root = document.getElementById('app');
const S = { user: null, units: [], stats: null, queueCount: 0, timer: null };
const COLORS = { full: '#17A673', partial: '#E8A23A', none: '#D64559' };
const ROLE_NAMES = { admin: 'أدمن ضمان الجودة', qa: 'فريق ضمان الجودة', presidency: 'رئاسة الجامعة', unit: 'جهة', auditor: 'مدقق / مفتش' };

// في العرض التجريبي فقط: يظهر رمز التحقق في إشعار بدل البريد
window.addEventListener('uowa-demo-otp', (e) => toast(`عرض تجريبي: رمز التحقق المرسل إلى ${e.detail.email} هو ${e.detail.code}`, 'info', 15000));

// السمة المحفوظة
try { const t = localStorage.getItem('uowa-theme'); if (t) document.documentElement.dataset.theme = t; } catch {}

const NAV = [
  { r: 'overview', t: 'نظرة عامة', i: 'home', roles: ['admin', 'qa', 'presidency', 'unit'] },
  { r: 'indicators', t: 'المؤشرات والأدلة', i: 'list', roles: ['admin', 'qa', 'presidency', 'unit', 'auditor'] },
  { r: 'review', t: 'طابور المراجعة', i: 'inbox', roles: ['admin', 'qa'], count: true },
  { r: 'units', t: 'الجهات', i: 'building', roles: ['admin', 'qa', 'presidency'] },
  { r: 'report', t: 'التقرير النهائي للمدققين', i: 'file', roles: ['admin', 'qa', 'presidency', 'auditor'] },
  { h: 'الإدارة', roles: ['admin'] },
  { r: 'users', t: 'الحسابات', i: 'users', roles: ['admin'] },
  { r: 'audit', t: 'سجل التدقيق', i: 'shield', roles: ['admin'] },
  { h: 'حسابي', roles: ['admin', 'qa', 'presidency', 'unit', 'auditor'] },
  { r: 'profile', t: 'الملف وكلمة المرور', i: 'user', roles: ['admin', 'qa', 'presidency', 'unit', 'auditor'] },
];
const can = (r) => NAV.find((n) => n.r === r)?.roles.includes(S.user.role);
const home = () => (S.user.role === 'auditor' ? 'report' : 'overview');

/* ---------------- الإقلاع ---------------- */
async function start() {
  root.innerHTML = '<div class="loader"></div>';
  try {
    const user = await boot();          // أولاً: يثبّت الجلسة ورمز CSRF
    S.units = (await api('units')).units;
    user ? enter(user) : showAuth();
  } catch (e) {
    root.innerHTML = String(html`<div class="empty"><h2>تعذر الاتصال بالخادم</h2><p>${e.message}</p></div>`);
  }
}
function showAuth() {
  clearInterval(S.timer);
  renderAuth(root, { units: S.units, demo: window.UOWA_DEMO?.info, onLogin: enter });
}
function enter(user) {
  S.user = user;
  if (user.must_change_pw) return renderMustChange(root, user, async () => { S.user = (await api('auth/me')).user; enter(S.user); });
  if (!location.hash || location.hash === '#/') location.hash = '#/' + home();
  layout(); route();
  clearInterval(S.timer); S.timer = setInterval(refreshLive, 20000);   // تحديث تلقائي كل 20 ثانية
}
async function refreshLive() {
  if (!S.user) return;
  try { if (['admin', 'qa'].includes(S.user.role)) { S.queueCount = (await api('review-queue')).items.length; paintNavCount(); }
    const r = curRoute()[0]; if (r === 'overview') views.overview(true); } catch (e) { if (e.status === 401) showAuth(); }
}

/* ---------------- الهيكل ---------------- */
function layout() {
  const u = S.user;
  root.innerHTML = String(html`<div class="shell">
    <aside class="side" id="side">
      <div class="brand"><img src="assets/img/university.png" alt="شعار جامعة وارث الأنبياء"><div><b>منصة وارث<br>للاعتماد المؤسسي</b><span>قسم ضمان الجودة والأداء الجامعي</span></div></div>
      <nav class="nav">${NAV.filter((n) => n.roles.includes(u.role)).map((n) => n.h ? html`<h6>${n.h}</h6>` :
        html`<a href="#/${n.r}" data-r="${n.r}">${icon(n.i)}<span>${n.r === 'indicators' && u.role === 'unit' ? 'متطلبات جهتي' : n.t}</span>${n.count ? html`<b class="count" hidden></b>` : ''}</a>`)}</nav>
      <div class="me"><div class="avatar sm">${initials(u.name)}</div><div style="min-width:0;flex:1"><b>${u.name}</b><span>${u.role_label}${u.unit_name ? ' · ' + u.unit_name : ''}</span></div>
        <button class="icon-btn" id="logout" title="خروج" aria-label="تسجيل الخروج">${icon('logout')}</button></div>
    </aside>
    <main class="main"><div class="top">
      <button class="icon-btn menu-btn" id="menu" aria-label="القائمة">${icon('menu')}</button>
      <div><div class="crumbs" id="crumbs">الرئيسية</div><h1 id="title">—</h1></div><div class="grow"></div>
      <label class="search">${icon('search')}<input id="q" placeholder="ابحث برقم المؤشر أو نصه…" aria-label="بحث"></label>
      <span class="live">مباشر</span>
      <button class="icon-btn" id="theme" aria-label="تبديل الوضع الفاتح والداكن">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
    </div><div id="view"></div></main></div>`);
  $('#logout').addEventListener('click', async () => { try { await api('auth/logout', { method: 'POST' }); } catch {} S.user = null; location.hash = ''; showAuth(); });
  $('#theme').addEventListener('click', (e) => { toggleTheme(e); setTimeout(() => { $('#theme').innerHTML = String(icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')); route(); }, 700); });
  $('#menu').addEventListener('click', () => $('#side').classList.toggle('open'));
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { S.search = e.target.value.trim(); location.hash = '#/indicators'; route(); } });
  if (['admin', 'qa'].includes(u.role)) api('review-queue').then((d) => { S.queueCount = d.items.length; paintNavCount(); }).catch(() => {});
}
function paintNavCount() { const c = $('.nav .count'); if (c) { c.hidden = !S.queueCount; c.textContent = S.queueCount; } }

const curRoute = () => location.hash.replace(/^#\//, '').split('/');
function route() {
  if (!S.user) return;
  const [r, arg] = curRoute();
  if (!can(r)) { location.hash = '#/' + home(); return; }
  $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === r));
  $('#side')?.classList.remove('open');
  views[r](arg);
}
window.addEventListener('hashchange', route);
const setTitle = (t, c = 'الرئيسية') => { $('#title').textContent = t; $('#crumbs').textContent = c; document.title = t + ' — منصة وارث للاعتماد المؤسسي'; };
const view = (h) => { $('#view').innerHTML = String(h); };
const loading = () => view('<div class="loader"></div>');
const err = (e) => view(String(html`<div class="empty glass">${e.message}</div>`));

/* ---------------- الصفحات ---------------- */
const views = {
  /* نظرة عامة */
  async overview(silent) {
    setTitle(S.user.role === 'unit' ? 'لوحة ' + (S.user.unit_name || 'جهتي') : 'نظرة عامة', 'الرئيسية / نظرة عامة');
    if (!silent) loading();
    let st, act;
    try { [st, act] = await Promise.all([api('stats'), api('activity')]); } catch (e) { return silent || err(e); }
    S.stats = st;
    const tl = st.timeline.map((t) => t.count), cum = tl.reduce((a, v, i) => (a.push((a[i - 1] || 0) + v), a), []);
    const fullN = st.conformity.full, nInd = st.indicators;
    const unitRole = S.user.role === 'unit';
    if (silent && $('#kpi-pct')) {   // تحديث صامت للأرقام والنشاط فقط
      $('#kpi-pct').textContent = st.overall_pct + '%'; paintFeed(act.items); return;
    }
    view(html`
      ${unitRole ? html`<div class="banner">${icon('sparkle')}<div><b>المطلوب من ${S.user.unit_name || 'جهتكم'}</b><div class="small muted">ارفع دليلاً لكل متطلب برابط Google Drive، ويراجعه قسم ضمان الجودة. الأدلة المقبولة موقّعة ومختومة وبتاريخها الفعلي.</div></div>
        <a class="btn gold sm" href="#/indicators" style="margin-right:auto">ابدأ الرفع</a></div>` : ''}
      <div class="kpis">
        ${kpi('نسبة المطابقة الكلية', st.overall_pct, '%', `${st.requirements.done} من ${st.requirements.total} متطلباً مكتملاً`, cum, '#7468F0', 'chart', 'kpi-pct')}
        ${kpi('أدلة معتمدة', st.evidence.approved || 0, '', `من ${st.evidence.total || 0} دليلاً مرفوعاً`, cum.map((v, i) => v * .7 + i * .1), '#17A673', 'check')}
        ${kpi('بانتظار المراجعة', st.evidence.pending || 0, '', `${st.evidence.returned || 0} أُعيدت للتصحيح`, tl, '#E8A23A', 'clock')}
        ${kpi('مؤشرات مطابقة كلياً', fullN, ` / ${nInd}`, `${st.conformity.partial} جزئي · ${st.conformity.none} غير مطابق`, [st.conformity.none, st.conformity.partial, fullN], '#4C7DF0', 'shield')}
      </div>
      <div class="grid g-2-1">
        <div class="card glass"><div class="hd"><div><h3>الأدلة المرفوعة</h3><p>آخر 30 يوماً، يومياً</p></div><div class="legend"><span><i style="background:#7468F0"></i>أدلة جديدة</span></div></div><div id="area"></div></div>
        <div class="card glass"><div class="hd"><div><h3>حالة المطابقة</h3><p>${nInd} مؤشراً ${unitRole ? 'تخص جهتكم' : ''}</p></div></div>
          <div class="donut-wrap">${donut([{ value: fullN, color: COLORS.full, label: CONF.full }, { value: st.conformity.partial, color: COLORS.partial, label: CONF.partial }, { value: st.conformity.none, color: COLORS.none, label: CONF.none }])}
            <div class="c"><b>${Math.round(fullN / Math.max(1, nInd) * 100)}%</b><span>مطابق كلياً</span></div></div>
          <div class="legend" style="justify-content:center;margin-top:12px">${['full', 'partial', 'none'].map((k) => html`<span><i style="background:${COLORS[k]}"></i>${CONF[k]} ${st.conformity[k]}</span>`)}</div></div>
      </div>
      <div class="grid g-3">
        <div class="card glass"><div class="hd"><div><h3>الإنجاز حسب المعايير</h3><p>نسبة المتطلبات المكتملة</p></div></div>
          ${st.standards.map((s) => { const p = s.total ? Math.round(100 * s.done / s.total) : 0; return html`<div class="std-row"><span class="n">${s.no}</span><div><div class="t">${s.name}</div><div class="bar"><i style="width:${p}%"></i></div></div><span class="p">${p}%</span></div>`; })}</div>
        <div class="card glass"><div class="hd"><div><h3>النشاط المباشر</h3><p>يتحدث تلقائياً</p></div><span class="live">مباشر</span></div><div class="feed" id="feed"></div></div>
        <div class="card glass"><div class="hd"><div><h3>${unitRole ? 'متطلبات جهتي' : 'ترتيب الجهات'}</h3><p>${unitRole ? 'المكتمل من المطلوب' : 'الأعلى إنجازاً'}</p></div>${unitRole ? '' : html`<a class="small" href="#/units">الكل</a>`}</div>
          ${[...st.units].map((u) => ({ ...u, p: u.total ? Math.round(100 * u.done / u.total) : 0 })).sort((a, b) => b.p - a.p).slice(0, 7).map((u) => html`
            <div class="std-row" style="grid-template-columns:1fr 54px"><div><div class="t">${u.name}</div><div class="bar"><i style="width:${u.p}%;background:linear-gradient(90deg,var(--gold),var(--gold-2))"></i></div></div><span class="p">${u.p}%</span></div>`)}</div>
      </div>`);
    areaChart($('#area'), st.timeline.map((t) => ({ label: t.date.slice(5).replace('-', '/'), value: t.count })), { label: 'الأدلة المرفوعة يومياً' });
    $$('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count), el.dataset.suf || ''));
    paintFeed(act.items);
  },

  /* المؤشرات */
  async indicators(code) {
    setTitle(S.user.role === 'unit' ? 'متطلبات جهتي' : 'المؤشرات والأدلة', 'الرئيسية / المؤشرات');
    if (!S.indList || !code) { loading(); try { S.indList = (await api('indicators')).indicators; } catch (e) { return err(e); } }
    S.indFilter ??= { std: 0, conf: '' };
    const draw = () => {
      const q = (S.search || '').toLowerCase();
      const list = S.indList.filter((i) => (!S.indFilter.std || i.standard_no == S.indFilter.std) && (!S.indFilter.conf || i.conformity === S.indFilter.conf)
        && (!q || i.code.includes(q) || i.text.toLowerCase().includes(q)));
      const stds = [...new Map(S.indList.map((i) => [i.standard_no, i.standard_name])).entries()];
      view(html`<div class="chips">${html`<button class="chip ${!S.indFilter.std ? 'on' : ''}" data-std="0">كل المعايير</button>`}
          ${stds.map(([n, nm]) => html`<button class="chip ${S.indFilter.std == n ? 'on' : ''}" data-std="${n}" title="${nm}">المعيار ${n}</button>`)}
          <span style="width:12px"></span>${['', 'full', 'partial', 'none'].map((k) => html`<button class="chip ${S.indFilter.conf === k ? 'on' : ''}" data-conf="${k}">${k ? CONF[k] : 'كل الحالات'}</button>`)}
          ${S.search ? html`<button class="chip" id="clr">${icon('x')} «${S.search}»</button>` : ''}</div>
        <div class="split"><div class="card glass" style="padding:8px"><div class="table-wrap"><table class="t"><thead><tr><th>المؤشر</th><th>النص</th><th>الإنجاز</th><th>الحالة</th><th>بانتظار</th></tr></thead><tbody>
          ${list.map((i) => html`<tr class="click ${i.code === code ? 'sel' : ''}" data-code="${i.code}"><td><span class="code">${i.code}</span></td>
            <td style="max-width:420px"><div style="font-weight:600;font-size:13.5px">${i.text}</div><div class="small muted">المعيار ${i.standard_no}: ${i.standard_name}</div></td>
            <td style="min-width:120px"><div class="bar"><i style="width:${i.pct}%"></i></div><span class="small muted">${i.req_done}/${i.req_total} متطلب</span></td>
            <td><span class="badge b-${i.conformity}">${CONF[i.conformity]}</span></td><td>${Number(i.ev_pending) ? html`<span class="badge b-pending">${i.ev_pending}</span>` : '—'}</td></tr>`)}
          ${list.length ? '' : html`<tr><td colspan="5" class="empty">لا نتائج</td></tr>`}</tbody></table></div></div>
          <div id="detail">${code ? '' : html`<div class="panel glass empty">${icon('list')}<p>اختر مؤشراً لعرض متطلباته وأدلته.</p></div>`}</div></div>`);
      $$('[data-std]').forEach((b) => b.addEventListener('click', () => { S.indFilter.std = Number(b.dataset.std); draw(); }));
      $$('[data-conf]').forEach((b) => b.addEventListener('click', () => { S.indFilter.conf = b.dataset.conf; draw(); }));
      $('#clr')?.addEventListener('click', () => { S.search = ''; $('#q').value = ''; draw(); });
      $$('tr[data-code]').forEach((tr) => tr.addEventListener('click', () => { location.hash = '#/indicators/' + tr.dataset.code; }));
      if (code) detail(code);
    };
    draw();
  },

  /* طابور المراجعة */
  async review() {
    setTitle('طابور المراجعة', 'الرئيسية / المراجعة'); loading();
    let items; try { items = (await api('review-queue')).items; } catch (e) { return err(e); }
    S.queueCount = items.length; paintNavCount();
    view(items.length ? html`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(360px,1fr))">${items.map((e) => html`
      <div class="card glass" data-id="${e.id}"><div class="hd"><div><span class="code">${e.indicator_code}</span> <b style="margin-right:6px">${e.unit_name}</b><p>رفعه ${e.submitted_by_name} · ${ago(e.submitted_at)}</p></div><span class="badge b-pending">بانتظار</span></div>
        <div class="req" style="margin:0 0 10px"><div class="lab">المطلوب</div><p>${e.required_text}</p>${e.criterion ? html`<div class="lab">يُعدّ مطابقاً كلياً عند</div><p>${e.criterion}</p>` : ''}</div>
        <div class="ev">${icon('link')}<div class="grow"><a href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">${e.title}</a>${e.note ? html`<div class="meta">${e.note}</div>` : ''}</div></div>
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn ok sm" data-ok>${icon('check')} اعتماد</button><button class="btn sm" data-ret>${icon('undo')} إعادة مع ملاحظة</button></div></div>`)}</div>`
      : html`<div class="empty glass card">${icon('check')}<h3>لا أدلة بانتظار المراجعة</h3><p>كل ما رُفع راجعه الفريق.</p></div>`);
    $$('[data-id]').forEach((c) => {
      const id = c.dataset.id;
      $('[data-ok]', c).addEventListener('click', () => review(id, 'approved').then(() => views.review()));
      $('[data-ret]', c).addEventListener('click', () => returnDialog(id, () => views.review()));
    });
  },

  /* الجهات */
  async units() {
    setTitle('الجهات', 'الرئيسية / الجهات'); loading();
    let st; try { st = await api('stats'); } catch (e) { return err(e); }
    const kinds = { col: 'الكليات', dep: 'الأقسام العلمية', adm: 'الوحدات الإدارية' };
    view(Object.entries(kinds).map(([k, t]) => { const us = st.units.filter((u) => u.kind === k); if (!us.length) return '';
      return html`<h3 style="margin:8px 0 12px">${t} <span class="muted small">(${us.length})</span></h3><div class="unit-cards" style="margin-bottom:22px">${us.map((u, i) => { const p = u.total ? Math.round(100 * u.done / u.total) : 0;
        return html`<div class="unit-card glass" style="animation-delay:${i * 30}ms">${ring(p, 54, p === 100 ? '#17A673' : p ? '#7468F0' : '#D64559')}<div><b>${u.name}</b><span>${u.done}/${u.total} متطلب · ${u.pending || 0} بانتظار · <span class="code" style="font-size:11px">${u.code}</span></span></div></div>`; })}</div>`; }).join(''));
  },

  /* التقرير النهائي (المدققون) */
  async report() {
    setTitle('التقرير النهائي للأدلة المعتمدة', 'الرئيسية / التقرير'); loading();
    let list; try { list = (await api('indicators')).indicators; } catch (e) { return err(e); }
    const details = await Promise.all(list.map((i) => api('indicators/' + i.code).catch(() => null)));
    const byStd = new Map(); list.forEach((i, k) => { if (!byStd.has(i.standard_no)) byStd.set(i.standard_no, { name: i.standard_name, items: [] }); byStd.get(i.standard_no).items.push({ i, d: details[k] }); });
    view(html`<div class="banner no-print">${icon('file')}<div><b>عرض للاطلاع فقط</b><div class="small muted">يعرض الأدلة المعتمدة من قسم ضمان الجودة لكل مؤشر. ${S.user.role === 'auditor' ? 'لا يمكن التعديل من هذا الحساب.' : ''}</div></div>
      <button class="btn sm" style="margin-right:auto" id="prt">${icon('print')} طباعة / PDF</button></div>
      ${[...byStd.entries()].map(([n, s]) => html`<div class="report-std card glass"><h3>المعيار (${n}) ${s.name}</h3>
        <table class="t"><thead><tr><th>المؤشر</th><th>النص</th><th>الحالة</th><th>الأدلة المعتمدة</th></tr></thead><tbody>
        ${s.items.map(({ i, d }) => { const evs = (d?.requirements || []).flatMap((r) => r.evidence.filter((e) => e.status === 'approved').map((e) => ({ ...e, unit: r.unit_name })));
          return html`<tr><td><span class="code">${i.code}</span></td><td style="max-width:380px;font-size:13.5px">${i.text}</td><td><span class="badge b-${i.conformity}">${CONF[i.conformity]}</span><div class="small muted">${i.pct}%</div></td>
            <td>${evs.length ? evs.slice(0, 6).map((e) => html`<div class="small"><a href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">${e.title}</a> <span class="muted">· ${e.unit}</span></div>`) : html`<span class="muted small">لا أدلة معتمدة بعد</span>`}
            ${evs.length > 6 ? html`<div class="small muted">و${evs.length - 6} أخرى</div>` : ''}</td></tr>`; })}</tbody></table></div>`)}`);
    $('#prt').addEventListener('click', () => window.print());
  },

  /* الحسابات */
  async users(id) {
    setTitle('الحسابات والصلاحيات', 'الرئيسية / الإدارة / الحسابات'); if (!id) loading();
    let d; try { d = await api('users'); } catch (e) { return err(e); }
    S.userTab ??= 'all';
    const tabs = { all: 'الكل', pending: 'بانتظار الموافقة', active: 'نشط', suspended: 'موقوف' };
    const list = d.users.filter((u) => S.userTab === 'all' || u.status === S.userTab);
    const sel = d.users.find((u) => String(u.id) === String(id));
    view(html`<div class="kpis">${kpi('كل الحسابات', d.users.length, '', 'مستخدمو المنصة', [], '#7468F0', 'users')}
        ${kpi('بانتظار الموافقة', d.users.filter((u) => u.status === 'pending').length, '', 'تسجيل ذاتي', [], '#E8A23A', 'clock')}
        ${kpi('نشطة', d.users.filter((u) => u.status === 'active').length, '', 'يمكنها الدخول', [], '#17A673', 'check')}
        ${kpi('حسابات الجهات', d.users.filter((u) => u.role === 'unit').length, '', 'كليات وأقسام ووحدات', [], '#4C7DF0', 'building')}</div>
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px"><div class="chips" style="margin:0">${Object.entries(tabs).map(([k, t]) => html`<button class="chip ${S.userTab === k ? 'on' : ''}" data-tab="${k}">${t}${k === 'pending' ? ` (${d.users.filter((u) => u.status === 'pending').length})` : ''}</button>`)}</div>
        <button class="btn primary" id="add" style="margin-right:auto">${icon('plus')} إضافة حساب</button></div>
      <div class="split"><div class="card glass" style="padding:8px"><div class="table-wrap"><table class="t"><thead><tr><th>المستخدم</th><th>الدور</th><th>الجهة</th><th>الحالة</th><th>آخر دخول</th></tr></thead><tbody>
        ${list.map((u) => html`<tr class="click ${sel?.id === u.id ? 'sel' : ''}" data-uid="${u.id}"><td><div style="display:flex;gap:10px;align-items:center"><div class="avatar sm">${initials(u.name)}</div><div><b style="font-size:14px">${u.name}</b><div class="small muted ltr">${u.email}</div></div></div></td>
          <td><span class="badge b-role">${u.role_label}</span>${u.status === 'pending' && u.requested_role ? html`<div class="small muted">طلب: ${ROLE_NAMES[u.requested_role]}</div>` : ''}</td>
          <td class="small">${u.unit_name || '—'}</td><td><span class="badge b-${u.status}">${USTATUS[u.status]}</span>${u.status === 'pending' && !u.verified ? html`<div class="small muted">لم يتحقق من البريد</div>` : ''}${u.locked ? html`<div class="small" style="color:var(--bad)">مقفل مؤقتاً</div>` : ''}</td>
          <td class="small muted">${ago(u.last_login_at)}</td></tr>`)}${list.length ? '' : html`<tr><td colspan="5" class="empty">لا حسابات</td></tr>`}</tbody></table></div></div>
        <div>${sel ? userPanel(sel, d.roles) : html`<div class="panel glass empty">${icon('users')}<p>اختر حساباً لعرض تفاصيله وإدارته.</p></div>`}</div></div>`);
    $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { S.userTab = b.dataset.tab; views.users(id); }));
    $$('tr[data-uid]').forEach((tr) => tr.addEventListener('click', () => { location.hash = '#/users/' + tr.dataset.uid; }));
    $('#add').addEventListener('click', () => userDialog(d.roles));
    if (sel) bindUserPanel(sel);
  },

  /* سجل التدقيق */
  async audit() {
    setTitle('سجل التدقيق', 'الرئيسية / الإدارة / السجل'); loading();
    let items; try { items = (await api('audit')).items; } catch (e) { return err(e); }
    view(html`<div class="card glass" style="padding:8px"><div class="table-wrap"><table class="t"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>العنصر</th><th>IP</th></tr></thead><tbody>
      ${items.map((a) => html`<tr><td class="small ltr">${a.created_at}</td><td>${a.user_name || '—'}<div class="small muted ltr">${a.user_email || ''}</div></td><td><span class="code" style="font-size:12px">${a.action}</span><div class="small muted">${actionText(a.action)}</div></td>
        <td class="small">${a.entity || ''} ${a.entity_id ? '#' + a.entity_id : ''}</td><td class="small muted ltr">${a.ip || ''}</td></tr>`)}</tbody></table></div></div>`);
  },

  /* الملف الشخصي */
  profile() {
    const u = S.user; setTitle('الملف وكلمة المرور', 'الرئيسية / حسابي');
    view(html`<div class="grid g-1-1"><div class="card glass"><div style="display:flex;gap:14px;align-items:center"><div class="avatar">${initials(u.name)}</div><div><h3>${u.name}</h3><div class="muted ltr">${u.email}</div></div></div>
        <dl class="kv"><dt>الدور</dt><dd><span class="badge b-role">${u.role_label}</span></dd><dt>الجهة</dt><dd>${u.unit_name || '—'}</dd><dt>الصفة</dt><dd>${u.title || '—'}</dd><dt>آخر دخول</dt><dd>${ago(u.last_login_at)}</dd></dl></div>
      <form class="card glass" id="pwf"><h3 style="margin-bottom:12px">تغيير كلمة المرور</h3><div class="field"><label for="cur">كلمة المرور الحالية</label><input class="input ltr" style="width:100%" id="cur" type="password" required autocomplete="current-password"></div>
        ${pwField('pw', 'كلمة المرور الجديدة')}<button class="btn primary">حفظ</button></form></div>`);
    const f = $('#pwf'); const ok = bindPw(f, 'pw', { value: u.email });
    f.addEventListener('submit', async (e) => { e.preventDefault(); if (!ok()) return toast('كلمة المرور لا تحقق كل الشروط.', 'bad');
      try { await api('auth/change-password', { method: 'POST', body: { current_password: $('#cur', f).value, password: $('#pw', f).value } }); toast('تم تغيير كلمة المرور.', 'ok'); f.reset(); } catch (er) { toast(er.message, 'bad'); } });
  },
};

/* ---------------- مكونات ---------------- */
function kpi(label, value, suffix, sub, series, color, ic, id) {
  return html`<div class="kpi glass"><div class="lbl"><span class="dot" style="background:${color}22;color:${color}">${icon(ic)}</span>${label}</div>
    <div class="val"><span ${raw(id ? `id="${id}"` : '')} data-count="${value}" data-suf="${suffix.trim() === '%' ? '%' : ''}">${value}</span>${suffix.trim() === '%' ? '' : html`<span class="muted" style="font-size:16px">${suffix}</span>`}</div>
    <div class="sub">${sub}</div>${series.length > 1 ? sparkline(series, color) : ''}</div>`;
}
function actionText(a) {
  return ({ 'evidence.submit': 'رفع دليلاً', 'evidence.approved': 'اعتمد دليلاً', 'evidence.returned': 'أعاد دليلاً للتصحيح', 'evidence.delete': 'حذف دليلاً', 'user.register': 'سجّل حساباً جديداً',
    'user.approve': 'وافق على حساب', 'user.create': 'أنشأ حساباً', 'user.update': 'عدّل حساباً', 'user.reset_password': 'أعاد تعيين كلمة مرور', login: 'دخل المنصة', logout: 'خرج',
    'login.failed': 'محاولة دخول خاطئة', 'login.locked': 'قُفل الحساب مؤقتاً', 'password.change': 'غيّر كلمة المرور', 'password.reset': 'استعاد كلمة المرور', 'user.verify_email': 'تحقق من البريد' })[a] || '';
}
function paintFeed(items) {
  const el = $('#feed'); if (!el) return;
  const icn = { 'evidence.submit': ['upload', '#7468F0'], 'evidence.approved': ['check', '#17A673'], 'evidence.returned': ['undo', '#D64559'], 'evidence.delete': ['trash', '#D64559'], 'user.register': ['user', '#E8A23A'], 'user.approve': ['shield', '#4C7DF0'] };
  el.innerHTML = items.length ? items.map((a) => { const [i, c] = icn[a.action] || ['clock', '#7A8496']; const unit = S.units.find((u) => u.code === a.unit)?.name;
    return String(html`<div class="feed-item"><span class="ic" style="background:${c}22;color:${c}">${icon(i)}</span><div><p><b>${a.user || '—'}</b> ${actionText(a.action)} ${a.indicator ? html`<span class="code" style="font-size:11px">${a.indicator}</span>` : ''}</p><span>${unit ? unit + ' · ' : ''}${ago(a.at)}</span></div></div>`); }).join('')
    : String(html`<div class="empty small">لا نشاط بعد</div>`);
}

async function detail(code) {
  const box = $('#detail'); box.innerHTML = '<div class="panel glass"><div class="loader"></div></div>';
  let d; try { d = await api('indicators/' + code); } catch (e) { box.innerHTML = String(html`<div class="panel glass empty">${e.message}</div>`); return; }
  const i = d.indicator, role = S.user.role, canUp = ['unit', 'admin', 'qa'].includes(role), canRev = ['admin', 'qa'].includes(role);
  box.innerHTML = String(html`<div class="panel glass"><div style="display:flex;justify-content:space-between;align-items:center"><span class="code" style="font-size:15px">${i.code}</span>
      <span class="badge ${i.visit_verdict === 'none' ? 'b-none' : 'b-partial'}">في الزيارة: ${i.visit_verdict === 'none' ? 'غير مطابق' : 'جزئي'}</span></div>
    <h3 style="margin:10px 0 4px;font-size:16px;line-height:1.6">${i.text}</h3><div class="small muted">المعيار (${i.standard_no}) ${i.standard_name} · العنصر (${i.element_no})</div>
    ${i.gap && role !== 'unit' ? html`<div class="req" style="margin-top:12px"><div class="lab" style="margin:0">تشخيص قسم الجودة</div><p>${i.gap}</p></div>` : ''}
    <h4 style="margin:16px 0 8px">${role === 'unit' ? 'المطلوب منكم' : `المتطلبات حسب الجهة (${d.requirements.length})`}</h4>
    ${d.requirements.map((r) => html`<div class="req" data-req="${r.id}"><h4><span>${r.unit_name}</span>${r.done ? html`<span class="badge b-approved">مكتمل</span>` : html`<span class="badge b-none">غير مكتمل</span>`}</h4>
      ${r.note ? html`<div class="lab">الملاحظة</div><p>${r.note}</p>` : ''}<div class="lab">المطلوب منكم</div><p>${r.required_text}</p>
      ${r.criterion ? html`<div class="lab">يُعدّ مطابقاً كلياً عند</div><p>${r.criterion}</p>` : ''}
      ${r.folder_url ? html`<p style="margin-top:8px"><a href="${safeUrl(r.folder_url)}" target="_blank" rel="noopener noreferrer">${icon('link')} مجلد الأدلة</a></p>` : ''}
      ${r.evidence.map((e) => html`<div class="ev"><span class="badge b-${e.status}">${EVS[e.status]}</span><div class="grow"><a href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">${e.title}</a>
        <div class="meta">${e.submitted_by_name} · ${ago(e.submitted_at)}${e.review_note ? html` · <b>ملاحظة المراجع:</b> ${e.review_note}` : ''}</div></div>
        ${canRev && e.status === 'pending' ? html`<button class="btn ok sm" data-ok="${e.id}" title="اعتماد">${icon('check')}</button><button class="btn sm" data-ret="${e.id}" title="إعادة">${icon('undo')}</button>` : ''}
        ${(e.status !== 'approved' && canUp && role !== 'auditor') || role === 'admin' ? html`<button class="icon-btn" data-del="${e.id}" title="حذف" aria-label="حذف الدليل" style="width:30px;height:30px">${icon('trash')}</button>` : ''}</div>`)}
      ${canUp ? html`<button class="btn sm gold" style="margin-top:10px" data-up="${r.id}">${icon('upload')} رفع دليل</button>` : ''}</div>`)}</div>`);
  const reload = async () => { S.indList = (await api('indicators')).indicators; views.indicators(code); };
  $$('[data-up]', box).forEach((b) => b.addEventListener('click', () => evidenceDialog(b.dataset.up, reload)));
  $$('[data-ok]', box).forEach((b) => b.addEventListener('click', () => review(b.dataset.ok, 'approved').then(reload)));
  $$('[data-ret]', box).forEach((b) => b.addEventListener('click', () => returnDialog(b.dataset.ret, reload)));
  $$('[data-del]', box).forEach((b) => b.addEventListener('click', async () => { if (!confirm('حذف هذا الدليل؟')) return; try { await api('evidence/' + b.dataset.del, { method: 'DELETE' }); toast('حُذف الدليل.'); reload(); } catch (e) { toast(e.message, 'bad'); } }));
}

function evidenceDialog(reqId, done) {
  const m = modal(String(html`<h3>رفع دليل</h3><p class="muted small">ارفع الملف في مجلد Google Drive الخاص بالمؤشر، ثم ضع رابطه هنا.</p><form id="ef">
    <div class="field"><label for="et">عنوان الدليل</label><input class="input" id="et" required maxlength="200" placeholder="محضر المجلس الاستشاري — 10/12/2026"></div>
    <div class="field"><label for="eu">الرابط</label><input class="input ltr" style="width:100%" id="eu" type="url" required placeholder="https://drive.google.com/…"></div>
    <div class="field"><label for="ey">نوع الدليل</label><select class="input" id="ey"><option value="document">وثيقة رسمية</option><option value="link">رابط منشور</option><option value="supporting">دليل داعم</option></select></div>
    <div class="field"><label for="en">ملاحظة (اختياري)</label><textarea class="input" id="en" maxlength="1000"></textarea></div>
    <div style="display:flex;gap:8px"><button class="btn primary">${icon('upload')} رفع</button><button type="button" class="btn ghost" data-close>إلغاء</button></div></form>`));
  $('[data-close]', m).addEventListener('click', m.close);
  $('#ef', m).addEventListener('submit', async (e) => { e.preventDefault();
    try { const r = await api('evidence', { method: 'POST', body: { requirement_id: Number(reqId), title: $('#et', m).value, url: $('#eu', m).value.trim(), evidence_type: $('#ey', m).value, note: $('#en', m).value } });
      toast(r.message, 'ok'); m.close(); done(); } catch (er) { toast(er.message, 'bad'); } });
}
async function review(id, decision, note = '') {
  try { await api(`evidence/${id}/review`, { method: 'POST', body: { decision, review_note: note } }); toast(decision === 'approved' ? 'اعتُمد الدليل.' : 'أُعيد الدليل مع الملاحظة.', decision === 'approved' ? 'ok' : 'info'); }
  catch (e) { toast(e.message, 'bad'); throw e; }
}
function returnDialog(id, done) {
  const m = modal(String(html`<h3>إعادة الدليل للتصحيح</h3><form id="rf"><div class="field"><label for="rn">سبب الإعادة (يصل للجهة)</label><textarea class="input" id="rn" required maxlength="1000" placeholder="مثال: المحضر غير موقّع من الأعضاء الخارجيين."></textarea></div>
    <button class="btn bad">إعادة</button> <button type="button" class="btn ghost" data-close>إلغاء</button></form>`));
  $('[data-close]', m).addEventListener('click', m.close);
  $('#rf', m).addEventListener('submit', async (e) => { e.preventDefault(); try { await review(id, 'returned', $('#rn', m).value); m.close(); done(); } catch {} });
}

function unitSelect(id, val) {
  const groups = { col: 'الكليات', dep: 'الأقسام العلمية', adm: 'الوحدات الإدارية' };
  return html`<select class="input" id="${id}"><option value="">— بلا جهة —</option>${Object.entries(groups).map(([k, g]) => html`<optgroup label="${g}">${S.units.filter((u) => u.kind === k).map((u) => html`<option value="${u.code}" ${raw(u.code === val ? 'selected' : '')}>${u.name}</option>`)}</optgroup>`)}</select>`;
}
function userPanel(u, roles) {
  return html`<div class="panel glass" id="upanel"><div style="display:flex;gap:14px;align-items:center"><div class="avatar">${initials(u.name)}</div><div style="min-width:0"><h3 style="margin:0">${u.name}</h3><div class="small muted ltr">${u.email}</div>
      <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><span class="badge b-${u.status}">${USTATUS[u.status]}</span><span class="badge b-role">${u.role_label}</span></div></div></div>
    <dl class="kv"><dt>الجهة</dt><dd>${u.unit_name || '—'}</dd><dt>الصفة</dt><dd>${u.title || '—'}</dd>${u.requested_role ? html`<dt>الدور المطلوب</dt><dd>${ROLE_NAMES[u.requested_role]}</dd>` : ''}
      <dt>البريد</dt><dd>${u.verified ? 'تم التحقق' : 'لم يُتحقق منه'}</dd><dt>أُنشئ</dt><dd>${ago(u.created_at)}</dd><dt>آخر دخول</dt><dd>${ago(u.last_login_at)}</dd>
      <dt>الأدلة</dt><dd>${u.stats.submitted} مرفوعة · ${u.stats.approved} معتمدة</dd></dl>
    <form id="uf"><div class="field"><label for="ur">الدور</label><select class="input" id="ur">${Object.entries(roles).map(([k, v]) => html`<option value="${k}" ${raw(k === u.role ? 'selected' : '')}>${v}</option>`)}</select></div>
      <div class="field"><label for="uu">الجهة</label>${unitSelect('uu', u.unit_code)}</div>
      <div class="field"><label for="ut">الصفة</label><input class="input" id="ut" value="${u.title || ''}" maxlength="120"></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${u.status === 'pending' ? html`<button class="btn ok" data-st="active" ${raw(u.verified ? '' : 'disabled title="لم يتحقق من بريده بعد"')}>${icon('check')} موافقة وتفعيل</button>` : html`<button class="btn primary" data-st="${u.status}">حفظ التعديل</button>`}
        ${u.status === 'active' ? html`<button type="button" class="btn" data-st="suspended">${icon('ban')} إيقاف</button>` : ''}${u.status === 'suspended' ? html`<button type="button" class="btn ok" data-st="active">إعادة التفعيل</button>` : ''}
        <button type="button" class="btn ghost" id="rst">${icon('key')} كلمة مرور مؤقتة</button></div></form></div>`;
}
function bindUserPanel(u) {
  const f = $('#uf');
  const save = async (status) => { try { await api('users/' + u.id, { method: 'PATCH', body: { role: $('#ur', f).value, unit_code: $('#uu', f).value, title: $('#ut', f).value, status } });
    toast(status === 'active' && u.status === 'pending' ? 'فُعّل الحساب وأُبلغ صاحبه بالبريد.' : 'حُفظ التعديل.', 'ok'); views.users(u.id); } catch (e) { toast(e.message, 'bad'); } };
  $$('[data-st]', f).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); save(b.dataset.st); }));
  $('#rst').addEventListener('click', async () => { if (!confirm('إنشاء كلمة مرور مؤقتة جديدة لهذا الحساب؟')) return;
    try { const r = await api(`users/${u.id}/reset`, { method: 'POST' }); tempDialog(u.email, r.temp_password, r.mailed); } catch (e) { toast(e.message, 'bad'); } });
}
function userDialog(roles) {
  const m = modal(String(html`<h3>إضافة حساب</h3><p class="muted small">يُنشأ الحساب مفعّلاً بكلمة مرور مؤقتة تُرسل إلى بريده، ويغيّرها عند أول دخول.</p><form id="nf">
    <div class="grid2"><div class="field"><label for="nn">الاسم</label><input class="input" id="nn" required maxlength="120"></div><div class="field"><label for="ne">البريد</label><input class="input ltr" style="width:100%" id="ne" type="email" required></div></div>
    <div class="grid2"><div class="field"><label for="nr">الدور</label><select class="input" id="nr">${Object.entries(roles).map(([k, v]) => html`<option value="${k}" ${raw(k === 'unit' ? 'selected' : '')}>${v}</option>`)}</select></div>
      <div class="field"><label for="nu">الجهة</label>${unitSelect('nu', '')}</div></div>
    <div class="field"><label for="nt">الصفة</label><input class="input" id="nt" maxlength="120"></div>
    <button class="btn primary">${icon('plus')} إنشاء</button> <button type="button" class="btn ghost" data-close>إلغاء</button></form>`));
  $('[data-close]', m).addEventListener('click', m.close);
  $('#nf', m).addEventListener('submit', async (e) => { e.preventDefault();
    try { const r = await api('users', { method: 'POST', body: { name: $('#nn', m).value, email: $('#ne', m).value.trim(), role: $('#nr', m).value, unit_code: $('#nu', m).value, title: $('#nt', m).value } });
      m.close(); tempDialog($('#ne', m).value.trim(), r.temp_password, r.mailed); views.users(r.id); } catch (er) { toast(er.message, 'bad'); } });
}
function tempDialog(email, pw, mailed) {
  const m = modal(String(html`<h3>كلمة المرور المؤقتة</h3><p class="muted">${mailed ? 'أُرسلت إلى' : 'تعذر الإرسال بالبريد. سلّمها يدوياً إلى'} <b class="ltr">${email}</b>. تظهر هنا مرة واحدة فقط.</p>
    <div class="code" style="font-size:20px;padding:10px 16px;display:block;text-align:center;user-select:all">${pw}</div>
    <div style="margin-top:14px;display:flex;gap:8px"><button class="btn" id="cp">نسخ</button><button class="btn primary" data-close>تم</button></div>`));
  $('[data-close]', m).addEventListener('click', m.close);
  $('#cp', m).addEventListener('click', () => navigator.clipboard?.writeText(pw).then(() => toast('نُسخت.', 'ok')));
}

start();
