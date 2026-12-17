/* شاشات الدخول وإنشاء الحساب والتحقق واستعادة كلمة المرور */
'use strict';
import { html, raw, $, $$, icon, toast, initials } from './ui.js';
import { api } from './api.js';

const LOGOS = { uni: 'assets/img/university.png' };
const ROLE_REQ = { unit: 'جهة (كلية/قسم/وحدة)', qa: 'فريق ضمان الجودة', presidency: 'رئاسة الجامعة', auditor: 'مدقق / مفتش' };
const COMMON = ['password', '12345678', '123456789', 'qwerty123', 'uowa2026', 'admin123', 'password1', '11111111'];

/** قواعد كلمة المرور (تطابق سياسة الخادم). */
export function pwRules(pw, email = '') {
  const local = (email.split('@')[0] || '').toLowerCase();
  return [
    { k: 'len', t: '10 أحرف على الأقل', ok: pw.length >= 10 },
    { k: 'case', t: 'حرف كبير وصغير', ok: /[A-Z]/.test(pw) && /[a-z]/.test(pw) },
    { k: 'num', t: 'رقم', ok: /\d/.test(pw) },
    { k: 'sym', t: 'رمز مثل # @ !', ok: /[^A-Za-z0-9]/.test(pw) },
    { k: 'common', t: 'ليست شائعة', ok: pw.length > 0 && !COMMON.includes(pw.toLowerCase()) && !(local.length >= 4 && pw.toLowerCase().includes(local)) },
  ];
}

