/* صيغة المذكر والمؤنث لرسائل ولي الأمر وتقرير اليوم، بصيغة تناسب الطالب وولي أمره معًا */
const GKEY = 'nabil_gender';
const gMap = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch { return {}; } };
let gMem = gMap();
const isGirl = s => !s ? false : s.phone in gMem ? gMem[s.phone] === 'f' : /طالبة|أنثى|بنت/.test(s.level || '');
function setGirl(phone, f) { gMem[phone] = f ? 'f' : 'm'; try { localStorage.setItem(GKEY, JSON.stringify(gMem)); } catch {} }
const firstName = n => { const p = String(n).trim().split(/\s+/); return /^(عبد|أبو|ابو)$/.test(p[0]) ? p.slice(0, 2).join(' ') : p[0]; };
const g = (f, m, w) => f ? w : m;
const toLine = (f, n) => `إلى ${g(f, 'الطالب', 'الطالبة')} ${n} وولي ${g(f, 'أمره', 'أمرها')} الكريم`;
const dua = f => g(f, 'وفّقه الله وسدّده.', 'وفّقها الله وسدّدها.');

function headFor(head, n, f) {
  const low = head.match(/رفع النسبة إلى (.+?)٪/);
  if (low) return `${g(f, 'أكمل', 'أكملت')} ${n} العدد، وبقي رفع النسبة إلى ${low[1]}٪.`;
  if (head.includes('فرصة جديدة')) return `اليوم فرصة جديدة أمام ${n} بإذن الله.`;
  if (head.startsWith('بدأت')) return `${g(f, 'بدأ', 'بدأت')} ${n}، وبقي القليل ${g(f, 'ليكمل واجبه', 'لتكمل واجبها')}.`;
  const done = `${g(f, 'أتمّ', 'أتمّت')} ${n} ${g(f, 'واجبه', 'واجبها')}`;
  if (head.includes('أعلى نسبة')) return `${done}، وهذه أعلى نسبة ${g(f, 'وصل', 'وصلت')} إليها.`;
  if (head.includes('بلا خطأ')) return `${done} بلا خطأ واحد، ما شاء الله.`;
  return `ما شاء الله، ${done} ${g(f, 'كاملًا', 'كاملًا')}.`;
}
function parentFor(label, n, f) {
  if (label.includes('صعود')) return `${n} في تحسّن، وكلمة فخر اليوم ${g(f, 'تدفعه', 'تدفعها')} إلى خطوة أعلى. ${dua(f)}`;
  if (label.includes('دفعة')) return `تراجع مستوى ${n} قليلًا، ووقت هادئ للتدريب ${g(f, 'يعيده إلى طريقه', 'يعيدها إلى طريقها')}. ${dua(f)}`;
  if (label.includes('متذبذب')) return `مستوى ${n} يعلو وينخفض، ووقت ثابت للتدريب كل يوم يصنع الفرق. ${dua(f)}`;
  if (label.includes('ثابت')) return `مستوى ${n} ثابت، ومراجعة الأخطاء ${g(f, 'ترفعه', 'ترفعها')} أكثر. ${dua(f)}`;
  if (label.includes('بداية')) return `${g(f, 'بدأ', 'بدأت')} ${n} الرحلة معنا، والمتابعة في الأيام الأولى تبني العادة. ${dua(f)}`;
  return `لم ${g(f, 'يتدرب', 'تتدرب')} ${n} في هذا اليوم، والانتظام سرّ التفوق. ${dua(f)}`;
}
const labelFor = (l, f) => !f ? l.replace('ننتظرك اليوم', 'ننتظره اليوم') : l.replace('يحتاج', 'تحتاج').replace('متذبذب', 'متذبذبة').replace('ثابت', 'ثابتة').replace('ننتظرك اليوم', 'ننتظرها اليوم');
const diffFor = (d, f) => d.replace('تدريب له', `تدريب ${g(f, 'له', 'لها')}`);

/* يعيد تقرير الطالب (النص وبطاقة الصورة) بالصيغة المناسبة */
function genderReport(x, student) {
  if (!x.card) return x;
  const f = isGirl(student || x), c = x.card, n = firstName(x.name);
  const head = headFor(c.head, n, f), parent = parentFor(c.label, n, f);
  const card = { ...c, f, head, parent, to: toLine(f, n), label: labelFor(c.label, f), diff: diffFor(c.diff, f) };
  const L = x.text.split('\n');
  if (L[1]?.startsWith('الطالب: ')) L[1] = L[1].replace('الطالب: ', g(f, 'الطالب: ', 'الطالبة: '));
  if (L[3]) L[3] = head;
  const text = L.map(l => {
    if (/^حل \d/.test(l)) return l.replace(/^حل /, g(f, 'حلّ ', 'حلّت '));
    if (l.startsWith('اختار: ')) return f ? l.replace('اختار: ', 'اختارت: ') : l;
    if (l.startsWith('🔁 صحّح ')) return f ? l.replace('🔁 صحّح ', '🔁 صحّحت ') : l;
    if (l.startsWith('المؤشر: ')) return labelFor(l, f);
    if (l.startsWith('أول يوم تدريب')) return diffFor(l, f);
    if (l.startsWith('👨‍👦 ')) return `👨‍👦 ${toLine(f, n)}:\n${parent}`;
    return l;
  }).join('\n');
  return { ...x, card, text };
}
