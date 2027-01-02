/**
 * منصة النبيل — خادم Google Sheets
 * لا تلصق هذا الملف في جوجل. الصق Loader.gs مرة واحدة، وهو يقرأ هذا الملف من جيت هاب ويتحدث وحده خلال دقائق.
 * ------------------------------------------------------------
 * 1) افتح Google Sheet جديد ← الإضافات (Extensions) ← Apps Script
 * 2) احذف أي كود موجود والصق ملف Loader.gs كاملًا ثم احفظ
 * 3) اختر الدالة setup من القائمة العلوية واضغط "تشغيل" (Run) ووافق على الأذونات
 * 4) Deploy ← New deployment ← Web app
 *      Execute as: Me    |    Who has access: Anyone
 * 5) انسخ رابط الـ Web app والصقه في assets/config.js داخل API
 */

const TZ = 'Asia/Riyadh';
const SH = { students: 'الطلاب', plans: 'الخطط', results: 'النتائج', mistakes: 'الأخطاء', daily: 'الالتزام اليومي', settings: 'الإعدادات' };
const HEAD = {
  students: ['الاسم', 'جوال الطالب', 'جوال ولي الأمر', 'الحالة', 'المستوى', 'ملاحظات', 'تاريخ الإضافة'],
  plans: ['جوال الطالب', 'الاسم', 'أسئلة يوميًا', 'النسبة المطلوبة', 'محور التركيز', 'رسالة للطالب', 'آخر تعديل', 'اختبارات التأسيس', 'اختبارات منفردة', 'اختبارات مجمعة', 'تناظر', 'إكمال', 'خطأ سياقي', 'مفردة شاذة', 'استيعاب', 'بداية المتأخرات'],
  results: ['الوقت', 'التاريخ', 'جوال الطالب', 'الاسم', 'معرف الاختبار', 'الاختبار', 'القسم', 'المهارة', 'عدد الأسئلة', 'الصحيح', 'النسبة', 'المدة (ث)', 'تفاصيل'],
  mistakes: ['الوقت', 'التاريخ', 'جوال الطالب', 'الاسم', 'نوع السؤال', 'السؤال', 'اختيار الطالب', 'الإجابة الصحيحة', 'السبب', 'النتيجة', 'الاختبار', 'رمز السؤال', 'بيانات السؤال'],
  daily: ['التاريخ', 'جوال الطالب', 'الاسم', 'الأسئلة', 'النسبة', 'المطلوب', 'الحالة', 'سلسلة الالتزام'],
  settings: ['المفتاح', 'القيمة', 'شرح']
};
const DEFAULT_SETTINGS = [
  ['ADMIN_PASS', 'غيّرني-' + Math.floor(Math.random() * 9000 + 1000), 'كلمة مرور لوحة المشرف — غيّرها'],
  ['TEACHER', 'أ. محمد نبيل العشري', 'اسم المعلم في الرسائل'],
  ['TG_TOKEN', '', 'توكن بوت تيليجرام (اختياري) لإشعاراتك'],
  ['TG_CHAT', '', 'رقم محادثتك في تيليجرام (يُملأ تلقائيًا، انظر الدليل)'],
  ['CHECK_HOUR', '21', 'ساعة المراجعة الليلية (0-23)'],
  ['REPORT_HOUR', '7', 'ساعة تقارير الصباح عن اليوم السابق (0-23)، ثم شغّل setup بعد تغييرها'],
  ['ULTRAMSG_INSTANCE', '', 'اختياري: لإرسال واتساب تلقائي لأولياء الأمور (خدمة مدفوعة)'],
  ['ULTRAMSG_TOKEN', '', 'اختياري: توكن UltraMsg'],
  ['AUTO_PARENT', 'لا', 'نعم = إرسال تلقائي لولي الأمر كل ليلة (يتطلب UltraMsg)']
];