export function strongPassword() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&*!?'];
  const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const all = sets.join(''); const c = sets.map((s) => s[rnd(s.length)]);
  while (c.length < 16) c.push(all[rnd(all.length)]);
  for (let i = c.length - 1; i > 0; i--) { const j = rnd(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  return c.join('');
}

/** مكوّن حقل كلمة المرور مع المقياس والقواعد والقفل. */
export function pwField(id = 'pw', label = 'كلمة المرور', withSuggest = true) {
  return html`<div class="field"><label for="${id}">${label}</label>
    <div class="pw-wrap"><input class="input ltr" style="width:100%;padding-left:44px" id="${id}" type="password" autocomplete="new-password" required>
      <svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path class="shackle" d="M8 11V8a4 4 0 0 1 8 0v3" stroke="var(--ink-3)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <rect x="5" y="11" width="14" height="10" rx="2.5" fill="var(--glass-2)" stroke="var(--ink-3)" stroke-width="1.6"/>
      <path class="check" d="M9 16l2 2 4-4" stroke="var(--ok)" stroke-width="2" fill="none" stroke-linecap="round"/></svg></div>
    <div class="meter"><i></i></div>
    <div class="rules">${pwRules('').map((r) => html`<span data-k="${r.k}"><i>✓</i>${r.t}</span>`)}</div>
    ${withSuggest ? html`<div style="margin-top:8px"><button type="button" class="btn sm ghost suggest">${icon('sparkle')} اقترح كلمة مرور قوية</button>
      <button type="button" class="btn sm ghost show">إظهار</button></div>` : ''}</div>`;
}

export function bindPw(root, id = 'pw', emailInput = null) {
  const inp = $('#' + id, root), meter = $('.meter i', inp.closest('.field')), lock = $('.lock', inp.closest('.field'));
  const upd = () => {
    const rs = pwRules(inp.value, emailInput?.value || ''); const n = rs.filter((r) => r.ok).length;
    rs.forEach((r) => $(`[data-k="${r.k}"]`, inp.closest('.field')).classList.toggle('on', r.ok));
    const colors = ['#D64559', '#D64559', '#E8A23A', '#E8A23A', '#4C7DF0', '#17A673'];
    meter.style.width = (n / rs.length * 100) + '%'; meter.style.background = colors[n];
    lock.classList.toggle('shut', n === rs.length);
  };
  inp.addEventListener('input', upd);
  $('.suggest', inp.closest('.field'))?.addEventListener('click', () => { inp.value = strongPassword(); inp.type = 'text'; upd(); inp.dispatchEvent(new Event('input')); });
  $('.show', inp.closest('.field'))?.addEventListener('click', (e) => { inp.type = inp.type === 'password' ? 'text' : 'password'; e.target.textContent = inp.type === 'password' ? 'إظهار' : 'إخفاء'; });
  return () => pwRules(inp.value, emailInput?.value || '').every((r) => r.ok);
}

/** واجهة الدخول كاملة. onLogin(user) يُستدعى بعد الدخول الناجح. */
export function renderAuth(root, { units, onLogin, demo }) {
  const state = { mode: 'login', email: '' };

  const shell = (inner, side = idCard()) => html`<div class="auth">
    <div><div class="auth-brand"><img src="${LOGOS.uni}" alt="شعار جامعة وارث الأنبياء">
      <div><b>منصة وارث للاعتماد المؤسسي</b><span>قسم ضمان الجودة والأداء الجامعي · جامعة وارث الأنبياء (عليه السلام)</span></div></div>
      <div class="auth-card glass">${inner}</div></div>${side}</div>`;

  const idCard = () => html`<div class="id-card glass" id="idcard" aria-live="polite">
    <div class="ribbon"><span>بطاقة عضو منصة الاعتماد</span><img src="${LOGOS.uni}" alt=""></div>
    <div class="who"><div class="avatar" id="ic-av">؟</div><div><div class="nm" id="ic-name">اسمك يظهر هنا</div><div class="em ltr" id="ic-email">you@uowa.edu.iq</div></div></div>
    <div class="verified">${icon('check')}</div>
    <div class="rows"><div class="row"><span>الجهة</span><b id="ic-unit">—</b></div>
      <div class="row"><span>الصفة</span><b id="ic-title">—</b></div>
      <div class="row"><span>الدور المطلوب</span><b id="ic-role">—</b></div>
      <div class="row"><span>حالة الحساب</span><b id="ic-status">لم يُنشأ بعد</b></div></div></div>`;

  const unitOptions = () => {
    const groups = { col: 'الكليات', dep: 'الأقسام العلمية', adm: 'الوحدات الإدارية' };
    return Object.entries(groups).map(([k, g]) => html`<optgroup label="${g}">${units.filter((u) => u.kind === k).map((u) => html`<option value="${u.code}">${u.name}</option>`)}</optgroup>`);
  };

  const tabs = (m) => html`<div class="tabs ${m}" role="tablist"><span class="pill"></span>
    <button type="button" data-tab="login" class="${m === 'login' ? 'on' : ''}" role="tab">تسجيل الدخول</button>
    <button type="button" data-tab="signup" class="${m === 'signup' ? 'on' : ''}" role="tab">إنشاء حساب</button></div>`;

  const views = {
    login: () => shell(html`${tabs('login')}<form id="f" class="slide-in-r" novalidate>
      <div class="field"><label for="em">البريد الجامعي</label><input class="input ltr" style="width:100%" id="em" type="email" autocomplete="username" required placeholder="name@uowa.edu.iq"></div>
      <div class="field"><label for="pw">كلمة المرور</label><input class="input ltr" style="width:100%" id="pw" type="password" autocomplete="current-password" required></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 18px">
        <a href="#" id="forgot" class="small">نسيت كلمة المرور؟</a><span class="small muted">${icon('shield')} اتصال آمن</span></div>
      <button class="btn primary" style="width:100%;justify-content:center;padding:12px">دخول ${icon('logout')}</button>
      ${demo ? html`<div class="demo-chips"><span class="small muted" style="width:100%">حسابات العرض التجريبي:</span>${demo.accounts.map((a) => html`<button type="button" data-demo="${a.email}">${a.label}</button>`)}</div>` : ''}
    </form>`, html`<div class="id-card glass"><div class="ribbon"><span>منصة وارث للاعتماد المؤسسي</span><img src="${LOGOS.uni}" alt=""></div>
      <h2 style="margin:0 0 8px;font-size:24px;position:relative">أدلة الاعتماد في مكان واحد</h2>
      <p class="muted" style="position:relative;margin:0 0 18px">51 مؤشراً، 12 كلية، 16 وحدة إدارية، وفريق تدقيق واحد يتابع الإنجاز لحظياً.</p>
      <div class="rows">${[['shield', 'صلاحيات حسب الدور: جودة، رئاسة، جهات، مدققون'], ['check', 'نسبة المطابقة تُحسب تلقائياً من الأدلة المعتمدة'], ['clock', 'كل إجراء موثّق بتاريخه ومنفّذه']]
        .map(([i, t]) => html`<div class="row" style="justify-content:flex-start;gap:10px">${icon(i)}<span style="color:var(--ink)">${t}</span></div>`)}</div></div>`),

    signup: () => shell(html`${tabs('signup')}<form id="f" class="slide-in" novalidate>
      <div class="grid2"><div class="field"><label for="nm">الاسم الكامل مع اللقب</label><input class="input" id="nm" required maxlength="120" placeholder="م.د. ..."></div>
        <div class="field"><label for="em">البريد الجامعي</label><input class="input ltr" style="width:100%" id="em" type="email" required placeholder="name@uowa.edu.iq"></div></div>
      <div class="grid2"><div class="field"><label for="un">الجهة</label><select class="input" id="un" required><option value="">اختر جهتك…</option>${unitOptions()}</select></div>
        <div class="field"><label for="ti">الصفة</label><input class="input" id="ti" maxlength="120" placeholder="مسؤول شعبة الجودة"></div></div>
      <div class="field"><label for="rr">الدور المطلوب</label><select class="input" id="rr">${Object.entries(ROLE_REQ).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select>
        <span class="hint">يحدد قسم ضمان الجودة الدور النهائي عند الموافقة.</span></div>
      ${pwField('pw')}
      <button class="btn primary" style="width:100%;justify-content:center;padding:12px;margin-top:6px">إنشاء الحساب وإرسال رمز التحقق</button>
      <p class="hint" style="text-align:center;margin:10px 0 0">التسجيل ببريد uowa.edu.iq فقط. يُفعَّل الحساب بعد موافقة قسم ضمان الجودة.</p></form>`),

    verify: () => shell(html`<div class="slide-in"><h2 style="margin:0">تحقق من بريدك</h2>
      <p class="muted">أرسلنا رمزاً من 6 أرقام إلى <b class="ltr">${state.email}</b>. صالح لمدة 10 دقائق.</p>
      ${keySvg()}<div class="otp" id="otp">${[0, 1, 2, 3, 4, 5].map((i) => html`<input inputmode="numeric" maxlength="1" aria-label="الرقم ${i + 1}" autocomplete="${i ? 'off' : 'one-time-code'}">`)}</div>
      <p class="hint" id="otp-msg" style="text-align:center;min-height:20px"></p>
      <div style="display:flex;justify-content:space-between"><button class="btn ghost sm" id="resend" type="button">إعادة إرسال الرمز</button>
      <button class="btn ghost sm" type="button" data-tab="login">رجوع للدخول</button></div></div>`),

    pending: () => shell(html`<div class="slide-in" style="text-align:center;padding:10px 0">
      <div class="avatar" style="margin:0 auto 14px;background:linear-gradient(135deg,var(--gold),var(--gold-2))">${icon('clock')}</div>
      <h2 style="margin:0 0 6px">حسابك بانتظار الموافقة</h2><p class="muted">تحققنا من بريدك. سيصلك إشعار حين يفعّل قسم ضمان الجودة حسابك ويحدد صلاحياتك.</p>
      <button class="btn" data-tab="login" type="button">العودة لتسجيل الدخول</button></div>`),

    forgot: () => shell(html`<form id="f" class="slide-in"><h2 style="margin:0 0 6px">استعادة كلمة المرور</h2><p class="muted">نرسل رمزاً إلى بريدك الجامعي.</p>
      <div class="field"><label for="em">البريد الجامعي</label><input class="input ltr" style="width:100%" id="em" type="email" required></div>
      <button class="btn primary" style="width:100%;justify-content:center">إرسال الرمز</button>
      <button class="btn ghost sm" data-tab="login" type="button" style="margin-top:10px">رجوع</button></form>`),

    reset: () => shell(html`<form id="f" class="slide-in"><h2 style="margin:0 0 6px">كلمة مرور جديدة</h2><p class="muted">أدخل الرمز المرسل إلى <b class="ltr">${state.email}</b>.</p>
      <div class="field"><label for="cd">رمز التحقق</label><input class="input ltr" style="width:100%;letter-spacing:.4em;text-align:center" id="cd" inputmode="numeric" maxlength="6" required></div>
      ${pwField('pw')}<button class="btn primary" style="width:100%;justify-content:center">حفظ كلمة المرور</button></form>`),
  };

  function keySvg() {
    return html`<svg class="key" viewBox="0 0 220 46" aria-hidden="true"><circle cx="196" cy="23" r="16" fill="none" stroke="var(--gold)" stroke-width="5"/>
      <rect x="40" y="18" width="140" height="10" rx="3" fill="var(--gold)"/>${[0, 1, 2, 3, 4, 5].map((i) => raw(`<rect class="notch" data-i="${i}" x="${150 - i * 20}" y="28" width="12" height="0" fill="var(--gold)"/>`))}</svg>`;
  }

  function render() {
    root.innerHTML = String(views[state.mode]());
    // البطاقة تحتفظ ببيانات التسجيل في شاشات التحقق والانتظار
    if (state.card && ['verify', 'pending'].includes(state.mode)) Object.entries(state.card).forEach(([id, v]) => { const el = $('#' + id, root); if (el) el.textContent = v; });
    $$('[data-tab]', root).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); go(b.dataset.tab); }));
    ({ login: bindLogin, signup: bindSignup, verify: bindVerify, forgot: bindForgot, reset: bindReset })[state.mode]?.();
    root.querySelector('input')?.focus();
  }
  const go = (m) => { state.mode = m; render(); };

  const busy = (form, on) => { const b = $('button.primary', form); if (b) { b.disabled = on; b.style.opacity = on ? .6 : 1; } };
  const fail = (e, form) => {
    toast(e.message, 'bad');
    if (e.data?.field) $(`#${({ email: 'em', password: 'pw', unit_code: 'un', name: 'nm' })[e.data.field] || e.data.field}`, form)?.classList.add('err');
  };

  function bindLogin() {
    const f = $('#f', root);
    $('#forgot', root).addEventListener('click', (e) => { e.preventDefault(); go('forgot'); });
    $$('[data-demo]', root).forEach((b) => b.addEventListener('click', () => {
      const a = demo.accounts.find((x) => x.email === b.dataset.demo); $('#em', f).value = a.email; $('#pw', f).value = a.password; f.requestSubmit();
    }));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); busy(f, true);
      const email = $('#em', f).value.trim();
      try { const d = await api('auth/login', { method: 'POST', body: { email, password: $('#pw', f).value } }); onLogin(d.user); }
      catch (err) {
        if (err.data?.next === 'verify') { state.email = email; go('verify'); toast(err.message, 'info'); }
        else if (err.data?.next === 'pending') go('pending');
        else { fail(err, f); f.classList.remove('slide-in-r'); void f.offsetWidth; f.style.animation = 'shake .45s'; }
      } finally { busy(f, false); }
    });
  }

  function bindSignup() {
    const f = $('#f', root), card = $('#idcard', root);
    const set = (id, v, fallback) => { const el = $('#' + id, card); const nv = v || fallback; if (el.textContent !== nv) { el.textContent = nv; el.classList.remove('typed'); void el.offsetWidth; el.classList.add('typed'); } };
    const sync = () => {
      const nm = $('#nm', f).value.trim();
      set('ic-name', nm, 'اسمك يظهر هنا'); set('ic-email', $('#em', f).value.trim(), 'you@uowa.edu.iq');
      $('#ic-av', card).textContent = nm ? initials(nm) : '؟';
      set('ic-unit', $('#un', f).selectedOptions[0]?.value ? $('#un', f).selectedOptions[0].text : '', '—');
      set('ic-title', $('#ti', f).value.trim(), '—'); set('ic-role', ROLE_REQ[$('#rr', f).value], '—');
      const okMail = /@uowa\.edu\.iq$/i.test($('#em', f).value.trim());
      $('#ic-email', card).style.color = $('#em', f).value && !okMail ? 'var(--bad)' : '';
    };
    $$('input,select', f).forEach((i) => i.addEventListener('input', () => { i.classList.remove('err'); sync(); }));
    const pwOk = bindPw(f, 'pw', $('#em', f)); sync();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pwOk()) { toast('كلمة المرور لا تحقق كل الشروط.', 'bad'); $('#pw', f).classList.add('err'); return; }
      busy(f, true);
      const body = { name: $('#nm', f).value.trim(), email: $('#em', f).value.trim(), unit_code: $('#un', f).value, title: $('#ti', f).value.trim(), requested_role: $('#rr', f).value, password: $('#pw', f).value };
      try { const d = await api('auth/register', { method: 'POST', body }); state.email = body.email.toLowerCase(); toast(d.message, 'ok'); $('#ic-status', card).textContent = 'بانتظار التحقق';
        state.card = Object.fromEntries(['ic-av', 'ic-name', 'ic-email', 'ic-unit', 'ic-title', 'ic-role', 'ic-status'].map((id) => [id, $('#' + id, card).textContent])); setTimeout(() => go('verify'), 500); }
      catch (err) { fail(err, f); } finally { busy(f, false); }
    });
  }

  function bindVerify() {
    const box = $('#otp', root), ins = $$('input', box), msg = $('#otp-msg', root);
    const notch = (i, v) => { const n = $(`.notch[data-i="${i}"]`, root); if (n) n.setAttribute('height', v === '' ? 0 : 4 + Number(v) * 1.6); };
    const submit = async () => {
      const code = ins.map((i) => i.value).join(''); if (code.length < 6) return;
      box.classList.add('fuse'); ins.forEach((i) => (i.disabled = true));
      try {
        const d = await api('auth/verify', { method: 'POST', body: { email: state.email, code } });
        if (state.card) { state.card['ic-status'] = 'بانتظار موافقة قسم الجودة'; $('#ic-status', root).textContent = state.card['ic-status']; }
        await new Promise((r) => setTimeout(r, 450)); box.classList.add('good'); msg.textContent = d.message; msg.style.color = 'var(--ok)';
        setTimeout(() => go(d.status === 'active' ? 'login' : 'pending'), 1300);
      } catch (err) {
        await new Promise((r) => setTimeout(r, 350));
        box.classList.remove('fuse'); box.classList.add('bad'); msg.textContent = err.message; msg.style.color = 'var(--bad)';
        setTimeout(() => { box.classList.remove('bad'); ins.forEach((i, k) => { i.disabled = false; i.value = ''; notch(k, ''); }); ins[0].focus(); }, 700);
      }
    };
    ins.forEach((inp, i) => {
      inp.addEventListener('input', () => {
        const v = inp.value.replace(/\D/g, ''); if (v.length > 1) { v.split('').slice(0, 6 - i).forEach((d, k) => { ins[i + k].value = d; notch(i + k, d); }); ins[Math.min(5, i + v.length)].focus(); submit(); return; }
        inp.value = v; notch(i, v); if (v && i < 5) ins[i + 1].focus(); submit();
      });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !inp.value && i) { ins[i - 1].value = ''; notch(i - 1, ''); ins[i - 1].focus(); } });
    });
    $('#resend', root).addEventListener('click', async () => { try { const d = await api('auth/resend', { method: 'POST', body: { email: state.email } }); toast(d.message, 'info'); } catch (e) { toast(e.message, 'bad'); } });
  }

  function bindForgot() {
    const f = $('#f', root);
    f.addEventListener('submit', async (e) => { e.preventDefault(); busy(f, true); state.email = $('#em', f).value.trim().toLowerCase();
      try { const d = await api('auth/forgot', { method: 'POST', body: { email: state.email } }); toast(d.message, 'info'); go('reset'); } catch (err) { fail(err, f); } finally { busy(f, false); } });
  }

  function bindReset() {
    const f = $('#f', root); const ok = bindPw(f, 'pw');
    f.addEventListener('submit', async (e) => { e.preventDefault(); if (!ok()) return toast('كلمة المرور لا تحقق كل الشروط.', 'bad'); busy(f, true);
      try { const d = await api('auth/reset', { method: 'POST', body: { email: state.email, code: $('#cd', f).value.trim(), password: $('#pw', f).value } }); toast(d.message, 'ok'); go('login'); }
      catch (err) { fail(err, f); } finally { busy(f, false); } });
  }

  render();
}

/** شاشة إلزامية لتغيير كلمة المرور المؤقتة. */
export function renderMustChange(root, user, done) {
  root.innerHTML = String(html`<div class="auth" style="grid-template-columns:minmax(360px,480px)"><div class="auth-card glass">
    <h2 style="margin:0 0 4px">مرحباً ${user.name}</h2><p class="muted">هذه كلمة مرور مؤقتة. اختر كلمة مرور خاصة بك قبل المتابعة.</p>
    <form id="f"><div class="field"><label for="cur">كلمة المرور المؤقتة</label><input class="input ltr" style="width:100%" id="cur" type="password" required autocomplete="current-password"></div>
    ${pwField('pw', 'كلمة المرور الجديدة')}<button class="btn primary" style="width:100%;justify-content:center">حفظ ومتابعة</button></form></div></div>`);
  const f = $('#f', root); const ok = bindPw(f, 'pw', { value: user.email });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!ok()) return toast('كلمة المرور لا تحقق كل الشروط.', 'bad');
    try { await api('auth/change-password', { method: 'POST', body: { current_password: $('#cur', f).value, password: $('#pw', f).value } }); toast('تم تغيير كلمة المرور.', 'ok'); done(); }
    catch (err) { toast(err.message, 'bad'); }
  });
}
