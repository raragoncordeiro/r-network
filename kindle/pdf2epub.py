#!/usr/bin/env python3
"""PDF de paper -> EPUB para Kindle: texto que se agranda + tablas y figuras como imagen.
convert(bytes,titulo,autor,idioma) -> (epub, resumen); lanza Malo si no queda legible."""
import collections,html,io,re,uuid,zipfile
import pymupdf as fz
class Malo(Exception): pass
R=fz.Rect
TAB=re.compile(r"^\s*(table|tabela|tabla|cuadro|quadro)\s*\.?\s*(s?\d+|[ivxl]+)\b",re.I)
FIG=re.compile(r"^\s*(fig(ure|ura)?s?|gráfico|exhibit)\s*\.?\s*\d+",re.I)
END=re.compile(r"[.!?:;»”\")\]]\s*$")
hov=lambda a,b:min(a.x1,b.x1)-max(a.x0,b.x0)
area=lambda r:0 if r.is_empty else r.width*r.height

def lines(page):
    out=[]
    for b in page.get_text("dict",flags=fz.TEXT_PRESERVE_WHITESPACE)["blocks"]:
        for l in b.get("lines",[]):
            sp=[s for s in l["spans"] if s["text"].strip()]
            if not sp: continue
            big=max(sp,key=lambda s:len(s["text"].strip()))
            out.append(dict(r=R(l["bbox"]),sp=l["spans"],t="".join(s["text"] for s in l["spans"]),s=round(big["size"],1),
              b=bool(big["flags"]&16) or "bold" in big["font"].lower(),n=b["number"],dy=l["dir"][1],rot=abs(l["dir"][1])>.5))
    return out

def rules(page):
    o=[]
    for d in page.get_drawings():
        for it in d["items"]:
            if it[0]=="l": a,b=it[1],it[2]; r=R(min(a.x,b.x),min(a.y,b.y),max(a.x,b.x),max(a.y,b.y))
            elif it[0]=="re": r=R(it[1])
            else: continue
            if r.height<3 and r.width>25: o.append(r)
    return sorted(o,key=lambda r:r.y0)

def table(cap,L,RU,P,body,colw):
    """Zona de la tabla que empieza en el título cap: baja fila por fila hasta que vuelve el texto corrido."""
    c=cap["r"]; mid=(P.x0+P.x1)/2
    near=[r for r in RU if c.y0-4<r.y0<c.y1+70 and hov(r,c)>0]
    if colw>P.width*.6 or c.width>colw*1.25 or any(r.width>colw*1.25 for r in near): x0,x1=P.x0,P.x1
    else: x0,x1=(P.x0,mid) if (c.x0+c.x1)/2<mid else (mid,P.x1)
    ru=[r for r in RU if r.y0>c.y0 and min(r.x1,x1)-max(r.x0,x0)>r.width*.6]
    rows=[]
    for l in sorted(L,key=lambda l:l["r"].y0):
        if l["r"].y0<c.y0-1 or not x0-3<=(l["r"].x0+l["r"].x1)/2<=x1+3: continue
        y=(l["r"].y0+l["r"].y1)/2
        g=next((g for g in rows if abs(g[0]-y)<3.5),None)
        if g: g[1].append(l)
        else: rows.append((y,[l]))
    last=bottom=c.y1; seen=False
    for y,g in rows:
        t=" ".join(l["t"].strip() for l in g); top=min(l["r"].y0 for l in g); bot=max(l["r"].y1 for l in g)
        if cap not in g and (TAB.match(t) or FIG.match(t)): break
        cells=len(g) if len(g)>1 else len(re.findall(r"\S\s{3,}\S",t))+1
        dig=sum(ch.isdigit() for ch in t)/max(1,len(t.replace(" ","")))
        prose=sum(l["r"].width for l in g)>colw*.72 and cells<=2 and dig<.25
        normal=abs(g[0]["s"]-body)<.35; low=[r for r in ru if r.y0>top-2]
        dentro=bool(low) and low[0].y0-top<P.height*.75 and any(r.y0<top+2 and hov(r,low[0])>low[0].width*.4 for r in ru)
        if cap not in g and (cells>=3 or dig>.3): seen=True
        if not dentro:
            if seen and (top-last>26 or prose and normal or normal and cells==1 and dig<.1 and top-last>7): break
            if not seen and prose and normal and top>c.y1+4*body and not low: break
        last=bot; bottom=max(bottom,bot)
    for r in ru:
        if bottom-2<r.y0<bottom+6: bottom=r.y1+1
    if not seen or bottom-c.y1<12: return None
    ins=[l["r"] for _,g in rows for l in g if l["r"].y1<=bottom+1]+[r for r in ru if r.y0<=bottom+1]
    return R(min(r.x0 for r in ins)-4,c.y0-4,max(r.x1 for r in ins)+4,bottom+4)&P

