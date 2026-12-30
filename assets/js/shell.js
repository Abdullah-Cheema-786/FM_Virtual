/* Experiment page shell: top bar, Guided / Independent mode, trial tracking, print report, corner credits. */
(function(){
var n=document.body.getAttribute('data-exp'),list=window.FM_EXPERIMENTS||[],S=window.FMStore;
var i=list.findIndex(function(x){return x.n===n});if(i<0||!S)return;var ex=list[i];
var prev=list[i-1],next=list[i+1];
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
S.open(n);
var st=S.get();
var bar=el('nav','','');bar.id='shellBar';bar.setAttribute('aria-label','Laboratory navigation');
bar.innerHTML=
 '<a class="sb-home" href="../../index.html" title="Back to the laboratory home page">\u2190 <span>Home</span></a>'+
 '<div class="sb-title"><small>Syed Saqib Fluid Mechanics Lab</small><b>Experiment '+n+' \u00b7 '+ex.title+'</b></div>'+
 '<div class="sb-prog" id="sbProg" title="Readings you have recorded on the bench. Completion target: '+ex.target+'."><span id="sbTxt"></span><i><u id="sbFill"></u></i></div>'+
 '<div class="sb-mode" role="group" aria-label="Operating mode"><button type="button" data-m="guided">Guided mode</button><button type="button" data-m="independent">Independent lab mode</button></div>'+
 '<div class="sb-nav">'+(prev?'<a href="../'+prev.slug+'/index.html" title="'+prev.title+'">\u2039 '+prev.n+'</a>':'<span class="off">\u2039</span>')+(next?'<a href="../'+next.slug+'/index.html" title="'+next.title+'">'+next.n+' \u203a</a>':'<span class="off">\u203a</span>')+'</div>'+
 '<button type="button" class="sb-btn" id="sbName">Student</button>'+
 '<button type="button" class="sb-btn" id="sbPrint">Print report</button>';
document.body.insertBefore(bar,document.body.firstChild);
/* print header (visible only when printing) */
var ph=el('div','','');ph.id='printHead';document.body.insertBefore(ph,bar.nextSibling);
function fillPrint(){var s=S.get().student||{};ph.innerHTML='<h1>Syed Saqib Fluid Mechanics Lab</h1><h2>Experiment '+n+' \u2014 '+ex.title+'</h2><p>Student: '+(s.name?s.name.replace(/</g,'&lt;'):'__________________')+' &nbsp; Reg. no.: '+(s.reg?s.reg.replace(/</g,'&lt;'):'______________')+' &nbsp; Date: '+new Date().toLocaleDateString()+'</p><p class="pn-note">Readings in this report: original report data (locked), student-entered data and simulated bench readings are kept in separate tables and are labelled as such.</p>'}
fillPrint();
/* mode */
function mode(m){document.body.classList.toggle('indep',m==='independent');bar.querySelectorAll('.sb-mode button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===m)});S.setMode(m)}
bar.querySelectorAll('.sb-mode button').forEach(function(b){b.onclick=function(){mode(b.getAttribute('data-m'))}});
mode(st.mode==='independent'?'independent':'guided');
/* student details */
document.getElementById('sbName').onclick=function(){var s=S.get().student||{};var a=window.prompt('Student name (printed on the report):',s.name||'');if(a===null)return;var b=window.prompt('Registration number:',s.reg||'');if(b===null)return;S.setStudent(a.trim(),b.trim());fillPrint()};
document.getElementById('sbPrint').onclick=function(){fillPrint();window.print()};
/* trial tracking: counts the readings the student records on the bench (DS.sess, and DS.cust where present) */
function count(){var c=0;try{if(typeof DS==='undefined')return 0;var s=DS.sess;if(Array.isArray(s))c+=s.length;else if(s&&typeof s==='object')Object.keys(s).forEach(function(k){if(Array.isArray(s[k]))c+=s[k].length});if(Array.isArray(DS.cust))c+=DS.cust.length}catch(e){}return c}
var last=count();
function show(){var t=S.trials(n),p=Math.min(1,t/ex.target);document.getElementById('sbTxt').textContent='Recorded '+t+' / '+ex.target+(t>=ex.target?' \u2713':'');document.getElementById('sbFill').style.width=(p*100)+'%'}
setInterval(function(){var c=count();if(c>last)S.addTrials(n,c-last);last=c;show()},400);
show();
/* corner credits */
var ft=el('footer','','<span class="f-lab">Syed Saqib Fluid Mechanics Lab</span><span class="f-dev"><b>Abdullah Salamat</b> \u00b7 Reg. No. 2025-ME-103 \u00b7 <a href="https://www.instagram.com/abdullah._cheema._" target="_blank" rel="noopener">@abdullah._cheema._</a> \u00b7 0370 7411 829</span>');
ft.id='shellFoot';document.body.appendChild(ft);
})();
