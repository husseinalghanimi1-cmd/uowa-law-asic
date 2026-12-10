"""يبني index.html من القالب والوحدات والبيانات.
الاستخدام: python3 src/build.py   (من جذر المشروع)"""
import json, base64, pathlib
S = pathlib.Path(__file__).parent
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode((S/'logos'/f).read_bytes()).decode()
data = json.loads((S/'data.json').read_text(encoding='utf-8'))
data.update(L1=b64('ministry.png'), L2=b64('university.png'), L3=b64('shrine.png'))
mods = ''.join((S/m).read_text(encoding='utf-8') for m in [])
js = (S/'app.js').read_text(encoding='utf-8')
# الوحدات مدمجة مسبقاً في app.js؛ dash.js يُدرج مكان __DASH__
js = js.replace('__DASH__', (S/'dash.js').read_text(encoding='utf-8')).replace('__DATA__', json.dumps(data, ensure_ascii=False))
html = (S/'tpl.html').read_text(encoding='utf-8').replace('${OTP}', '').replace('__JS__', js)
(S.parent/'index.html').write_text(html, encoding='utf-8')
print('index.html', len(html), 'bytes')