/* ================= الإعداد لأول مرة ================= */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SH).forEach(k => {
    const s = ss.getSheetByName(SH[k]) || ss.insertSheet(SH[k]);
    if (s.getLastRow() === 0) initSheet(s, k);
  });
  const st = ss.getSheetByName(SH.settings);
  if (st.getLastRow() === 1) st.getRange(2, 1, DEFAULT_SETTINGS.length, 3).setValues(DEFAULT_SETTINGS);
  else { // تحديث نسخة قديمة: أضف الإعدادات الجديدة فقط دون لمس قيمك
    const have = rows('settings').map(x => String(x[0]));
    DEFAULT_SETTINGS.filter(x => have.indexOf(x[0]) < 0).forEach(x => st.appendRow(x));
  }
  _cfg = null;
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
function initSheet(s, k) {
  s.appendRow(HEAD[k]);
  s.getRange(1, 1, 1, HEAD[k].length).setFontWeight('bold').setBackground('#0F2F55').setFontColor('#ffffff');
  s.setFrozenRows(1); s.setRightToLeft(true);
  if (k === 'mistakes') s.getRange('B:M').setNumberFormat('@');
}
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => { if (['nightlyCheck', 'morningReport'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightlyCheck').timeBased().atHour(+cfg('CHECK_HOUR') || 21).everyDays(1).inTimezone(TZ).create();
  const h = cfg('REPORT_HOUR');
  ScriptApp.newTrigger('morningReport').timeBased().atHour(h === '' || isNaN(+h) ? 7 : +h).nearMinute(0).everyDays(1).inTimezone(TZ).create();
}

/* ================= أدوات ================= */
const today = () => Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
function prevDay(k) { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
function addDays(k, n) { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('00966') === 0) d = d.slice(5); else if (d.indexOf('966') === 0) d = d.slice(3);
  if (d.length === 9 && d[0] === '5') d = '0' + d;
  return d;
}
function sheet(k) {
  const ss = SpreadsheetApp.getActive(); let s = ss.getSheetByName(SH[k]);
  if (!s) { s = ss.insertSheet(SH[k]); initSheet(s, k); }
  return s;
}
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
  rows('plans').forEach(r => { if (r[0]) m[normPhone(r[0])] = { dailyQuestions: +r[2] || 0, targetPct: +r[3] || 0, focus: String(r[4] || ''), note: String(r[5] || ''), found: +r[7] || 0, single: +r[8] || 0, group: +r[9] || 0, tanazor: +r[10] || 0, ikmal: +r[11] || 0, khata: +r[12] || 0, shaz: +r[13] || 0, istiab: +r[14] || 0, since: r[15] ? fmtDate(r[15]) : PLAN_START }; });
  return m;
}
function getResults(phone, sinceDays) {
  const since = sinceDays ? Utilities.formatDate(new Date(Date.now() - sinceDays * 864e5), TZ, 'yyyy-MM-dd') : '';
  return rows('results').map(r => ({ ts: r[0] instanceof Date ? r[0].getTime() : r[0], date: fmtDate(r[1]), phone: normPhone(r[2]), name: r[3], testId: r[4], title: r[5], section: r[6], cat: r[7], total: +r[8], correct: +r[9], pct: +r[10], seconds: +r[11] }))
    .filter(r => (!phone || r.phone === phone) && (!since || r.date >= since));
}

/* ================= منطق الالتزام (مطابق للمنصة) ================= */
/* خطة بعدد الاختبارات: تأسيس، ومنفردة (القسم وحده)، ومجمعة (كل ١٠ أقسام). إعادة الاختبار نفسه في اليوم تُحسب مرة واحدة */
const PLAN_START = '2027-01-02'; // من هذا اليوم تُحسب المتأخرات، ولا يُحسب الاختبار المعاد
/* المفتاح، الاسم، عدد الاختبارات الموجودة من هذا النوع */
const PLAN_KEYS = [['found', 'التأسيس', 165], ['tanazor', 'التناظر', 42], ['ikmal', 'الإكمال', 25], ['khata', 'الخطأ السياقي', 25], ['shaz', 'المفردة الشاذة', 8], ['istiab', 'الاستيعاب', 65], ['single', 'المنفردة', 233], ['group', 'المجمعة', 24]];
const planTotal = t => (PLAN_KEYS.filter(k => k[0] === t)[0] || [0, 0, 1e9])[2];
function typesOf(x) {
  const id = String(x.testId || '');
  if (id.indexOf('qudrat-') === 0) return ['found', id.slice(7)];
  return id.indexOf('combined-') === 0 ? [String(x.title || '').indexOf(' — ') < 0 ? 'group' : 'single'] : [];
}
/** ما أُنجز كل يوم من كل نوع، وما حُل في الدورة الحالية (تبدأ دورة جديدة بعد إنهاء النوع كله) */
function planCount(results) {
  const days = {}, seen = {}, size = {}, once = {};
  results.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).forEach(x => {
    const unit = x.testId + '|' + x.title;
    typesOf(x).forEach(t => {
      const key = x.date + '|' + t + '|' + unit; if (once[key]) return; once[key] = 1;
      if (!seen[t]) { seen[t] = {}; size[t] = 0; }
      if (seen[t][unit] && x.date >= PLAN_START) return;
      if (!seen[t][unit]) { seen[t][unit] = 1; if (++size[t] >= planTotal(t)) { seen[t] = {}; size[t] = 0; } }
      if (!days[x.date]) days[x.date] = {};
      days[x.date][t] = (days[x.date][t] || 0) + 1;
    });
  });
  return { days: days, seen: seen };
}
/** المتأخرات: نقص كل يوم منذ البداية يتراكم، وما زاد عن مطلوب اليوم يسدده */
function lateOf(results, plan, today) {
  if (!byTests(plan)) return [];
  const days = planCount(results).days, since = plan.since > PLAN_START ? plan.since : PLAN_START;
  return PLAN_KEYS.filter(k => +plan[k[0]] > 0).map(k => {
    const need = +plan[k[0]], done = d => (days[d] || {})[k[0]] || 0; let debt = 0;
    for (let t = Date.parse(since + 'T12:00:00Z'), d = since; d < today; t += 864e5, d = new Date(t).toISOString().slice(0, 10)) debt = Math.max(0, debt + need - done(d));
    return { key: k[0], label: k[1], n: Math.max(0, debt - Math.max(0, done(today) - need)) };
  }).filter(x => x.n);
}
const lateSum = L => L.reduce((a, x) => a + x.n, 0);
function byTests(plan) { return !!plan && PLAN_KEYS.some(k => +plan[k[0]] > 0); }
function planParts(st, plan) { return PLAN_KEYS.filter(k => +plan[k[0]] > 0).map(k => ({ label: k[1], need: +plan[k[0]], done: st.n[k[0]] })); }
function planSum(st, plan) { const p = planParts(st, plan); return { done: p.reduce((a, x) => a + Math.min(x.done, x.need), 0), need: p.reduce((a, x) => a + x.need, 0) }; }
/** «التأسيس ١ من ٢، المنفردة ٠ من ٣»، أو عدد الأسئلة في الخطط القديمة */
function planText(st, P) { return byTests(P) ? planParts(st, P).map(x => x.label + ' ' + x.done + ' من ' + x.need).join('، ') : P && P.dailyQuestions ? st.q + ' من ' + P.dailyQuestions + ' سؤالًا' : ''; }
function planNeed(P) { return byTests(P) ? PLAN_KEYS.filter(k => +P[k[0]] > 0).map(k => k[1] + ' ' + P[k[0]]).join('، ') : P && P.dailyQuestions ? P.dailyQuestions + ' سؤالًا' : ''; }
function dayStats(res, k) {
  const r = res.filter(x => x.date === k); let q = 0, c = 0;
  r.forEach(x => { q += x.total; c += x.correct; });
  const day = planCount(res).days[k] || {}, n = {};
  PLAN_KEYS.forEach(p => n[p[0]] = day[p[0]] || 0);
  return { n: n, tests: r.length, q: q, correct: c, pct: q ? Math.round(c / q * 100) : 0 };
}
function metPlan(st, plan) {
  if (byTests(plan)) return planParts(st, plan).every(x => x.done >= x.need) && st.pct >= (plan.targetPct || 0);
  if (!plan || !plan.dailyQuestions) return st.tests > 0;
  return st.q >= plan.dailyQuestions && st.pct >= (plan.targetPct || 0);
}
function streakOf(res, plan, k) {
  let n = 0; if (!metPlan(dayStats(res, k), plan)) k = prevDay(k);
  while (metPlan(dayStats(res, k), plan)) { n++; k = prevDay(k); }
  return n;
}

