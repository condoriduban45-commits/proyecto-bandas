import re, os

WORD = set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_áéíóúñüÁÉÍÓÚÑÜ')

def scan_state(frag):
    i=0; q=None; depth=0
    while i < len(frag):
        c=frag[i]
        if q:
            if c=='\\': i+=2; continue
            if c==q: q=None
            i+=1; continue
        if c in "'\"`": q=c; i+=1; continue
        if frag.startswith('//', i): break
        if frag.startswith('/*', i):
            e=frag.find('*/', i+2)
            if e==-1: break
            i=e+2; continue
        if c in '({[': depth+=1
        elif c in ')}]': depth-=1
        i+=1
    return q, depth

def join(a, b):
    sep = ' ' if (a and b and a[-1] in WORD and b[0] in WORD) else ''
    return a + sep + b

# ---- 1. build a (text, break_before) stream from the PDF text
raw = open('doc_full.txt', encoding='utf-8', errors='replace').read().split('\n')
stream=[]; brk=False
for l in raw:
    if re.fullmatch(r'<<<PAGE \d+>>>', l.strip()) or re.fullmatch(r'MARCHCORE — Documentación para continuidad Página \d+', l.strip()):
        brk=True; continue
    stream.append((l, brk)); brk=False

# ---- 2. locate APÉNDICE 2 (CODIGO_FUENTE_PROYECTO.txt) body
start=None; end=len(stream)
for i,(t,_) in enumerate(stream):
    if t.startswith('APÉNDICE 2:'): start=i
    elif start is not None and t.startswith('APÉNDICE 3:'): end=i; break
body = stream[start+1:end]
# drop header lines ("Tamaño original: ...")
while body and 'Tamaño original:' not in body[0][0]: body.pop(0)
body = body[1:]

# ---- 3. reassemble physical lines (join page breaks that split a line)
lines=[]   # list of [text]
for t,brk in body:
    if not lines: lines.append(t); continue
    prev=lines[-1]
    q,depth = scan_state(prev)
    if brk and (q or depth>0) and len(prev)>=40:
        lines[-1]=join(prev,t)
    else:
        lines.append(t)

# ---- 4. split into files by // ARCHIVO: marker
expanded=[]
for l in lines:
    if '// ARCHIVO: ' in l and not l.startswith('// ARCHIVO: '):
        i=l.index('// ARCHIVO: ')
        expanded.append(l[:i]); expanded.append(l[i:])
    else:
        expanded.append(l)

marks=[(i,l) for i,l in enumerate(expanded) if l.startswith('// ARCHIVO: ')]
out={}
for k,(i,l) in enumerate(marks):
    path=l[len('// ARCHIVO: '):].strip()
    e = marks[k+1][0] if k+1<len(marks) else len(expanded)
    j=i+1
    while j<e and re.fullmatch(r'={20,}', expanded[j].strip()): j+=1
    fbody=expanded[j:e]
    while fbody and (re.fullmatch(r'={20,}', fbody[-1].strip()) or fbody[-1].strip()==''): fbody.pop()
    # wrap-continuations inside the file
    flines=[]; nj=0
    for t in fbody:
        if not flines: flines.append(t); continue
        prev=flines[-1]
        q,depth=scan_state(prev)
        if (q or depth>0) and len(prev)>=110:
            flines[-1]=join(prev,t); nj+=1
        else:
            flines.append(t)
    out[path]=('\n'.join(flines)+'\n', nj)

exp_sizes={}
for i,(t,_) in enumerate(stream):
    if t.startswith('APÉNDICE '):
        j=i+1
        while j<len(stream) and 'Tamaño original:' not in stream[j][0]: j+=1
        m=re.search(r'Tamaño original: ([\d,]+) bytes', stream[j][0])
        if m: exp_sizes[t.split(':',1)[1].strip()] = int(m.group(1).replace(',',''))

root='/home/user/rebuilt4'
for p,(txt,nj) in out.items():
    full=os.path.join(root,p); os.makedirs(os.path.dirname(full),exist_ok=True)
    open(full,'w',encoding='utf-8').write(txt)
    exp=exp_sizes.get('MARCHCORE/'+p)
    print(f'{p:52s} got={len(txt.encode()):>7d} exp={str(exp):>7s} diff={(len(txt.encode())-(exp or 0)):>5d} joins={nj}')
EOF