def figures(page,P,L,tabs):
    A=area(P); c=[r for r in (R(i["bbox"])&P for i in page.get_image_info()) if .015*A<area(r)<.8*A]
    try: c+=[r for r in (R(r)&P for r in page.cluster_drawings(x_tolerance=8,y_tolerance=8)) if r.height>45 and r.width>60 and .02*A<area(r)<.8*A]
    except Exception: pass
    c=[r for r in c if not any(area(r&t)>.5*area(r) for t in tabs)]
    ch=True
    while ch:
        ch=False
        for i in range(len(c)):
            for j in range(i+1,len(c)):
                if (c[i]+(-10,-10,10,10)).intersects(c[j]): c[i]=c[i]|c[j]; del c[j]; ch=True; break
            if ch: break
    caps=[l["r"] for l in L if FIG.match(l["t"])]; out=[]
    for r in c:
        g=r+(-14,-8,8,16)
        for l in L:                    # rótulos de los ejes
            if area(g&l["r"])>0 and l["r"].width<r.width*.9 and not FIG.match(l["t"]): r=r|l["r"]
        cap=any(hov(k,r)>0 and (-5<k.y0-r.y1<60 or -5<r.y0-k.y1<60) for k in caps)
        if r.width>70 and r.height>45 and (cap or area(r)>.06*A and (r.y0+r.y1)/2>P.y0+60): out.append((r+(-3,-3,3,3))&P)
    return out

def markup(l):
    o=""
    for s in l["sp"]:
        t=html.escape(s["text"])
        if t.strip():
            if s["flags"]&1 or s["size"]<l["s"]*.75 and len(t.strip())<5: t=f"<sup>{t.strip()}</sup>"
            elif s["flags"]&2: t=f"<i>{t}</i>"
        o+=t
    return re.sub(r"</i>(\s*)<i>",r"\1",o)

