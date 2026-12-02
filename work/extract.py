import re, os, json, sys

raw = open('doc_full.txt', encoding='utf-8', errors='replace').read().split('\n')
clean = []      # (text, split_before: bool)
for l in raw:
    s = l.rstrip('\n')
    if re.fullmatch(r'<<<PAGE \d+>>>', s.strip()) or re.fullmatch(r'MARCHCORE — Documentación para continuidad Página \d+', s.strip()):
        if clean: clean[-1] = (clean[-1][0], clean[-1][1], True)  # mark next line as joined
        continue
    join = clean[-1][2] if clean else False
    clean.append((s, join, False))

starts = [i for i,(t,_,_) in enumerate(clean) if t.startswith('APÉNDICE ')]
files = []
for k, a in enumerate(starts):
    b = starts[k+1] if k+1 < len(starts) else len(clean)
    # header + optional wrapped path lines until "Tamaño original:"
    j = a
    hdr = clean[a][0]
    path_txt = hdr.split(':', 1)[1].strip() if ':' in hdr else ''
    j += 1
    while j < b and 'Tamaño original:' not in clean[j][0]:
        nxt = clean[j][0].strip()
        if re.fullmatch(r'[^\s].*', nxt) and not path_txt.endswith(('.js','.ts','.tsx','.json','.html','.md','.sql','.css','.txt','.workspace')) and len(nxt) < 60 and '/' not in nxt[:0]:
            path_txt += nxt
        else:
            path_txt += nxt
        j += 1
    exp = None
    if j < b:
        m = re.search(r'Tamaño original: ([\d,]+) bytes', clean[j][0])
        if m: exp = int(m.group(1).replace(',', ''))
        j += 1
    body = clean[j:b]
    # strip leading/trailing blank lines
    while body and body[0][0].strip() == '': body.pop(0)
    while body and body[-1][0].strip() == '': body.pop()
    files.append({'path': path_txt, 'exp': exp, 'body': body})

mode = sys.argv[1] if len(sys.argv) > 1 else 'naive'   # naive | joinspace
out_root = '/home/user/extracted'
report = []
for f in files:
    lines = []
    for (t, join, _nxt) in f['body']:
        if not lines:
            lines.append(t); continue
        if join:
            lines[-1] = lines[-1] + ((' ' if mode == 'joinspace' else '') + t)
        else:
            lines.append(t)
    text = '\n'.join(lines) + '\n'
    p = f['path'].replace('MARCHCORE/', '', 1) if f['path'].startswith('MARCHCORE/') else f['path']
    full = os.path.join(out_root, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8').write(text)
    report.append((p, f['exp'], len(text.encode()), len(lines)))
print(f"{'path':50s} {'expected':>9s} {'got':>9s} {'diff':>7s} lines")
for p, exp, got, n in report:
    print(f"{p[:50]:50s} {str(exp):>9s} {got:>9d} {str(got-(exp or 0)):>7s} {n}")