/* ================= سجل الأخطاء =================
 * كل خطأ يُضاف سطرًا ولا يُحذف. المراجعة بعد يوم، ثم ٣ أيام، ثم ٧ أيام للتثبيت.
 * إجابتان صحيحتان في موعدهما = «صُحّح»، وأي خطأ جديد في السؤال يعيده من البداية. */
const WRONG = 'خطأ', FIXED = 'أجاب صحيحًا';
const KIND_ORDER = ['تناظر لفظي', 'إكمال الجمل', 'الخطأ السياقي', 'المفردة الشاذة', 'استيعاب المقروء'];
const txt = (v, n) => String(v == null ? '' : v).slice(0, n).replace(/^\s*[=+]/, ' $&'); // يمنع تفسير النص كمعادلة
function getEvents(phone) {
  const s = sheet('mistakes'), n = s.getLastRow(); if (n < 2) return [];
  return s.getRange(2, 1, n - 1, 12).getValues().map((r, i) => ({ row: i + 2, ts: r[0] instanceof Date ? r[0].getTime() : 0, date: fmtDate(r[1]), phone: normPhone(r[2]), kind: String(r[4]), q: String(r[5]), chose: String(r[6]), right: String(r[7]), why: String(r[8]), wrong: r[9] === WRONG, h: String(r[11]) }))
    .filter(e => !phone || e.phone === phone);
}
/** يحوّل أحداث طالب واحد إلى حالة كل سؤال */
function missState(events) {
  const m = {};
  events.forEach(e => {
    let x = m[e.h];
    if (e.wrong) {
      if (!x) x = m[e.h] = { h: e.h, n: 0, okDays: [] };
      x.n++; x.lvl = 0; x.last = e.date; x.ts = e.ts; x.due = addDays(e.date, 1); x.row = e.row;
      x.kind = e.kind; x.q = e.q; x.chose = e.chose; x.right = e.right; x.why = e.why;
    } else if (x && x.lvl < 3 && e.date >= x.due) {
      x.lvl++; x.okDays.push(e.date); x.due = addDays(e.date, x.lvl === 1 ? 3 : 7);
    }
  });
  return Object.keys(m).map(h => m[h]);
}
const isOpen = x => x.lvl < 2;
function missCounts(phone) {
  const ev = getEvents(phone), L = missState(ev), k = today();
  return { v: ev.length, all: L.length, open: L.filter(isOpen).length, due: L.filter(x => x.lvl < 3 && x.due <= k).length };
}
function mistakes(d) {
  const p = pack(normPhone(d.phone)); if (!p.ok) return p;
  const ev = getEvents(p.student.phone), L = missState(ev);
  const data = L.length ? sheet('mistakes').getRange(1, 13, sheet('mistakes').getLastRow(), 1).getValues() : [];
  const items = L.map(x => {
    let q = null; try { q = JSON.parse(data[x.row - 1][0]); } catch (e) {}
    return { h: x.h, kind: x.kind, n: x.n, lvl: x.lvl, last: x.last, ts: x.ts, due: x.due, chose: x.chose, q: q };
  }).filter(x => x.q && Array.isArray(x.q.o));
  return { ok: true, v: ev.length, items: items };
}
function saveMistakes(d, phone, name, k) {
  const now = new Date(), title = txt(d.title, 200), out = [];
  (Array.isArray(d.miss) ? d.miss : []).slice(0, 3000).forEach(m => {
    if (!m || !m.h || !m.q || !Array.isArray(m.q.o)) return;
    const q = m.q, data = JSON.stringify(q); if (data.length > 20000) return;
    const text = (q.pt ? '(نص: ' + q.pt + ') ' : '') + (q.s || String(q.t || '').replace(/\[[^\]]*\]/g, '……'));
    out.push([now, k, phone, name, txt(m.kind, 60), txt(text, 1500), txt(m.chose, 500), txt(q.o[q.c], 500), txt(q.x, 1500), WRONG, title, txt(m.h, 40), data]);
  });
  (Array.isArray(d.fix) ? d.fix : []).slice(0, 3000).forEach(h => out.push([now, k, phone, name, '', '', '', '', '', FIXED, title, txt(h, 40), '']));
  if (out.length) { const s = sheet('mistakes'); s.getRange(s.getLastRow() + 1, 1, out.length, out[0].length).setValues(out); }
}

