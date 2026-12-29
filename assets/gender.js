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

/* نصوص صورة التقرير وأرقامها، ووجه كل يوم من الأسبوع */
function cardView(c, state, f, low, results, plan, date) {
  const num = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const day = 'يوم ' + String(c.day).split(' ')[0];
  const week = c.week.map((d, i) => {
    let k = date; for (let j = i; k && j < 6; j++) k = prevDay(k);
    const st = k && results ? dayStats(results, k) : null;
    return { ...d, st: i === 6 ? state : st ? (metPlan(st, plan) ? 'ok' : st.tests ? 'mid' : 'no') : d.pct == null ? 'no' : 'ok' };
  });
  const t = state === 'ok' ? {
    wake: 'ما شاء الله تبارك الله', msg: `${g(f, 'أنجزت', 'أنجزتِ')} واجب ${day} كاملًا`,
    msg2: c.label.startsWith('في صعود') ? g(f, 'استمر، أنت في صعود بإذن الله', 'استمري، أنتِ في صعود بإذن الله') : g(f, 'استمر، وزادك الله من فضله بإذن الله', 'استمري، وزادكِ الله من فضله بإذن الله'),
  } : low ? {
    wake: g(f, 'أحسنت يا بطل', 'أحسنتِ يا بطلة'), msg: `${g(f, 'أكملت', 'أكملتِ')} العدد ${day}، وبقي رفع النسبة إلى ${num(low)}٪`, msg2: 'وننتظرها اليوم بإذن الله',
  } : state === 'mid' ? {
    wake: 'بداية طيبة', msg: `${g(f, 'بدأت', 'بدأتِ')} واجب ${day} وبقي القليل`, msg2: 'وننتظر إتمامه اليوم بإذن الله',
  } : {
    wake: g(f, 'صحّ النوم يا بطل!', 'صحّ النوم يا بطلة!'), msg: `${day} ما وصلنا ${g(f, 'تدريبك', 'تدريبكِ')}`, msg2: `القمة قريبة، ${g(f, 'وننتظرك', 'وننتظركِ')} اليوم بإذن الله`,
  };
  const s = c.streak;
  return { ...t, week,
    cells: [
      c.tests ? [`${num(c.tests.done)} من ${num(c.tests.need)}`, 'اختبارات'] : [c.need ? `${num(c.q)} من ${num(c.need)}` : num(c.q), 'سؤالًا'],
      [c.q ? num(c.ok) : '–', 'إجابة صحيحة'],
      [c.fixDue ? `${num(c.fixed)} من ${num(c.fixDue)}` : '–', 'أخطاء صُحّحت'],
    ],
    all: c.all == null ? '–' : num(c.all) + '٪',
    streakText: !s ? 'يبدأ اليوم' : s === 1 ? 'يوم واحد' : s === 2 ? 'يومان' : `${num(s)} ${s < 11 ? 'أيام' : 'يومًا'}`,
    focus: c.focus || 'الاستمرار',
    dua: state === 'ok' ? g(f, 'زادك الله توفيقًا وسدادًا', 'زادكِ الله توفيقًا وسدادًا') : g(f, 'وفّقك الله ويسّر أمرك', 'وفّقكِ الله ويسّر أمركِ'),
    parent: `ولي ${g(f, 'أمره', 'أمرها')} الكريم، ${state === 'no' ? `إعانتكم ${g(f, 'له', 'لها')} وتشجيعكم أكبر عون` : `دعاؤكم وتشجيعكم أكبر عون ${g(f, 'له', 'لها')}`}`,
  };
}

/* يعيد تقرير الطالب (النص وبطاقة الصورة) بالصيغة المناسبة */
function genderReport(x, student, w = 'بالأمس', results, date) {
  if (!x.card) return x;
  const f = isGirl(student || x), c = x.card, n = firstName(x.name);
  const none = x.state === 'no' && !c.q;
  const head = headFor(x.state, c.head, n, f, w), parent = none ? remindParent(n, f, w) : parentLine(f);
  const low = x.state === 'mid' && c.head.match(/رفع النسبة إلى (.+?)٪/);
  const mine = results && results.filter(r => r.phone === x.phone);
  const card = { ...c, ...cardView(c, x.state, f, low && low[1], mine, student && student.plan, date) };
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
  const to = 'السلام عليكم ورحمة الله وبركاته', tail = `\n\nدعاؤكم وتشجيعكم أكبر عون ${g(f, 'له', 'لها')}، جزاكم الله خيرًا.`, end = `\n\nسائلين الله عز وجل أن يجعل تضافر جهودنا سببًا في ${g(f, 'بلوغه ما يأمل', 'بلوغها ما تأمل')} من أعلى الدرجات. 🤲`;
  if (state === 'ok') return `${to} 🌟\nما شاء الله تبارك الله، ${g(f, 'أنجز ابنكم', 'أنجزت ابنتكم')} ${n} واجب الأمس كاملًا: ${detail}.\n${g(f, 'وفّقه الله وسدّده وزاده من فضله.', 'وفّقها الله وسدّدها وزادها من فضله.')}` + tail + end;
  if (state === 'mid') return `${to}\n${g(f, 'بدأ ابنكم', 'بدأت ابنتكم')} ${n} بداية طيبة بالأمس (${detail})، وبقي القليل، ونسعد بإتمامه اليوم بإذن الله.\n${g(f, 'وفّقه الله وسدّده.', 'وفّقها الله وسدّدها.')}` + tail + end;
  return `${to}\nللتذكير: لم ${g(f, 'يتدرب ابنكم', 'تتدرب ابنتكم')} ${n} بالأمس، ونسعد ${g(f, 'بإنجازه', 'بإنجازها')} واجب الأمس مع واجب اليوم بإذن الله.\nتشجيعكم ${g(f, 'له', 'لها')} أكبر عون، جزاكم الله خيرًا.` + end;
}
