/* ===== بطاقة التقرير اليومي «رحلة الصعود» =====
 * تُرسم على جهاز المعلم من أرقام الخادم، فلا تُرفع أي صورة ولا تُحمّل. */
async function drawCard(c) {
  await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 40px Readex`, 'أ٨')));
  const logo = new Image(); logo.src = 'assets/logo-256.webp'; await logo.decode().catch(() => {});
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.direction = 'rtl'; x.textBaseline = 'alphabetic';
  const R = 1008, L = 72;
  const font = (w, s) => x.font = `${w} ${s}px Readex, sans-serif`;
  const put = (t, px, py, w, s, col, al = 'right') => { font(w, s); x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); return x.measureText(t).width; };
  const fit = (t, w, s, max) => { while (font(w, s) && x.measureText(t).width > max && s > 20) s -= 2; return s; };
  const lines = (t, w, s, max) => { font(w, s); const out = ['']; t.split(' ').forEach(k => { const n = out.length - 1, j = out[n] ? out[n] + ' ' + k : k; if (x.measureText(j).width > max && out[n]) out.push(k); else out[n] = j; }); return out; };
  const wrap = (t, px, py, w, s, lh, max, col, most) => {
    let ls = lines(t, w, s, max);
    if (ls.length > 1) { let m = max; while (m > 100 && lines(t, w, s, m - 10).length === ls.length) m -= 10; ls = lines(t, w, s, m); } // أسطر متوازنة بلا كلمة وحيدة
    ls.slice(0, most).forEach((l, i) => put(l, px, py + i * lh, w, s, col)); return ls.length;
  };
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); };
  const GOLD = '#F5C242', NAVY = '#0F2F55', MUT = '#4C6283';

  x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, W, H);
  let g = x.createLinearGradient(0, 0, 0, 860); g.addColorStop(0, '#0A2140'); g.addColorStop(.55, NAVY); g.addColorStop(1, '#1C4A7C');
  x.fillStyle = g; x.fillRect(0, 0, W, 860);

  // الترويسة ثم الاسم وحده في سطر كامل
  if (logo.naturalWidth) x.drawImage(logo, L, 40, 104, 104);
  put('تقرير ' + ar(c.day), R, 104, 500, 32, '#C3D6EB');
  const ns = fit(c.name, 700, 118, R - L);
  put(c.name, R, 262, 700, ns, '#fff');
  x.fillStyle = GOLD; x.fillRect(R - 120, 300, 120, 8);

  // نسبة اليوم والمؤشر
  if (c.q) {
    const w = put(ar(c.pct), R + 6, 490, 700, 180, '#fff');
    put('٪', R - w - 8, 490, 500, 88, GOLD);
  } else put(c.f ? 'ننتظركِ' : 'ننتظرك', R, 460, 700, 96, '#fff');
  put(c.label, 540, 384, 700, 46, GOLD);
  const n = wrap(ar(c.diff), 540, 432, 500, 29, 42, 468, '#fff', 2);
  wrap(ar(c.head), 540, 432 + n * 42, 400, 29, 42, 468, '#DCE8F5', 3 - n + 1);

  // الجبل: الأيام السبعة من اليمين إلى اليسار
  const X = i => 950 - i * (820 / 6), Y = v => 755 - Math.max(0, v - 40) / 60 * 180;
  const pts = c.week.map((d, i) => ({ ...d, x: X(i), y: d.pct == null ? null : Y(d.pct) })), on = pts.filter(p => p.y != null);
  poly([[0, 700], [150, 625], [290, 695], [450, 600], [620, 685], [790, 610], [930, 675], [1080, 630], [1080, 860], [0, 860]], 'rgba(38,88,140,.45)');
  if (on.length) {
    const a = on[0], z = on[on.length - 1];
    g = x.createLinearGradient(0, 570, 0, 860); g.addColorStop(0, '#3F7FBE'); g.addColorStop(1, '#12365F');
    poly([[1080, Math.min(845, a.y + (1080 - a.x) * .26)], ...on.map(p => [p.x, p.y]), [0, Math.min(845, z.y + z.x * .37)], [0, 860], [1080, 860]], g);
    x.strokeStyle = GOLD; x.lineWidth = 8; x.lineJoin = x.lineCap = 'round'; x.beginPath(); on.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.stroke();
  }
  pts.forEach((p, i) => {
    const last = i === 6;
    if (p.y == null) put('–', p.x, 790, 500, 28, '#9DB7D3', 'center');
    else if (last) {
      x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x, p.y - 66); x.stroke();
      poly([[p.x, p.y - 68], [p.x + 54, p.y - 51], [p.x, p.y - 32]], '#DD4245');
      x.beginPath(); x.arc(p.x, p.y, 14, 0, 7); x.fillStyle = GOLD; x.fill(); x.lineWidth = 5; x.stroke();
    } else {
      x.beginPath(); x.arc(p.x, p.y, 10, 0, 7); x.fillStyle = NAVY; x.fill(); x.strokeStyle = GOLD; x.lineWidth = 5; x.stroke();
      put(ar(p.pct), p.x, p.y - 24, 600, 27, '#fff', 'center');
    }
    put(p.name, p.x, 834, last ? 700 : 500, 25, last ? GOLD : '#D5E3F2', 'center');
  });

  // أرقام اليوم
  const cell = (px, big, small, cap) => { const w = put(big, px, 962, 700, 62, NAVY); put(small, px - w - 14, 962, 500, 30, MUT); put(cap, px, 1010, 500, 25, MUT); };
  if (c.tests) cell(R, ar(c.tests.done), `من ${ar(c.tests.need)}`, c.f ? 'اختبارات أنجزتها' : 'اختبارات أنجزها');
  else cell(R, ar(c.q), c.need ? `من ${ar(c.need)}` : 'سؤالًا', c.need ? (c.f ? 'سؤالًا حلّتها' : 'سؤالًا حلّها') : (c.f ? 'حلّتها ' : 'حلّها ') + (c.when || 'أمس'));
  cell(674, c.q ? ar(c.ok) : '–', c.q ? `صح، ${ar(c.q - c.ok)} خطأ` : '', c.q ? `نسبة الخطأ ${ar(100 - c.pct)}٪` : 'لا إجابات');
  cell(362, c.fixDue ? ar(c.fixed) : '–', c.fixDue ? `من ${ar(c.fixDue)}` : '', c.fixDue ? `أخطاء ${c.f ? 'صحّحتها' : 'صحّحها'} (${ar(Math.round(c.fixed / c.fixDue * 100))}٪)` : 'لا مراجعة مستحقة');
  x.fillStyle = '#E3E1D9'; [694, 382].forEach(v => x.fillRect(v, 904, 2, 110)); x.fillRect(L, 1046, R - L, 2);
  const pair = (px, k, v, col) => { const w = put(k + ' ', px, 1100, 500, 26, MUT); put(v, px - w, 1100, 700, 27, col); };
  pair(R, 'النسبة الكلية', c.all == null ? '–' : ar(c.all) + '٪', NAVY);
  pair(674, 'التزام متتالٍ', !c.streak ? 'يبدأ اليوم' : c.streak === 1 ? 'يوم واحد' : c.streak === 2 ? 'يومان' : `${ar(c.streak)} ${c.streak < 11 ? 'أيام' : 'يومًا'}`, NAVY);
  pair(362, 'التركيز على', c.focus || 'الاستمرار', '#C93437');

  // رسالة ولي الأمر
  x.fillStyle = '#F6EFDD'; x.fillRect(0, 1140, W, 210);
  put(c.to || 'ولي الأمر الكريم', R, 1204, 700, fit(c.to || '', 700, 36, 620), NAVY);
  wrap(c.parent, R, 1262, 500, 30, 46, R - L, '#1F3B60', 2);
  put(c.sign, L, 1204, 500, 23, '#6E6856', 'left');
  return new Promise(r => cv.toBlob(r, 'image/jpeg', .74));
}