/* ================= واجهة المنصة ================= */
function doGet() { return out({ ok: true, name: 'Nabil API', v: 4 }); }
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'login') { const p = pack(normPhone(d.phone)); if (p.ok) p.miss = missCounts(p.student.phone); return out(p); }
    if (d.action === 'mistakes') return out(mistakes(d));
    if (d.action === 'submit') return out(submit(d));
    if (d.action === 'admin') return out(admin(d));
    return out({ ok: false, error: 'طلب غير معروف' });
  } catch (err) { return out({ ok: false, error: 'خطأ في الخادم: ' + err.message }); }
}
function pack(phone) {
  const s = getStudents().find(x => x.phone === phone);
  if (!s) return { ok: false, error: 'هذا الرقم غير مسجل في المنصة. تواصل مع المعلم لتفعيل حسابك.' };
  if (s.status !== 'مفعل') return { ok: false, error: 'حسابك موقوف مؤقتًا. تواصل مع المعلم.' };
  return { ok: true, student: { name: s.name, phone: s.phone, level: s.level }, plan: getPlans()[phone] || null, results: getResults(phone, 400) };
}
function submit(d) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, retry: true, error: 'الخادم مزدحم، وستُرسل النتيجة تلقائيًا لاحقًا.' };
  try {
    const phone = normPhone(d.phone), before = pack(phone);
    if (!before.ok) return before;
    // نتيجة أعيد إرسالها بعد انقطاع: إن كانت محفوظة فلا تُكتب مرتين
    const rid = /^[a-z0-9]{8,30}$/.test(d.rid || '') ? '#' + d.rid : '';
    if (rid && d.again && rows('results').some(r => String(r[12]).slice(-rid.length) === rid)) { before.miss = missCounts(phone); return before; }
    const k = today(), wasMet = metPlan(dayStats(before.results, k), before.plan);
    const total = Math.max(0, Math.min(3000, +d.total || 0)), correct = Math.max(0, Math.min(total, +d.correct || 0));
    const pct = total ? Math.round(correct / total * 100) : 0;
    sheet('results').appendRow([new Date(), k, phone, before.student.name, String(d.testId || ''), String(d.title || ''), String(d.section || ''), String(d.cat || ''), total, correct, pct, +d.seconds || 0, String(d.detail || '').slice(0, 460) + (rid ? ' ' + rid : '')]);
    saveMistakes(d, phone, before.student.name, k);
    const after = pack(phone);
    after.miss = missCounts(phone);
    const st = dayStats(after.results, k);
    after.justMet = !wasMet && metPlan(st, after.plan);
    if (after.justMet) tg('✅ ' + after.student.name + ' أتمّ خطة اليوم\n' + st.q + ' سؤالًا بنسبة ' + st.pct + '٪ • سلسلة الالتزام: ' + streakOf(after.results, after.plan, k) + ' يوم');
    return after;
  } finally { lock.releaseLock(); }
}

