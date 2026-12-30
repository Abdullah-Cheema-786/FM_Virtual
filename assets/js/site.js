/* Homepage: splash screen, hero animation, live dashboard and experiment cards. */
(function(){
var X=window.FM_EXPERIMENTS,S=window.FMStore,$=function(id){return document.getElementById(id)};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- flow animation (shared by splash and hero) ---------- */
function flow(cv,opt){
 var c=cv.getContext('2d'),W=0,H=0,P=[],raf=0,dpr=Math.min(2,window.devicePixelRatio||1);
 function size(){var r=cv.getBoundingClientRect();W=cv.width=Math.max(1,r.width*dpr);H=cv.height=Math.max(1,r.height*dpr);P=[];var n=Math.round(Math.min(160,W*H/(dpr*dpr)/9000));for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,v:.6+Math.random()*1.2,r:(.8+Math.random()*1.8)*dpr,p:Math.random()*6.28})}
 function half(x){/* venturi-like half height profile, 0..1 across width */var u=x/W,t=Math.exp(-Math.pow((u-.62)*4,2));return .5-.26*t}
 function tick(){c.clearRect(0,0,W,H);
  c.strokeStyle='rgba(125,211,252,.10)';c.lineWidth=1*dpr;for(var k=-4;k<=4;k++){c.beginPath();for(var x=0;x<=W;x+=24*dpr){var y=H*(.5+k*.075*(half(x)/.5))+Math.sin(x/90/dpr+ (k*.7))*3*dpr;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  for(var i=0;i<P.length;i++){var q=P[i],h=half(q.x)/.5;q.x+=q.v*dpr*(1+(1-h)*2.4);q.p+=.03;if(q.x>W){q.x=-10;q.y=H*(.5+(Math.random()-.5)*.5)}
   var band=(q.y/H-.5);var yy=H*.5+band*H*h+Math.sin(q.p)*2*dpr;c.fillStyle='rgba(34,211,238,'+(.25+.5*(1-h)*2)+')';c.beginPath();c.arc(q.x,yy,q.r,0,6.283);c.fill()}
  raf=requestAnimationFrame(tick)}
 size();window.addEventListener('resize',size);if(!reduce)tick();else{tick();cancelAnimationFrame(raf)}
 return{stop:function(){cancelAnimationFrame(raf)}}}
var hero=flow($('heroCanvas'));
/* ---------- splash ---------- */
var sp=$('splash'),seen=false;try{seen=sessionStorage.getItem('fmSplash')==='1'}catch(e){}
function endSplash(){if(!sp||sp.classList.contains('out'))return;sp.classList.add('out');try{sessionStorage.setItem('fmSplash','1')}catch(e){}if(spf)spf.stop();setTimeout(function(){sp.style.display='none';document.body.style.overflow=''},760)}
var spf=null;
if(seen){sp.style.display='none'}else{
 document.body.style.overflow='hidden';spf=flow($('spCanvas'));
 var t0=performance.now(),D=reduce?1200:2800,fill=$('spFill');
 (function lap(){var p=Math.min(1,(performance.now()-t0)/D);fill.style.width=(p*100)+'%';if(p<1&&!sp.classList.contains('out'))requestAnimationFrame(lap);else endSplash()})();
 $('spSkip').onclick=endSplash;sp.addEventListener('click',function(e){if(e.target.closest('a'))return;endSplash()});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'||e.key==='Enter')endSplash()})}
/* ---------- helpers ---------- */
function ago(t){var s=Math.max(1,Math.round((Date.now()-t)/1000));if(s<60)return s+' s ago';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';return new Date(t).toLocaleDateString()}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function href(x){return 'experiments/'+x.slug+'/index.html'}
var LBL={'not-started':'Not started','in-progress':'In progress','completed':'Completed'},CLS={'not-started':'','in-progress':'prog','completed':'done'};
/* ---------- static parts ---------- */
$('expGrid').innerHTML=X.map(function(x){return '<article class="xc" id="card'+x.n+'"><div class="xp"><svg viewBox="0 0 200 120" role="img" aria-label="Sketch of the apparatus">'+(window.FM_PREVIEW[x.n]||'')+'</svg><span class="xn">Experiment '+x.n+'</span><span class="xs" data-st="'+x.n+'"></span></div><div class="xb"><h3>'+esc(x.title)+'</h3><p>'+esc(x.short)+'</p><p class="ob"><b>Objective:</b> '+esc(x.obj)+'</p><div class="xf"><div class="xm"><span data-tr="'+x.n+'"></span><span>Target '+x.target+'</span></div><i><u data-fill="'+x.n+'"></u></i><a class="btn" href="'+href(x)+'">Open Experiment</a></div></div></article>'}).join('');
$('chipGrid').innerHTML=X.map(function(x){return '<a class="chip" data-chip="'+x.n+'" href="'+href(x)+'" title="'+esc(x.title)+'">'+x.n+'</a>'}).join('');
$('selExp').innerHTML=X.map(function(x){return '<option value="'+x.n+'">'+x.n+' \u2014 '+esc(x.title)+'</option>'}).join('');
$('selGo').onclick=function(){var x=X.filter(function(e){return e.n===$('selExp').value})[0];if(x)location.href=href(x)};
/* ---------- live dashboard ---------- */
function render(){
 var st=S.get(),done=0,prog=0,trials=0,sumT=0,sumD=0;
 X.forEach(function(x){var s=S.status(x.n),t=S.trials(x.n);if(s==='completed')done++;else if(s==='in-progress')prog++;trials+=t;sumT+=x.target;sumD+=Math.min(t,x.target);
  var p=Math.min(1,t/x.target);
  var q=document.querySelector('[data-st="'+x.n+'"]');q.textContent=LBL[s];q.className='xs '+CLS[s];
  document.querySelector('[data-tr="'+x.n+'"]').textContent=t+' reading'+(t===1?'':'s')+' recorded';
  document.querySelector('[data-fill="'+x.n+'"]').style.width=(p*100)+'%';
  var ch=document.querySelector('[data-chip="'+x.n+'"]');ch.className='chip '+CLS[s]})
 $('stTotal').textContent=X.length;$('stDone').textContent=done;$('stProg').textContent=prog;$('stTrials').textContent=trials;
 var pct=Math.round(100*sumD/sumT);$('ringPct').textContent=pct+'%';$('ringFill').style.strokeDashoffset=(314.16*(1-pct/100)).toFixed(1);
 $('barList').innerHTML=X.map(function(x){var t=S.trials(x.n),p=Math.min(1,t/x.target);return '<div class="bar-row'+(p>=1?' done':'')+'"><span>'+x.n+'</span><i><u style="width:'+(p*100)+'%"></u></i><span>'+Math.min(t,x.target)+'/'+x.target+'</span></div>'}).join('');
 var L=st.log.filter(function(e){return e.type!=='reset'}).slice(0,6);
 $('actList').innerHTML=L.length?L.map(function(e){var x=X.filter(function(q){return q.n===e.n})[0],w={opened:'Opened',trial:'Recorded '+(e.x>1?e.x+' readings':'a reading'),completed:'Completed'}[e.type]||e.type;return '<li><span><b>Exp '+e.n+'</b> \u00b7 '+w+'<br><small>'+esc(x?x.title:'')+'</small></span><time>'+ago(e.t)+'</time></li>'}).join(''):'<li class="none">No activity yet. Open an experiment to begin.</li>';
 var last=L[0],hc=$('heroContinue');
 if(last){var lx=X.filter(function(q){return q.n===last.n})[0];if(lx){hc.textContent='Continue Experiment '+lx.n;hc.href=href(lx)}}else{hc.textContent='View my progress';hc.href='#dashboard'}
 if(document.activeElement!==$('stuName'))$('stuName').value=st.student.name||'';if(document.activeElement!==$('stuReg'))$('stuReg').value=st.student.reg||''}
$('stuName').oninput=$('stuReg').oninput=function(){S.setStudent($('stuName').value.trim(),$('stuReg').value.trim())};
$('btnReset').onclick=function(){if(window.confirm('Reset all progress stored in this browser? Recorded readings counts, activity and student details will be cleared.')){S.resetAll();render()}};
$('btnExport').onclick=function(){var b=new Blob([S.exportJSON()],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='fluid-mechanics-lab-progress.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)};
S.onChange(render);window.addEventListener('pageshow',render);document.addEventListener('visibilitychange',function(){if(!document.hidden)render()});
setInterval(render,30000);render();
})();