def convert(data,title,author="",lang="en"):
    doc=fz.open(stream=data,filetype="pdf")
    if doc.needs_pass or not 0<doc.page_count<=140: raise Malo("número de páginas o clave")
    pages=[(p,lines(p)) for p in doc]; size=collections.Counter()
    for _,L in pages:
        for l in L: size[l["s"]]+=len(l["t"])
    txt="".join(l["t"] for _,L in pages for l in L)
    if len(txt)<350*len(pages): raise Malo("es foto escaneada o casi no tiene texto")
    if sum(c=="\ufffd" or "\ue000"<=c<="\uf8ff" or ord(c)<9 for c in txt)>.02*len(txt): raise Malo("letras ilegibles")
    body=size.most_common(1)[0][0]
    rep=collections.Counter(); nr=lambda t:re.sub(r"[\d\W]+","",t).lower()
    edge=lambda p,l:l["r"].y1<p.rect.y0+p.rect.height*.1 or l["r"].y0>p.rect.y0+p.rect.height*.9
    for p,L in pages:
        for k in {nr(l["t"]) for l in L if edge(p,l)}: rep[k]+=1
    imgs=[]; items=[]; nt=nf=0; tp=[]; zonas={}
    def shot(p,r,alt,giro=0):
        z=min(1500/r.width,4.2,2300/max(r.height,1)); pm=p.get_pixmap(matrix=fz.Matrix(z,z).prerotate(giro),clip=r,alpha=False)
        a,j=pm.tobytes("png"),pm.tobytes("jpeg",jpg_quality=82); e,b=("png",a) if len(a)<len(j)*1.3 else ("jpg",j)
        imgs.append((f"i{len(imgs)+1}.{e}",b)); return dict(k="img",f=imgs[-1][0],alt=alt)
    for pi,(p,L) in enumerate(pages):
        P=p.rect; L=[l for l in L if not(edge(p,l) and (nr(l["t"]) and rep[nr(l["t"])]>=max(3,len(pages)*.3) or re.fullmatch(r"[\s\d|\-–]*",l["t"])))]
        n=sum(len(l["t"]) for l in L); rot=[l for l in L if l["rot"]]
        if n<60 or sum(len(l["t"]) for l in rot)>.5*n:       # página acostada o pura imagen
            if n or p.get_images():
                items.append(shot(p,P,f"Página {pi+1}",(90 if rot[0]["dy"]<0 else -90) if rot else 0)); nt+=bool(rot); nf+=not rot
            continue
        ws=sorted(l["r"].width for l in L if abs(l["s"]-body)<.6 and len(l["t"])>25 and not l["rot"])
        colw=ws[int(len(ws)*.7)] if ws else P.width*.8; mid=(P.x0+P.x1)/2; two=colw<P.width*.5
        RU=rules(p); tabs=[]
        for l in sorted(L,key=lambda l:l["r"].y0):
            m=TAB.match(l["t"])
            if not m or l["rot"] or any(t.contains(l["r"]) for t in tabs): continue
            rest=l["t"][m.end():].lstrip()
            if rest and (rest[0].islower() or rest[0] in "),;"): continue      # "Table 2 shows…"
            t=table(l,L,RU,P,body,colw)
            if t: tabs.append(t)
        try:
            for t in p.find_tables().tables:
                r=(R(t.bbox)+(-3,-3,3,3))&P
                if t.row_count>=3 and t.col_count>=3 and area(r)<.85*area(P) and not any(area(r&x)>.3*area(r) for x in tabs): tabs.append(r)
        except Exception: pass
        Z=[(t,"Tabla") for t in tabs]+[(f,"Figura") for f in figures(p,P,L,tabs)]; zonas[pi]=Z
        if tabs: tp.append(pi)
        el=[]
        for l in L:
            if l["rot"] or any(area(z&l["r"])>.5*area(l["r"]) for z,_ in Z): continue
            e=el[-1] if el else None
            if e and e["n"]==l["n"]:
                q=e["L"][-1]; pr=q["r"]
                if abs(q["s"]-l["s"])<1.2 and q["b"]==l["b"] and l["r"].y0>=pr.y0-4 and (abs(l["r"].y0-pr.y0)<4 or not(l["r"].x0-e["r"].x0>6 and END.search(q["t"]))):
                    e["L"].append(l); e["r"]=e["r"]|l["r"]; continue
            el.append(dict(n=l["n"],L=[l],r=R(l["r"])))
        el+=[dict(z=k,r=z) for z,k in Z]
        side=lambda r:0 if not two or r.x0<mid-12 and r.x1>mid+12 and r.width>colw*1.15 else 1 if (r.x0+r.x1)/2<mid else 2
        bands=[[]]
        for e in sorted(el,key=lambda e:e["r"].y0):
            if side(e["r"]): bands[-1].append(e)
            else: bands+=[[e],[]]
        for e in (e for b in bands for e in sorted(b,key=lambda e:(side(e["r"]),e["r"].y0))):
            if "z" in e:
                nt+=e["z"]=="Tabla"; nf+=e["z"]!="Tabla"; items.append(shot(p,e["r"],f"{e['z']} (página {pi+1})")); continue
            h=""
            for l in e["L"]:
                s=markup(l).strip()
                h=h[:-1]+s if re.search(r"\w[-\u00ad]$",h) and s[:1].islower() else h+(" " if h else "")+s
            t="".join(l["t"] for l in e["L"]).strip(); s0=e["L"][0]["s"]; bold=all(l["b"] for l in e["L"]); k="p"
            if len(t)<160 and re.search(r"[^\W\d]{3}",t) and (s0>body*1.12 or bold and len(t)<110 and not TAB.match(t) and not FIG.match(t)): k="h"
            elif s0<body*.93: k="s"
            pv=next((x for x in reversed(items) if x["k"]!="img"),None)
            if k=="p" and pv and pv["k"]=="p" and not END.search(re.sub(r"<[^>]+>","",pv["h"])) and t[:1].islower():
                pv["h"]=(pv["h"][:-1] if re.search(r"\w-$",pv["h"]) else pv["h"]+" ")+h; continue
            items.append(dict(k=k,h=h))
    ap=[dict(k="h",h="Páginas originales con tablas",nuevo=1)]+[shot(pages[i][0],pages[i][0].rect,f"Página {i+1}") for i in tp[:15]] if tp else []
    return build(title,author,lang,items+ap,imgs),dict(paginas=len(pages),tablas=nt,figuras=nf,zonas=zonas)