/* ================= المشرف ================= */
function admin(d) {
  if (!d.pass || d.pass !== cfg('ADMIN_PASS')) { Utilities.sleep(800); return { ok: false, error: 'كلمة المرور غير صحيحة' }; }
  if (d.op === 'errors') return { ok: true, events: getEvents(normPhone(d.phone)).filter(e => e.wrong).map(e => ({ date: e.date, h: e.h, kind: e.kind, q: e.q, chose: e.chose, right: e.right, why: e.why })) };
  if (d.op === 'reports') return Object.assign({ ok: true }, buildReports(/^\d{4}-\d\d-\d\d$/.test(d.date) ? d.date : prevDay(today())));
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
    const row = [p, st ? st.name : '', +d.dailyQuestions || 0, +d.targetPct || 0, String(d.focus || ''), String(d.note || ''), new Date(), +d.found || 0, +d.single || 0, +d.group || 0];
    let i = r.findIndex(x => normPhone(x[0]) === p);
    row.push(+d.tanazor || 0, +d.ikmal || 0, +d.khata || 0, +d.shaz || 0, +d.istiab || 0, i < 0 ? today() : r[i][15] ? fmtDate(r[i][15]) : PLAN_START);
    if (!s.getRange(1, HEAD.plans.length).getValue()) s.getRange(1, 1, 1, HEAD.plans.length).setValues([HEAD.plans]); // شيت قديم: أضف عناوين الأعمدة الجديدة
    if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]); else s.appendRow(row);
  }
  const plans = getPlans();
  return { ok: true, testPlans: true, typePlans: true, date: today(), students: getStudents().map(s => Object.assign(s, { plan: plans[s.phone] || null })), results: getResults('', 400) };
}

