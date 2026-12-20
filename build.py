#!/usr/bin/env python3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'


def read(path: Path) -> str:
    return path.read_text(encoding='utf-8')


def main() -> None:
    css_parts = []
    for path in sorted((SRC / 'css').glob('*.css')):
        css_parts.append('/* ' + path.name + ' */\n' + read(path))
    css = '\n'.join(css_parts)

    js_parts = []
    for path in sorted((SRC / 'js').glob('*.js')):
        js_parts.append('/* ' + path.name + ' */\n' + read(path))
    app_js = '\n'.join(js_parts)
    vue_js = read(ROOT / 'vendor' / 'vue.global.prod.js')

    for name, content in [('css', css), ('vue', vue_js), ('app', app_js)]:
        if '</script' in content.lower():
            raise SystemExit(f'{name} contains </script>, cannot inline safely')

    template = read(SRC / 'index.html')
    html = template.replace('/*__CSS__*/', css).replace('/*__VUE__*/', vue_js).replace('/*__APP__*/', app_js)
    out_dir = ROOT / 'phone'
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / 'index.html').write_text(html, encoding='utf-8')
    print('built', out_dir / 'index.html', len(html), 'bytes')


if __name__ == '__main__':
    main()
