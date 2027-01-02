#!/usr/bin/env python3
"""Builds the site: every faction, category, card and rule becomes its own finished HTML page.

  python3 src/build.py                      build again after a change in src/ or data.json
  python3 src/build.py --from FOLDER        first take over app, data and pictures from the single-page version

Needs: pip install pillow playwright && playwright install chromium

src/app.html is the whole program (look, search, homebrew, compare). A headless browser runs it once and saves
each view as a page, so pages and program never differ. src/ssg.js connects the finished pages to the program.
"""
import argparse,asyncio,base64,collections,hashlib,html,io,json,os,re,shutil,sys,time,threading,functools,http.server,unicodedata
from PIL import Image
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));A=argparse.ArgumentParser();A.add_argument('--root',default=os.path.dirname(HERE));A.add_argument('--from',dest='take');A=A.parse_args()
OUT=os.path.abspath(A.root);TAKE=A.take and os.path.abspath(A.take);HOST='https://mecatol-archives.github.io';VER=json.load(open(HERE+'/version.json'))['version'];SITE='Mecatol Archives'
T0=time.time()
def log(*a): print(f'{time.time()-T0:6.1f}s',*a,flush=True)
def put(p,s):
    p=OUT+'/'+p;os.makedirs(os.path.dirname(p),exist_ok=True);b=s if isinstance(s,bytes) else s.encode()
    if not(os.path.exists(p) and open(p,'rb').read()==b): open(p,'wb').write(b)
    WROTE.add(os.path.relpath(p,OUT))
WROTE=set()
def take():
    """Copies the single-page version (index.html, data.json, icons.js, b/*.json, img, fonts, icons) into this folder."""
    put('src/app.html',open(TAKE+'/index.html').read());put('src/icons.js',open(TAKE+'/icons.js').read());put('data.json',open(TAKE+'/data.json').read());put('manifest.webmanifest',open(TAKE+'/manifest.webmanifest').read())
    for d in('img','fonts'):
        for root,_,fs in os.walk(TAKE+'/'+d):
            for f in fs: q=os.path.join(root,f);put(os.path.relpath(q,TAKE),open(q,'rb').read())
    for f in('favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable.png','og3.png'): put(f,open(TAKE+'/'+f,'rb').read())
    used=pics(json.load(open(TAKE+'/data.json'))['items']);have=set()
    for f in sorted(os.listdir(TAKE+'/b')):
        for k,v in json.load(open(f'{TAKE}/b/{f}')).items():
            i=f'{f[:-5]}/{k}'
            if i not in used: continue
            m=re.match(r'data:image/(\w+);base64,',v);raw=base64.b64decode(v[m.end():]);have.add(i)
            if m[1]!='webp': q=io.BytesIO();Image.open(io.BytesIO(raw)).save(q,'WEBP',quality=88,method=6);raw=q.getvalue()
            put(f'p/{i}.webp',raw)
    if used-have: raise SystemExit(f'pictures missing: {sorted(used-have)[:9]}')
    for root,_,fs in os.walk(OUT+'/p'):
        for f in fs:
            q=os.path.relpath(os.path.join(root,f),OUT)
            if q not in WROTE: os.remove(OUT+'/'+q)
    log('taken over from',TAKE)
def pics(items): return set(re.findall(r'"(?:im|pc|lc)": ?"([^"]+)"',json.dumps(items)))
if TAKE: take()
if HERE!=OUT+'/src':
    for f in('build.py','single.py','ssg.js','hook.js','head.js','sw.js','version.json','slugs.json','README.md'):
        if os.path.exists(HERE+'/'+f): put(f if f=='README.md' else 'src/'+f,open(HERE+'/'+f).read())
SRC=OUT+'/src';src=open(SRC+'/app.html').read();data=json.load(open(OUT+'/data.json'));I=data['items'];BY={e['id']:e for e in I}
for e in I: e.pop('sl',None)

