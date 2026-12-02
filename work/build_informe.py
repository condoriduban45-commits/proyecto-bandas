# -*- coding: utf-8 -*-
import os, re, sys, json, html
sys.path.insert(0, '/home/user/work')
from guion_informe import (BASE, diag, ER, ER_A, ER_B, COMP, MODULOS, META, TITULO, SISTEMA,
                           SUBTITULO, META_PORTADA, INTRO, CIERRE_ER, CIERRE_COMP, ANEXOS)

IMG = f'{BASE}/docs/img'
OUT_MD = f'{BASE}/INFORME_DIAGRAMAS_MARCHCORE.md'
OUT_HTML = f'{BASE}/INFORME_DIAGRAMAS_MARCHCORE.html'
OUT_DOCX = f'{BASE}/INFORME_DIAGRAMAS_MARCHCORE.docx'

# ---------------------------------------------------------------- utilidades
def inline_html(t):
    t = html.escape(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'`(.+?)`', r'<code>\1</code>', t)
    t = re.sub(r'(?<![\*\w])\*(?!\s)(.+?)(?<!\s)\*(?![\*\w])', r'<em>\1</em>', t)
    return t

def tabla_html(rows):
    head, body = rows[0], rows[2:]
    out = ['<table><thead><tr>' + ''.join(f'<th>{inline_html(c.strip())}</th>' for c in head.strip('|').split('|')) + '</tr></thead><tbody>']
    for r in body:
        out.append('<tr>' + ''.join(f'<td>{inline_html(c.strip())}</td>' for c in r.strip('|').split('|')) + '</tr>')
    out.append('</tbody></table>')
    return '\n'.join(out)

def es_tabla(linea):
    return linea.strip().startswith('|') and linea.strip().endswith('|')

def bloques(lineas):
    """Convierte una lista de párrafos/tablas del guion en HTML."""
    out, i = [], 0
    while i < len(lineas):
        if es_tabla(lineas[i]):
            rows = []
            while i < len(lineas) and es_tabla(lineas[i]):
                rows.append(lineas[i]); i += 1
            out.append(tabla_html(rows))
            continue
        out.append(f'<p>{inline_html(lineas[i])}</p>')
        i += 1
    return '\n'.join(out)

def svg_o_png(slug, usar_svg=True):
    svg = f'{IMG}/{slug}.svg'
    if usar_svg and os.path.exists(svg):
        txt = open(svg, encoding='utf-8').read()
        # se conserva width/height intrínsecos (dan la proporción) y se quita el
        # style en línea de Mermaid, que impedía al CSS escalar el diagrama
        txt = re.sub(r'\sstyle="[^"]*"', '', txt, count=1)
        return txt
    return None

# ---------------------------------------------------------------- 1. MARKDOWN
md = []
def md_h(n, t): md.append(f'\n{"#"*n} {t}\n')
def md_p(t): md.append(t + '\n')
def md_img(slug, cap):
    md.append(f'![{cap}](docs/img/{slug}.png)\n')
    md.append(f'*{cap}*\n')

md.append('# ' + TITULO)
md.append(f'**{SISTEMA}** — {SUBTITULO}\n')
for k, v in META_PORTADA:
    md.append(f'- **{k}:** {v}')
md.append('\n---\n')

md_h(1, 'Contenido')
md.append('1. Introducción y convenciones\n2. Diagrama entidad-relación general\n3. Diagrama de componentes por módulos\n'
          '4. Diagramas de secuencia y casos de uso por módulo (14 módulos)\n5. Matriz de trazabilidad\n6. Anexos (regeneración, código Mermaid, glosario)\n')

md_h(1, '1. Introducción y convenciones')
for titulo, parr in INTRO:
    md_h(2, titulo)
    for p in parr: md_p(p)

md_h(1, '2. Diagrama entidad-relación general')
md_h(2, '2.1 Diagrama')
md_p(ER['descripcion'])
md_img('01-er-general', 'Figura 1. Modelo entidad-relación de MARCHCORE (23 tablas).')
md_h(3, '2.1.1 Vistas por dominio (detalle legible)')
md_p('El diagrama general permite ver la estructura completa; estas dos vistas lo desglosan por dominio para leer con comodidad cada entidad y sus claves.')
md_p(ER_A['descripcion'])
md_img('01b-er-banda', 'Figura 1a. Dominio de seguridad y operación de la banda.')
md_p(ER_B['descripcion'])
md_img('01c-er-musica', 'Figura 1b. Dominio de partituras y coreografía.')
for titulo, parr in CIERRE_ER:
    md_h(2, titulo)
    for p in parr: md_p(p)

