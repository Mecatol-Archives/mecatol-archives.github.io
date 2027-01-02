/* ===== static pages =====
   Every address on the site is a finished HTML page. This part connects such a page to search, homebrew,
   compare and the pop-ups, and loads the card data (data.json) only when one of them is used.
   PG is the state the page was drawn in, MA comes from head.js. */
const PG=JSON.parse(document.documentElement.dataset.p||'{}'),MA=window.MA||{};
let DATA=false,NEED=null;
const TFP='/twilights-fall/',BASE=()=>TFM?TFP:'/';
const slugOf=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f'’Ω]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const CAT={'Faction ability':'faction-abilities',Leader:'leaders',Unit:'units',Monument:'monuments',Technology:'technologies',Breakthrough:'breakthroughs','Promissory note':'promissory-notes','Action card':'action-cards',Agenda:'agendas',Objective:'objectives',Exploration:'explorations',Relic:'relics','Galactic event':'galactic-events','Strategy card':'strategy-cards',System:'systems',Reference:'rules',Codex:'codex',Outdated:'outdated'};
const TFCAT={FC:'faction-cards',SC:'strategy-cards',Ab:'abilities',Ge:'genomes',Pa:'paradigms',UU:'unit-upgrades',AC:'action-cards',Ed:'edicts'};

/* ---------- addresses ---------- */
const FKS=k=>FULL.find(e=>e.t==='Faction'&&e.fk===k);
function facUrl(k){const f=FKS(facKey(k));return f?(f.s==='TF'||TFM&&!f.hb?TFP:'/')+'factions/'+f.sl+'/':''}
/* 67 abilities, technologies and so on exist twice: as they are in the standard game and as Twilight's Fall cards */
let TFSL=null;const twice=s=>{if(!TFSL)TFSL=new Set(FULL.filter(e=>e.s==='TF'&&e.t!=='Faction').map(e=>e.sl));return TFSL.has(s)};
function cardUrl(e){if(e.t==='Faction')return facUrl(e.fk);if(!e.sl)return '';const tf=e.s==='TF',std=TFM&&!tf&&!e.hb;
  return (tf||std?TFP:'/')+(e.t==='Reference'?'rules/':'cards/')+e.sl+(std&&twice(e.sl)?'-standard':'')+'/'}
function catUrl(x){const sub=(T,k)=>{const d=k&&(SUBS[T]||[]).find(y=>y[0]===k);return d?slugOf(d[1])+'/':''};
  if(x.tfc)return TFP+TFCAT[x.tfc]+'/'+sub('TF_'+x.tfc,x.sub);
  if(x.t==='Reference')return BASE()+(x.sub==='Idx'?'a-z/':'rules/');
  if(x.t==='Leader'&&x.sub==='Table')return '/my-table/';
  return CAT[x.t]?BASE()+CAT[x.t]+'/'+sub(x.t,x.sub):''}
function urlNow(){
  if(st.cmp){const s=cmpSel();return BASE()+'compare/'+(s.length?'?f='+s.join(','):'')}
  if(st.bat)return '/combat-calculator/'+(BTLK?'?fight='+BTLK:'');
  if(st.tier){const l=tierList();return BASE()+'tier-maker/'+(l===tierLists()[0]?'':'?of='+l[0])}
  if(st.only)return BY[st.only]&&cardUrl(BY[st.only])||BASE();
  if(st.q)return BASE()+'?q='+encodeURIComponent(st.q).replace(/%20/g,'+')+(CAT[st.rt0]?'&in='+CAT[st.rt0]:'');
  if(st.f&&!st.t&&!st.s)return facUrl(st.f)||BASE();
  return catUrl(st)||BASE()}
