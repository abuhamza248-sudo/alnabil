/**
 * منصة النبيل — خادم Google Sheets
 * ------------------------------------------------------------
 * 1) افتح Google Sheet جديد ← الإضافات (Extensions) ← Apps Script
 * 2) احذف أي كود موجود والصق هذا الملف كاملًا ثم احفظ
 * 3) اختر الدالة setup من القائمة العلوية واضغط "تشغيل" (Run) ووافق على الأذونات
 * 4) Deploy ← New deployment ← Web app
 *      Execute as: Me    |    Who has access: Anyone
 * 5) انسخ رابط الـ Web app والصقه في assets/config.js داخل API
 */

const TZ = 'Asia/Riyadh';
const SH = { students: 'الطلاب', plans: 'الخطط', results: 'النتائج', daily: 'الالتزام اليومي', settings: 'الإعدادات' };
const HEAD = {
  students: ['الاسم', 'جوال الطالب', 'جوال ولي الأمر', 'الحالة', 'المستوى', 'ملاحظات', 'تاريخ الإضافة'],
  plans: ['جوال الطالب', 'الاسم', 'أسئلة يوميًا', 'النسبة المطلوبة', 'محور التركيز', 'رسالة للطالب', 'آخر تعديل'],
  results: ['الوقت', 'التاريخ', 'جوال الطالب', 'الاسم', 'معرف الاختبار', 'الاختبار', 'القسم', 'المهارة', 'عدد الأسئلة', 'الصحيح', 'النسبة', 'المدة (ث)', 'تفاصيل'],
  daily: ['التاريخ', 'جوال الطالب', 'الاسم', 'الأسئلة', 'النسبة', 'المطلوب', 'الحالة', 'سلسلة الالتزام'],
  settings: ['المفتاح', 'القيمة', 'شرح']
};
const DEFAULT_SETTINGS = [
  ['ADMIN_PASS', 'غيّرني-' + Math.floor(Math.random() * 9000 + 1000), 'كلمة مرور لوحة المشرف — غيّرها'],
  ['TEACHER', 'أ. محمد نبيل العشري', 'اسم المعلم في الرسائل'],
  ['TG_TOKEN', '', 'توكن بوت تيليجرام (اختياري) لإشعاراتك'],
  ['TG_CHAT', '', 'رقم محادثتك في تيليجرام (يُملأ تلقائيًا، انظر الدليل)'],
  ['CHECK_HOUR', '21', 'ساعة المراجعة الليلية (0-23)'],
  ['ULTRAMSG_INSTANCE', '', 'اختياري: لإرسال واتساب تلقائي لأولياء الأمور (خدمة مدفوعة)'],
  ['ULTRAMSG_TOKEN', '', 'اختياري: توكن UltraMsg'],
  ['AUTO_PARENT', 'لا', 'نعم = إرسال تلقائي لولي الأمر كل ليلة (يتطلب UltraMsg)']
];

/* ================= الإعداد لأول مرة ================= */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SH).forEach(k => {
    let s = ss.getSheetByName(SH[k]);
    if (!s) s = ss.insertSheet(SH[k]);
    if (s.getLastRow() === 0) {
      s.appendRow(HEAD[k]);
      s.getRange(1, 1, 1, HEAD[k].length).setFontWeight('bold').setBackground('#0F2F55').setFontColor('#ffffff');
      s.setFrozenRows(1); s.setRightToLeft(true);
    }
  });
  const st = ss.getSheetByName(SH.settings);
  if (st.getLastRow() === 1) st.getRange(2, 1, DEFAULT_SETTINGS.length, 3).setValues(DEFAULT_SETTINGS);
  // أعمدة الجوال نصية حتى لا يضيع الصفر
  ss.getSheetByName(SH.students).getRange('B:C').setNumberFormat('@');
  ss.getSheetByName(SH.plans).getRange('A:A').setNumberFormat('@');
  ss.getSheetByName(SH.results).getRange('C:C').setNumberFormat('@');
  ss.getSheetByName(SH.daily).getRange('B:B').setNumberFormat('@');
  const d1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('ورقة1');
  if (d1 && ss.getSheets().length > 1) ss.deleteSheet(d1);
  installTrigger();
  SpreadsheetApp.getUi && Logger.log('تم الإعداد ✅ كلمة مرور المشرف في ورقة الإعدادات');
}
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'nightlyCheck') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightlyCheck').timeBased().atHour(+cfg('CHECK_HOUR') || 21).everyDays(1).inTimezone(TZ).create();
}

/* ================= أدوات ================= */
const today = () => Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
function prevDay(k) { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('00966') === 0) d = d.slice(5); else if (d.indexOf('966') === 0) d = d.slice(3);
  if (d.length === 9 && d[0] === '5') d = '0' + d;
  return d;
}
function sheet(k) { return SpreadsheetApp.getActive().getSheetByName(SH[k]); }
function rows(k) { const s = sheet(k); const n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, HEAD[k].length).getValues(); }
let _cfg = null;
function cfg(key) {
  if (!_cfg) { _cfg = {}; rows('settings').forEach(r => _cfg[r[0]] = String(r[1]).trim()); }
  return _cfg[key] || '';
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const fmtDate = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v);

