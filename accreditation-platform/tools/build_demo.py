#!/usr/bin/env python3
"""يبني نسخة العرض التجريبي: ملف HTML واحد يعمل بلا خادم (المحاكي demo-api.js بدل PHP).
الاستخدام: python3 tools/build_demo.py  →  dist/demo.html"""
import base64, json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
ORDER = ['ui', 'api', 'auth', 'app']          # ترتيب الوحدات حسب الاعتماد


def data_uri(p):
    return 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode()


def bundle_module(name, src):
    """يحوّل وحدة ES إلى دالة تعيد صادراتها، ويستبدل import بقراءة من __m."""
    exports = []
    def imp(m):
        names, mod = m.group(1), pathlib.Path(m.group(2)).stem
        return f'const {{{names}}} = __m.{mod};'
    src = re.sub(r"^import\s*\{([^}]*)\}\s*from\s*'\./([\w-]+\.js)';\s*$", imp, src, flags=re.M)
    def exp(m):
        exports.append(m.group(2)); return m.group(1)
    src = re.sub(r'^export\s+((?:async\s+)?(?:function|class|const|let)\s+([\w$]+))', exp, src, flags=re.M)
    return f"__m.{name} = (function () {{\n{src}\nreturn {{ {', '.join(exports)} }};\n}})();\n"


def main():
    imgs = {f'assets/img/{p.name}': data_uri(p) for p in (PUB / 'assets/img').glob('*.png')}
    js = 'const __m = {};\n' + ''.join(bundle_module(n, (PUB / f'assets/js/{n}.js').read_text('utf-8')) for n in ORDER)
    css = (PUB / 'assets/css/app.css').read_text('utf-8')
    seed = json.loads((ROOT / 'database/seed-data.json').read_text('utf-8'))
    demo = (PUB / 'assets/js/demo-api.js').read_text('utf-8')
    for k, v in imgs.items():
        js = js.replace(k, v); css = css.replace(k, v)
    seed_js = 'window.UOWA_SEED = ' + json.dumps(seed, ensure_ascii=False).replace('</', '<\\/') + ';'
    html = (PUB / 'index.html').read_text('utf-8')
    html = html.replace('<link rel="stylesheet" href="assets/css/app.css">', f'<style>\n{css}\n</style>')
    html = html.replace('<link rel="icon" href="assets/img/university.png">', f'<link rel="icon" href="{imgs["assets/img/university.png"]}">')
    html = html.replace('<title>', '<title>عرض تجريبي — ')
    html = html.replace('<script type="module" src="assets/js/app.js"></script>',
                        f'<script>\n{seed_js}\n</script>\n<script>\n{demo}\n</script>\n<script type="module">\n{js}\n</script>')
    html = html.replace('<div id="app">', '<div class="demo-banner">عرض تجريبي للمراجعة: البيانات وهمية وتعمل داخل المتصفح فقط، ولا يُرسل أي شيء.</div>\n  <div id="app">')
    out = ROOT / 'dist/demo.html'; out.parent.mkdir(exist_ok=True); out.write_text(html, 'utf-8')
    print(out, f'{out.stat().st_size/1024:.0f} KB')


if __name__ == '__main__':
    main()
