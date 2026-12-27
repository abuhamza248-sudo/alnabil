/* منصة النبيل: يُلصق مرة واحدة فقط، وبعدها يقرأ السكربت كل تحديث من جيت هاب وحده */
const SRC = 'https://raw.githubusercontent.com/abuhamza248-sudo/alnabil/main/apps-script/Code.gs';

function load_() {
  const cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
  const run = src => eval(src + '\n;({ setup, doGet, doPost, nightlyCheck, morningReport, linkTelegram })');
  const saved = () => { let s = ''; for (let i = 0; i < +props.getProperty('n'); i++) s += props.getProperty('c' + i); return s; };
  const hit = cache.get('src');
  if (hit) return run(hit);
  let app = null, src = '';
  try { src = UrlFetchApp.fetch(SRC).getContentText('UTF-8'); app = run(src); } catch (e) { app = null; }
  if (!app) { src = saved(); if (!src) throw new Error('تعذر تحميل السكربت من جيت هاب'); app = run(src); } // آخر نسخة سليمة
  else if (src !== saved()) {
    const o = {}, n = Math.ceil(src.length / 2500);
    for (let i = 0; i < n; i++) o['c' + i] = src.substr(i * 2500, 2500);
    o.n = String(n); props.setProperties(o);
  }
  try { cache.put('src', src, 300); } catch (e) {}
  return app;
}
function safe_(f) {
  try { return f(load_()); }
  catch (e) { return ContentService.createTextOutput(JSON.stringify({ ok: false, retry: true, error: 'خطأ في الخادم: ' + e.message })).setMimeType(ContentService.MimeType.JSON); }
}
function doGet(e) { return safe_(a => a.doGet(e)); }
function doPost(e) { return safe_(a => a.doPost(e)); }
function setup() { load_().setup(); }
function nightlyCheck() { load_().nightlyCheck(); }
function morningReport() { load_().morningReport(); }
function linkTelegram() { load_().linkTelegram(); }
function permissions_() { SpreadsheetApp.getActive(); ScriptApp.getProjectTriggers(); ScriptApp.newTrigger(''); } // ليطلب جوجل الأذونات اللازمة