# ---------------------------------------------------------------- pictures and icons
DIM={};PICS=hashlib.sha1()
def pictures():
    for i in sorted(pics(I)): f=f'{OUT}/p/{i}.webp';DIM[i]=Image.open(f).size;PICS.update(f'{i} '.encode()+hashlib.sha1(open(f,'rb').read()).digest())
def icons(js,pre):
    o={};found=re.findall(r'(?:"([^"]+)":\s*|window\.TI\.(\w+)\s*=\s*)"data:image/([\w+]+);base64,([A-Za-z0-9+/=]+)"',js)
    if len(found)!=js.count('data:image/'): raise SystemExit(f'icons: {len(found)} read, {js.count("data:image/")} in the file')
    for k,k2,mt,b in found:
        k=k or k2
        n=pre+re.sub(r'[^a-z0-9]+','-',k.lower()).strip('-');raw=base64.b64decode(b)
        if mt=='png': q=io.BytesIO();Image.open(io.BytesIO(raw)).save(q,'WEBP',lossless=True,method=6);raw=q.getvalue()
        elif mt not in('webp','svg+xml'): raise SystemExit('icon type '+mt)
        x='svg' if mt=='svg+xml' else 'webp'
        while f'ic/{n}.{x}' in WROTE: n+='-2'
        put(f'ic/{n}.{x}',raw);o[k]=f'/ic/{n}.{x}'
    return o

# ---------------------------------------------------------------- addresses: a card keeps its address once it has one
def slug(t):
    t=unicodedata.normalize('NFD',t);t=re.sub("[\u0300-\u036f'’Ω]",'',t).lower();return re.sub(r'[^a-z0-9]+','-',t).strip('-')
SETS={'Base':'base-game','PoK':'prophecy-of-kings','TE':'thunders-edge','TF':'twilights-fall','DS':'discordant-stars','US':'uncharted-space','BR':'blue-reverie','BRx':'blue-reverie','Mon':'monuments','Abs':'absol'}
SHARED={'System','Public objective','Secret objective','Exploration','Relic','Reference','Codex','Outdated'}  # also shown in Twilight's Fall
def slugs():
    p=HERE+'/slugs.json';old=json.load(open(p)) if os.path.exists(p) else {}
    fac={e['fk']:slug(re.sub('^The ','',e['n'])) for e in I if e['t']=='Faction'};taken=collections.defaultdict(dict)
    kind=lambda e:'f' if e['t']=='Faction' else 'r' if e['t']=='Reference' else 'c'
    def spaces(e):  # lists in which the address must be the only one
        k=kind(e)
        return [k+'-tf'] if e['s']=='TF' else [k]+([k+'-tf'] if e['t'] in SHARED or e['t']=='Faction' and not e.get('hb') else [])
    out={}
    for e in I:
        if e['id'] in old and all(old[e['id']] not in taken[s] for s in spaces(e)):
            out[e['id']]=old[e['id']]
            for s in spaces(e): taken[s][old[e['id']]]=e['id']
    rank=lambda e:(e['t']=='Outdated',bool(e.get('dup')),bool(e.get('hb')),e['s'] in('Abs','BRx','US'),['Base','PoK','TE','TF','DS','US','BR','BRx','Mon','Abs'].index(e['s']))
    for e in sorted((e for e in I if e['id'] not in out),key=rank):
        b=fac[e['fk']] if e['t']=='Faction' else slug(re.sub('^The ','',e['n']) if e['t']!='Reference' else e['n']) or slug(e['id']);t=slug(e.get('tl') or e['t']);f=fac.get(e.get('f') or '','');s=SETS[e['s']]
        if e['t']=='Outdated': c=[b+'-outdated',b+'-outdated-'+slug(e.get('cx') or e['s'])]
        elif e['s'] in('Abs',): c=[b+'-absol',f'{b}-absol-{t}']
        else: c=[b,f'{b}-{t}']+([f'{b}-{f}'] if f else [])+[f'{b}-{s}',f'{b}-{t}-{s}']
        c+=[f'{c[0]}-{n}' for n in range(2,60)]
        x=next(x for x in c if all(x not in taken[q] for q in spaces(e)));out[e['id']]=x
        for q in spaces(e): taken[q][x]=e['id']
    s=json.dumps(out,ensure_ascii=False,separators=(',',':'),indent=0);open(p,'w').write(s);put('src/slugs.json',s);return out

