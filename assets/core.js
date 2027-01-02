/* ===== منصة النبيل — النواة المشتركة ===== */
const CFG = window.NABIL_CONFIG || {};
const DEMO = !CFG.API;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar = n => String(n).replace(/[<>&]/g, '').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

/* توحيد رقم الجوال السعودي إلى صيغة 05xxxxxxxx */
function normPhone(p) {
  let d = String(p || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  if (d.startsWith('00966')) d = d.slice(5);
  else if (d.startsWith('966')) d = d.slice(3);
  if (d.length === 9 && d[0] === '5') d = '0' + d;
  return d;
}
const intlPhone = p => { const d = normPhone(p); return d.startsWith('05') ? '966' + d.slice(1) : d; };

/* تاريخ اليوم بتوقيت الرياض */
function dayKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(d);
}
function prevDay(k) { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
const fmtDay = k => new Intl.DateTimeFormat('ar-SA', { weekday: 'long', day: 'numeric', month: 'long', calendar: 'gregory' }).format(new Date(k + 'T12:00:00Z'));

const SECTIONS = { qudrat: 'القدرات', critical: 'التفكير الناقد', tahsili: 'التحصيلي' };

/* ===== حساب الإنجاز (نفس منطق السكربت في جوجل) ===== */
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
function dayStats(results, k) {
  const r = results.filter(x => x.date === k);
  const q = r.reduce((a, x) => a + +x.total, 0), c = r.reduce((a, x) => a + +x.correct, 0);
  const day = planCount(results).days[k] || {}, n = {};
  PLAN_KEYS.forEach(p => n[p[0]] = day[p[0]] || 0);
  return { n, tests: r.length, q, correct: c, pct: q ? Math.round(c / q * 100) : 0 };
}
function metPlan(st, plan) {
  if (byTests(plan)) return planParts(st, plan).every(x => x.done >= x.need) && st.pct >= (+plan.targetPct || 0);
  if (!plan || !+plan.dailyQuestions) return st.tests > 0;
  return st.q >= +plan.dailyQuestions && st.pct >= (+plan.targetPct || 0);
}
function streakOf(results, plan, today = dayKey()) {
  let n = 0, k = today;
  if (!metPlan(dayStats(results, k), plan)) k = prevDay(k); // اليوم لم يكتمل بعد: لا يكسر السلسلة
  while (metPlan(dayStats(results, k), plan)) { n++; k = prevDay(k); }
  return n;
}
function summarize(results, plan) {
  const today = dayKey();
  const t = dayStats(results, today);
  const q = results.reduce((a, x) => a + +x.total, 0), c = results.reduce((a, x) => a + +x.correct, 0);
  const byCat = {};
  results.filter(x => x.testId !== 'review').forEach(x => { const k = x.cat || x.title; (byCat[k] ||= { q: 0, c: 0 }); byCat[k].q += +x.total; byCat[k].c += +x.correct; });
  const best = {};
  results.forEach(x => { best[x.testId] = Math.max(best[x.testId] || 0, +x.pct); });
  return {
    today: { ...t, met: metPlan(t, plan) },
    streak: streakOf(results, plan, today),
    tests: results.length, questions: q, avg: q ? Math.round(c / q * 100) : 0,
    cats: Object.entries(byCat).map(([k, v]) => ({ k, pct: Math.round(v.c / v.q * 100), q: v.q })).sort((a, b) => a.pct - b.pct),
    best, days: new Set(results.map(x => x.date)).size
  };
}

/* ===== وضع التجربة: يحاكي جوجل شيت داخل المتصفح ===== */
const DemoDB = {
  get() {
    let db = JSON.parse(localStorage.getItem('nabil_demo') || 'null');
    if (!db) {
      db = { students: [{ phone: CFG.DEMO_PHONE, name: 'طالب تجريبي', parent: '0500000001', status: 'مفعل', level: 'متوسط' }],
        plans: { [CFG.DEMO_PHONE]: { dailyQuestions: 0, found: 1, single: 2, group: 0, targetPct: 70, focus: 'التناظر اللفظي', note: 'ركز على العلاقة قبل الخيارات' } },
        results: [] };
      localStorage.setItem('nabil_demo', JSON.stringify(db));
    }
    return db;
  },
  set(db) { localStorage.setItem('nabil_demo', JSON.stringify(db)); },
  pack(db, phone) {
    const s = db.students.find(x => x.phone === phone);
    if (!s || s.status !== 'مفعل') return { ok: false, error: s ? 'حسابك موقوف مؤقتًا. تواصل مع المعلم.' : 'هذا الرقم غير مسجل في المنصة. تواصل مع المعلم لتفعيل حسابك.' };
    const results = db.results.filter(r => r.phone === phone);
    return { ok: true, student: s, plan: db.plans[phone] || null, results };
  }
};
const Demo = {
  login({ phone }) { return DemoDB.pack(DemoDB.get(), phone); },
  submit(d) {
    const db = DemoDB.get();
    const before = DemoDB.pack(db, d.phone); if (!before.ok) return before;
    const wasMet = metPlan(dayStats(before.results, dayKey()), before.plan);
    db.results.push({ ts: Date.now(), date: dayKey(), phone: d.phone, name: before.student.name, testId: d.testId, title: d.title, section: d.section, cat: d.cat, total: d.total, correct: d.correct, pct: d.pct, seconds: d.seconds });
    DemoDB.set(db);
    const after = DemoDB.pack(db, d.phone);
    after.justMet = !wasMet && metPlan(dayStats(after.results, dayKey()), after.plan);
    return after;
  },
  mistakes() { return { ok: false, error: 'سجل الأخطاء يعمل بعد ربط المنصة بجوجل شيت' }; },
  admin(d) {
    if (d.pass !== CFG.DEMO_ADMIN_PASS) return { ok: false, error: 'كلمة المرور غير صحيحة' };
    if (d.op === 'reports') return { ok: false, error: 'التقارير تعمل بعد ربط المنصة بجوجل شيت' };
    const db = DemoDB.get();
    if (d.op === 'addStudent') {
      const p = normPhone(d.phone);
      if (db.students.some(x => x.phone === p)) return { ok: false, error: 'الرقم مسجل مسبقًا' };
      db.students.push({ phone: p, name: d.name, parent: normPhone(d.parent), status: 'مفعل', level: d.level || '' });
    } else if (d.op === 'setStatus') {
      const s = db.students.find(x => x.phone === d.phone); if (s) s.status = d.status;
    } else if (d.op === 'setPlan') {
      db.plans[d.phone] = { dailyQuestions: +d.dailyQuestions || 0, targetPct: +d.targetPct, focus: d.focus, note: d.note, since: db.plans[d.phone]?.since || dayKey() };
      PLAN_KEYS.forEach(([k]) => db.plans[d.phone][k] = +d[k] || 0);
    }
    DemoDB.set(db);
    return { ok: true, testPlans: true, typePlans: true, date: dayKey(), students: db.students.map(s => ({ ...s, plan: db.plans[s.phone] || null })), results: db.results };
  }
};

/* رمز ثابت للسؤال من نصه: السؤال نفسه في «الأقسام» أو في اختبار نوعه يُحسب خطأ واحدًا */
function qHash(q) {
  const t = [q.k, q.s, q.t, q.e, [...q.o].sort().join('|')].join('¦');
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 'q' + (b >>> 0).toString(36) + (a >>> 0).toString(36);
}

/* ===== الاتصال بالخادم ===== */
async function api(action, data = {}) {
  if (DEMO) { await new Promise(r => setTimeout(r, 250)); return Demo[action](data); }
  try {
    const r = await fetch(CFG.API, { method: 'POST', body: JSON.stringify({ action, ...data }) });
    return await r.json();
  } catch (e) {
    return { ok: false, error: 'تعذر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.', offline: true };
  }
}

/* خلل مؤقت في الخادم (ليس رفضًا للطالب)، وازدحام لم تُحفظ فيه النتيجة فيُعاد إرسالها */
const SERVER_ERR = r => /^خطأ في الخادم/.test(r.error || '');
const RETRY = r => !!r.retry || (SERVER_ERR(r) && /lock/i.test(r.error));

/* طابور النتائج غير المرسلة (عند انقطاع النت) */
const Outbox = {
  all: () => JSON.parse(localStorage.getItem('nabil_outbox') || '[]'),
  push(x) { const a = Outbox.all(); a.push(x); localStorage.setItem('nabil_outbox', JSON.stringify(a)); },
  async flush() {
    const a = Outbox.all(); if (!a.length || DEMO) return;
    for (const x of a) {
      const r = await api('submit', x); if (!r.ok && (r.offline || RETRY(r))) continue;
      // تُحذف وحدها من أحدث نسخة، حتى لا تضيع نتيجة أُضيفت أثناء الإرسال
      const k = JSON.stringify(x), now = Outbox.all(), i = now.findIndex(y => JSON.stringify(y) === k);
      if (i >= 0) { now.splice(i, 1); localStorage.setItem('nabil_outbox', JSON.stringify(now)); }
    }
  }
};

/* ===== واجهة ===== */
function toast(t, ms = 3000) {
  let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); }
  el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.append(c);
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#DD4245', '#F5C242', '#1F78C1', '#2E8B45', '#fff'];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 4, s: Math.random() * 7 + 4, c: cols[Math.random() * 5 | 0], r: Math.random() * 6 }));
  let f = 0; (function loop() {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (++f < 150) requestAnimationFrame(loop); else c.remove();
  })();
}

