# Runs on Netlify at every publish. Adds ?v=<version> to the page's scripts and styles,
# so a phone never mixes a new page with an old saved script (that showed "va.pack.1" instead of the text).
import glob, os, re, sys
v = (os.environ.get('COMMIT_REF') or (sys.argv[2] if len(sys.argv) > 2 else ''))[:8]
root = sys.argv[1] if len(sys.argv) > 1 else '.'
if not re.fullmatch(r'[0-9A-Za-z]{4,8}', v): sys.exit('no version given')
js = re.compile(r'''((?:\bfrom|\bimport)\s*\(?\s*)(['"])(\.{1,2}/[^'"?]+\.js)\2''')
tag = re.compile(r'''((?:src|href)=)"((?!https?:|//)[^"?]+\.(?:js|css))"''')
n = 0
for f in glob.glob(os.path.join(root, 'assets/js/**/*.js'), recursive=True) + glob.glob(os.path.join(root, '*.html')):
    s = open(f, encoding='utf-8').read()
    t, k = js.subn(lambda m: f'{m[1]}{m[2]}{m[3]}?v={v}{m[2]}', s)
    if f.endswith('.html'):
        t, k2 = tag.subn(lambda m: f'{m[1]}"{m[2]}?v={v}"', t); k += k2
    if k: open(f, 'w', encoding='utf-8').write(t); n += k
if not n: sys.exit('nothing stamped')
print('stamped', n, 'links with', v)