# ---------------------------------------------------------------- style sheet and script
def rx(s,a,b,n=1):
    if s.count(a)!=n: raise SystemExit(f'build: expected {n}x, found {s.count(a)}x: {a[:120]}')
    return s.replace(a,b)
def stylesheet():
    css='\n'.join(re.findall(r'<style>([\s\S]*?)</style>',src));css=re.sub(r'/\*[\s\S]*?\*/','',css)
    # what was a button and is now a link keeps its look
    css=re.sub(r'([^{}]+)\{',lambda m:m[0] if m[1].strip().startswith('@') else re.sub(r'(?<![\w.#\-\[="])button(?![\w\-="])',':is(button,:where(a[data-l]))',m[1])+'{',css)
    css=re.sub(r'url\((["\']?)(fonts|img)/',r'url(\1/\2/',css).replace('[aria-pressed=true]',':is([aria-pressed=true],[aria-current=true])')
    return """:where(a[data-l]:not([hidden])){display:inline-block;align-content:center}
:where(a[data-l]){padding:1px 6px;border:0 solid;text-align:center;text-decoration:none;color:inherit;font:inherit;letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(img[height]){height:auto}
"""+css.strip()+"""
a.tnm,a.tlk.tlk,a.fsl,a.tul{display:inline-block;width:fit-content}a.tfg{width:fit-content}
h1.logo a{all:unset;display:block;cursor:pointer}h1.logo a:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
html.sc main{min-height:100vh}
html.wait main>*{visibility:hidden}html.wait main::before{content:"Loading card data…";position:absolute;color:var(--mute)}html.wait body.home main::before{left:0;right:0;top:min(42vh,340px);text-align:center}
html:not(.js) #res .tabhide,html:not(.js) #res .tabhead{display:block!important}html:not(.js) #res .ftabs,html:not(.js) #more,html:not(.js) body header.bar .row.fgr,html:not(.js) .bar .qw,html:not(.js) #lay,html:not(.js) #thm{display:none!important}
"""
def script(build=False):
    blocks=re.findall(r'<script>([\s\S]*?)</script>',src);main=next(b for b in blocks if 'const TC0=' in b);small=[b for b in blocks if b is not main and 'ia-theme' not in b]
    s=main
    s=rx(s,"const bundle=b=>BC[b]||(BC[b]=fetch('b/'+b+'.json').then(r=>r.json()).catch(()=>{delete BC[b];return {}}));\nconst pic=id=>{const [b,k]=id.split('/');return bundle(b).then(m=>m[k]||'')};","const PU=id=>'/p/'+id+'.webp',pic=id=>Promise.resolve(PU(id));")
    s=re.sub(r"const io=\('IntersectionObserver' in window\)\?.*?:null;",'const io=null;',s,count=1,flags=re.S);assert 'new IntersectionObserver' not in s
    s=rx(s,"function load(im){const id=im.dataset.b;if(URLC[id]){im.src=URLC[id];return}pic(id).then(u=>{if(u){URLC[id]=u;im.src=u}})}","function load(im){im.loading='lazy';im.src=PU(im.dataset.b)}")
    s=rx(s,"const T=window.TI||{};",'const T='+json.dumps(TI,separators=(',',':'))+';')
    s,n=re.subn(r'const UICON=\{[^\n]*\};?\n',lambda m:'const UICON='+json.dumps(UI,separators=(',',':'))+';\n',s);assert n==1
    # the card data is read on demand
    a=s.index("fetch('data.json').then(r=>r.json()).then(d=>{");z=s.index("FULL=ALL;try{const v=JSON.parse(localStorage.getItem('mecatol-hbsets')",a);e=s.index("Reload the page to try again.'});",z)+len("Reload the page to try again.'});")
    s=s[:a]+'function ingest(d){'+s[a+len("fetch('data.json').then(r=>r.json()).then(d=>{"):z]+'FULL=ALL;FWORDS=null;applyHB()}'+s[e:]
    s=rx(s,"history.replaceState({ma:HCUR},'',location.href)}catch(e){}\nconst snap","history.replaceState({...history.state,ma:HCUR},'',location.href)}catch(e){}\nconst snap")
    s=re.sub(r'\nfunction fixUrl\(\)\{.*\n','\n',s,count=1);s=re.sub(r'\nfunction drawBack\(\)\{.*\n','\n',s,count=1);assert 'function fixUrl' not in s and 'function drawBack' not in s
    s=rx(s,"$('#back').addEventListener('click',()=>{if(HCUR>HBASE&&HIST.length)history.back();else step(-1)});","$('#back').addEventListener('click',()=>goBack());")
    s=rx(s,"const h=location.hash.slice(1);if(h&&FN[h]&&h!==st.f)fac(h,true)","const k=facKey(location.hash.slice(1));if(k)location.href=facUrl(k)")
    s=rx(s,"let tm;function typed(v){","let tm;function typed(v){if(!DATA){if(v.trim()||st.q)need().then(()=>typed($('#q').value)).catch(()=>{});return}")
    s=rx(s,"function peek(id){const e=BY[id];if(!onFac()||!e)return false;","function peek(id,h,u){const e=BY[id];if(!onFac()||!e&&!h)return false;")
    s=rx(s,"const i=d.dataset.id;closePv();go(i)}","const i=d.dataset.id,u=d.dataset.u;closePv();if(DATA)go(i);else leaveTo(u)}")
    s=rx(s,"d.dataset.id=id;d.querySelector('.pvc').innerHTML=card(e,[]);","d.dataset.id=id;d.dataset.u=u||'';d.querySelector('.pvc').innerHTML=h||card(e,[]);")
    s=rx(s,"function show(el){const e=BY[el.dataset.go||el.dataset.ti||el.dataset.bz];if(!e)return;\n    pop.innerHTML=card(e,[]);","function show(el,h){const e=BY[el.dataset.go||el.dataset.ti||el.dataset.bz];if(!h&&!DATA){if(el.href)frag(el.href).then(x=>{if(x&&cur===el)show(el,x)});else if(el.dataset.bz)need().then(()=>{if(cur===el)show(el)}).catch(()=>{});return}if(!h&&!e)return;\n    pop.innerHTML=h||card(e,[]);")
    a=s.index("  const show=i=>{tabs.forEach(t=>t.els.forEach(x=>x.classList.add('tabhide')))");z=s.index("if(b)show(+b.dataset.i)});\n}",a)+len("if(b)show(+b.dataset.i)});\n}")
    s=s[:a]+'  wireTabs(tabs,bar,btt,bx)}'+s[z:]
    s=rx(s,"function sync(){$('#q').value=st.q;","function sync(){$('#q').value=st.only?'':st.q;")
    s=rx(s,"if(d)step(d);else fixUrl();ovSync()});","if(d){if(d<0?HIST.length<-d:FWD.length<d){location.reload();return}step(d)}else fixUrl();ovSync()});")
    s=rx(s,"document.querySelectorAll('#mode button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m==='1'===TFM)))","document.querySelectorAll('#mode [data-m]').forEach(b=>b.dataset.m==='1'===TFM?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))")
    s=rx(s,"inMF=new URLSearchParams(location.search).has('mf'),inDF=new URLSearchParams(location.search).has('df');","FRM=(()=>{try{return frameElement?frameElement.parentNode.id:''}catch(e){return ''}})(),inMF=FRM==='mframe',inDF=FRM==='dframe';")
    s=rx(s,"i.src=location.pathname+'?df=1'+location.hash;",'i.src=location.href;');s=rx(s,"i.src=location.pathname+'?mf=1'+location.hash;",'i.src=location.href;')
    s=rx(s,"if(e.data==='df-exit'&&i&&e.source===i.contentWindow){set('');apply()}","if(e.data==='df-exit'&&i&&e.source===i.contentWindow)out(i)")
    s=rx(s,"e.source===document.querySelector('#mframe iframe').contentWindow){set('');apply()}","e.source===document.querySelector('#mframe iframe').contentWindow)out(document.querySelector('#mframe iframe'))")
    s=rx(s,"function dfit(){","function out(i){const u=i.contentWindow.location.href;set('');if(u!==location.href)location.href=u;else apply()}\nfunction dfit(){")
    assert s.count('location.search).has(')==0
    s=s.rstrip();assert s.startswith('\n{') and s.endswith('}')
    s=s[:-1]+'\n'+SSG.replace("const PU=id=>'/p/'+id+'.webp';\n",'').replace('SEED.','SEED.')+(HOOK if build else '')+'}\n'
    small=[rx(b,"register('sw.js'","register('/sw.js'") if 'serviceWorker' in b else b for b in small]
    s='/* built from src by build.py: do not edit here */\nconst SEED='+json.dumps(SEED,ensure_ascii=False,separators=(',',':'))+';\n'+s+'\n'.join(b.strip().rstrip(';')+';' for b in small)
    s=re.sub(r'(src|href)=(\\?["\'])img/',r'\1=\2/img/',s)
    left=[x for x in re.findall(r'.{30}["\'`(]img/.{10}',s)];assert not left,left
    return s+'\n'