def build(title,author,lang,items,imgs):
    E=html.escape; ch=[["Inicio",[f"<h1>{E(title)}</h1><p class='s'>{E(author)}</p>"]]]; ln=0
    for it in items:
        if it["k"]=="h":
            if ln>2500 or it.get("nuevo"): ch.append([html.unescape(re.sub(r"<[^>]+>","",it["h"]))[:90],[]]); ln=0
            x=f"<h2>{it['h']}</h2>"
        elif it["k"]=="img": x=f"<div class='f'><img src='{it['f']}' alt='{E(it['alt'])}'/></div>"
        else: x=f"<p class='{it['k']}'>{it['h']}</p>"
        ch[-1][1].append(x); ln+=len(x)
    lang=lang if re.fullmatch(r"[a-z]{2}",lang or "") else "en"; uid="urn:uuid:"+str(uuid.uuid5(uuid.NAMESPACE_URL,title+author))
    clean=lambda s:re.sub("[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]","",s)
    X=lambda t,b:clean(f"<?xml version='1.0' encoding='utf-8'?>\n<!DOCTYPE html>\n<html xmlns='http://www.w3.org/1999/xhtml' xmlns:epub='http://www.idpf.org/2007/ops' xml:lang='{lang}' lang='{lang}'><head><meta charset='utf-8'/><title>{E(t)}</title><link rel='stylesheet' type='text/css' href='s.css'/></head><body>{b}</body></html>")
    f=io.BytesIO()
    with zipfile.ZipFile(f,"w",zipfile.ZIP_DEFLATED) as z:
        z.writestr(zipfile.ZipInfo("mimetype"),"application/epub+zip")
        z.writestr("META-INF/container.xml","<?xml version='1.0'?><container version='1.0' xmlns='urn:oasis:names:tc:opendocument:xmlns:container'><rootfiles><rootfile full-path='O/c.opf' media-type='application/oebps-package+xml'/></rootfiles></container>")
        z.writestr("O/s.css","body{line-height:1.4}h1{font-size:1.4em}h2{font-size:1.15em;margin:1.2em 0 .4em}p{margin:0 0 .7em}.s{font-size:.85em}.f{margin:1em 0;text-align:center;page-break-inside:avoid}img{width:100%}sup{font-size:.7em}")
        for i,(t,b) in enumerate(ch): z.writestr(f"O/c{i}.xhtml",X(t,"\n".join(b)))
        z.writestr("O/nav.xhtml",X("Índice","<nav epub:type='toc'><ol>"+"".join(f"<li><a href='c{i}.xhtml'>{E(t)}</a></li>" for i,(t,_) in enumerate(ch))+"</ol></nav>"))
        for n,b in imgs: z.writestr("O/"+n,b)
        man="".join(f"<item id='c{i}' href='c{i}.xhtml' media-type='application/xhtml+xml'/>" for i in range(len(ch)))+"".join(f"<item id='{n[:-4]}' href='{n}' media-type='image/{'png' if n.endswith('png') else 'jpeg'}'/>" for n,_ in imgs)
        spine="".join(f"<itemref idref='c{i}'/>" for i in range(len(ch)))
        z.writestr("O/c.opf",clean(f"<?xml version='1.0' encoding='utf-8'?><package xmlns='http://www.idpf.org/2007/opf' version='3.0' unique-identifier='u'><metadata xmlns:dc='http://purl.org/dc/elements/1.1/'><dc:identifier id='u'>{uid}</dc:identifier><dc:title>{E(title)}</dc:title><dc:creator>{E(author)}</dc:creator><dc:language>{lang}</dc:language><meta property='dcterms:modified'>2026-01-01T00:00:00Z</meta></metadata><manifest><item id='nav' href='nav.xhtml' media-type='application/xhtml+xml' properties='nav'/><item id='css' href='s.css' media-type='text/css'/>{man}</manifest><spine>{spine}</spine></package>"))
    return f.getvalue()
