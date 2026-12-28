#!/usr/bin/env python3
"""Busca papers de acceso abierto de los autores de authors.json y los manda al Kindle.
SEND=1 envía; sin eso solo prueba (no envía ni marca nada).
Secrets: KINDLE_EMAIL, GMAIL_USER, GMAIL_APP_PASSWORD (OPENALEX_KEY opcional)."""
import json,os,re,smtplib,sys,time,unicodedata,urllib.parse,urllib.request
from email.message import EmailMessage
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
STATE=os.path.join(ROOT,"data/kindle/sent.json"); MAX=17*1024*1024
UA={"User-Agent":"Mozilla/5.0 (compatible; R-Kindle/1.0)"}
env=lambda k:(os.environ.get(k) or "").strip()

def get(url,limit=None,timeout=40):
    if not url.lower().startswith(("https://","http://")): raise ValueError("url")
    with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=timeout) as r:
        return r.read((limit or 50_000_000)+1)

def api(path,**q):
    if env("OPENALEX_KEY"): q["api_key"]=env("OPENALEX_KEY")
    u=f"https://api.openalex.org/{path}?{urllib.parse.urlencode(q)}"
    for i in range(4):
        try: return json.loads(get(u))
        except Exception as e:
            err=type(e).__name__+" "+str(getattr(e,"code","")); time.sleep(3*(i+1))
    raise RuntimeError(f"OpenAlex {path}: {err}")   # sin URL: puede llevar la llave

def places(a): return " | ".join(x["institution"]["display_name"] for x in a.get("affiliations",[]))

def ids(a):
    if a.get("ids"): return a["ids"]
    c=[x for x in api("authors",search=a["nombre"],per_page=15)["results"] if re.search(a["pista"],places(x),re.I)]
    c.sort(key=lambda x:-x["works_count"])
    for x in c[:4]: print("   candidato",x["id"].split("/")[-1],x["display_name"],x["works_count"],"|",places(x)[:120])
    return [c[0]["id"].split("/")[-1]] if c else []

def works(a):
    i=ids(a)
    if not i: print("   !! autor no encontrado"); return []
    r=api("works",filter=f"authorships.author.id:{'|'.join(i)},is_oa:true,type:article|preprint|review|book-chapter|report",sort="cited_by_count:desc",per_page=100)["results"]
    def lead(w): return any((x["author"].get("id") or "").split("/")[-1] in i and x["author_position"] in("first","last") for x in w["authorships"])
    return sorted(r,key=lambda w:not lead(w))   # primero los que lideró, y dentro, los más citados

def pdf(w):
    urls=[]
    for l in [w.get("best_oa_location")]+w.get("locations",[]):
        if l and l.get("is_oa") and l.get("pdf_url") and l["pdf_url"] not in urls: urls.append(l["pdf_url"])
    for u in urls[:4]:
        try:
            b=get(u,MAX)
            if b[:1024].find(b"%PDF")>=0 and len(b)<=MAX: return b
        except Exception as e: print("     x",urllib.parse.urlsplit(u).netloc,type(e).__name__,getattr(e,"code",""))
    return None

def key(w): return (w.get("doi") or w["id"]).lower()
def norm(s): return re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFKD",s or "").encode("ascii","ignore").decode().lower())

def kindle(w,b,name):      # versión Kindle: texto + tablas como imagen. None si el PDF no se deja
    try:
        import pdf2epub
        e,i=pdf2epub.convert(b," ".join(re.sub(r"<[^>]+>","",w["title"]).split()),name,w.get("language") or "en")
        print(f"     versión Kindle: {i['paginas']} pág, {i['tablas']} tablas, {i['figuras']} figuras, {len(e)//1024} KB")
        return e if len(e)<=MAX else None
    except Exception as x: print("     sin versión Kindle, va solo el PDF:",type(x).__name__,str(x)[:100]); return None

def mail(name,w,b,cfg):
    t=" ".join(re.sub(r"<[^>]+>","",w["title"]).split())
    fn=re.sub(r"[^\w .\-]","",f"{name.split()[-1]} {w['publication_year']} - {t}")[:110].strip()
    e=kindle(w,b,name); F=[(e,"application","epub+zip",fn+".epub")] if e else []
    if not e or cfg.get("pdf_original",True): F.append((b,"application","pdf",("PDF - " if e else "")+fn+".pdf"))
    groups=[F] if sum(len(f[0]) for f in F)<=MAX else [[f] for f in F]
    with smtplib.SMTP_SSL("smtp.gmail.com",465,timeout=90) as s:
        s.login(env("GMAIL_USER"),env("GMAIL_APP_PASSWORD").replace(" ",""))
        for g in groups:
            m=EmailMessage(); m["From"]=env("GMAIL_USER"); m["To"]=env("KINDLE_EMAIL"); m["Subject"]="Paper"; m.set_content(t)
            for d,x,y,n in g: m.add_attachment(d,maintype=x,subtype=y,filename=n)
            s.send_message(m)
    return bool(e)

def link(w):
    l=w.get("best_oa_location") or {}
    return l.get("pdf_url") or l.get("landing_page_url") or w.get("doi") or w["id"]

def wid(w): return w["id"].split("/")[-1]