function getStudents() {
  return rows('students').filter(r => r[1]).map(r => ({ name: String(r[0]), phone: normPhone(r[1]), parent: normPhone(r[2]), status: String(r[3] || 'مفعل').trim(), level: String(r[4] || '') }));
}
function getPlans() {
  const m = {};
  rows('plans').forEach(r => { if (r[0]) m[normPhone(r[0])] = { dailyQuestions: +r[2] || 0, targetPct: +r[3] || 0, focus: String(r[4] || ''), note: String(r[5] || '') }; });
  return m;
}
function getResults(phone, sinceDays) {
  const since = sinceDays ? Utilities.formatDate(new Date(Date.now() - sinceDays * 864e5), TZ, 'yyyy-MM-dd') : '';
  return rows('results').map(r => ({ ts: r[0] instanceof Date ? r[0].getTime() : r[0], date: fmtDate(r[1]), phone: normPhone(r[2]), name: r[3], testId: r[4], title: r[5], section: r[6], cat: r[7], total: +r[8], correct: +r[9], pct: +r[10], seconds: +r[11] }))
    .filter(r => (!phone || r.phone === phone) && (!since || r.date >= since));
}

/* ================= منطق الالتزام (مطابق للمنصة) ================= */
function dayStats(res, k) {
  const r = res.filter(x => x.date === k); let q = 0, c = 0;
  r.forEach(x => { q += x.total; c += x.correct; });
  return { tests: r.length, q: q, correct: c, pct: q ? Math.round(c / q * 100) : 0 };
}
function metPlan(st, plan) {
  if (!plan || !plan.dailyQuestions) return st.tests > 0;
  return st.q >= plan.dailyQuestions && st.pct >= (plan.targetPct || 0);
}
function streakOf(res, plan, k) {
  let n = 0; if (!metPlan(dayStats(res, k), plan)) k = prevDay(k);
  while (metPlan(dayStats(res, k), plan)) { n++; k = prevDay(k); }
  return n;
}

/* ================= واجهة المنصة ================= */
function doGet() { return out({ ok: true, name: 'Nabil API' }); }
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'login') return out(pack(normPhone(d.phone)));
    if (d.action === 'submit') return out(submit(d));
    if (d.action === 'admin') return out(admin(d));
    return out({ ok: false, error: 'طلب غير معروف' });
  } catch (err) { return out({ ok: false, error: 'خطأ في الخادم: ' + err.message }); }
}
function pack(phone) {
  const s = getStudents().find(x => x.phone === phone);
  if (!s) return { ok: false, error: 'هذا الرقم غير مسجل في المنصة. تواصل مع المعلم لتفعيل حسابك.' };
  if (s.status !== 'مفعل') return { ok: false, error: 'حسابك موقوف مؤقتًا. تواصل مع المعلم.' };
  return { ok: true, student: { name: s.name, phone: s.phone, level: s.level }, plan: getPlans()[phone] || null, results: getResults(phone, 120) };
}
function submit(d) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const phone = normPhone(d.phone), before = pack(phone);
    if (!before.ok) return before;
    const k = today(), wasMet = metPlan(dayStats(before.results, k), before.plan);
    const total = Math.max(0, Math.min(500, +d.total || 0)), correct = Math.max(0, Math.min(total, +d.correct || 0));
    const pct = total ? Math.round(correct / total * 100) : 0;
    sheet('results').appendRow([new Date(), k, phone, before.student.name, String(d.testId || ''), String(d.title || ''), String(d.section || ''), String(d.cat || ''), total, correct, pct, +d.seconds || 0, String(d.detail || '').slice(0, 500)]);
    const after = pack(phone);
    const st = dayStats(after.results, k);
    after.justMet = !wasMet && metPlan(st, after.plan);
    if (after.justMet) tg('✅ ' + after.student.name + ' أتمّ خطة اليوم\n' + st.q + ' سؤالًا بنسبة ' + st.pct + '٪ • سلسلة الالتزام: ' + streakOf(after.results, after.plan, k) + ' يوم');
    return after;
  } finally { lock.releaseLock(); }
}

