/* Student progress store (browser localStorage). All dashboard numbers come from here. */
(function(){
var KEY='fmlab.v1',mem=null,subs=[];
function blank(){return{v:1,student:{name:'',reg:''},mode:'guided',exp:{},log:[]}}
function load(){if(mem)return mem;try{var j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v===1)return(mem=j)}catch(e){}return(mem=blank())}
function save(){try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){}subs.forEach(function(f){try{f()}catch(e){}})}
function ex(n){var s=load();return s.exp[n]||(s.exp[n]={opened:0,trials:0,done:0})}
function target(n){var e=(window.FM_EXPERIMENTS||[]).filter(function(x){return x.n===n})[0];return e?e.target:5}
function log(n,type,extra){var s=load();s.log.unshift({t:Date.now(),n:n,type:type,x:extra||''});if(s.log.length>200)s.log.length=200}
window.FMStore={
 get:function(){mem=null;return load()},
 open:function(n){var e=ex(n);if(!e.opened){e.opened=Date.now()}log(n,'opened');save()},
 addTrials:function(n,k){if(!(k>0))return;var e=ex(n);e.trials+=k;e.last=Date.now();log(n,'trial',k);if(!e.done&&e.trials>=target(n)){e.done=Date.now();log(n,'completed')}save()},
 status:function(n){var e=load().exp[n];if(!e)return'not-started';if(e.done||e.trials>=target(n))return'completed';return(e.opened||e.trials>0)?'in-progress':'not-started'},
 trials:function(n){var e=load().exp[n];return e?e.trials:0},
 setMode:function(m){load().mode=m;save()},
 setStudent:function(name,reg){var s=load();s.student={name:name||'',reg:reg||''};save()},
 resetExp:function(n){delete load().exp[n];log(n,'reset');save()},
 resetAll:function(){mem=blank();save()},
 exportJSON:function(){return JSON.stringify(load(),null,2)},
 onChange:function(f){subs.push(f)}
};
window.addEventListener('storage',function(e){if(e.key===KEY){mem=null;subs.forEach(function(f){try{f()}catch(x){}})}});
})();