/* ===== الانتقال من الرابط القديم http إلى الآمن https =====
 * المتصفح يفصل تخزين الرابطين، فتُنقل أخطاء الطالب واختباراته غير المكتملة داخل الرابط بعد علامة # (لا تُرسل إلى أي خادم).
 * النسخة القديمة تبقى مكانها، ولكل جهاز رمز يمنع استيرادها مرتين. ترجع true إذا كانت الصفحة تغادر الآن. */
const Move = {
  HOST: 'alnabil.mgtech.online',
  async pipe(data, stream) { return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer()); },
  async pack(o) {
    const b = await Move.pipe(JSON.stringify(o), new CompressionStream('gzip'));
    let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  async unpack(t) {
    const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await Move.pipe(b, new DecompressionStream('gzip'))));
  },
  read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } },
  async leave() {
    let hash = '';
    try {
      let id = localStorage.getItem('nabil_moved');
      if (!id) localStorage.setItem('nabil_moved', id = Math.random().toString(36).slice(2) + Date.now().toString(36));
      const o = { id, phone: Move.read('nabil_me', {}).student?.phone || '', box: Move.read('nabil_outbox', []), ev: {}, run: {} };
      Object.keys(localStorage).forEach(k => { const m = /^nabil_(ev|run)_(05\d{8})$/.exec(k); if (m) o[m[1]][m[2]] = Move.read(k, null); });
      if (o.phone || o.box.length || Object.keys(o.ev).length || Object.keys(o.run).length) hash = '#move=' + await Move.pack(o);
      if (hash.length > 1500000) { o.run = {}; hash = '#move=' + await Move.pack(o); }
    } catch { hash = ''; }
    location.replace('https://' + Move.HOST + location.pathname + location.search + hash);
  },
  /* الرابط قد يكتبه أي شخص، فلا يُقبل منه إلا ما يطابق الشكل المتوقع */
  async arrive(t) {
    history.replaceState(null, '', location.pathname + location.search);
    let o; try { o = await Move.unpack(t); } catch { return; }
    const seen = Move.read('nabil_from', []), num = x => +x || 0, isQ = q => q && Array.isArray(q.o) && q.o.length > 1 && q.o[q.c] !== undefined;
    if (!o || typeof o.id !== 'string' || seen.includes(o.id)) return;
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), day = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d));
    const add = (old, list) => { const s = new Set(old.map(x => JSON.stringify(x))); return [...old, ...list.filter(x => !s.has(JSON.stringify(x)))]; };
    try {
      const phones = x => Object.entries(x || {}).filter(([p]) => /^05\d{8}$/.test(p));
      phones(o.ev).forEach(([p, L]) => { if (!Array.isArray(L)) return;
        const k = 'nabil_ev_' + p; put(k, add(Move.read(k, []), L.filter(e => e && typeof e.h === 'string' && day(e.date) && (e.ok || isQ(e.q)))).sort((a, b) => a.date.localeCompare(b.date))); });
      phones(o.run).forEach(([p, R]) => {
        const k = 'nabil_run_' + p, m = Move.read(k, {});
        Object.entries(R || {}).forEach(([id, r]) => {
          if (!r || !Array.isArray(r.pick) || !Array.isArray(r.ord) || !r.ord.every(Array.isArray) || !Array.isArray(r.w) || !r.w.every(w => w && isQ(w.q)) || !day(r.day)) return;
          const v = { ...r, i: num(r.i), n: num(r.n), score: num(r.score), sec: num(r.sec), at: num(r.at), pick: r.pick.map(num), ord: r.ord.map(a => a.map(num)), ks: r.ks && typeof r.ks === 'object' ? r.ks : {} };
          if (!m[id] || m[id].at < v.at) m[id] = v;
        });
        put(k, m);
      });
      if (Array.isArray(o.box) && o.box.length) put('nabil_outbox', add(Move.read('nabil_outbox', []), o.box.filter(x => x && /^05\d{8}$/.test(x.phone) && +x.total > 0)));
      put('nabil_from', [...seen, o.id].slice(-20));
      if (/^05\d{8}$/.test(o.phone) && !localStorage.getItem('nabil_me')) return o.phone;
    } catch {}
  }
};