def catalog(cat,sent):
    ok={x["id"] for x in sent}
    o=["# Papers por autor","","Los abiertos que encontró el robot, en el orden en que los intenta mandar. ✅ = ya enviado al Kindle.",""]
    for name,q in cat:
        o+=[f"## {name} ({len(q)})",""]
        for i,w in enumerate(q,1):
            t=" ".join(re.sub(r"<[^>]+>","",w["title"]).split()).replace("[","(").replace("]",")")
            o.append(f"{i}. {'✅ ' if key(w) in ok else ''}[{t}](<{link(w)}>) · {w['publication_year']} · {w.get('language') or '?'} · {w['cited_by_count']} citas")
        o.append("")
    os.makedirs(os.path.dirname(STATE),exist_ok=True)
    J={"actualizado":time.strftime("%Y-%m-%d"),"autores":[{"n":n,"p":[{"id":wid(w),"t":" ".join(re.sub(r"<[^>]+>","",w["title"]).split())[:220],"y":w["publication_year"],"l":w.get("language") or "","c":w["cited_by_count"],"u":link(w)} for w in q[:60]]} for n,q in cat]}
    json.dump(J,open(os.path.join(os.path.dirname(STATE),"catalog.json"),"w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
    open(os.path.join(os.path.dirname(STATE),"CATALOGO.md"),"w",encoding="utf-8").write("\n".join(o))

def save(sent,w,name):
    sent[:]=[x for x in sent if x["id"]!=key(w)]   # reenvío: queda una sola vez
    sent.append({"id":key(w),"w":wid(w),"titulo":w["title"],"autor":name,"año":w["publication_year"],"u":link(w),"enviado":time.strftime("%Y-%m-%d")})
    os.makedirs(os.path.dirname(STATE),exist_ok=True)
    json.dump(sent,open(STATE,"w",encoding="utf-8"),ensure_ascii=False,indent=1)

def report(lines):
    if env("RESULT"): open(env("RESULT"),"w",encoding="utf-8").write("\n".join(lines)+"\n")

def picked(ids_,cfg,sent,send):   # papers escogidos a mano desde la app
    of={i:a["nombre"] for a in cfg["autores"] for i in a.get("ids",[])}; out=[]; n=0
    for w in api("works",filter="openalex:"+"|".join(ids_),per_page=50)["results"]:
        au=[(x["author"].get("id") or "").split("/")[-1] for x in w["authorships"]]
        name=next((of[i] for i in au if i in of),None) or (w["authorships"][0]["author"]["display_name"] if w["authorships"] else "Paper")
        b=pdf(w)
        if not b: out.append(f"❌ {w['title']} — no se pudo bajar. Ábrelo aquí: {link(w)}"); continue
        if send: mail(name,w,b,cfg); save(sent,w,name)
        else: kindle(w,b,name)
        n+=1; out.append(f"✅ {w['title']}")
    print("\n".join(out)); report([f"**{n} de {len(ids_)} enviados a tu Kindle.**",""]+["- "+x for x in out])

def main():
    send=env("SEND")=="1"; need=[k for k in("KINDLE_EMAIL","GMAIL_USER","GMAIL_APP_PASSWORD") if not env(k)]
    if send and need:
        report(["No se envió nada. Faltan estos secrets en GitHub: "+", ".join(need)]); sys.exit("Faltan secrets en GitHub: "+", ".join(need))
    if send and not env("KINDLE_EMAIL").lower().endswith("@kindle.com"): sys.exit("KINDLE_EMAIL debe terminar en @kindle.com")
    cfg=json.load(open(os.path.join(HERE,"authors.json"),encoding="utf-8"))
    sent=json.load(open(STATE,encoding="utf-8")) if os.path.exists(STATE) else []
    pick=list(dict.fromkeys(re.findall(r"\bW\d{5,12}\b",env("PICK"))))[:10]
    if pick: return picked(pick,cfg,sent,send)
    done={x["id"] for x in sent}|{norm(x["titulo"]) for x in sent}
    queues=[]; cat=[]
    for a in cfg["autores"]:
        if not a["on"]: continue
        print("##",a["nombre"])
        try: q=works(a)
        except Exception as e: print("   !!",e); continue
        q=[w for w in q if w.get("title")]; cat.append((a["nombre"],list(q)))
        q=[w for w in q if key(w) not in done and norm(w["title"]) not in done]
        print(f"   {len(q)} abiertos por leer"); queues.append((a["nombre"],q))
    n=0; tries={}; out=[]
    if queues:                              # el turno rota según lo ya enviado
        k=len(sent)%len(queues); queues=queues[k:]+queues[:k]
    while n<cfg["por_semana"] and any(q for _,q in queues):
        for name,q in queues:
            while q and n<cfg["por_semana"] and tries.get(name,0)<25:
                w=q.pop(0); tries[name]=tries.get(name,0)+1
                if key(w) in done or norm(w["title"]) in done: continue
                b=pdf(w)
                if not b: continue
                if send:
                    mail(name,w,b,cfg)
                    save(sent,w,name)
                else: kindle(w,b,name)
                done|={key(w),norm(w["title"])}; n+=1; out.append(f"- ✅ {w['title']} ({name})")
                print("ENVIADO" if send else "PRUEBA",f"[{name}] {w['publication_year']} {w['title'][:110]} ({len(b)//1024} KB)"); break
            if tries.get(name,0)>=25: q.clear()
    catalog(cat,sent)
    print(f"Total: {n}"); report([f"**{n} enviados a tu Kindle.**",""]+out)
    if not n: sys.exit("No se encontró ningún PDF")
if __name__=="__main__": main()