SSG=open(HERE+'/ssg.js').read()
HOOK=open(HERE+'/hook.js').read()

# ---------------------------------------------------------------- page frame
def shell():
    b=src[src.index('<header class="bar">'):src.index('<script src="icons.js">')];b=re.sub(r'<style>[\s\S]*?</style>\n?','',b)
    b=rx(b,'<h1 class="logo"><img src="img/logo.webp" width="1400" height="259" alt="Mecatol Archives"></h1>','<h1 class="logo"><a data-l href="/"><img src="/img/logo.webp" width="1400" height="259" alt="Mecatol Archives"></a></h1>')
    b=rx(b,'<button type="button" data-m="0">Standard</button><button type="button" data-m="1">Twilight\'s Fall</button>','<a data-l href="/" data-m="0">Standard</a><a data-l href="/twilights-fall/" data-m="1">Twilight\'s Fall</a>')
    b=rx(b,'<button id="idxb" type="button" title="Open the A–Z index of everything">A–Z index</button>','<a data-l id="idxb" href="/a-z/" title="Open the A–Z index of everything">A–Z index</a>')
    b=rx(b,'<main>\n<div id="load">Loading card data…</div>\n','<main>\n<script>MA.top()</script>\n')
    b=rx(b,'<button type="button" id="cmpo" class="cmpo">Compare factions</button>','<a data-l id="cmpo" class="cmpo" href="/compare/">Compare factions</a>')
    b=rx(b,'<button id="tmo" type="button" title="Rank factions and cards in tiers">Tier maker</button>','<a data-l id="tmo" href="/tier-maker/" title="Rank factions and cards in tiers">Tier maker</a>')
    b=rx(b,'<button id="bto" type="button" title="Work out the odds of a combat">Combat calculator</button>','<a data-l id="bto" href="/combat-calculator/" title="Work out the odds of a combat">Combat calculator</a>')
    b=rx(b,'<button id="pvf" type="button" hidden></button><button id="nxf" type="button" hidden></button></div>','<a data-l id="pvf" hidden></a><a data-l id="nxf" hidden></a></div>\n<script>MA.back()</script>')
    b=rx(b,'</main>','<script>MA.end()</script>\n</main>')
    return b.strip()
