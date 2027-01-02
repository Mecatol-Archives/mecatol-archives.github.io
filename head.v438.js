/* Runs before the page is drawn: theme, where you came from, and which sets are switched on. */
(function(d,h){
  var M=window.MA={},p={};h.classList.add('js');
  try{var t=localStorage.getItem('ia-theme');if(t==='light'||t==='dark')h.dataset.theme=t}catch(e){}
  try{p=JSON.parse(h.dataset.p||'{}')}catch(e){}
  try{var n=performance.getEntriesByType('navigation')[0];M.nt=n?n.type:'navigate'}catch(e){M.nt='navigate'}
  M['in']=d.referrer.indexOf(location.origin+'/')===0;
  var fresh=!M['in']&&M.nt==='navigate';
  try{M.pv=(history.state||{}).pv||(M['in']&&M.nt==='navigate'&&history.length>1?JSON.parse(sessionStorage.getItem('ma-prev')||'null'):null)}catch(e){}
  /* the sets stay on while you move around; a link opened in a new tab takes them along */
  try{var k='ma-s',v=sessionStorage.getItem(k)||(M['in']&&M.nt==='navigate'?localStorage.getItem(k):null),s=JSON.parse(v||'null');
    if(s&&(fresh||Date.now()-s.ts>72e5)){sessionStorage.removeItem(k);s=null}else if(s)sessionStorage.setItem(k,v);M.s=s}catch(e){}
  s=M.s;
  /* offline, for a page that is not saved on this device, the start page is sent instead: the script then draws the right view */
  M.lost=!!p.home&&!p.nf&&!/^\/(twilights-fall\/)?(index\.html)?$/.test(location.pathname);
  /* a fight from a link: not the empty calculator first */
  if(M.lost||p.st&&p.st.bat&&/[?&]fight=[^&]/.test(location.search)||p.home&&(/[?&]q=[^&]/.test(location.search)||location.hash.length>1)||p.app||!p.tf&&s&&(s.hb&&(p.dep||[]).some(function(x){return s.on.indexOf(x)>=0})||s.fs&&p.fsd)){
    h.classList.add('wait');setTimeout(function(){h.classList.remove('wait')},9000)}
  /* some phones and apps enlarge all text: names that stand close together keep their size (--tz) */
  M.fit=function(){var s=d.createElement('span');s.textContent='Breakthroughs Technologies';s.style.cssText='position:fixed;left:0;top:0;visibility:hidden;white-space:nowrap;letter-spacing:0;font:600 20px/1 "Source Sans 3",system-ui,sans-serif';
    d.body.appendChild(s);var k=s.getBoundingClientRect().width/244.24;d.body.removeChild(s);h.style.setProperty('--tz',Math.max(1,k).toFixed(3))};
  /* moving inside the site: start at the content, not at the logo */
  M.top=function(){M.fit();if(M.lost||p.home&&/[?&]q=[^&]/.test(location.search))d.body.classList.remove('home');
    if(p.home||!M['in']||M.nt!=='navigate'||location.hash)return;h.classList.add('sc');var b=d.querySelector('.bar');scrollTo(0,d.querySelector('main').offsetTop-(getComputedStyle(b).position==='sticky'?b.offsetHeight:0))};
  M.back=function(){var b=d.getElementById('back');if(b&&M.pv&&M.pv.l)b.textContent='← Back to '+M.pv.l};
  M.end=function(){if(innerWidth<761)return;h.classList.add('lorev');[].forEach.call(d.querySelectorAll('#res details.tlore,#res details.lo'),function(x){x.open=true})};
  M.fin=function(){h.classList.remove('sc')};
})(document,document.documentElement);
