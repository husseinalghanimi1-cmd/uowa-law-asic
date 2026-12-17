/* الاتصال بالواجهة البرمجية: JSON + رمز CSRF + الجلسة عبر كعكة httpOnly */
'use strict';

const BASE = (document.querySelector('meta[name="api-base"]')?.content || 'api').replace(/\/$/, '');
let csrfToken = '';

export class ApiError extends Error {
  constructor(status, data) { super(data?.error || 'تعذر الاتصال بالخادم.'); this.status = status; this.data = data || {}; }
}

/** تنفيذ طلب. في وضع العرض التجريبي يُحوَّل إلى المحاكي داخل المتصفح. */
export async function api(path, { method = 'GET', body } = {}) {
  if (window.UOWA_DEMO) {
    try { return await window.UOWA_DEMO.handle(path, method, body ? JSON.parse(JSON.stringify(body)) : undefined); }
    catch (e) { throw new ApiError(e.status || 500, e.data || { error: e.message }); }
  }
  const res = await fetch(`${BASE}/${path}`, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken, Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* استجابة غير JSON */ }
  if (data?.csrf) csrfToken = data.csrf;
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export async function boot() {
  const d = await api('auth/csrf');
  csrfToken = d.csrf || csrfToken;
  return d.user;
}