def page(body,p,title,desc,url,cls='',img=None,robots=''):
    e=html.escape;im,w,h,alt,big=img or (HOST+'/og3.png',1200,630,'Mecatol Archives logo',True);t0=re.sub(r' – '+SITE+'$','',title)
    P=html.escape(json.dumps(p,ensure_ascii=False,separators=(',',':')),quote=False).replace("'",'&#39;')
    return f"""<!DOCTYPE html>
<html lang="en" data-p='{P}'>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">{robots}
<link rel="canonical" href="{HOST}{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{e(t0)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{HOST}{url}">
<meta property="og:image" content="{e(im)}">
<meta property="og:image:width" content="{w}">
<meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{e(alt)}">
<meta name="twitter:card" content="{'summary_large_image' if big else 'summary'}">
<meta name="theme-color" content="#0b0f1e">
<link rel="icon" type="image/png" href="/favicon.png?v=4">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4">
<link rel="icon" href="/icon-192.png?v=4">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{SITE}">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="preload" href="/fonts/slider-ti4.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/ss3-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/app.{VER}.css">
<script src="/head.{VER}.js"></script>
<script src="/app.{VER}.js" defer></script>
</head>
<body{f' class="{cls}"' if cls else ''}>
{body}
<script>MA.fin()</script>
</body>
</html>
"""