/* ================= المشرف ================= */
function admin(d) {
  if (!d.pass || d.pass !== cfg('ADMIN_PASS')) { Utilities.sleep(800); return { ok: false, error: 'كلمة المرور غير صحيحة' }; }
  if (d.op === 'addStudent') {
    const p = normPhone(d.phone);
    if (!/^05\d{8}$/.test(p)) return { ok: false, error: 'رقم غير صحيح' };
    if (getStudents().some(s => s.phone === p)) return { ok: false, error: 'الرقم مسجل مسبقًا: ' + p };
    sheet('students').appendRow([String(d.name || '').trim(), p, normPhone(d.parent), 'مفعل', String(d.level || ''), '', new Date()]);
  } else if (d.op === 'setStatus') {
    const s = sheet('students'), r = rows('students');
    for (let i = 0; i < r.length; i++) if (normPhone(r[i][1]) === normPhone(d.phone)) s.getRange(i + 2, 4).setValue(d.status);
  } else if (d.op === 'setPlan') {
    const p = normPhone(d.phone), s = sheet('plans'), r = rows('plans');
    const st = getStudents().find(x => x.phone === p);
    const row = [p, st ? st.name : '', +d.dailyQuestions || 0, +d.targetPct || 0, String(d.focus || ''), String(d.note || ''), new Date()];
    let i = r.findIndex(x => normPhone(x[0]) === p);
    if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]); else s.appendRow(row);
  }
  const plans = getPlans();
  return { ok: true, date: today(), students: getStudents().map(s => Object.assign(s, { plan: plans[s.phone] || null })), results: getResults('', 60) };
}

/* ================= المراجعة الليلية ================= */
function nightlyCheck() {
  const k = today(), plans = getPlans(), res = getResults('', 60);
  const lines = { ok: [], mid: [], no: [] }, out = [];
  getStudents().filter(s => s.status === 'مفعل').forEach(s => {
    const r = res.filter(x => x.phone === s.phone), P = plans[s.phone], st = dayStats(r, k);
    const met = metPlan(st, P), state = met ? 'ملتزم' : st.tests ? 'جزئي' : 'لم يبدأ', streak = streakOf(r, P, k);
    out.push([k, s.phone, s.name, st.q, st.pct, P ? P.dailyQuestions + ' / ' + P.targetPct + '٪' : '-', state, streak]);
    (met ? lines.ok : st.tests ? lines.mid : lines.no).push(s.name + (st.tests ? ' (' + st.q + ' س • ' + st.pct + '٪)' : ''));
    if (cfg('AUTO_PARENT') === 'نعم' && s.parent) whatsapp(s.parent, parentMsg(s.name, state, st, P, streak));
  });
  if (out.length) sheet('daily').getRange(sheet('daily').getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
  tg('📊 تقرير ' + k + '\n\n✅ ملتزمون (' + lines.ok.length + '):\n' + (lines.ok.join('\n') || '—') +
     '\n\n⏳ جزئي (' + lines.mid.length + '):\n' + (lines.mid.join('\n') || '—') +
     '\n\n💤 لم يبدأوا (' + lines.no.length + '):\n' + (lines.no.join('\n') || '—'));
}
function parentMsg(name, state, st, P, streak) {
  const sign = '\n\n' + cfg('TEACHER') + ' — منصة النبيل';
  if (state === 'ملتزم') return 'السلام عليكم ولي أمر الطالب ' + name + ' 🌟\nأتمّ ابنكم خطة التدريب اليوم: ' + st.q + ' سؤالًا بنسبة ' + st.pct + '٪. سلسلة الالتزام: ' + streak + ' يوم.' + sign;
  if (state === 'جزئي') return 'السلام عليكم ولي أمر الطالب ' + name + '\nبدأ ابنكم التدريب اليوم ولم يُتمّ الخطة: ' + st.q + ' من ' + (P ? P.dailyQuestions : '-') + ' سؤالًا.' + sign;
  return 'السلام عليكم ولي أمر الطالب ' + name + '\nلم يبدأ ابنكم خطة التدريب اليوم. نرجو متابعته وتشجيعه.' + sign;
}

/* ================= الإشعارات ================= */
function tg(text) {
  const t = cfg('TG_TOKEN'), c = cfg('TG_CHAT'); if (!t || !c) return;
  try { UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', { method: 'post', payload: { chat_id: c, text: text }, muteHttpExceptions: true }); } catch (e) {}
}
function whatsapp(phone, text) {
  const i = cfg('ULTRAMSG_INSTANCE'), t = cfg('ULTRAMSG_TOKEN'); if (!i || !t) return;
  const to = '+966' + normPhone(phone).slice(1);
  try { UrlFetchApp.fetch('https://api.ultramsg.com/' + i + '/messages/chat', { method: 'post', payload: { token: t, to: to, body: text }, muteHttpExceptions: true }); } catch (e) {}
}
/** بعد إنشاء البوت وإرسال أي رسالة له، شغّل هذه الدالة مرة واحدة لحفظ رقم محادثتك */
function linkTelegram() {
  const t = cfg('TG_TOKEN'); if (!t) throw new Error('ضع TG_TOKEN في ورقة الإعدادات أولًا');
  const r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/getUpdates').getContentText());
  const m = (r.result || []).reverse().find(u => u.message);
  if (!m) throw new Error('أرسل أي رسالة للبوت من تيليجرام ثم أعد التشغيل');
  const s = sheet('settings'), rr = rows('settings');
  rr.forEach((x, i) => { if (x[0] === 'TG_CHAT') s.getRange(i + 2, 2).setValue(String(m.message.chat.id)); });
  _cfg = null; tg('🎉 تم ربط منصة النبيل بتيليجرام بنجاح');
}
