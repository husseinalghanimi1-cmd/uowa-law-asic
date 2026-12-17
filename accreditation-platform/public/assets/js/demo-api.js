/* وضع العرض التجريبي: محاكي داخل المتصفح بنفس مسارات الواجهة البرمجية وصلاحياتها.
   يُحمَّل فقط في نسخة العرض (demo.html). لا يُرسل شيئاً لأي خادم، والبيانات تعود لحالتها عند إعادة التحميل. */
'use strict';
(function () {
  const SEED = window.UOWA_SEED;
  if (!SEED) return;
  const PW = 'Demo#Warith2026';
  const LABELS = { admin: 'أدمن ضمان الجودة', qa: 'فريق ضمان الجودة', presidency: 'رئاسة الجامعة', unit: 'جهة (كلية/قسم/وحدة)', auditor: 'مدقق / مفتش' };
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const now = () => fmt(new Date());
  const daysAgo = (d, h = 10) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, (d * 7) % 60, 0, 0); return fmt(t); };
  const err = (status, error, extra = {}) => { const e = new Error(error); e.status = status; e.data = { error, ...extra }; return e; };

  // بيانات أولية
  const units = SEED.units.map((u, i) => ({ ...u, sort_order: u.sort_order ?? i }));
  const unitName = (c) => units.find((u) => u.code === c)?.name || null;
  const indicators = SEED.indicators;
  const reqs = SEED.requirements.map((r, i) => ({ id: i + 1, ...r }));
  const users = [
    { email: 'qa@uowa.edu.iq', name: 'م.د. علي عبدالزهرة هادي', role: 'admin', unit_code: 'QA', title: 'رئيس قسم ضمان الجودة والأداء الجامعي' },
    { email: 'hussein.ha@uowa.edu.iq', name: 'م.م. حسين حازم الغانمي', role: 'qa', unit_code: 'QA', title: 'خبير ضمان الجودة والاعتماد الأكاديمي' },
    { email: 'sci.assistant@uowa.edu.iq', name: 'أ.د. واقد الموسوي', role: 'presidency', unit_code: null, title: 'المساعد العلمي لرئيس الجامعة' },
    { email: 'medicine.qa@uowa.edu.iq', name: 'شعبة الجودة — كلية الطب', role: 'unit', unit_code: 'ME', title: 'مسؤول شعبة الجودة' },
    { email: 'auditor@uowa.edu.iq', name: 'مدقق خارجي (عرض)', role: 'auditor', unit_code: null, title: 'عضو فريق الزيارة' },
    { email: 'law.qa@uowa.edu.iq', name: 'شعبة الجودة — كلية القانون', role: 'unit', unit_code: units.find((u) => /القانون/.test(u.name))?.code || null, title: 'مسؤول شعبة الجودة', status: 'pending', requested_role: 'unit', verified: true },
    { email: 'pharmacy.qa@uowa.edu.iq', name: 'شعبة الجودة — كلية الصيدلة', role: 'unit', unit_code: units.find((u) => /الصيدلة/.test(u.name))?.code || null, title: 'مسؤول شعبة الجودة', status: 'pending', requested_role: 'unit', verified: false },
  ].map((u, i) => ({ id: i + 1, status: 'active', verified: true, requested_role: null, must_change_pw: false, last_login_at: i < 5 ? daysAgo(i, 9) : null, created_at: daysAgo(40 - i), failed_logins: 0, pw: PW, ...u }));

  // أدلة نموذجية ثابتة (نفس النتيجة في كل تحميل)
  const evidence = []; const audit = []; let evId = 1, auId = 1;
  const log = (uid, action, entity, entity_id, details = {}, at = now()) => audit.unshift({ id: auId++, user_id: uid, action, entity, entity_id: entity_id == null ? null : String(entity_id), details, ip: '127.0.0.1', created_at: at });
  reqs.forEach((r, i) => {
    const h = (i * 37 + r.indicator_code.length * 11) % 100;
    if (h > 62) return;                                 // نحو ثلث المتطلبات بلا أدلة بعد
    const day = (i * 7) % 29 + 1, status = h < 38 ? 'approved' : h < 52 ? 'pending' : 'returned';
    const e = { id: evId++, requirement_id: r.id, title: `دليل ${r.indicator_code} — ${unitName(r.unit_code)}`, url: r.folder_url || 'https://drive.google.com/', evidence_type: 'document',
      note: null, status, review_note: status === 'returned' ? 'المحضر غير موقّع من جميع الأعضاء، يرجى رفع النسخة الموقعة والمختومة.' : null,
      submitted_by: 4, submitted_at: daysAgo(day, 9 + (i % 6)), reviewed_by: status === 'pending' ? null : 2, reviewed_at: status === 'pending' ? null : daysAgo(Math.max(0, day - 1), 13) };
    evidence.push(e);
    log(4, 'evidence.submit', 'evidence', e.id, { indicator: r.indicator_code, unit: r.unit_code }, e.submitted_at);
    if (status !== 'pending') log(2, 'evidence.' + status, 'evidence', e.id, { indicator: r.indicator_code, unit: r.unit_code }, e.reviewed_at);
  });
  audit.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  let me = null; const otps = {};
  const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, role_label: LABELS[u.role], requested_role: u.requested_role, unit_code: u.unit_code, unit_name: unitName(u.unit_code),
    title: u.title, status: u.status, verified: u.verified, must_change_pw: u.must_change_pw, last_login_at: u.last_login_at, created_at: u.created_at });
  const need = (...roles) => { if (!me) throw err(401, 'سجّل الدخول أولاً.'); if (roles.length && !roles.includes(me.role)) throw err(403, 'لا تملك صلاحية هذا الإجراء.'); return me; };
  const parentOf = (c) => units.find((u) => u.code === c)?.parent_code || null;
  const inScope = (r) => me.role !== 'unit' || [me.unit_code, parentOf(me.unit_code)].includes(r.unit_code);
  const evFor = (r) => evidence.filter((e) => e.requirement_id === r.id && (me.role !== 'auditor' || e.status === 'approved'));
  const userName = (id) => users.find((u) => u.id === id)?.name || null;

  function pwCheck(pw, email) {
    const bad = []; if (pw.length < 10) bad.push('10 أحرف'); if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) bad.push('حرف كبير وصغير');
    if (!/\d/.test(pw)) bad.push('رقم'); if (!/[^A-Za-z0-9]/.test(pw)) bad.push('رمز');
    const local = (email || '').split('@')[0].toLowerCase(); if (local.length >= 4 && pw.toLowerCase().includes(local)) bad.push('لا تحتوي اسم البريد');
    if (bad.length) throw err(422, 'كلمة المرور ضعيفة: ' + bad.join('، '), { field: 'password' });
  }
  function conf(list) {
    const req_total = list.length, req_done = list.filter((r) => evidence.some((e) => e.requirement_id === r.id && e.status === 'approved')).length;
    const ev = list.flatMap((r) => evidence.filter((e) => e.requirement_id === r.id));
    const ev_pending = ev.filter((e) => e.status === 'pending').length, ev_returned = ev.filter((e) => e.status === 'returned').length;
    return { req_total, req_done, ev_pending, ev_returned, pct: req_total ? Math.round(100 * req_done / req_total) : 0,
      conformity: req_total && req_done === req_total ? 'full' : (req_done > 0 || ev_pending > 0) ? 'partial' : 'none' };
  }
  const indRows = () => indicators.map((i) => { const rs = reqs.filter((r) => r.indicator_code === i.code && inScope(r)); return rs.length ? { code: i.code, standard_no: i.standard_no, standard_name: i.standard_name, element_no: i.element_no, text: i.text, visit_verdict: i.visit_verdict, ...conf(rs) } : null; }).filter(Boolean);
  const emailOk = (e) => /^[^@\s]+@uowa\.edu\.iq$/i.test(e || '');
  const tempPw = () => 'Tmp#' + Math.random().toString(36).slice(2, 8) + 'W' + (Math.floor(Math.random() * 90) + 10);
  const sendOtp = (email) => { const c = String(Math.floor(100000 + Math.random() * 900000)); otps[email] = c; setTimeout(() => window.dispatchEvent(new CustomEvent('uowa-demo-otp', { detail: { email, code: c } })), 600); };

  const routes = {
    'GET auth/csrf': () => ({ csrf: 'demo', user: me ? pub(me) : null }),
    'GET auth/me': () => ({ user: pub(need()) }),
    'POST auth/login': (b) => {
      const u = users.find((x) => x.email === String(b.email || '').toLowerCase().trim());
      if (!u || u.pw !== b.password) throw err(401, 'البريد أو كلمة المرور غير صحيحة.');
      if (!u.verified) { sendOtp(u.email); throw err(403, 'تحقق من بريدك أولاً، أرسلنا رمزاً جديداً.', { next: 'verify' }); }
      if (u.status === 'pending') throw err(403, 'حسابك بانتظار موافقة قسم ضمان الجودة.', { next: 'pending' });
      if (u.status === 'suspended') throw err(403, 'الحساب موقوف، راجع قسم ضمان الجودة.');
      u.last_login_at = now(); me = u; log(u.id, 'login', 'user', u.id); return { user: pub(u), csrf: 'demo' };
    },
    'POST auth/logout': () => { if (me) log(me.id, 'logout', 'user', me.id); me = null; return { ok: true }; },
    'POST auth/register': (b) => {
      const email = String(b.email || '').toLowerCase().trim();
      if (!emailOk(email)) throw err(422, 'التسجيل بالبريد الجامعي فقط (@uowa.edu.iq).', { field: 'email' });
      if (!b.name || String(b.name).trim().length < 3) throw err(422, 'اكتب الاسم الكامل.', { field: 'name' });
      if (!units.some((u) => u.code === b.unit_code)) throw err(422, 'اختر جهتك.', { field: 'unit_code' });
      pwCheck(String(b.password || ''), email);
      if (!users.some((u) => u.email === email)) {
        const u = { id: users.length + 1, email, name: b.name.trim(), role: 'unit', unit_code: b.unit_code, title: b.title || null, status: 'pending', verified: false,
          requested_role: LABELS[b.requested_role] ? b.requested_role : 'unit', must_change_pw: false, last_login_at: null, created_at: now(), failed_logins: 0, pw: b.password };
        users.push(u); log(u.id, 'user.register', 'user', u.id); sendOtp(email);
      }
      return { ok: true, message: 'إذا كان البريد مسجلاً فسيصلك رمز التحقق خلال دقائق.', next: 'verify' };
    },
    'POST auth/verify': (b) => {
      const email = String(b.email || '').toLowerCase(); if (!otps[email] || otps[email] !== String(b.code)) throw err(422, 'الرمز غير صحيح أو منتهي.');
      delete otps[email]; const u = users.find((x) => x.email === email); if (u) { u.verified = true; log(u.id, 'user.verify_email', 'user', u.id); }
      return { ok: true, status: u?.status || 'pending', message: u?.status === 'active' ? 'تم التحقق من بريدك، يمكنك الدخول الآن.' : 'تم التحقق من بريدك. حسابك بانتظار موافقة قسم ضمان الجودة.' };
    },
    'POST auth/resend': (b) => { const e = String(b.email || '').toLowerCase(); if (users.some((u) => u.email === e && !u.verified)) sendOtp(e); return { ok: true, message: 'إذا كان البريد مسجلاً فسيصلك رمز التحقق خلال دقائق.' }; },
    'POST auth/forgot': (b) => { const e = String(b.email || '').toLowerCase(); if (users.some((u) => u.email === e)) sendOtp(e); return { ok: true, message: 'إذا كان البريد مسجلاً فسيصلك رمز التحقق خلال دقائق.' }; },
    'POST auth/reset': (b) => {
      const e = String(b.email || '').toLowerCase(); if (otps[e] !== String(b.code)) throw err(422, 'الرمز غير صحيح أو منتهي.');
      pwCheck(String(b.password || ''), e); delete otps[e]; const u = users.find((x) => x.email === e); u.pw = b.password; u.failed_logins = 0; log(u.id, 'password.reset', 'user', u.id);
      return { ok: true, message: 'تم تغيير كلمة المرور، سجّل الدخول.' };
    },
    'POST auth/change-password': (b) => {
      const u = need(); if (b.current_password !== u.pw) throw err(422, 'كلمة المرور الحالية غير صحيحة.', { field: 'current_password' });
      pwCheck(String(b.password || ''), u.email); if (b.password === u.pw) throw err(422, 'اختر كلمة مرور مختلفة عن الحالية.');
      u.pw = b.password; u.must_change_pw = false; log(u.id, 'password.change', 'user', u.id); return { ok: true, user: pub(u) };
    },

    'GET units': () => ({ units: units.map(({ code, name, kind, parent_code }) => ({ code, name, kind, parent_code })) }),
    'GET indicators': () => { need(); return { indicators: indRows() }; },
    'GET indicator': (b, code) => {
      need(); const ind = indicators.find((i) => i.code === code); if (!ind) throw err(404, 'المؤشر غير موجود.');
      const out = { ...ind }; if (me.role === 'auditor') delete out.gap;
      const list = reqs.filter((r) => r.indicator_code === code && inScope(r)).map((r) => {
        const evs = evFor(r).map((e) => ({ ...e, submitted_by_name: userName(e.submitted_by), reviewed_by_name: userName(e.reviewed_by) })).sort((a, b) => (a.submitted_at < b.submitted_at ? 1 : -1));
        const o = { ...r, unit_name: unitName(r.unit_code), evidence: evs, done: evs.some((e) => e.status === 'approved') }; if (me.role === 'auditor') delete o.note; return o;
      });
      return { indicator: out, requirements: list };
    },
    'POST evidence': (b) => {
      need('unit', 'admin', 'qa'); const r = reqs.find((x) => x.id === Number(b.requirement_id)); if (!r) throw err(404, 'المتطلب غير موجود.');
      if (!inScope(r)) throw err(403, 'هذا المتطلب لجهة أخرى.');
      if (!/^https:\/\//i.test(b.url || '')) throw err(422, 'ضع رابطاً يبدأ بـ https (مثل رابط Google Drive).', { field: 'url' });
      if (!b.title || !String(b.title).trim()) throw err(422, 'اكتب عنوان الدليل.', { field: 'title' });
      const e = { id: evId++, requirement_id: r.id, title: String(b.title).trim(), url: b.url, evidence_type: b.evidence_type || 'document', note: b.note || null, status: 'pending', review_note: null, submitted_by: me.id, submitted_at: now(), reviewed_by: null, reviewed_at: null };
      evidence.push(e); log(me.id, 'evidence.submit', 'evidence', e.id, { indicator: r.indicator_code, unit: r.unit_code });
      return { ok: true, id: e.id, message: 'رُفع الدليل وهو بانتظار مراجعة قسم ضمان الجودة.' };
    },
    'POST review': (b, id) => {
      need('admin', 'qa'); const e = evidence.find((x) => x.id === Number(id)); if (!e) throw err(404, 'الدليل غير موجود.');
      if (!['approved', 'returned'].includes(b.decision)) throw err(422, 'قرار غير صالح.');
      if (b.decision === 'returned' && !String(b.review_note || '').trim()) throw err(422, 'اكتب سبب الإعادة.', { field: 'review_note' });
      Object.assign(e, { status: b.decision, review_note: b.review_note || null, reviewed_by: me.id, reviewed_at: now() });
      const r = reqs.find((x) => x.id === e.requirement_id); log(me.id, 'evidence.' + b.decision, 'evidence', e.id, { indicator: r.indicator_code, unit: r.unit_code }); return { ok: true };
    },
    'DELETE evidence': (b, id) => {
      need('unit', 'admin', 'qa'); const k = evidence.findIndex((x) => x.id === Number(id)); if (k < 0) throw err(404, 'الدليل غير موجود.');
      const e = evidence[k], r = reqs.find((x) => x.id === e.requirement_id);
      if (me.role !== 'admin' && (e.status === 'approved' || !inScope(r))) throw err(403, 'لا يمكن حذف دليل معتمد أو لجهة أخرى.');
      evidence.splice(k, 1); log(me.id, 'evidence.delete', 'evidence', e.id, { indicator: r.indicator_code, unit: r.unit_code }); return { ok: true };
    },
    'GET review-queue': () => {
      need('admin', 'qa');
      return { items: evidence.filter((e) => e.status === 'pending').sort((a, b) => (a.submitted_at > b.submitted_at ? 1 : -1)).map((e) => { const r = reqs.find((x) => x.id === e.requirement_id);
        return { id: e.id, title: e.title, url: e.url, evidence_type: e.evidence_type, note: e.note, submitted_at: e.submitted_at, indicator_code: r.indicator_code, required_text: r.required_text, criterion: r.criterion, unit_name: unitName(r.unit_code), unit_code: r.unit_code, submitted_by_name: userName(e.submitted_by) }; }) };
    },
    'GET stats': () => {
      need(); const rows = indRows(); const c = { full: 0, partial: 0, none: 0 }; const std = {}; let T = 0, D = 0;
      rows.forEach((i) => { c[i.conformity]++; const s = (std[i.standard_no] ??= { no: i.standard_no, name: i.standard_name, total: 0, done: 0, indicators: 0 }); s.total += i.req_total; s.done += i.req_done; s.indicators++; T += i.req_total; D += i.req_done; });
      const scoped = reqs.filter(inScope), ev = scoped.flatMap((r) => evidence.filter((e) => e.requirement_id === r.id));
      const days = []; for (let d = 29; d >= 0; d--) { const k = daysAgo(d).slice(0, 10); days.push({ date: k, count: ev.filter((e) => e.submitted_at.slice(0, 10) === k).length }); }
      const us = units.filter((u) => scoped.some((r) => r.unit_code === u.code)).map((u) => { const rs = scoped.filter((r) => r.unit_code === u.code), k = conf(rs); return { code: u.code, name: u.name, kind: u.kind, total: k.req_total, done: k.req_done, pending: k.ev_pending }; });
      return { conformity: c, overall_pct: T ? Math.round(1000 * D / T) / 10 : 0, requirements: { total: T, done: D },
        evidence: { total: ev.length, approved: ev.filter((e) => e.status === 'approved').length, pending: ev.filter((e) => e.status === 'pending').length, returned: ev.filter((e) => e.status === 'returned').length },
        standards: Object.values(std).sort((a, b) => a.no - b.no), timeline: days, units: us,
        users: ['admin', 'qa', 'presidency'].includes(me.role) ? { total: users.length, active: users.filter((u) => u.status === 'active').length, pending: users.filter((u) => u.status === 'pending').length } : null, indicators: rows.length };
    },
    'GET activity': () => {
      need(); if (me.role === 'auditor') return { items: [] };
      return { items: audit.filter((a) => /^(evidence|user\.(register|approve))/.test(a.action) && (me.role !== 'unit' || [me.unit_code, parentOf(me.unit_code)].includes(a.details.unit))).slice(0, 14)
        .map((a) => ({ action: a.action, user: userName(a.user_id), indicator: a.details.indicator || null, unit: a.details.unit || null, at: a.created_at })) };
    },
    'GET users': () => {
      need('admin');
      const list = [...users].sort((a, b) => (a.status === 'pending') === (b.status === 'pending') ? (a.created_at < b.created_at ? 1 : -1) : a.status === 'pending' ? -1 : 1);
      return { users: list.map((u) => ({ ...pub(u), failed_logins: u.failed_logins, locked: false, stats: { submitted: evidence.filter((e) => e.submitted_by === u.id).length, approved: evidence.filter((e) => e.submitted_by === u.id && e.status === 'approved').length } })), roles: LABELS };
    },
    'POST users': (b) => {
      need('admin'); const email = String(b.email || '').toLowerCase().trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err(422, 'البريد غير صالح.', { field: 'email' });
      if (users.some((u) => u.email === email)) throw err(409, 'البريد مسجل مسبقاً.', { field: 'email' });
      if (!LABELS[b.role]) throw err(422, 'دور غير صالح.'); if (b.role === 'unit' && !b.unit_code) throw err(422, 'حساب الجهة يحتاج تحديد الجهة.', { field: 'unit_code' });
      const t = tempPw(); const u = { id: users.length + 1, email, name: String(b.name || '').trim(), role: b.role, unit_code: b.unit_code || null, title: b.title || null, status: 'active', verified: true, requested_role: null, must_change_pw: true, last_login_at: null, created_at: now(), failed_logins: 0, pw: t };
      users.push(u); log(me.id, 'user.create', 'user', u.id, { role: u.role, unit: u.unit_code }); return { ok: true, id: u.id, temp_password: t, mailed: true };
    },
    'PATCH user': (b, id) => {
      need('admin'); const u = users.find((x) => x.id === Number(id)); if (!u) throw err(404, 'الحساب غير موجود.');
      if (u.id === me.id && (b.role !== 'admin' || b.status !== 'active')) throw err(422, 'لا يمكنك سحب صلاحيتك أو إيقاف حسابك.');
      if (b.role === 'unit' && !b.unit_code) throw err(422, 'حساب الجهة يحتاج تحديد الجهة.', { field: 'unit_code' });
      if (b.status === 'active' && !u.verified) throw err(422, 'لم يتحقق صاحب الحساب من بريده بعد.');
      const approve = u.status === 'pending' && b.status === 'active';
      Object.assign(u, { role: b.role, unit_code: b.unit_code || null, title: b.title || null, status: b.status }); if (approve) u.requested_role = null;
      log(me.id, approve ? 'user.approve' : 'user.update', 'user', u.id, { role: u.role, unit: u.unit_code }); return { ok: true };
    },
    'POST user-reset': (b, id) => { need('admin'); const u = users.find((x) => x.id === Number(id)); const t = tempPw(); u.pw = t; u.must_change_pw = true; log(me.id, 'user.reset_password', 'user', u.id); return { ok: true, temp_password: t, mailed: true }; },
    'GET audit': () => { need('admin'); return { items: audit.slice(0, 300).map((a) => ({ ...a, details: JSON.stringify(a.details), user_name: userName(a.user_id), user_email: users.find((u) => u.id === a.user_id)?.email || null })) }; },
  };

  function match(path, method) {
    let m;
    if ((m = path.match(/^indicators\/([\w-]+)$/))) return [`${method} indicator`, m[1]];
    if ((m = path.match(/^evidence\/(\d+)\/review$/))) return ['POST review', m[1]];
    if ((m = path.match(/^evidence\/(\d+)$/))) return [`${method} evidence`, m[1]];
    if ((m = path.match(/^users\/(\d+)\/reset$/))) return ['POST user-reset', m[1]];
    if ((m = path.match(/^users\/(\d+)$/))) return [`${method} user`, m[1]];
    return [`${method} ${path}`];
  }

  window.UOWA_DEMO = {
    info: { accounts: [
      { email: 'qa@uowa.edu.iq', password: PW, label: 'أدمن الجودة' }, { email: 'hussein.ha@uowa.edu.iq', password: PW, label: 'فريق الجودة' },
      { email: 'sci.assistant@uowa.edu.iq', password: PW, label: 'رئاسة الجامعة' }, { email: 'medicine.qa@uowa.edu.iq', password: PW, label: 'كلية الطب' },
      { email: 'auditor@uowa.edu.iq', password: PW, label: 'مدقق / مفتش' }] },
    async handle(path, method, body) {
      await new Promise((r) => setTimeout(r, 120 + Math.random() * 160));   // زمن استجابة واقعي
      const [key, arg] = match(path, method); const fn = routes[key];
      if (!fn) throw err(404, 'المسار غير موجود.');
      if (me && me.must_change_pw && !/^(GET auth\/(csrf|me)|POST auth\/(change-password|logout))$/.test(key)) throw err(428, 'غيّر كلمة المرور المؤقتة أولاً.');
      return fn(body || {}, arg);
    },
  };
})();