md_h(1, '3. Diagrama de componentes por módulos')
md_h(2, '3.1 Diagrama')
md_p(COMP['descripcion'])
md_img('02-componentes', 'Figura 2. Componentes del sistema agrupados por capas y módulos.')
for titulo, parr in CIERRE_COMP:
    md_h(2, titulo)
    for p in parr: md_p(p)

md_h(1, '4. Diagramas de secuencia y casos de uso por módulo')
md_p('Cada módulo se documenta con dos vistas: **casos de uso** (qué puede hacer cada actor) y **secuencia** (cómo colaboran los objetos para lograrlo). El orden de los módulos sigue el menú de la aplicación.')

for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    md_h(2, f'4.{i} {m["nombre"]}')
    md_p(m['descripcion'])
    md.append(f'| Actores | Requisitos | Tablas |\n|---|---|---|\n| {meta["actores"]} | {meta["rf"]} | {meta["tablas"]} |\n')
    md_h(3, f'4.{i}.1 Casos de uso')
    md_img(f'u-{m["slug"]}', f'Figura {2*i+1}. Casos de uso del módulo {m["nombre"]}.')
    md_h(3, f'4.{i}.2 Diagrama de secuencia')
    md_img(f's-{m["slug"]}', f'Figura {2*i+2}. Secuencia del módulo {m["nombre"]}.')
    md_p('**Punto clave de diseño:** ' + meta['punto'])

md_h(1, '5. Matriz de trazabilidad')
md_p('Relación entre cada módulo, sus requisitos funcionales, las tablas que toca y las utilidades de dominio que reutiliza.')
md.append('| Módulo | Requisitos | Tablas principales | Utilidades de dominio |\n|---|---|---|---|')
DOMINIO = {
 'auth':'RolePermissionMatrix · safeStorage','dashboard':'—','bandas':'—','estudiantes':'—',
 'instrumentos':'—','biblioteca':'exportHelpers','repertorio':'—','ensayos':'—','eventos':'—',
 'partituras':'musicTheoryEngine · scoreAudioPlayer · exportHelpers',
 'coreografias':'formationGenerators · scoreAudioPlayer · exportHelpers',
 'reportes':'exportHelpers','respaldos':'—','configuracion':'RolePermissionMatrix',
}
for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    md.append(f'| {i}. {m["nombre"]} | {meta["rf"]} | {meta["tablas"]} | {DOMINIO[m["slug"]]} |')
md.append('')

md_h(1, '6. Anexos')
md_h(2, '6.1 Cómo regenerar los diagramas')
for p in ANEXOS[0][1]: md_p(p)
md_h(2, '6.2 Código Mermaid de todos los diagramas')
md_p('Copia cualquiera de estos bloques en mermaid.live, GitHub, Notion o VS Code para editarlo y volver a renderizarlo.')
for d in diag:
    nombre = d['titulo'] if 'titulo' in d else f'{d["nombre"]} — {"casos de uso" if False else ""}'
    if 'slug' in d:
        md.append(f'\n**{d["nombre"]} · casos de uso**\n\n```mermaid\n{d["casos"]}\n```\n')
        md.append(f'\n**{d["nombre"]} · diagrama de secuencia**\n\n```mermaid\n{d["secuencia"]}\n```\n')
    else:
        md.append(f'\n**{d["titulo"]}**\n\n```mermaid\n{d["codigo"]}\n```\n')
md_h(2, '6.3 Glosario')
for p in ANEXOS[1][1]: md_p(p)

open(OUT_MD, 'w', encoding='utf-8').write('\n'.join(md))
print('MD  ✓', round(os.path.getsize(OUT_MD)/1024), 'KB')

# ---------------------------------------------------------------- 2. HTML
def figura(slug, cap, ancho_clase=''):
    svg = svg_o_png(slug, usar_svg=True)
    cuerpo = svg if svg else f'<img src="docs/img/{slug}.png" alt="{cap}">'
    return (f'<div class="figpage"><figure class="fig {ancho_clase}">{cuerpo}'
            f'<figcaption>{inline_html(cap)}</figcaption></figure></div>')