# ---------------------------------------------------------------- run
def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
        def end_headers(self): self.send_header('Cache-Control','no-store');super().end_headers()
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=OUT));threading.Thread(target=s.serve_forever,daemon=True).start();return s
def plain(t): t=re.sub(r'\*\*\*?|__|(?<!\w)\*(?=\S)|(?<=\S)\*(?!\w)','',t or '');t=re.sub(r'\s*Ω+','',t);return re.sub(r'\s+',' ',re.sub(r'\n+(?=\S)',' ',t)).strip()
def cut(t,n=290): return t if len(t)<=n else re.sub(r'\s+\S*$','',t[:n])+'…'
SRCN={'Base':'Base game','PoK':'Prophecy of Kings','TE':"Thunder's Edge",'TF':"Twilight's Fall",'DS':'Discordant Stars','US':'Uncharted Space','BR':'Blue Reverie','BRx':'Blue Reverie','Mon':'Monuments+','Abs':"Absol's Mod"}
def describe(e):
    u=re.sub(r'\s*Ω+','',e.get('u') or '');st=' · '.join(f'{k} {v}' for k,v in (e.get('st') or {}).items());pl=' '.join(f"{p['n']}: {p['r']} resource{'' if str(p['r'])=='1' else 's'}, {p['i']} influence."+(' '+plain(p['lg']) if p.get('lg') else '') for p in e.get('pl') or [])
    t=' '.join(x for x in [u+'.' if u and not re.search(r'[.!?]$',u) else u,st+'.' if st else '',pl,plain(e.get('x'))] if x)
    return cut(t) or f"{e['n']} in Twilight Imperium 4 ({SRCN[e['s']].replace('Base','base')})."
def picture(e):
    i=e.get('im') or next((p.get('pc') for p in e.get('pl') or [] if p.get('pc')),None)
    if not i: return None
    w,h=DIM[i];return (f'{HOST}/p/{i}.webp',w,h,re.sub(r'\s*Ω+','',e['n']),w>=h and e['t'] not in('System','Faction'))
async def run():
    PAGES={}
    async with async_playwright() as pw:
        s=serve();b=await pw.chromium.launch();pg=await b.new_page(viewport={'width':411,'height':900});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'http://127.0.0.1:{s.server_address[1]}/__build.html');await pg.wait_for_function('window.__B',timeout=30000);log('app is running')
        await pg.evaluate('d=>{__B.dim=d}',{k:list(v) for k,v in DIM.items()})
        R=await pg.evaluate('__B.routes()');log(len(R),'pages to draw besides single cards')
        for r in R:
            o=await pg.evaluate('r=>__B.draw(r)',r);r['dep']=o['dep'] or [];assert o['url'] not in PAGES,('two pages with one address',o['url'],r);PAGES[o['url']]=(r,o)
        log('drawn')
        cards=await pg.evaluate('__B.cards(0)');tf=await pg.evaluate('m=>__B.cards(1,m)',sorted({html.unescape(i) for r,o in PAGES.values() if r.get('tf') for i in re.findall(r' data-go="([^"]*)"',o['html'])}));log(len(cards),'cards,',len(tf),"cards in Twilight's Fall")
        frame={0:await pg.evaluate('__B.frame(0)'),1:await pg.evaluate('__B.frame(1)')}
        await b.close();s.shutdown()
        if errs: raise SystemExit('errors while drawing: '+' | '.join(errs[:5]))
    return PAGES,cards+tf,frame
