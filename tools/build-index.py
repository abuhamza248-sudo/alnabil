#!/usr/bin/env python3
"""يجهّز فهرس الاختبارات للمنصة. شغّله بعد أي تعديل في ملفات tests/ :  python3 tools/build-index.py
يفحص الأسئلة، ويحسب الأعداد وأسماء الوحدات، ويقسّم الملفات الكبيرة إلى أجزاء صغيرة توفيرًا للبيانات.
المصدر الذي يُعدَّل هو tests/<id>.json، أما tests/parts/ فتُنشأ آليًا ولا تُعدَّل يدويًا."""
import json, pathlib, shutil

T = pathlib.Path(__file__).resolve().parent.parent / 'tests'
PER = 7                 # عدد الوحدات في كل جزء
BIG = 200_000           # الملف الأكبر من هذا (بالبايت) يُقسَّم
GROUP = {'combined': 'master', 'qudrat': 'found', 'mulhaq': 'annex'}
dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))

errors, out, no = [], [], 1
parts = T / 'parts'
shutil.rmtree(parts, ignore_errors=True)
for t in json.loads((T / 'index.json').read_text('utf-8')):
    g = GROUP.get(t['id'].split('-')[0])
    if t.get('soon') or not g:
        continue        # لا يظهر للطالب إلا ما له محتوى
    src = T / f"{t['id']}.json"
    units = json.loads(src.read_text('utf-8'))['units']
    names = [u['n'] for u in units]
    if len(set(names)) < len(names):
        errors.append(f"{t['id']}: اسم وحدة مكرر")
    for u in units:
        for i, q in enumerate(u['q'], 1):
            o = [x.strip() for x in q['o']]
            if not (isinstance(q.get('c'), int) and 0 <= q['c'] < len(o)) or len(o) < 2 or '' in o or len(set(o)) < len(o) or not (q.get('s') or q.get('t')) or q.get('k') not in list('ACXOQ'):
                errors.append(f"{t['id']} / {u['n']} / سؤال {i}: بيانات ناقصة أو خيار مكرر")
    t.update(group=g, list=[[u['n'], len(u['q'])] for u in units], units=len(units), count=sum(len(u['q']) for u in units))
    t.pop('per', None)
    if g == 'master':
        t['from'] = no
        no += len(units)
    if src.stat().st_size > BIG:
        t['per'] = PER
        parts.mkdir(exist_ok=True)
        for i in range(0, len(units), PER):
            (parts / f"{t['id']}-{i // PER + 1}.json").write_text(dump({'units': units[i:i + PER]}), 'utf-8')
    out.append(t)
(T / 'index.json').write_text('[\n' + ',\n'.join(map(dump, out)) + '\n]\n', 'utf-8')
print(f"{len(out)} ملفًا، {no - 1} اختبارًا منفردًا، {sum(t['count'] for t in out if t['group'] == 'master')} سؤالًا")
print('\n'.join(errors) or 'لا أخطاء في البيانات')
raise SystemExit(bool(errors))