/* ================= المراجعة الليلية ================= */
function nightlyCheck() {
  const k = today(), plans = getPlans(), res = getResults('', 60);
  const lines = { ok: [], mid: [], no: [] }, out = [];
  getStudents().filter(s => s.status === 'مفعل').forEach(s => {
    const r = res.filter(x => x.phone === s.phone), P = plans[s.phone], st = dayStats(r, k);
    const met = metPlan(st, P), state = met ? 'ملتزم' : st.tests ? 'جزئي' : 'لم يبدأ', streak = streakOf(r, P, k);
    out.push([k, s.phone, s.name, st.q, st.pct, P ? (byTests(P) ? planNeed(P) : P.dailyQuestions) + ' / ' + P.targetPct + '٪' : '-', state, streak]);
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
  if (state === 'جزئي') return 'السلام عليكم ولي أمر الطالب ' + name + '\nبدأ ابنكم التدريب اليوم ولم يُتمّ الخطة: ' + (planText(st, P) || st.q + ' سؤالًا') + '، والنسبة ' + st.pct + '٪.' + sign;
  return 'السلام عليكم ولي أمر الطالب ' + name + '\nلم يبدأ ابنكم خطة التدريب اليوم. نرجو متابعته وتشجيعه.' + sign;
}

/* ================= تقارير الصباح (عن اليوم السابق) ================= */
function morningReport() {
  const R = buildReports(prevDay(today()));
  R.reports.forEach(x => { tg(x.text); Utilities.sleep(1100); }); // حد تيليجرام: رسالة في الثانية
  tg(R.summary);
}
const PRAISE = {
  full: ['ما شاء الله! علامة كاملة 👑 هكذا يكون الإتقان.', 'أداء بلا خطأ واحد 🏆 نفخر بك.', 'ممتاز ممتاز! كل إجاباتك صحيحة 🌟'],
  ok: ['ما شاء الله تبارك الله! أنجزت واجبك كاملًا 🌟', 'بطل! التزامك اليوم هو تفوقك غدًا 💪', 'أحسنت! خطوة ثابتة نحو الدرجة التي تتمناها 🚀', 'رائع! المداومة سر النجاح، وأنت على الطريق 🌿', 'بارك الله فيك! إنجاز يستحق الفخر 🏅'],
  mid: ['بداية طيبة 👍 بقي القليل لتكمل واجبك.', 'أحسنت أنك بدأت 🌱 وننتظر منك الإكمال اليوم.', 'خطوة جيدة، وأنت قادر على أكثر منها 💪'],
  no: ['افتقدناك أمس 🌱 واليوم فرصة جديدة.', 'لم نرَ إنجازك أمس، وننتظرك اليوم بهمة 💪', 'عشر دقائق اليوم تصنع فرقًا كبيرًا ⏳ ابدأ الآن.']
};
/** مقارنة اليوم بما قبله: آخر ٥ أيام تدرّب فيها الطالب، والفرق الأقل من ٣ درجات يُعد ثباتًا */
const TREND = { up: 'في صعود 📈', down: 'يحتاج دفعة 📉', mixed: 'متذبذب 〰️', steady: 'ثابت ➖', first: 'بداية الرحلة 🌱', none: 'ننتظرك اليوم 🌱' };
const PARENT = {
  up: ['ابنكم في تحسن. كلمة فخر منكم اليوم ستدفعه إلى خطوة أعلى.', 'أداؤه يرتفع، وتشجيعكم له أثر كبير في ذلك.'],
  down: ['تراجع مستواه قليلًا. جلسة هادئة وسؤال لطيف يعيدانه إلى طريقه.', 'يحتاج دعمكم هذه الأيام. تخصيص وقت هادئ للتدريب يساعده كثيرًا.'],
  mixed: ['مستواه يعلو يومًا وينخفض يومًا. وقت ثابت للتدريب كل يوم يصنع الفرق.', 'قدرته جيدة وينقصها الثبات. ساعدوه على موعد يومي لا يتغير.'],
  steady: ['مستواه ثابت، وهذا جيد. شجعوه على مراجعة أخطائه ليرتفع أكثر.', 'يحافظ على مستواه. تشجيعكم يساعده على الخطوة التالية.'],
  first: ['بدأ ابنكم رحلته معنا. متابعتكم في الأيام الأولى تبني العادة.'],
  none: ['لم يتدرب ابنكم في هذا اليوم. تذكير لطيف منكم يكفي ليعود اليوم.', 'فاته تدريب هذا اليوم. نرجو تشجيعه على العودة، فالانتظام سر التفوق.']
};
function trendOf(mine, k) {
  const all = {}; mine.forEach(r => all[r.date] = 1);
  const p = Object.keys(all).sort().map(d => dayStats(mine, d).pct);
  if (!all[k]) return { key: 'none', diff: null, best: false };
  if (p.length < 2) return { key: 'first', diff: null, best: false };
  const w = p.slice(-5), d = w.slice(1).map((v, i) => v - w[i]), up = d.some(v => v >= 3), down = d.some(v => v <= -3);
  return { key: up && down ? 'mixed' : up ? 'up' : down ? 'down' : 'steady', diff: d[d.length - 1], best: p.length > 2 && p[p.length - 1] > Math.max.apply(null, p.slice(0, -1)) };
}
function diffText(t) {
  if (t.key === 'none') return 'لا يوجد تدريب مسجل في هذا اليوم.';
  if (t.diff === null) return 'أول يوم تدريب له، ومنه نبدأ المقارنة.';
  const n = Math.abs(t.diff), u = n === 1 ? 'درجة واحدة' : n === 2 ? 'درجتين' : n <= 10 ? n + ' درجات' : n + ' درجة';
  return t.diff ? (t.diff > 0 ? 'أعلى' : 'أقل') + ' من آخر يوم تدريب بـ ' + u + '.' : 'مثل آخر يوم تدريب تمامًا.';
}
function dayName(k) {
  const d = new Date(k + 'T12:00:00Z');
  return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getUTCDay()] + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1);
}
function pick(list, seed) { let n = 0; for (let i = 0; i < seed.length; i++) n = (n * 31 + seed.charCodeAt(i)) % 9973; return list[n % list.length]; }
function groupByKind(list) {
  const g = {}; list.forEach(x => (g[x.kind] = g[x.kind] || []).push(x));
  const at = k => { const i = KIND_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  return Object.keys(g).sort((a, b) => at(a) - at(b)).map(k => ({ kind: k, list: g[k] }));
}
function buildReports(k) {
  const plans = getPlans(), res = getResults(), ev = getEvents().filter(e => e.date <= k);
  const by = { ok: [], mid: [], no: [] }, reports = [], shared = {}, kinds = {};
  getStudents().filter(s => s.status === 'مفعل').forEach(s => {
    const P = plans[s.phone], mine = res.filter(r => r.phone === s.phone && r.date <= k), st = dayStats(mine, k), bad = st.q - st.correct;
    const state = metPlan(st, P) ? 'ok' : st.tests ? 'mid' : 'no';
    const my = ev.filter(e => e.phone === s.phone), L = missState(my), last = {};
    my.filter(e => e.date === k && e.wrong).forEach(e => last[e.h] = e); // السؤال المكرر في اليوم يظهر مرة واحدة
    const wrong = Object.keys(last).map(h => last[h]);
    wrong.forEach(e => { kinds[e.kind] = (kinds[e.kind] || 0) + 1; (shared[e.h] = shared[e.h] || { e: e, names: [] }).names.push(s.name); });

    const need = P && !byTests(P) ? P.dailyQuestions : 0, low = state === 'mid' && (byTests(P) ? planParts(st, P).every(x => x.done >= x.need) : st.q >= need); // أكمل العدد ولم يبلغ النسبة
    const t = trendOf(mine, k), parent = pick(PARENT[t.key], s.phone + k), kindsToday = groupByKind(wrong).sort((a, b) => b.list.length - a.list.length);
    const total = mine.reduce((a, r) => a + r.total, 0), all = total ? Math.round(mine.reduce((a, r) => a + r.correct, 0) / total * 100) : null;
    // المستحق مراجعته في بداية اليوم، وما أصاب فيه منها
    const dueH = missState(my.filter(e => e.date < k)).filter(x => isOpen(x) && x.due <= k).map(x => x.h);
    const fixed = L.filter(x => dueH.indexOf(x.h) >= 0 && x.okDays.indexOf(k) >= 0).length;
    const lowText = 'أكملت العدد، وبقي رفع النسبة إلى ' + (P ? P.targetPct : 0) + '٪.';
    const T = ['📋 تقرير ' + dayName(k), 'الطالب: ' + s.name, '', low ? lowText : pick(PRAISE[state === 'ok' && !bad ? 'full' : state], s.phone + k)];
    if (st.tests) {
      T.push('', 'حل ' + st.q + ' سؤالًا' + (need ? ' (المطلوب ' + need + ')' : ''), '✅ صحيح: ' + st.correct, '❌ خطأ: ' + bad + ' (' + (100 - st.pct) + '٪)', '🎯 النسبة: ' + st.pct + '٪' + (P && P.targetPct ? ' (المطلوب ' + P.targetPct + '٪)' : ''));
      if (byTests(P)) T.push('📚 الاختبارات: ' + planText(st, P));
      const n = streakOf(mine, P, k); if (state === 'ok' && n > 1) T.push('🔥 أيام الالتزام المتتالية: ' + n);
    } else if (planNeed(P)) T.push('', 'المطلوب يوميًا: ' + planNeed(P));
    T.push('', 'المؤشر: ' + TREND[t.key], diffText(t)); if (all !== null) T.push('النسبة الكلية: ' + all + '٪');
    const left = L.filter(isOpen).length;
    if (dueH.length) T.push('🔁 صحّح ' + fixed + ' من ' + dueH.length + ' أخطاء مستحقة المراجعة (' + Math.round(fixed / dueH.length * 100) + '٪)');
    if (wrong.length) {
      T.push('', '📌 الأخطاء حسب نوع السؤال');
      groupByKind(wrong).forEach(g => {
        T.push('', '▪️ ' + g.kind + ' (' + g.list.length + ')');
        g.list.forEach((e, i) => { T.push((i + 1) + ') ' + e.q.trim(), 'اختار: ' + e.chose.trim() + ' ❌', 'الصحيح: ' + e.right.trim() + ' ✅'); if (e.why.trim()) T.push('💡 ' + e.why.trim()); });
      });
    }
    if (left) T.push('', '📚 في «أخطائي» بالمنصة ' + left + ' سؤال ينتظر المراجعة.');
    T.push('', '👨‍👦 ولي الأمر الكريم: ' + parent, '', cfg('TEACHER') + ' — منصة النبيل');
    const week = []; for (let i = 6; i >= 0; i--) { const d = addDays(k, -i), x = dayStats(mine, d); week.push({ name: dayName(d).split(' ')[0], pct: x.tests ? x.pct : null }); }
    const head = state === 'no' ? 'اليوم فرصة جديدة.' : low ? lowText : state === 'mid' ? 'بدأت، وبقي القليل لتكمل واجبك.' : t.best ? 'أنجزت واجبك، وهذه أعلى نسبة وصلت إليها.' : !bad ? 'أنجزت واجبك بلا خطأ واحد.' : 'أحسنت، أنجزت واجبك كاملًا.';
    reports.push({ phone: s.phone, name: s.name, state: state, text: T.join('\n'), card: {
      day: dayName(k), name: s.name, q: st.q, ok: st.correct, pct: st.pct, need: need, tests: byTests(P) ? planSum(st, P) : null, all: all, streak: state === 'ok' ? streakOf(mine, P, k) : 0, fixed: fixed, fixDue: dueH.length,
      label: TREND[t.key].replace(/ \S+$/, ''), diff: diffText(t), head: head, parent: parent, focus: kindsToday.length ? kindsToday[0].kind : '', week: week, sign: cfg('TEACHER') + '، منصة النبيل' } });
    by[state].push('• ' + s.name + (st.tests ? ': ' + st.q + ' سؤال، ✅ ' + st.correct + ' ❌ ' + bad + ' (' + st.pct + '٪)' : ''));
  });
  const S = ['📊 التقرير المجمع — ' + dayName(k)];
  [['ok', '✅ أنجزوا الواجب'], ['mid', '⏳ لم يكملوا'], ['no', '💤 لم يبدأوا']].forEach(x => S.push('', x[1] + ' (' + by[x[0]].length + ')', by[x[0]].join('\n') || '—'));
  const ks = Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a]);
  if (ks.length) S.push('', '📌 الأخطاء حسب النوع', ks.map(x => '• ' + x + ': ' + kinds[x]).join('\n'));
  const top = Object.keys(shared).map(h => shared[h]).filter(x => x.names.length > 1).sort((a, b) => b.names.length - a.names.length).slice(0, 5);
  if (top.length) { S.push('', '🔎 أسئلة أخطأ فيها أكثر من طالب (الأولى بالشرح)'); top.forEach((x, i) => S.push((i + 1) + ') ' + x.e.q.trim(), 'الصحيح: ' + x.e.right.trim(), 'أخطأ فيه ' + x.names.length + ': ' + x.names.join('، '))); }
  return { date: k, reports: reports, summary: S.join('\n') };
}

/* ================= الإشعارات ================= */
function tg(text) {
  const t = cfg('TG_TOKEN'), c = cfg('TG_CHAT'); if (!t || !c) return;
  // حد الرسالة في تيليجرام ٤٠٩٦ حرفًا: التقرير الطويل يُقسّم عند نهاية سطر
  const parts = ['']; String(text).split('\n').forEach(l => { const i = parts.length - 1; if (parts[i].length + l.length > 3900) parts.push(l); else parts[i] += (parts[i] ? '\n' : '') + l; });
  parts.forEach((p, i) => {
    if (i) Utilities.sleep(1100);
    try { UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', { method: 'post', payload: { chat_id: c, text: p }, muteHttpExceptions: true }); } catch (e) {}
  });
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
