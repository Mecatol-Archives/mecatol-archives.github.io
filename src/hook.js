/* only while building: draws the pages for build.py */
if(PG.build)need().then(()=>{
 const B={dim:{}},SHARE=e=>!e.hb&&(TFA.has(/ objective$/.test(e.t)?'Objective':e.t)||TFL.has(e.t));
 const set=r=>{HIST.length=FWD.length=0;for(const k in TABSEL)delete TABSEL[k];for(const k in UPOF)delete UPOF[k];TSORT={};SXM='all';FSEL=null;FTAB='';HOMEK='';TFM=!!r.tf;st.hb=!!(r.hb&&r.hb.length);HBON=new Set(st.hb?r.hb:HBS);applyHB();const hb=st.hb;resetSt();st.hb=hb;Object.assign(st,r.st||{});setup();sync()};
 /* a copy without anything that only a running app needs; made in an empty document so that no picture loads */
 const clean=(h,eager)=>{const D=document.implementation.createHTMLDocument('');D.body.innerHTML=h;const b=D.body,all=(s,f)=>b.querySelectorAll(s).forEach(f);
  all('style,script,#sheet,#hov,#pv,#zoomi,#hbinfo,.hbtip,#dframe,#mframe',x=>{if(x.tagName!=='SCRIPT'||!/^MA\./.test(x.textContent))x.remove()});
  const w=D.createTreeWalker(b,4),ns=[];while(w.nextNode())if(w.currentNode.nodeValue.includes('ΩΩ'))ns.push(w.currentNode);
  ns.forEach(n=>{const f=D.createDocumentFragment();n.nodeValue.split(/\s*ΩΩ/).forEach((t,i)=>{if(i){const c=D.createElement('i');c.className='cdxg';c.title='Latest Codex version';c.setAttribute('aria-label','(latest Codex version)');f.appendChild(c)}if(t)f.appendChild(D.createTextNode(t))});n.replaceWith(f)});
  all('[aria-label*="Ω"],[title*="Ω"],[alt*="Ω"]',x=>{for(const k of ['aria-label','title','alt'])if(x.hasAttribute(k))x.setAttribute(k,x.getAttribute(k).replace(/\s*Ω+/g,''))});
  let n=0;all('img[data-b]',i=>{const k=i.dataset.b,d=B.dim[k];if(!d)throw new Error('no picture '+k);const alt=i.alt;for(const a of ['src','data-b','data-h','loading','alt'])i.removeAttribute(a);i.setAttribute('src',PU(k));i.setAttribute('width',d[0]);i.setAttribute('height',d[1]);if(++n>eager)i.setAttribute('loading','lazy');i.setAttribute('alt',alt)});
  all('[data-h]',x=>x.removeAttribute('data-h'));all('.tnm2',x=>{x.classList.remove('abs');x.removeAttribute('style')});all('.c.fa>h3[style]',x=>x.removeAttribute('style'));
  all('[style=""]',x=>x.removeAttribute('style'));all('[class=""]',x=>x.removeAttribute('class'));
  all('#home[hidden] #facs,#home[hidden] #ftabs,#home[hidden] #browse,#home[hidden] #libs,#home[hidden] #also,#subf[hidden],#rtabs[hidden],#sysf[hidden],#ff',x=>{x.innerHTML=''});
  all('#pvf[hidden],#nxf[hidden]',x=>{x.textContent='';for(const a of ['href','data-to','aria-label'])x.removeAttribute(a)});
  return b.innerHTML.trim()};
 const sig=()=>[$('#home').hidden?'':$('#home').innerHTML,$('#res').innerHTML.replace(/<nav class="fnav"[\s\S]*?<\/nav>/g,''),$('#subf').innerHTML].join('|');
 Object.assign(B,{
  routes(){const R=[],subs=()=>$('#subf').hidden?[]:[...document.querySelectorAll('#subf [data-sub]')].map(b=>b.dataset.sub).filter(x=>x&&x!=='Table');
   R.push({home:1,fsd:1},{home:1,tf:1});
   const cat=r=>{R.push(r);set(r);const a=subs();a.forEach(s=>R.push({...r,st:{...r.st,sub:s}}));
    if(!r.tf&&!r.hb){set({...r,hb:HBS});subs().filter(s=>!a.includes(s)).forEach(s=>{const x=HBS.find(x=>{set({...r,st:{...r.st,sub:s},hb:[x]});return list.length});if(x)R.push({...r,st:{...r.st,sub:s},hb:[x]})})}};
   for(const t of Object.keys(CAT))cat({st:{t},fsd:1,...(t==='Monument'?{hb:['Mon']}:{})});
   for(const k of Object.keys(TFCAT))cat({tf:1,st:{s:'TF',tfb:true,tfc:k}});
   for(const t of ['System','Objective','Exploration','Relic','Reference'])cat({tf:1,st:{t}});
   R.push({st:{t:'Reference',sub:'Idx'},fsd:1},{tf:1,st:{t:'Reference',sub:'Idx'}},{st:{cmp:'_'},app:1},{tf:1,st:{cmp:'_'},app:1},{st:{t:'Leader',sub:'Table'},app:1},{st:{tier:'factions'},app:1},{tf:1,st:{tier:'factions'},app:1});
   FULL.filter(e=>e.t==='Faction').forEach(e=>{if(e.s!=='TF')R.push({st:{f:e.fk},...(e.hb?{hb:[e.s]}:{})});if(!e.hb)R.push({tf:1,st:{f:e.fk}})});return R},
  draw(r){let dep=null;if(!r.tf&&!r.app){const b=r.hb||[];set(r);const s0=sig();dep=HBS.filter(x=>{if(b.includes(x))return false;set({...r,hb:[...b,x]});return sig()!==s0});r.dep=dep}
   set(r);shown=9999;if(list.length>60&&!$('#more').hidden)draw(TERMS);document.querySelectorAll('.tnm2.abs').forEach(x=>x.classList.remove('abs'));
   const cnt=r.st&&r.st.cmp?'Compare factions':$('#count').textContent;$('#count').textContent=cnt;
   return {url:urlNow(),title:titleNow(),count:cnt,cls:document.body.className,dep,html:clean(document.body.innerHTML,r.home?8:4)}},
  frame(tf){const e=FULL.find(e=>tf?e.s==='TF'&&e.t==='Action card':e.s==='Base'&&e.t==='Action card');set({tf,st:{only:e.id,q:e.n,t:tkey(e)}});
   const i=document.body.innerHTML,a=$('#res').innerHTML;return {cls:document.body.className,html:clean(i.replace(a,'\uE011'),0).replace('\uE011','<!--CARD-->')}},
  cards(tf,more){set({tf});st.hb=!tf;HBON=new Set(HBS);applyHB();const out=[],seen=new Set(),q=FULL.filter(e=>e.t!=='Faction'&&(tf?e.s==='TF'||SHARE(e):e.s!=='TF'));(more||[]).forEach(i=>{const e=BY[i];if(e&&e.t!=='Faction'&&!e.hb)q.push(e)});
   while(q.length){const e=q.shift();if(seen.has(e.id))continue;seen.add(e.id);const h=card(e,[]);Object.assign(st,{only:e.id,q:e.n,t:tkey(e)});
    out.push({id:e.id,tf:tf?1:0,url:cardUrl(e),t:tkey(e),title:titleNow(),html:clean(h,2)});
    if(tf)for(const m of h.matchAll(/ data-go="([^"]*)"/g)){const x=BY[m[1]];if(x&&x.t!=='Faction'&&!x.hb&&!seen.has(x.id))q.push(x)}}
   return out}});
 window.__B=B});
