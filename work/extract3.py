import re, os

JOINABLE_END = tuple(',=+-*/&|?:<>([{')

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

src = open('rebuilt/CODIGO_FUENTE_PROYECTO.txt', encoding='utf-8').read().split('\n')
# split lines that swallowed a marker due to wrapping
expanded=[]
for l in src:
    if '// ARCHIVO: ' in l and not l.startswith('// ARCHIVO: '):
        idx=l.index('// ARCHIVO: ')
        expanded.append(l[:idx]); expanded.append(l[idx:])
    else:
        expanded.append(l)
src=expanded
marks=[(i,l) for i,l in enumerate(src) if l.startswith('// ARCHIVO: ')]
out={}
for k,(i,l) in enumerate(marks):
    path=l[len('// ARCHIVO: '):].strip()
    end = marks[k+1][0] if k+1<len(marks) else len(src)
    # content starts after the closing ==== line following the marker
    j=i+1
    while j<end and re.fullmatch(r'={20,}', src[j].strip()): j+=1
    body = src[j:end]
    # body ends with a ==== separator before next marker (drop trailing separator lines)
    while body and (re.fullmatch(r'={20,}', body[-1].strip()) or body[-1].strip()==''): body.pop()
    # repair wrapped lines
    lines=[]; nj=0
    for t in body:
        if not lines: lines.append(t); continue
        prev=lines[-1]
        q,depth=scan_state(prev)
        do=False
        if (q or depth>0) and len(prev)>=110: do=True
        if do:
            WORD=set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_áéíóúñüÁÉÍÓÚÑÜ')
            sep='' 
            if prev and t and prev[-1] in WORD and t[0] in WORD: sep=' '
            lines[-1]=prev+sep+t; nj+=1
        else: lines.append(t)
    out[path]='\n'.join(lines)+'\n'

nj_total=[]
os.makedirs('/home/user/rebuilt3', exist_ok=True)
for p,txt in out.items():
    full=os.path.join('/home/user/rebuilt2', p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full,'w',encoding='utf-8').write(txt); nj_total.append((p,len(txt.encode())))
    print(f'{p:52s} {len(txt.encode()):>8d}  joins={nj}')
print('files:',len(out))
