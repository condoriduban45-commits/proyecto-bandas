import re, os

raw = open('doc_full.txt', encoding='utf-8', errors='replace').read().split('\n')
clean = []   # (text, brk_before)
pending_break = False
for l in raw:
    s = l
    if re.fullmatch(r'<<<PAGE \d+>>>', s.strip()) or re.fullmatch(r'MARCHCORE — Documentación para continuidad Página \d+', s.strip()):
        pending_break = True
        continue
    clean.append((s, pending_break))
    pending_break = False

starts = [i for i,(t,_) in enumerate(clean) if t.startswith('APÉNDICE ')]
files=[]
for k,a in enumerate(starts):
    b = starts[k+1] if k+1 < len(starts) else len(clean)
    j=a; hdr=clean[a][0]
    path_txt = hdr.split(':',1)[1].strip() if ':' in hdr else ''
    j+=1
    while j<b and 'Tamaño original:' not in clean[j][0]:
        path_txt += clean[j][0].strip(); j+=1
    exp=None
    if j<b:
        m=re.search(r'Tamaño original: ([\d,]+) bytes', clean[j][0])
        if m: exp=int(m.group(1).replace(',',''))
        j+=1
    body=clean[j:b]
    while body and body[0][0].strip()=='': body.pop(0)
    while body and body[-1][0].strip()=='': body.pop()
    files.append({'path':path_txt,'exp':exp,'body':body})

def scan_state(frag):
    """Return (inside_string, bracket_delta) for a fragment."""
    i=0; q=None; depth=0
    while i < len(frag):
        c=frag[i]
        if q:
            if c=='\\': i+=2; continue
            if c==q: q=None
            i+=1; continue
        if c in "'\"`": q=c; i+=1; continue
        if frag.startswith('//', i): break          # rest is comment
        if frag.startswith('/*', i):
            e=frag.find('*/', i+2)
            if e==-1: break
            i=e+2; continue
        if c in '({[': depth+=1
        elif c in ')}]': depth-=1
        i+=1
    return q, depth

JOINABLE_END = tuple(',=+-*/&|?:<>([{')

def should_join(prev, nxt):
    q, depth = scan_state(prev)
    if q: return True, 'string'
    if depth > 0: return True, 'bracket'
    s = prev.rstrip()
    if not s: return False, ''
    if s.endswith(JOINABLE_END): return True, 'operator'
    if s.endswith('→') or s.endswith('·') or s.endswith(':'): return True, 'punctuation'
    return False, ''

out_root='/home/user/rebuilt'
report=[]
for f in files:
    lines=[]; joins=[]; last_was_join=False
    for idx,(t,brk) in enumerate(f['body']):
        if not lines:
            lines.append(t); last_was_join=False; continue
        do_join=False; why=''
        if brk:
            do_join, why = should_join(lines[-1], t)
            # only page-break boundaries are candidates for merging
        if do_join:
            lines[-1]=lines[-1]+t; joins.append((idx, why, lines[-1][-70:]))
        else:
            lines.append(t)
    text='\n'.join(lines)+'\n'
    p=f['path']
    p = p[len('MARCHCORE/'):] if p.startswith('MARCHCORE/') else p
    full=os.path.join(out_root,p); os.makedirs(os.path.dirname(full),exist_ok=True)
    open(full,'w',encoding='utf-8').write(text)
    report.append((p,f['exp'],len(text.encode()),len(joins)))
print(f"{'path':46s} {'exp':>8s} {'got':>8s} {'diff':>6s} joins")
for p,e,g,j in report:
    print(f"{p[:46]:46s} {str(e):>8s} {g:>8d} {g-(e or 0):>6d} {j}")
