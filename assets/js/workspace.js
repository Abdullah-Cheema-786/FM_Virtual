/* Laboratory workspace layout: moves the 3D apparatus, observation table, instruments, guide and notes into the two-column workspace. */
/* ===== Laboratory workspace layout: apparatus + observation table (left), instrument panel (right), results, graphs and notes below ===== */
(function(){
const CFG=window.WS_CFG||{};
const $=id=>document.getElementById(id),txt=id=>{const e=$(id);return e?e.textContent.trim():''};
const num=id=>{const m=txt(id).replace(/,/g,'').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i);return m?parseFloat(m[0]):NaN};
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const click=id=>{const e=$(id);if(e&&!e.disabled)e.click()};
const NS='http://www.w3.org/2000/svg',sv=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const jsv=c=>{try{return new Function('return ('+c+')')()}catch(e){return NaN}};
const getn=c=>c.js?+jsv(c.js):num(c.src),gets=c=>c.js?String(jsv(c.js)):c.src.split('+').map(txt).filter(x=>x).join(' · ');
const nice=v=>{if(!(v>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
const fmt=(v,d)=>!isFinite(v)?'—':Math.abs(v)>=1000?v.toFixed(0):(+v.toFixed(d==null?(Math.abs(v)<10?2:1):d)).toString();
/* ---------- style ---------- */
const css=`
#ws{display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,420px);gap:12px;padding:12px;height:calc(100vh - var(--hh,72px));min-height:640px}
#wsL,#wsR{min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 4px 10px 0;scrollbar-width:thin}
#ws #vw{height:clamp(300px,50vh,540px);min-height:0;flex:none}
#wsB{padding:0 12px 12px}#wsB>.pn{margin-bottom:12px}
.two2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.two2>.pn{margin-bottom:0}
#insGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ins{border:1px solid var(--bd);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;background:var(--bg);min-width:0}
.ins.full{grid-column:1/-1}.ins .it{font-size:12px;font-weight:600;color:var(--mu);text-align:center}
.ins svg{width:100%;max-width:170px;height:auto;display:block}.ins.tall svg{max-width:120px}
.ins .lcd{font:600 19px ui-monospace,Consolas,monospace;background:#10202e;color:#7dd3fc;border-radius:6px;padding:2px 10px;min-width:100px;text-align:center}
.ins .dig{font:600 15px ui-monospace,Consolas,monospace;text-align:center;word-break:break-word}.ins .sb{font-size:11px;color:var(--mu);text-align:center}
.ins .ib{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:100%}.ins .ib button{font-size:12px;padding:4px 7px;flex:1 1 auto}
.ins .ib button.go{background:var(--ac);color:#fff;border-color:var(--ac)}
#gdPn .gt{font-weight:600;font-size:14px;margin:2px 0}#gdPn .gx{font-size:13px;color:var(--tx);margin-bottom:6px}
.gdots{display:flex;gap:4px;margin:4px 0 6px;flex-wrap:wrap}.gdots i{width:22px;height:6px;border-radius:3px;background:var(--bd);cursor:pointer}.gdots i.d{background:var(--ok)}.gdots i.c{background:var(--ac)}
.hl{outline:3px solid #ffb300!important;outline-offset:2px;animation:hlp 1s ease-in-out 4}@keyframes hlp{50%{outline-color:transparent}}
.tabs2{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.tabs2 button.on{font-weight:600}
.pane2{display:none}.pane2.on{display:block}.pane2 details{border:0;padding:0}.pane2 details>summary{display:none}.pane2 .sect{border-top:1px solid var(--bd);padding-top:8px;margin-top:8px}.pane2 .sect:first-child{border:0;margin:0;padding:0}
.viva details{border:1px solid var(--bd);border-radius:8px;padding:6px 10px;margin:6px 0}.viva summary{display:block!important;font-weight:600}
#resSum:empty{display:none}
@media(max-width:1000px){
 #ws{display:flex;flex-direction:column;height:auto;min-height:0;padding:8px}
 #wsL{display:contents}#wsR{overflow:visible;order:2;padding:0}
 #ws #vw{order:1;height:min(52vh,420px)!important;min-height:300px!important}
 #wsL>.pn{order:3}
 .two2{grid-template-columns:1fr}#wsB{padding:0 8px 12px}
}
@media(max-width:420px){#insGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.ins{padding:6px}}
`;
const st=el('style');st.textContent=css;document.head.appendChild(st);
/* ---------- restructure ---------- */
const hdr=document.querySelector('header'),grid=document.querySelector('.grid'),vw=$('vw');
if(!grid||!vw)return;
{const sb=document.getElementById('shellBar');document.documentElement.style.setProperty('--hh',((hdr?hdr.offsetHeight+1:72)+(sb?sb.offsetHeight:0))+'px')}
const lc=grid.children[0],rc=grid.children[1],title=p=>{const h=p.querySelector(':scope > h2');return h?h.textContent.trim():''};
const wide=[];document.querySelectorAll('.wide').forEach(w=>{[...w.children].forEach(c=>{if(c.classList.contains('two'))[...c.children].forEach(k=>wide.push(k));else wide.push(c)})});
const doc=$('doc'),ws=el('div'),wsL=el('div'),wsR=el('div'),wsB=el('div');ws.id='ws';wsL.id='wsL';wsR.id='wsR';wsB.id='wsB';ws.append(wsL,wsR);
const below=[],obs=[],graphs=[],props=[],stations=[];let sampPn=null,dashPn=null;
[...lc.children].forEach(c=>{if(c===vw)return;if(c.querySelector('#last'))c.classList.add('lastp');else below.push(c)});
wide.forEach(p=>{if(p===doc)return;const t=title(p);
 if(/^graphs|engineering graphs/i.test(t))graphs.push(p);
 else if(/sample calc/i.test(t))sampPn=p;
 else if(/^observations?|needle board readings|coefficients of the orifice|report values|orifice summary|enter your own readings/i.test(t))obs.push(p);
 else props.push(p)});
[...rc.children].forEach(c=>{if(c.querySelector('#dash'))dashPn=c});
wsL.appendChild(vw);[...lc.children].forEach(c=>{if(c.classList&&c.classList.contains('lastp'))wsL.appendChild(c)});
obs.forEach(p=>wsL.appendChild(p));
/* instrument panel and guide */
const gdPn=el('div','pn mode');gdPn.id='gdPn';const insPn=el('div','pn');insPn.id='insPn';
wsR.append(gdPn,insPn);[...rc.children].forEach(c=>{if(c!==dashPn)wsR.appendChild(c)});
/* below the workspace */
const resPn=el('div','pn');resPn.id='resPn';resPn.innerHTML='<h2>Calculated results and summary</h2><div class="kv" id="resSum"></div>';
const two=el('div','two2');if(dashPn){two.appendChild(dashPn)}
const notePn=el('div','pn');notePn.id='notePn';notePn.innerHTML='<h2>Notes on the data</h2>';const valid=$('valid');if(valid)notePn.appendChild(valid);
wsB.appendChild(resPn);if(dashPn)wsB.appendChild(dashPn);graphs.forEach(p=>wsB.appendChild(p));wsB.appendChild(notePn);below.forEach(p=>wsB.appendChild(p));props.forEach(p=>wsB.appendChild(p));
const info=el('div','pn');info.id='infoPn';info.innerHTML='<h2>Theory, procedure and notes</h2><div class="tabs2" id="tabs2"></div><div id="panes2"></div>';wsB.appendChild(info);
grid.replaceWith(ws);document.querySelectorAll('.wide').forEach(w=>w.remove());ws.after(wsB);
/* ---------- instruments ---------- */
const W=[];
function head(t){return'<div class="it">'+t+'</div>'}
function mkBtns(box,btns){if(!btns||!btns.length)return;const row=el('div','ib');btns.forEach(b=>{const x=el('button',b[2]||'',b[0]==='@'?'':b[0]);x.type='button';x.onclick=()=>click(b[1]);row.appendChild(x);if(b[0]==='@')W.push({upd(){const r=$(b[1]);if(r)x.textContent=r.textContent.trim().slice(0,28)}})});box.appendChild(row)}
function stopwatch(c){const b=el('div','ins');b.innerHTML=head(c.title||'Stopwatch');const s=sv('svg',{viewBox:'0 0 120 120'});s.appendChild(sv('circle',{cx:60,cy:60,r:54,fill:'#fff',stroke:'#456','stroke-width':3}));for(let i=0;i<60;i++){const a=i*6*Math.PI/180,l=i%5?3:7;s.appendChild(sv('line',{x1:60+Math.sin(a)*(52-l),y1:60-Math.cos(a)*(52-l),x2:60+Math.sin(a)*52,y2:60-Math.cos(a)*52,stroke:'#345','stroke-width':i%5?1:2}))}
 for(let i=0;i<12;i++){const a=i*30*Math.PI/180,t=sv('text',{x:60+Math.sin(a)*37,y:60-Math.cos(a)*37+4,'text-anchor':'middle','font-size':10,fill:'#234'});t.textContent=i*5;s.appendChild(t)}
 const h=sv('line',{x1:60,y1:60,x2:60,y2:14,stroke:'#d32f2f','stroke-width':2.5,'stroke-linecap':'round'});s.append(h,sv('circle',{cx:60,cy:60,r:4,fill:'#d32f2f'}));b.appendChild(s);const l=el('div','lcd','0.00 s');b.appendChild(l);mkBtns(b,c.btns);
 W.push({upd(){const t=getn(c);if(!isFinite(t))return;const a=(t%60)*6*Math.PI/180;h.setAttribute('x2',60+Math.sin(a)*46);h.setAttribute('y2',60-Math.cos(a)*46);l.textContent=t.toFixed(2)+' s'}});return b}
function dial(c){const b=el('div','ins');b.innerHTML=head(c.title);const s=sv('svg',{viewBox:'0 0 160 120'}),cx=80,cy=76,r=58,mn=c.min||0;let mx=c.max;const g=sv('g',{});s.appendChild(g);const nd=sv('line',{x1:cx,y1:cy,x2:cx,y2:cy-r+8,stroke:'#d32f2f','stroke-width':3,'stroke-linecap':'round'});s.append(nd,sv('circle',{cx,cy,r:5,fill:'#d32f2f'}));b.appendChild(s);const l=el('div','lcd','—');b.appendChild(l);if(c.sub)b.appendChild(el('div','sb',c.sub));mkBtns(b,c.btns);
 const pt=(f,rr)=>{const a=(-120+240*f)*Math.PI/180;return[cx+Math.sin(a)*rr,cy-Math.cos(a)*rr]};
 const arc=(f1,f2,rr,col,w)=>{const p1=pt(f1,rr),p2=pt(f2,rr),big=(f2-f1)*240>180?1:0;return sv('path',{d:'M'+p1[0]+' '+p1[1]+' A'+rr+' '+rr+' 0 '+big+' 1 '+p2[0]+' '+p2[1],fill:'none',stroke:col,'stroke-width':w})};
 function build(){g.innerHTML='';g.appendChild(arc(0,1,r,'#cbd5e0',9));(c.zones||[]).forEach(z=>g.appendChild(arc((Math.min(z[0],mx)-mn)/(mx-mn),(Math.min(z[1],mx)-mn)/(mx-mn),r,z[2],9)));for(let i=0;i<=10;i++){const f=i/10,p1=pt(f,r+7),p2=pt(f,r-(i%2?3:10));g.appendChild(sv('line',{x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1],stroke:'#345','stroke-width':i%2?1:1.6}));if(i%2===0){const q=pt(f,r-20),t=sv('text',{x:q[0],y:q[1]+3,'text-anchor':'middle','font-size':9,fill:'#234'});t.textContent=fmt(mn+f*(mx-mn));g.appendChild(t)}}const u=sv('text',{x:cx,y:cy+30,'text-anchor':'middle','font-size':10,fill:'#456'});u.textContent=c.unit||'';g.appendChild(u)}
 build();W.push({upd(){let v=getn(c);if(!isFinite(v)){l.textContent='—';return}if(v>mx){mx=nice(v*1.05);build()}const f=Math.max(0,Math.min(1,(v-mn)/(mx-mn))),p=pt(f,r-8);nd.setAttribute('x2',p[0]);nd.setAttribute('y2',p[1]);l.textContent=fmt(v,c.dec)+' '+(c.unit||'')}});return b}
function vertical(c){const b=el('div','ins tall'+(c.full?' full':''));b.innerHTML=head(c.title);const s=sv('svg',{viewBox:'0 0 110 200'}),x0=22,x1=56,y0=12,y1=176,cyl=c.kind==='cyl';let mx=c.max;const g=sv('g',{});s.appendChild(g);
 const body=sv('rect',{x:x0,y:y0,width:x1-x0,height:y1-y0,fill:'#fff',stroke:'#456','stroke-width':2,rx:3}),lq=sv('rect',{x:x0+1.5,y:y1,width:x1-x0-3,height:0,fill:cyl?'#4fb3ff':'#9ec9f5',opacity:.9}),pr=sv('g',{}),ptr=sv('path',{d:'M0 0 L10 -5 L10 5 Z',fill:'#d32f2f'}),pl=sv('line',{x1:x0,y1:0,x2:x1+6,y2:0,stroke:'#d32f2f','stroke-width':1.5});pr.append(pl,ptr);ptr.setAttribute('transform','translate('+(x1+8)+',0)');
 s.append(lq,body,g,pr);b.appendChild(s);const l=el('div','lcd','—');b.appendChild(l);mkBtns(b,c.btns);
 function build(){g.innerHTML='';const n=Math.round(mx/c.step);for(let i=0;i<=n;i++){const y=y1-(y1-y0)*i/n,maj=n<=12||i%2===0;g.appendChild(sv('line',{x1:x1,y1:y,x2:x1+(maj?9:5),y2:y,stroke:'#345','stroke-width':maj?1.4:.8}));if(maj){const t=sv('text',{x:x1+12,y:y+3,'font-size':9,fill:'#234'});t.textContent=fmt(i*c.step);g.appendChild(t)}}const u=sv('text',{x:x0,y:192,'font-size':10,fill:'#456'});u.textContent=c.unit;g.appendChild(u)}
 build();W.push({upd(){let v=getn(c);if(!isFinite(v)){l.textContent='—';return}if(v>mx){mx=Math.ceil(v*1.05/c.step)*c.step;build()}const f=Math.max(0,Math.min(1,v/mx)),y=y1-(y1-y0)*f;lq.setAttribute('y',y);lq.setAttribute('height',y1-y);pr.setAttribute('transform','translate(0,'+y+')');pr.style.display=cyl?'none':'';l.textContent=fmt(v,c.dec)+' '+c.unit}});return b}
function digital(c){const b=el('div','ins'+(c.full?' full':''));b.innerHTML=head(c.title);const d=el('div','dig','—');b.appendChild(d);if(c.sub)b.appendChild(el('div','sb',c.sub));mkBtns(b,c.btns);W.push({upd(){d.textContent=gets(c)||'—'}});return b}
function toggles(c){const b=el('div','ins full');b.innerHTML=head(c.title);mkBtns(b,c.btns);return b}
const MK={stopwatch,dial,cyl:c=>vertical(Object.assign({kind:'cyl'},c)),scale:c=>vertical(Object.assign({kind:'scale'},c)),digital,toggles};
insPn.innerHTML='<h2>Instruments</h2>';const ig=el('div');ig.id='insGrid';insPn.appendChild(ig);
(CFG.ins||[]).forEach(c=>{try{ig.appendChild(MK[c.type](c))}catch(e){console.error(e)}});
/* ---------- guided steps ---------- */
const G=CFG.guide||[];let gi=0;const done=new Set();
function gRender(){const s=G[gi];gdPn.innerHTML='<h2>Guided experiment <span class="chip rep">Step '+(gi+1)+' of '+G.length+'</span></h2><div class="gdots">'+G.map((_,i)=>'<i data-i="'+i+'" class="'+(i===gi?'c':done.has(i)?'d':'')+'" title="'+G[i].t+'"></i>').join('')+'</div><div class="gt">'+s.t+'</div><div class="gx">'+s.x+'</div><div class="row"><button id="gdB">Back</button><button id="gdS">Show me where</button><button id="gdN">'+(gi===G.length-1?'Restart':'Next step')+'</button></div>';
 gdPn.querySelectorAll('.gdots i').forEach(i=>i.onclick=()=>{gi=+i.dataset.i;gRender()});$('gdB').onclick=()=>{gi=Math.max(0,gi-1);gRender()};$('gdN').onclick=()=>{done.add(gi);gi=gi===G.length-1?0:gi+1;if(gi===0)done.clear();gRender()};$('gdS').onclick=()=>show(s.show||s.on||[])}
function show(ids){ids.forEach((id,k)=>{const e=$(id);if(!e)return;const t=e.closest('.row')||e;t.classList.add('hl');if(k===0)(e.closest('.pn')||e).scrollIntoView({block:'nearest',behavior:'smooth'});setTimeout(()=>t.classList.remove('hl'),4200)})}
if(G.length){gRender();G.forEach((s,i)=>(s.on||[]).forEach(id=>{const e=$(id);if(!e)return;const f=()=>{if(gi===i){done.add(i);if(gi<G.length-1){gi++;gRender()}}};e.addEventListener('click',f);if(e.tagName==='SELECT'||e.tagName==='INPUT')e.addEventListener('change',f)}))}
/* ---------- information tabs ---------- */
const TABS=[['Objective and apparatus',/objective|title and|apparatus|specification/i],['Theory',/theory|equation|governing|different coefficients|significance|visuali[sz]ation|dye|model/i],['Procedure',/procedure/i],['Sample calculations',null],['Discussion',/discussion|possible causes|validation/i],['Conclusion',/conclusion/i],['Precautions',/precaution|assumption|limitation/i],['Data sets',/data layers|observation tables/i],['Viva questions',null]];
const panes=$('panes2'),tb=$('tabs2'),dets=doc?[...doc.querySelectorAll(':scope > details')]:[],used=new Set(),X=CFG.extra||{};
TABS.forEach((T,i)=>{const p=el('div','pane2');p.dataset.i=i;panes.appendChild(p);const b=el('button',i===0?'on':'',T[0]);b.type='button';b.onclick=()=>{tb.querySelectorAll('button').forEach((x,k)=>x.classList.toggle('on',k===i));panes.querySelectorAll('.pane2').forEach((x,k)=>x.classList.toggle('on',k===i))};tb.appendChild(b);if(i===0)p.classList.add('on');
 if(T[1])dets.forEach(d=>{if(used.has(d))return;const s=d.querySelector('summary');if(s&&T[1].test(s.textContent)){used.add(d);d.open=true;const sec=el('div','sect','<h3>'+s.textContent+'</h3>');while(d.children.length>1)sec.appendChild(d.children[1]);p.appendChild(sec)}})});
const pane=n=>panes.children[n];
const sp=pane(3);if(sampPn){const s=sampPn.querySelector('#samp');if(s)sp.appendChild(s)}else if(X.samp)sp.innerHTML=X.samp;
[[4,X.disc],[5,X.concl],[6,X.prec],[2,X.proc]].forEach(a=>{if(a[1]&&!pane(a[0]).children.length)pane(a[0]).innerHTML=a[1]});
dets.forEach(d=>{if(!used.has(d)){const s=d.querySelector('summary');const sec=el('div','sect','<h3>'+(s?s.textContent:'')+'</h3>');while(d.children.length>1)sec.appendChild(d.children[1]);pane(6).appendChild(sec)}});
if(doc)doc.remove();
const vv=pane(8);vv.className+=' viva';vv.innerHTML='<p class="sub">Test your understanding. Click a question to see the answer.</p>'+(CFG.viva||[]).map(q=>'<details><summary>'+q[0]+'</summary><p>'+q[1]+'</p></details>').join('');
TABS.forEach((T,i)=>{if(!pane(i).children.length)tb.children[i].style.display='none'});
/* ---------- live refresh ---------- */
let lastStats='';function tick(){W.forEach(w=>{try{w.upd()}catch(e){}});const s=$('stats');if(s&&s.innerHTML!==lastStats){lastStats=s.innerHTML;$('resSum').innerHTML=lastStats}const v=$('valid');notePn.style.display=v&&v.textContent.trim()?'':'none'}
tick();setInterval(tick,200);window.__wsReady=true;
})();