const SITE='Mecatol Archives',bare=n=>n.replace(/\s*Ω+/g,'').replace(/^The /,'');
function titleNow(){const tf=TFM?" – Twilight's Fall":'';
  if(st.cmp){const n=cmpSel().map(k=>bare(FN[k]||k));return (n.length?'Compare '+n.join(', '):'Compare factions')+tf+' – '+SITE}
  if(st.bat)return 'Combat calculator – '+SITE;
  if(st.tier){const l=tierList();return 'Tier maker'+(l===tierLists()[0]?'':': '+l[1])+tf+' – '+SITE}
  if(st.only){const e=BY[st.only];return e?`${e.n.replace(/\s*Ω+/g,'')} (${[IDXL(e).toLowerCase(),e.f&&FN[e.f]?bare(FN[e.f]):'',e.hb&&!(FBY[e.f]&&FBY[e.f].hb)?HBN[e.s].replace(' factions',''):''].filter(Boolean).join(', ')})${tf} – ${SITE}`:SITE}
  if(st.q)return `“${st.q}”${tf} – ${SITE}`;
  if(st.f&&!st.t&&!st.s){const f=FKS(st.f);return (f?f.n:'Faction')+tf+' – '+SITE}
  if(st.tfc||st.t){const T=st.tfc?'TF_'+st.tfc:st.t,d=st.sub&&(SUBS[T]||[]).find(y=>y[0]===st.sub);
    return (st.sub==='Idx'?'A–Z index':st.sub==='Table'&&st.t==='Leader'?'My table':(st.t==='Objective'?'Objectives':label(st))+(d?': '+d[1]:''))+tf+' – '+SITE}
  return TFM?"Twilight's Fall – "+SITE:SITE+' – Twilight Imperium 4 Reference'}
function fixUrl(){if(!DATA)return;const u=urlNow();document.title=titleNow();try{if(u!==location.pathname+location.search||location.hash)history.replaceState(history.state,'',u)}catch(e){}}

/* the other way round: which view an address stands for. Used offline, when a page has not been saved on the device. */
function routeOf(p){const a=p.split('/').filter(x=>x&&x!=='index.html'),tf=a[0]==='twilights-fall';if(tf)a.shift();const [x,y]=a;let st=null,hb=[];
  const z=(y||'').replace(/-standard$/,''),card=(f=>FULL.find(e=>e.sl===y&&e.s==='TF'&&tf&&f(e))||FULL.find(e=>(e.sl===y||tf&&e.sl===z)&&e.s!=='TF'&&f(e))),sub=(T,s)=>{const d=(SUBS[T]||[]).find(k=>slugOf(k[1])===s);return d?{sub:d[0]}:{}};
  if(!x)st={};
  else if(x==='factions'){const f=card(e=>e.t==='Faction');if(f){st={f:f.fk};hb=[f.hb&&f.s]}}
  else if(x==='cards'||x==='rules'&&y){const e=card(e=>e.t!=='Faction'&&(e.t==='Reference')===(x==='rules'));if(e){const f=FBY[e.f];st={only:e.id,q:e.n,t:tkey(e)};hb=[e.hb&&e.s,f&&f.hb&&f.s]}}
  else if(x==='a-z')st={t:'Reference',sub:'Idx'};
  else if(x==='compare')st={cmp:'_'};
  else if(x==='tier-maker')st={tier:'factions'};
  else if((x==='combat-calculator'||x==='battle')&&!tf)st={bat:'1'};
  else if(x==='my-table')st={t:'Leader',sub:'Table'};
  else{const c=tf&&Object.keys(TFCAT).find(k=>TFCAT[k]===x),t=!c&&Object.keys(CAT).find(k=>CAT[k]===x);if(c)st={s:'TF',tfb:true,tfc:c,...sub('TF_'+c,y)};else if(t){st={t,...sub(t,y)};if(t==='Monument')hb=['Mon']}}
  return st&&{tf,st,hb:hb.filter(Boolean)}}

