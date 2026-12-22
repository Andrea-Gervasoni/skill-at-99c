"""Give every local script and style a version in its address (hero.js?v=20261222a).

GitHub Pages lets browsers keep files for about ten minutes, so right after an update a visitor could
get the new page with the old scripts. With a new version in the address that cannot happen.
Run it before every upload:  python tools/stamp.py 20261222a
"""
import pathlib, re, sys

root, v = pathlib.Path(__file__).resolve().parent.parent, sys.argv[1]
assert re.fullmatch(r'\w+', v)
for f in [*root.glob('*.html'), *root.glob('*/index.html')]:
    s = f.read_text()
    n = re.sub(r'((?:href|src)="(?!https?:|/)(?![^"]*vendor/)[^"?]+\.(?:css|js))(?:\?v=\w+)?"', rf'\1?v={v}"', s)
    if n != s: f.write_text(n); print(f.relative_to(root))
for f in [*root.glob('js/*.js'), *root.glob('shadow/*.js'), *root.glob('home/*.js')]:
    s = f.read_text()
    n = re.sub(r"(from '(?![^']*vendor/)\.[^'?]+\.js)(?:\?v=\w+)?'", rf"\1?v={v}'", s)
    if n != s: f.write_text(n); print(f.relative_to(root))
