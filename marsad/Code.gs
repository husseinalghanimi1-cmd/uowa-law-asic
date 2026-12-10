/**
 * مرصد وارث للاعتماد المؤسسي – خادم المزامنة التلقائية (Google Apps Script)
 * الخطوات:
 * 1) أنشئ Google Sheet باسم «مرصد الاعتماد – المزامنة» من حساب الجامعة.
 * 2) Extensions > Apps Script، الصق هذا الملف واحفظه.
 * 3) Deploy > New deployment > Web app:
 *      Execute as: Me    |   Who has access: Anyone
 * 4) انسخ رابط Web app وضعه في index.html في السطر:
 *      const SYNC_URL="";   ←   const SYNC_URL="https://script.google.com/macros/s/.../exec";
 */
const KINDS = ['up', 'v', 'ev', 'done', 'note', 'log'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('items');
  if (!sh) {
    sh = ss.insertSheet('items');
    sh.appendRow(['id', 'kind', 'k', 'val', 'at', 'by']);
  }
  return sh;
}

function doGet() {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const out = rows.filter(r => r[0]).map(r => {
    let val = null;
    try { val = JSON.parse(r[3]); } catch (e) {}
    return { id: r[0], kind: r[1], k: r[2], val: val, at: r[4], by: r[5] };
  });
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const o = JSON.parse(e.postData.contents);
    if (!o || !o.id || KINDS.indexOf(o.kind) < 0) throw new Error('bad row');
    const val = JSON.stringify(o.val || null);
    if (val.length > 5000) throw new Error('too large');
    const sh = sheet_();
    const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]);
    const row = [String(o.id).slice(0, 200), o.kind, String(o.k || '').slice(0, 200), val, Number(o.at) || Date.now(), String(o.by || '').slice(0, 20)];
    const i = ids.indexOf(row[0]);
    if (i > 0) sh.getRange(i + 1, 1, 1, 6).setValues([row]); else sh.appendRow(row);
    return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