def finish(PAGES,cards,frame):
    urls=[];FA={e['fk']:e for e in I if e['t']=='Faction'};seen=set(PAGES)
    for u,(r,o) in PAGES.items():
        st=r.get('st') or {};tf=" in Twilight's Fall" if r.get('tf') else '';img=None;fk=st.get('f')
        name=re.sub(r' – (Twilight\'s Fall – )?'+SITE+'$','',o['title'])
        if fk: f=FA[fk];img=picture(f);d=f"{f['n']}{tf}: faction sheet for Twilight Imperium 4 with abilities, leaders, units, technologies, promissory note, breakthrough, home system, lore and rulings. {SRCN[f['s']]}."
        elif r.get('home'): d="Twilight's Fall reference for Twilight Imperium 4: every ability, genome, paradigm, unit upgrade, edict and action card, with card pictures." if tf else re.search(r'<meta name="description" content="([^"]*)"',src)[1].replace('&#39;',"'")
        elif st.get('cmp'): d=f'Put two or three Twilight Imperium 4 factions side by side: abilities, leaders, units, technologies and starting fleets{tf}.'
        elif st.get('tier'): d=f'Rank Twilight Imperium 4 factions, leaders, technologies, relics and other cards{tf}: drag the pictures into tiers and save the list as a picture.'
        elif st.get('bat'): d='Twilight Imperium 4 combat calculator: enter the units of both sides for a space or ground combat and see the exact odds, with every technology, action card, leader, relic and faction ability that counts, official and homebrew.'
        elif u=='/my-table/': d="See the agents, commanders and heroes of every faction in your game side by side. Made for the Yssaril Tribes, the Mahact Gene-Sorcerers and the Myko-Mentori."
        elif u.endswith('/a-z/'): d=f'Every card, faction and rule of Twilight Imperium 4{tf} from A to Z.'
        else: d=f"{name} in Twilight's Fall (Twilight Imperium 4)" if tf else f'{name} in Twilight Imperium 4';d+=f": {re.sub(r'results?|entries',lambda m:'entry' if o['count'].startswith('1 ') else 'entries',o['count'])} with pictures, full text and rulings."
        p={k:v for k,v in {'st':st or None,'tf':1 if r.get('tf') else None,'hb':r.get('hb'),'home':1 if r.get('home') else None,'app':1 if r.get('app') else None,'dep':r.get('dep') or None,'fsd':1 if r.get('fsd') else None}.items() if v}
        put(u[1:]+'index.html',page(o['html'],p,o['title'],d,u,o['cls'],img));urls.append(u)
    for c in cards:
        if c['url'] in seen: raise SystemExit('two pages with one address: '+c['url'])
        seen.add(c['url']);e=BY[c['id']];tf=c['tf'];sets=[x for x in dict.fromkeys([e['s'] if e.get('hb') else None,(FA.get(e.get('f') or '') or {}).get('s') if (FA.get(e.get('f') or '') or {}).get('hb') else None]) if x]
        p={'st':{'only':e['id'],'q':e['n'],'t':c['t']}};p.update({'tf':1} if tf else {});p.update({'hb':sets} if sets else {})
        std=c['url'] if not tf or e['s']=='TF' else f"/{'rules' if e['t']=='Reference' else 'cards'}/{e['sl']}/"
        h=page(frame[tf]['html'].replace('<!--CARD-->',c['html']),p,c['title'],describe(e),std,frame[tf]['cls'],picture(e));put(c['url'][1:]+'index.html',h)
        if std==c['url']: urls.append(c['url'])
    return urls