/* ---------- buttons that lead somewhere become real links ---------- */
const attr=(a,k)=>{const m=a.match(new RegExp(' data-'+k+'="([^"]*)"'));return m?m[1].replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'):null};
function hrefOf(a){let v;
  if((v=attr(a,'go'))!=null)return BY[v]?cardUrl(BY[v]):'';
  if((v=attr(a,'f'))!=null)return facUrl(v);
  if((v=attr(a,'bt'))!=null)return catUrl({t:v});
  if((v=attr(a,'tfc'))!=null)return catUrl({tfc:v});
  if((v=attr(a,'press'))!=null)return {cmpo:BASE()+'compare/',tmo:BASE()+'tier-maker/',bto:'/combat-calculator/',idxb:BASE()+'a-z/'}[v]||'';
  if((v=attr(a,'lsub'))!=null)return '/my-table/?me='+attr(a,'ltme');
  if((v=attr(a,'sub'))!=null)return catUrl({t:st.t,tfc:st.tfc,sub:v});
  if(/class="cmpb"/.test(a))return BASE()+'compare/?f='+attr(a,'k');
  return ''}
function LX(h){return String(h).replace(/<button([^>]*)>([\s\S]*?)<\/button>/g,(m,a,c)=>{if(!/ data-(go|f|bt|tfc|press|l?sub|k)="/.test(a))return m;const u=hrefOf(a);return u?`<a data-l href="${u}"${a.replace(' type="button"','').replace(' aria-pressed="true"',' aria-current="true"').replace(' aria-pressed="false"','')}>${c}</a>`:m})}
{const ih=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 for(const k of ['res','facs','browse','subf']){const el=$('#'+k);
  Object.defineProperty(el,'innerHTML',{configurable:true,get(){return ih.get.call(this)},set(v){ih.set.call(this,LX(v))}});
  el.insertAdjacentHTML=function(p,h){Element.prototype.insertAdjacentHTML.call(this,p,LX(h))}}}
{const c0=card;card=(e,t)=>LX(c0(e,t))}
{const f0=facNav;facNav=()=>{f0();['#pvf','#nxf'].forEach(k=>{const n=$(k);if(n.dataset.to)n.href=facUrl(n.dataset.to)});document.querySelectorAll('.c.fa>.fnav button,.c.fa>.cmpb').forEach(b=>{b.outerHTML=LX(b.outerHTML)})}}
/* links in the header belong to the game mode that is on */
function chrome(){const b=BASE();$('h1.logo a').href=b;$('#idxb').href=b+'a-z/';$('#cmpo').href=b+'compare/';$('#tmo').href=b+'tier-maker/'}
{const h0=homeTF;homeTF=()=>{h0();chrome()}}
/* in the A–Z index a faction opens its page */
{const g0=go;go=id=>{const e=BY[id];if(e&&e.t==='Faction')fac(e.fk);else g0(id)}}

/* ---------- card data on demand ---------- */
const say=(t,m)=>{const c=$('#count');c.textContent=t;c.classList.toggle('msg',!!m)};
function need(){if(NEED)return NEED;const t=setTimeout(()=>{if(!DATA)say('Loading card data…',1)},400),was=$('#count').textContent;
  return NEED=fetch('/data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{clearTimeout(t);ingest(d);TFSL=null;DATA=true;say(was)}).catch(e=>{clearTimeout(t);NEED=null;say('Could not load the card data. Check your connection and try again.',1);throw e})}
const ND='#fs,#clr,[data-ofs],[data-hbs],.hbi-off,[data-ts],[data-sx],[data-sxm],#more,.cmpdb,.cmpi,[data-tme],[data-top],[data-tclr],[data-allsets],[data-bz]';
const warm=ev=>{const t=ev.target;if(!DATA&&t.closest&&t.closest('#q,#hbb,#sets,'+ND))need().catch(()=>{})};
for(const t of ['pointerdown','focusin'])addEventListener(t,warm,{passive:true,capture:true});
/* a card for a pop-up while the data is not loaded: taken from the card's own page */
const FR={},frag=u=>FR[u]||(FR[u]=fetch(u).then(r=>r.ok?r.text():'').then(t=>{const a=t&&new DOMParser().parseFromString(t,'text/html').querySelector('#res article.c');return a?a.outerHTML:''}).catch(()=>{delete FR[u];return ''}));
/* a link that is about to be used is fetched a moment early: on touch, or when the mouse rests on it */
const EL=new Set(),early=a=>{if(DATA||!a||a.href===location.href||EL.has(a.href))return;EL.add(a.href);
  if(a.dataset.go&&onFac()){if(!document.getElementById('c-'+a.dataset.go))frag(a.href)}else fetch(a.href).catch(()=>{})};
let elt;addEventListener('pointerdown',e=>{if(e.target.closest)early(e.target.closest('a[data-l]'))},{passive:true,capture:true});
addEventListener('pointerover',e=>{clearTimeout(elt);const a=e.pointerType==='mouse'&&e.target.closest&&e.target.closest('a[data-l]');if(a)elt=setTimeout(early,90,a)},{passive:true,capture:true});
/* pv: what the next page names in its Back button. Pills stay on the same level, so they pass on what this page has. */
function leave(pv){try{if(pv===undefined)pv={l:label(st)};if(pv)sessionStorage.setItem('ma-prev',JSON.stringify(pv));else sessionStorage.removeItem('ma-prev')}catch(e){}}
function leaveTo(u){leave();if(OVH){OVH=0;location.replace(u)}else location.href=u}
addEventListener('click',ev=>{const t=ev.target;if(!t.closest)return;const a=t.closest('a[data-l]');
  if(!a){const n=!DATA&&t.closest(ND);if(n){ev.preventDefault();ev.stopImmediatePropagation();need().then(()=>{if(n.isConnected)n.click()}).catch(()=>{})}return}
  if(ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey){ev.stopImmediatePropagation();return}
  if(DATA){ev.preventDefault();return}
  if(a.href===location.href){ev.preventDefault();ev.stopImmediatePropagation();if(PG.home)scrollTo({top:0,behavior:'smooth'});return}
  if(a.dataset.sub!=null){ev.preventDefault();ev.stopImmediatePropagation();leave(MA.pv||null);location.replace(a.href);return}
  if(a.dataset.go&&onFac()&&!a.closest('#pv')){
    if(jumpTab(a.dataset.go)){ev.preventDefault();ev.stopImmediatePropagation();return}
    ev.preventDefault();ev.stopImmediatePropagation();frag(a.href).then(h=>{if(h){peek(a.dataset.go,h,a.href);ovSync()}else need().then(()=>{peek(a.dataset.go);ovSync()}).catch(()=>leaveTo(a.href))});return}
  ev.stopImmediatePropagation();if(OVH){ev.preventDefault();leaveTo(a.href)}else leave()},true);

/* ---------- which sets are on: kept while you move from page to page, off again on a new visit ---------- */
function saveSess(){try{const s=JSON.stringify({hb:st.hb?1:0,on:[...HBON],fs:FSEL,ts:Date.now()});sessionStorage.setItem('ma-s',s);localStorage.setItem('ma-s',s)}catch(e){}}
const sess=()=>JSON.stringify([!!st.hb,st.hb?[...HBON].sort():[],FSEL]);
{const r0=run;run=()=>{r0();fixUrl();saveSess()}}
addEventListener('pageshow',e=>{if(!e.persisted)return;try{const s=JSON.parse(sessionStorage.getItem('ma-s')||'null')||{};if(JSON.stringify([!!s.hb,s.hb?[...s.on].sort():[],s.fs||null])!==sess())location.reload()}catch(x){}});

/* ---------- Back ---------- */
function drawBack(){const w=$('#brow'),b=$('#back'),h=HIST[HIST.length-1],fp=onFac(),two=fp&&w.dataset.me===st.f;b.hidden=fp||!isAway();b.textContent='← Back to '+(h?label(h.st):MA.pv?MA.pv.l:'start');$('#pvf').hidden=$('#nxf').hidden=!two;w.classList.toggle('two',two);w.hidden=b.hidden&&!two}
function goBack(){if(HCUR>HBASE&&HIST.length||!HIST.length&&MA.pv&&history.length>1)history.back();else if(HIST.length)step(-1);else location.href=BASE()}

/* ---------- tabs on a faction page ---------- */
function wireTabs(tabs,bar,btt,bx,first){
  const show=i=>{tabs.forEach(t=>t.els.forEach(x=>x.classList.add('tabhide')));tabs[i].els.forEach(x=>x.classList.remove('tabhide'));bx.forEach(x=>{x.style.order=tabs[i]===btt?1:'';x.classList.toggle('inbt',tabs[i]===btt)});bar.querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-selected',i===j)});TABSEL[st.f]=tabs[i].name};
  FTABS={tabs,show,bar};
  if(PG.build){tabs.forEach((t,i)=>t.els.forEach(x=>{x.dataset.tb=(x.dataset.tb?x.dataset.tb+' ':'')+i}));if(btt)bar.dataset.bti=tabs.indexOf(btt)}
  const want=tabs.findIndex(t=>t.name===TABSEL[st.f]);if(first==null)show(want<0?0:want);else if(first)show(first);
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;show(+b.dataset.i);try{history.replaceState({...history.state,tab:+b.dataset.i},'')}catch(x){}})}

/* ---------- start ---------- */
function adopt(){
  setBarH();drawFs();$('#hbb').setAttribute('aria-pressed',String(st.hb));
  const bar=$('#res>.ftabs');
  if(bar){const tabs=[...bar.children].map(b=>({name:b.textContent,els:[]})),bi=bar.dataset.bti,bx=[];
    document.querySelectorAll('#res>[data-tb]').forEach(x=>{const k=x.dataset.tb.split(' ');k.forEach(i=>tabs[i].els.push(x));if(k.length>1&&k.includes(bi))bx.push(x)});
    const s=history.state&&history.state.tab;wireTabs(tabs,bar,bi==null?null:tabs[bi],bx,tabs[s]?+s:0)}
  if(onFac()&&(st.hb||fsFil())){document.querySelectorAll('#res .fnav,#res .cmpb').forEach(x=>x.remove());facNav()}
  if(st.bat&&!PG.build){$('#res').innerHTML=batHtml();btRun();setTimeout(()=>need().catch(()=>{}),2500)}
  drawBack();fitNames()}
(function(){
  FULL=ALL=SEED.items;FN=SEED.factions;FCOL=SEED.fcol;ALL.forEach(e=>{BY[e.id]=e;FBY[e.fk]=e});
  try{const v=JSON.parse(localStorage.getItem('mecatol-hbsets')||'null');if(Array.isArray(v)){const s=new Set(v.filter(x=>HBS.includes(x)));if(s.size)HBSAVED=s}}catch(e){}
  HBON=new Set(HBSAVED||HBS);
  if(location.hash.length>1&&PG.home){const k=facKey(location.hash.slice(1));if(k){location.replace(facUrl(k));return}}
  const s=MA.s;if(s){st.hb=!!s.hb;if(s.on&&s.on.length)HBON=new Set(s.on);FSEL=s.fs||null}
  const sets=hb=>{if(!hb||!hb.length)return;if(!st.hb)HBON=HBSAVED&&hb.every(x=>HBSAVED.has(x))?new Set(HBSAVED):new Set();hb.forEach(x=>HBON.add(x));st.hb=true;if(FSEL)hb.forEach(x=>{if(!FSEL.includes(x))FSEL.push(x)});saveSess()};
  TFM=!!PG.tf;sets(PG.hb);applyHB();Object.assign(st,PG.st||{});
  const qs=new URLSearchParams(location.search),done=()=>document.documentElement.classList.remove('wait');let dyn=!!(PG.app||PG.build||MA.lost);
  if(PG.home&&(qs.get('q')||'').trim()){st.q=qs.get('q');dyn=true; /* in: the category the search was started from */
    const k=Object.keys(CAT).find(k=>CAT[k]===qs.get('in'));if(k){st.rt0=st.rt=k;if(TFM?TFA.has(k)||TFL.has(k):fsFil()&&k==='Reference')st.tfk=k}}
  const more=()=>{if(st.cmp&&qs.get('f'))st.cmp=qs.get('f');if(st.tier&&tierLists().some(l=>l[0]===qs.get('of')))st.tier=qs.get('of');
    /* a fight somebody has sent: it takes the place of your own and switches on the homebrew it needs */
    if(st.bat&&qs.get('fight')){sets(btOpen(qs.get('fight')));applyHB();if(!BTLK)try{history.replaceState(history.state,'',location.pathname)}catch(e){}}};more();
  if(qs.get('me')&&st.sub==='Table'){TME=qs.get('me');tSave()}
  if(!TFM&&(st.hb&&(PG.dep||[]).some(x=>HBON.has(x))||FSEL&&PG.fsd))dyn=true;
  try{if(MA.pv)history.replaceState({...history.state,pv:MA.pv},'')}catch(e){}
  adopt();
  if(!dyn){done();return}
  need().then(()=>{if(PG.build)return;const y=MA.nt==='navigate'?null:(history.state||{}).y;
    if(MA.lost){const r=routeOf(location.pathname);if(r){TFM=r.tf;sets(r.hb);Object.assign(st,r.st);more();applyHB();setup()}}
    sync();done();if(y!=null)scrollTo(0,y);else if(MA.lost&&MA['in'])toMain()}).catch(done);
  let yt;addEventListener('scroll',()=>{clearTimeout(yt);yt=setTimeout(()=>{try{history.replaceState({...history.state,y:Math.round(scrollY)},'')}catch(e){}},250)},{passive:true})})();
