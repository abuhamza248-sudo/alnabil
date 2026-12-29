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

const parentLine = f => `ولي ${g(f, 'أمره', 'أمرها')} الكريم، دعاؤكم وتشجيعكم أكبر عون ${g(f, 'له', 'لها')}. جزاكم الله خيرًا.`;
const remindParent = (n, f, w) => `تذكير لطيف: لم ${g(f, 'يتدرب', 'تتدرب')} ${n} ${w}، وإعانتكم ${g(f, 'له', 'لها')} وتشجيعكم أكبر عون. جزاكم الله خيرًا.`;
/* w: «بالأمس» أو «في ذلك اليوم» عند اختيار يوم أقدم */
function headFor(state, head, n, f, w) {
  const hw = w === 'بالأمس' ? 'واجب الأمس' : 'واجب ذلك اليوم';
  if (state === 'no') return `${n}، ${hw} في انتظارك، ونسعد بإنجازه اليوم مع واجبه بإذن الله. ${g(f, 'وفّقك الله ويسّر أمرك.', 'وفّقكِ الله ويسّر أمركِ.')}`;
  const low = head.match(/رفع النسبة إلى (.+?)٪/);
  if (low) return `ما شاء الله يا ${n}، ${g(f, 'أكملت', 'أكملتِ')} العدد ${w}، وبقي رفع النسبة إلى ${low[1]}٪، وننتظرها اليوم بإذن الله.`;
  if (state === 'mid') return `ما شاء الله يا ${n}، بداية طيبة ${w} وبقي القليل، وننتظر إتمامه اليوم بإذن الله. ${g(f, 'وفّقك الله وسدّدك.', 'وفّقكِ الله وسدّدكِ.')}`;
  const best = head.includes('أعلى نسبة') ? ' وهذه أعلى نسبة لك.' : '';
  return `ما شاء الله تبارك الله يا ${n}، ${g(f, 'أنجزت', 'أنجزتِ')} ${hw} كاملًا.${best} ${g(f, 'استمر، وزادك الله توفيقًا.', 'استمري، وزادكِ الله توفيقًا.')}`;
}
const labelFor = (l, f) => !f ? l.replace('ننتظرك اليوم', 'ننتظره اليوم') : l.replace('يحتاج', 'تحتاج').replace('متذبذب', 'متذبذبة').replace('ثابت', 'ثابتة').replace('ننتظرك اليوم', 'ننتظرها اليوم');
const diffFor = (d, f) => d.replace('تدريب له', `تدريب ${g(f, 'له', 'لها')}`);

/* يعيد تقرير الطالب (النص وبطاقة الصورة) بالصيغة المناسبة */
function genderReport(x, student, w = 'بالأمس') {
  if (!x.card) return x;
  const f = isGirl(student || x), c = x.card, n = firstName(x.name);
  const none = x.state === 'no' && !c.q;
  const head = headFor(x.state, c.head, n, f, w), parent = none ? remindParent(n, f, w) : parentLine(f);
  const card = { ...c, f, head, parent, to: toLine(f, n), label: none ? 'تذكير لطيف' : labelFor(c.label, f), diff: none ? 'خطوة اليوم تقرّبك من هدفك.' : diffFor(c.diff, f), when: w === 'بالأمس' ? 'أمس' : 'ذلك اليوم' };
  const L = x.text.split('\n');
  if (L[1]?.startsWith('الطالب: ')) L[1] = L[1].replace('الطالب: ', g(f, 'الطالب: ', 'الطالبة: '));
  if (L[3]) L[3] = head;
  const text = L.map(l => {
    if (/^حل \d/.test(l)) return l.replace(/^حل /, g(f, 'حلّ ', 'حلّت '));
    if (l.startsWith('اختار: ')) return f ? l.replace('اختار: ', 'اختارت: ') : l;
    if (l.startsWith('🔁 صحّح ')) return f ? l.replace('🔁 صحّح ', '🔁 صحّحت ') : l;
    if (l.startsWith('المؤشر: ')) return labelFor(l, f);
    if (l.startsWith('أول يوم تدريب')) return diffFor(l, f);
    if (l.startsWith('لا يوجد تدريب مسجل')) return 'خطوة اليوم تقرّبك من هدفك بإذن الله.';
    if (none && l.startsWith('المؤشر: ')) return 'المؤشر: ننتظرك اليوم 🌱';
    if (l.startsWith('👨‍👦 ')) return `👨‍👦 ${toLine(f, n)}:\n${parent}`;
    return l;
  }).join('\n');
  return { ...x, card, text };
}

/* رسالة واتساب عن واجب الأمس: تذكير وإعانة لا لوم. state: ok | mid | no */
function parentText(f, n, state, detail) {
  const to = `السلام عليكم ورحمة الله\n${toLine(f, n)}`, tail = `\n\n${parentLine(f)}`;
  if (state === 'ok') return `${to} 🌟\nما شاء الله تبارك الله يا ${n}، ${g(f, 'أنجزت', 'أنجزتِ')} واجب الأمس كاملًا: ${detail}.\n${g(f, 'استمر، وزادك الله توفيقًا.', 'استمري، وزادكِ الله توفيقًا.')}` + tail;
  if (state === 'mid') return `${to}\nما شاء الله يا ${n}، بداية طيبة بالأمس (${detail})، وبقي القليل، وننتظر إتمامه اليوم بإذن الله.\n${g(f, 'وفّقك الله وسدّدك.', 'وفّقكِ الله وسدّدكِ.')}` + tail;
  return `${to}\nللتذكير: لم ${g(f, 'يتدرب ابنكم', 'تتدرب ابنتكم')} ${n} بالأمس، ونسعد بإنجاز الواجب اليوم بإذن الله.\nإعانتكم ${g(f, 'له', 'لها')} وتشجيعكم أكبر عون، ${g(f, 'وفّقه الله ويسّر أمره.', 'وفّقها الله ويسّر أمرها.')}`;
}