def main():
    global TI,UI,SEED
    pictures();log(len(DIM),'pictures')
    TI=icons(open(SRC+'/icons.js').read(),'');UI=icons(re.search(r'const UICON=(\{[^\n]*\})',src)[1],'u-');log(len(TI)+len(UI),'icons')
    sl=slugs()
    for e in I: e['sl']=sl[e['id']]
    SEED={'items':[{k:e[k] for k in('t','id','fk','n','s','hb','im','sl') if k in e} for e in I if e['t']=='Faction'],'factions':data['factions'],'fcol':data['fcol']}
    put('data.json',json.dumps(data,ensure_ascii=False,separators=(',',':')));
    # the version is part of these names, so a page never meets the look or script of another version in a cache
    put(f'app.{VER}.css',stylesheet());put(f'app.{VER}.js',script());put(f'head.{VER}.js',open(HERE+'/head.js').read())
    put('sw.js',open(HERE+'/sw.js').read().replace('__VERSION__',VER).replace('__PICS__',PICS.hexdigest()[:8]))
    try:
        put('app.build.js',script(True));put('__build.html',page(shell(),{'build':1},'build','','/').replace(f'src="/app.{VER}.js"','src="/app.build.js"'))
        PAGES,cards,frame=asyncio.run(run())
    finally:
        for f in('app.build.js','__build.html'):
            if f in WROTE: os.remove(OUT+'/'+f);WROTE.discard(f)
    urls=finish(PAGES,cards,frame)
    # the combat calculator was called battle calculator for a day: its first address leads on
    put('battle/index.html',f'<!doctype html><html lang="en"><meta charset="utf-8"><title>Combat calculator – {SITE}</title><meta name="robots" content="noindex"><link rel="canonical" href="{HOST}/combat-calculator/"><meta http-equiv="refresh" content="0;url=/combat-calculator/"><script>location.replace("/combat-calculator/")</script><p><a href="/combat-calculator/">Combat calculator</a></p></html>')
    nf=page(PAGES['/'][1]['html'].replace('<div id="home">','<div class="nf"><h2>This page does not exist</h2><p>The address may have changed. Search above, or pick a faction or category below.</p></div>\n<div id="home">',1),{'home':1,'nf':1,'dep':PAGES['/'][0]['dep'],'fsd':1},'Page not found – '+SITE,'This page does not exist.','/','noft',None,'\n<meta name="robots" content="noindex">')
    put('404.html',nf);put('robots.txt',f'User-agent: *\nAllow: /\nDisallow: /src/\nSitemap: {HOST}/sitemap.xml\n');put('.nojekyll','')
    put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{HOST}{u}</loc></url>\n' for u in sorted(set(urls)))+'</urlset>\n')
    # pages and icons of an earlier build that are gone now
    gone=0;old=sorted({int(m[1]) for f in os.listdir(OUT) if (m:=re.match(r'(?:app|head)\.v(\d+)\.(?:css|js)$',f))})[:-2]  # the version before this one stays for pages that are still saved somewhere
    for f in os.listdir(OUT):
        m=re.match(r'(?:app|head)\.v(\d+)\.(?:css|js)$',f)
        if m and int(m[1]) in old: os.remove(OUT+'/'+f);gone+=1
    for root,ds,fs in os.walk(OUT):
        if root==OUT: ds[:]=[d for d in ds if d not in('.git','src','p','img','fonts')]
        for f in fs:
            q=os.path.relpath(os.path.join(root,f),OUT)
            if q not in WROTE and (q.startswith('ic/') or f=='index.html' and " data-p='" in open(OUT+'/'+q).read(400)): os.remove(OUT+'/'+q);gone+=1
    for root,ds,fs in os.walk(OUT,topdown=False):
        if '/.git' not in root and not os.listdir(root): os.rmdir(root)
    log(len(seen_pages:=[w for w in WROTE if w.endswith('index.html')]),'pages,',len(set(urls)),'in the site map,',gone,'old ones removed')
if __name__=='__main__': main()