H = []
H.append(f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>{TITULO} — {SISTEMA}</title>
<style>
  :root {{ --navy:#0A1628; --navy2:#132844; --sky:#2E86C1; --line:#D6E2EE; --ink:#12263A; --muted:#5A7086; }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; background:#EEF3F8; color:var(--ink); font-family:"Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size:15px; line-height:1.62; }}
  .sheet {{ max-width:1180px; margin:0 auto; background:#fff; padding:52px 62px 70px; box-shadow:0 10px 40px rgba(10,22,40,.12); }}
  .cover {{ text-align:center; padding:26px 0 40px; border-bottom:3px solid var(--navy); margin-bottom:34px; }}
  .cover .brand {{ letter-spacing:.42em; font-size:12px; font-weight:700; color:var(--sky); text-transform:uppercase; }}
  .cover h1 {{ font-size:33px; margin:16px 0 8px; color:var(--navy); line-height:1.22; }}
  .cover h2 {{ font-size:17px; font-weight:500; color:var(--muted); margin:0 0 20px; }}
  table.meta {{ margin:0 auto; border-collapse:collapse; font-size:13.5px; text-align:left; }}
  table.meta td {{ padding:5px 12px; border-bottom:1px solid var(--line); vertical-align:top; }}
  table.meta td:first-child {{ font-weight:700; color:var(--navy); white-space:nowrap; }}
  h1 {{ font-size:24px; color:var(--navy); border-bottom:2px solid var(--sky); padding-bottom:7px; margin:44px 0 16px; page-break-before:always; }}
  h1.nobreak {{ page-break-before:auto; }}
  h2 {{ font-size:19px; color:var(--navy2); margin:30px 0 10px; page-break-after:avoid; }}
  h3 {{ font-size:15.5px; color:var(--sky); margin:22px 0 8px; text-transform:uppercase; letter-spacing:.04em; page-break-after:avoid; }}
  p {{ margin:0 0 12px; text-align:justify; }}
  code {{ background:#F1F5FA; border:1px solid #E1EAF3; border-radius:4px; padding:1px 5px; font-family:"Cascadia Code", Consolas, monospace; font-size:12.5px; color:#1B4B75; }}
  pre {{ background:#0E1E33; color:#DCE9F6; padding:14px 16px; border-radius:8px; overflow:auto; font-size:12.5px; }}
  pre code {{ background:none; border:none; color:inherit; }}
  figure.fig {{ margin:20px 0 26px; text-align:center; page-break-inside:avoid; }}
  .figpage {{ display:flex; flex-direction:column; align-items:center; justify-content:center; }}
  figure.fig svg, figure.fig img {{ max-width:100% !important; height:auto; border:1px solid var(--line); border-radius:8px; background:#fff; padding:10px; }}
  figcaption {{ font-size:12.5px; color:var(--muted); margin-top:8px; font-style:italic; }}
  table {{ width:100%; border-collapse:collapse; margin:14px 0 22px; font-size:13px; page-break-inside:auto; }}
  thead {{ display:table-header-group; }}
  tr {{ page-break-inside:avoid; }}
  table td:nth-child(2), table th:nth-child(2) {{ white-space:nowrap; }}
  th {{ background:var(--navy); color:#fff; text-align:left; padding:8px 10px; font-weight:600; }}
  td {{ padding:7px 10px; border-bottom:1px solid var(--line); vertical-align:top; }}
  tbody tr:nth-child(even) {{ background:#F7FAFD; }}
  .toc {{ background:#F7FAFD; border:1px solid var(--line); border-radius:10px; padding:18px 24px; }}
  .toc ol {{ margin:0; padding-left:20px; }} .toc a {{ color:var(--navy); text-decoration:none; }} .toc a:hover {{ text-decoration:underline; }}
  .lead {{ background:#F0F7FF; border-left:4px solid var(--sky); padding:12px 16px; border-radius:0 8px 8px 0; }}
  @page {{ size: A4 landscape; margin: 14mm 12mm; }}
  @media print {{
    body {{ background:#fff; }}
    .sheet {{ box-shadow:none; padding:0; max-width:none; }}
    h1 {{ page-break-before: always; }}
    h1:first-of-type {{ page-break-before: avoid; }}
    .figpage {{ min-height: 0; page-break-inside: avoid; }}
    figure.fig {{ margin:0; }}
    figure.fig svg {{ max-height: 148mm !important; width: auto !important; height: auto !important; max-width: 100% !important; padding:4px; }}
    figcaption {{ margin-top:4px; }}
  }}
</style></head><body><div class="sheet">''')

H.append(f'''<div class="cover">
  <div class="brand">MARCHCORE · Band Management System</div>
  <h1>{TITULO}</h1>
  <h2>{SUBTITULO}</h2>
  <table class="meta">{''.join(f'<tr><td>{inline_html(k)}</td><td>{inline_html(v)}</td></tr>' for k, v in META_PORTADA)}</table>
</div>''')

H.append('<h1 class="nobreak" id="toc">Contenido</h1><div class="toc"><ol>')
H.append('<li><a href="#s1">Introducción y convenciones</a></li>')
H.append('<li><a href="#s2">Diagrama entidad-relación general</a></li>')
H.append('<li><a href="#s3">Diagrama de componentes por módulos</a></li>')
H.append('<li><a href="#s4">Diagramas de secuencia y casos de uso por módulo</a><ol>')
for i, m in enumerate(MODULOS, start=1):
    H.append(f'<li><a href="#m{i}">{inline_html(m["nombre"])}</a></li>')
H.append('</ol></li><li><a href="#s5">Matriz de trazabilidad</a></li><li><a href="#s6">Anexos</a></li></ol></div>')

H.append('<h1 id="s1">1. Introducción y convenciones</h1>')
for titulo, parr in INTRO:
    H.append(f'<h2>{inline_html(titulo)}</h2>')
    H.append(bloques(parr))

H.append('<h1 id="s2">2. Diagrama entidad-relación general</h1>')
H.append('<h2>2.1 Diagrama</h2>')
H.append(f'<p>{inline_html(ER["descripcion"])}</p>')
H.append(figura('01-er-general', 'Figura 1. Modelo entidad-relación de MARCHCORE (23 tablas).'))
H.append('<h3>2.1.1 Vistas por dominio (detalle legible)</h3>')
H.append('<p>El diagrama general permite ver la estructura completa; estas dos vistas lo desglosan por dominio para leer con comodidad cada entidad y sus claves.</p>')
H.append(f'<p>{inline_html(ER_A["descripcion"])}</p>')
H.append(figura('01b-er-banda', 'Figura 1a. Dominio de seguridad y operación de la banda.'))
H.append(f'<p>{inline_html(ER_B["descripcion"])}</p>')
H.append(figura('01c-er-musica', 'Figura 1b. Dominio de partituras y coreografía.'))
for titulo, parr in CIERRE_ER:
    H.append(f'<h2>{inline_html(titulo)}</h2>')
    H.append(bloques(parr))

H.append('<h1 id="s3">3. Diagrama de componentes por módulos</h1>')
H.append('<h2>3.1 Diagrama</h2>')
H.append(f'<p>{inline_html(COMP["descripcion"])}</p>')
H.append(figura('02-componentes', 'Figura 2. Componentes del sistema agrupados por capas y módulos.'))
for titulo, parr in CIERRE_COMP:
    H.append(f'<h2>{inline_html(titulo)}</h2>')
    H.append(bloques(parr))

H.append('<h1 id="s4">4. Diagramas de secuencia y casos de uso por módulo</h1>')
H.append('<p class="lead">Cada módulo se documenta con dos vistas: <strong>casos de uso</strong> (qué puede hacer cada actor) y <strong>secuencia</strong> (cómo colaboran los objetos para lograrlo). El orden sigue el menú de la aplicación.</p>')
for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    H.append(f'<h2 id="m{i}">4.{i} {inline_html(m["nombre"])}</h2>')
    H.append(f'<p>{inline_html(m["descripcion"])}</p>')
    H.append(tabla_html(['| Actores | Requisitos | Tablas |', '|---|---|---|', f'| {meta["actores"]} | {meta["rf"]} | {meta["tablas"]} |']))
    H.append(f'<h3>4.{i}.1 Casos de uso</h3>')
    H.append(figura(f'u-{m["slug"]}', f'Figura {2*i+1}. Casos de uso — {m["nombre"]}.'))
    H.append(f'<h3>4.{i}.2 Diagrama de secuencia</h3>')
    H.append(figura(f's-{m["slug"]}', f'Figura {2*i+2}. Secuencia — {m["nombre"]}.'))
    H.append(f'<p class="lead"><strong>Punto clave de diseño:</strong> {inline_html(meta["punto"])}</p>')

H.append('<h1 id="s5">5. Matriz de trazabilidad</h1>')
H.append('<p>Relación entre cada módulo, sus requisitos funcionales, las tablas que toca y las utilidades de dominio que reutiliza.</p>')
rows = ['| Módulo | Requisitos | Tablas principales | Utilidades de dominio |', '|---|---|---|---|']
for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    rows.append(f'| {i}. {m["nombre"]} | {meta["rf"]} | {meta["tablas"]} | {DOMINIO[m["slug"]]} |')
H.append(tabla_html(rows))

H.append('<h1 id="s6">6. Anexos</h1>')
H.append('<h2>6.1 Cómo regenerar los diagramas</h2>')
for p in ANEXOS[0][1]:
    if p.startswith('```'):
        continue
    H.append(f'<p>{inline_html(p)}</p>')
H.append('<pre><code>node work/render_diagramas.mjs   # renderiza los 30 diagramas a PNG y SVG\npython3 work/build_informe.py    # genera Markdown, HTML y DOCX\nnode work/build_pdf.mjs          # genera el PDF A4 horizontal</code></pre>')
H.append('<h2>6.2 Código Mermaid de todos los diagramas</h2>')
H.append('<p>Cada bloque se puede copiar a mermaid.live, GitHub, Notion o VS Code para editarlo y volver a renderizarlo.</p>')
for d in diag:
    if 'slug' in d:
        H.append(f'<h3>{inline_html(d["nombre"])} · casos de uso</h3><pre><code>{html.escape(d["casos"])}</code></pre>')
        H.append(f'<h3>{inline_html(d["nombre"])} · secuencia</h3><pre><code>{html.escape(d["secuencia"])}</code></pre>')
    else:
        H.append(f'<h3>{inline_html(d["titulo"])}</h3><pre><code>{html.escape(d["codigo"])}</code></pre>')
H.append('<h2>6.3 Glosario</h2>')
H.append(bloques(ANEXOS[1][1]))

H.append('<p style="margin-top:36px;text-align:center;color:#5A7086;font-size:12.5px">'
         'MARCHCORE · MÚSICA · DISCIPLINA · UNIDAD — Informe generado automáticamente desde los diagramas Mermaid del proyecto.</p>')
H.append('</div></body></html>')

open(OUT_HTML, 'w', encoding='utf-8').write('\n'.join(H))
print('HTML ✓', round(os.path.getsize(OUT_HTML)/1024), 'KB')

# ---------------------------------------------------------------- 3. DOCX
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from PIL import Image

NAVY = RGBColor(0x0A, 0x16, 0x28)
SKY = RGBColor(0x1E, 0x5C, 0x96)
GREY = RGBColor(0x5A, 0x70, 0x86)

doc = Document()
st = doc.styles['Normal']
st.font.name = 'Calibri'; st.font.size = Pt(10.5)
st.paragraph_format.space_after = Pt(6)
st.paragraph_format.line_spacing = 1.14

sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(2.2)
sec.top_margin = sec.bottom_margin = Cm(2.0)

def p_text(t, size=10.5, bold=False, italic=False, color=None, align=None, space_after=6):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if align: p.alignment = align
    # soporta **negrita** y `code`
    for i, parte in enumerate(re.split(r'(\*\*.+?\*\*|`.+?`)', t)):
        if not parte: continue
        r = p.add_run(parte.strip('*`') if (parte.startswith('**') or parte.startswith('`')) else parte)
        r.font.size = Pt(size); r.bold = bold or parte.startswith('**'); r.italic = italic
        r.font.name = 'Consolas' if parte.startswith('`') else 'Calibri'
        if color: r.font.color.rgb = color
    return p

def h1(t):
    p = doc.add_heading(t, level=1)
    for r in p.runs: r.font.color.rgb = NAVY; r.font.size = Pt(17); r.font.name = 'Calibri Light'
    p.paragraph_format.space_before = Pt(14); p.paragraph_format.space_after = Pt(8)

def h2(t):
    p = doc.add_heading(t, level=2)
    for r in p.runs: r.font.color.rgb = SKY; r.font.size = Pt(13)
    p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(4)

def h3(t):
    p = doc.add_heading(t, level=3)
    for r in p.runs: r.font.color.rgb = NAVY; r.font.size = Pt(11)
    p.paragraph_format.space_before = Pt(8); p.paragraph_format.space_after = Pt(2)

def add_table(rows, widths=None):
    head = [c.strip() for c in rows[0].strip('|').split('|')]
    body = [[c.strip() for c in r.strip('|').split('|')] for r in rows[2:]]
    t = doc.add_table(rows=1, cols=len(head))
    t.style = 'Light Grid Accent 1'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(head):
        cell = t.rows[0].cells[i]; cell.text = ''
        run = cell.paragraphs[0].add_run(h.replace('**',''))
        run.bold = True; run.font.size = Pt(9); run.font.color.rgb = NAVY
    for row in body:
        cells = t.add_row().cells
        for i, c in enumerate(row[:len(head)]):
            cells[i].text = ''
            run = cells[i].paragraphs[0].add_run(re.sub(r'[`*]', '', c))
            run.font.size = Pt(9)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)

def imagen(slug, caption, landscape=False):
    """Inserta imagen (PNG) con sección propia y pie de figura."""
    path = f'{IMG}/{slug}.png'
    w, h = Image.open(path).size
    max_w = 25.0 if landscape else 16.6
    max_h = 16.4 if landscape else 20.0
    ancho = max_w
    alto = ancho * h / w
    if alto > max_h:
        alto = max_h; ancho = alto * w / h
    doc.add_picture(path, width=Cm(ancho))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(caption); r.italic = True; r.font.size = Pt(8.5); r.font.color.rgb = GREY
    p.paragraph_format.space_after = Pt(10)

def nueva_seccion(landscape):
    s = doc.add_section(WD_SECTION.NEW_PAGE)
    if landscape:
        s.orientation = WD_ORIENT.LANDSCAPE
        s.page_width, s.page_height = Cm(29.7), Cm(21)
    else:
        s.orientation = WD_ORIENT.PORTRAIT
        s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin = s.right_margin = Cm(2.2)
    s.top_margin = s.bottom_margin = Cm(2.0)
    return s

# --- portada
for _ in range(3): doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('MARCHCORE · BAND MANAGEMENT SYSTEM'); r.font.size = Pt(10); r.bold = True
r.font.color.rgb = SKY; r.font.name = 'Calibri'
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(TITULO); r.font.size = Pt(26); r.bold = True; r.font.color.rgb = NAVY
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(SUBTITULO); r.font.size = Pt(13); r.font.color.rgb = GREY
doc.add_paragraph()
t = doc.add_table(rows=0, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
for k, v in META_PORTADA:
    cells = t.add_row().cells
    cells[0].text = ''; cells[1].text = ''
    r1 = cells[0].paragraphs[0].add_run(k); r1.bold = True; r1.font.size = Pt(9); r1.font.color.rgb = NAVY
    r2 = cells[1].paragraphs[0].add_run(v); r2.font.size = Pt(9)
doc.add_paragraph()
p_text('Documento generado a partir de los diagramas Mermaid del proyecto (work/diagramas.json) y exportado a Markdown, HTML, DOCX y PDF.',
       size=8.5, italic=True, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER)

# --- contenido
nueva_seccion(False)
h1('Contenido')
for linea in ['1. Introducción y convenciones', '2. Diagrama entidad-relación general',
              '3. Diagrama de componentes por módulos', '4. Diagramas de secuencia y casos de uso por módulo',
              '5. Matriz de trazabilidad', '6. Anexos: regeneración, código Mermaid y glosario']:
    p_text(linea, size=10.5)
p_text('Módulos documentados:', size=10.5, bold=True)
for i, m in enumerate(MODULOS, start=1):
    p_text(f'   4.{i} {m["nombre"]}', size=9.5)

h1('1. Introducción y convenciones')
for titulo, parr in INTRO:
    h2(titulo)
    for x in parr:
        p_text(x, align=WD_ALIGN_PARAGRAPH.JUSTIFY)

h1('2. Diagrama entidad-relación general')
h2('2.1 Diagrama')
p_text(ER['descripcion'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)
nueva_seccion(True)
imagen('01-er-general', 'Figura 1. Modelo entidad-relación de MARCHCORE (23 tablas).', landscape=True)
imagen('01b-er-banda', 'Figura 1a. Dominio de seguridad y operación de la banda.', landscape=True)
imagen('01c-er-musica', 'Figura 1b. Dominio de partituras y coreografía.', landscape=True)
nueva_seccion(False)
h2('2.1.1 Vistas por dominio (detalle legible)')
p_text(ER_A['descripcion'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)
p_text(ER_B['descripcion'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)
for titulo, parr in CIERRE_ER:
    h2(titulo)
    i = 0
    while i < len(parr):
        if es_tabla(parr[i]):
            rows = []
            while i < len(parr) and es_tabla(parr[i]):
                rows.append(parr[i]); i += 1
            add_table(rows)
            continue
        p_text(parr[i], align=WD_ALIGN_PARAGRAPH.JUSTIFY); i += 1

h1('3. Diagrama de componentes por módulos')
h2('3.1 Diagrama')
p_text(COMP['descripcion'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)
nueva_seccion(True)
imagen('02-componentes', 'Figura 2. Componentes del sistema agrupados por capas y módulos.', landscape=True)
nueva_seccion(False)
for titulo, parr in CIERRE_COMP:
    h2(titulo)
    i = 0
    while i < len(parr):
        if es_tabla(parr[i]):
            rows = []
            while i < len(parr) and es_tabla(parr[i]):
                rows.append(parr[i]); i += 1
            add_table(rows); continue
        p_text(parr[i], align=WD_ALIGN_PARAGRAPH.JUSTIFY); i += 1

h1('4. Diagramas de secuencia y casos de uso por módulo')
p_text('Cada módulo se documenta con dos vistas: casos de uso (qué puede hacer cada actor) y secuencia (cómo colaboran los objetos para lograrlo). El orden sigue el menú de la aplicación.', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    h2(f'4.{i} {m["nombre"]}')
    p_text(m['descripcion'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    add_table(['| Actores | Requisitos | Tablas |', '|---|---|---|',
               f'| {meta["actores"]} | {meta["rf"]} | {meta["tablas"]} |'])
    nueva_seccion(True)
    h3(f'4.{i}.1 Casos de uso — {m["nombre"]}')
    imagen(f'u-{m["slug"]}', f'Figura {2*i+1}. Casos de uso — {m["nombre"]}.', landscape=True)
    h3(f'4.{i}.2 Diagrama de secuencia — {m["nombre"]}')
    imagen(f's-{m["slug"]}', f'Figura {2*i+2}. Secuencia — {m["nombre"]}.', landscape=True)
    nueva_seccion(False)
    p_text('**Punto clave de diseño:** ' + meta['punto'], align=WD_ALIGN_PARAGRAPH.JUSTIFY)

h1('5. Matriz de trazabilidad')
p_text('Relación entre cada módulo, sus requisitos funcionales, las tablas que toca y las utilidades de dominio que reutiliza.', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
rows = ['| Módulo | Requisitos | Tablas principales | Utilidades |', '|---|---|---|---|']
for i, m in enumerate(MODULOS, start=1):
    meta = META[m['slug']]
    rows.append(f'| {i}. {m["nombre"]} | {meta["rf"]} | {meta["tablas"]} | {DOMINIO[m["slug"]]} |')
add_table(rows)

h1('6. Anexos')
h2('6.1 Cómo regenerar los diagramas')
p_text('Los diagramas se escriben una sola vez en work/diagramas.json (Mermaid) y de allí se generan las imágenes y los cuatro formatos del informe:', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
for cmd in ['node work/render_diagramas.mjs   # renderiza los 30 diagramas a PNG (2x) y SVG',
            'python3 work/build_informe.py    # genera Markdown, HTML y DOCX',
            'node work/build_pdf.mjs          # genera el PDF A4 horizontal']:
    p = doc.add_paragraph(); r = p.add_run(cmd); r.font.name = 'Consolas'; r.font.size = Pt(8.5)
h2('6.2 Código Mermaid de todos los diagramas')
p_text('El código fuente de los 30 diagramas se incluye en el anexo del archivo Markdown (INFORME_DIAGRAMAS_MARCHCORE.md) y del HTML, listo para copiar en mermaid.live, GitHub, Notion o VS Code.', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
h2('6.3 Glosario')
for x in ANEXOS[1][1]:
    p_text(x, align=WD_ALIGN_PARAGRAPH.JUSTIFY)

doc.save(OUT_DOCX)
print('DOCX ✓', round(os.path.getsize(OUT_DOCX)/1024), 'KB')
