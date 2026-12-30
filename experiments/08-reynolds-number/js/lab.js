/*PHYS-START*/
const PI=Math.PI,clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=clampN((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/* water properties, 0 to 60 degC: density (kg/m3) and dynamic viscosity (mPa s), linear in rho and in ln(mu) between the table points */
const WT=[[0,999.84,1.7921],[5,999.97,1.5182],[10,999.70,1.3059],[15,999.10,1.1375],[20,998.21,1.0016],[25,997.05,.8900],[30,995.65,.7972],[35,994.03,.7194],[40,992.22,.6527],[45,990.21,.5958],[50,988.04,.5465],[55,985.69,.5040],[60,983.20,.4665]];
function props(T){T=clampN(T,0,60);let i=Math.min(WT.length-2,Math.floor(T/5));const a=WT[i],b=WT[i+1],f=(T-a[0])/5,rho=a[1]+(b[1]-a[1])*f,mu=Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*f)*1e-3;return{rho,mu,nu:mu/rho}}
const areaOf=D=>PI*D*D/4;
const RE_LAM=2300,RE_TUR=4000;
function classify(Re){Re=Math.round(Re*1e4)/1e4;return Re<RE_LAM?'laminar':Re<=RE_TUR?'transitional':'turbulent'}
const reOf=(Q,D,nu)=>4*Q/(PI*D*nu);
const qOfRe=(Re,D,nu)=>Re*PI*D*nu/4;
function rowCalc(r){const o={Q:null,v:null,Re:null,reg:null,rho:null,mu:null,nu:null,A:null};if(!(r.D>0))return o;o.A=areaOf(r.D);
 if(r.nu>0){o.nu=r.nu;o.rho=r.rho||null;o.mu=r.mu||null}else if(r.T!=null&&isFinite(r.T)){const p=props(r.T);o.rho=p.rho;o.mu=p.mu;o.nu=p.nu}
 if(r.V>0&&r.t>0){o.Q=r.V/r.t;o.v=o.Q/o.A;if(o.nu){o.Re=o.v*r.D/o.nu;o.reg=classify(o.Re)}}return o}
const lamEntry=(Re,D)=>.06*Re*D,turbEntry=(Re,D)=>4.4*Math.pow(Re,1/6)*D;
function fricF(Re){if(Re<=0)return 0;const fl=64/Re,ft=.316*Math.pow(Math.max(Re,4000),-.25);return Re<RE_LAM?fl:Re>=RE_TUR?.316*Math.pow(Re,-.25):fl+(ft-fl)*sm(RE_LAM,RE_TUR,Re)}
/* ---- apparatus ---- */
const AT_=.045,HT_=.25,PUMPQ=3.5e-4,CYLMAX=1e-3;
function mkRig(P){return{Q:1e-5,D:.01,T:20,pump:true,hT:HT_,Qe:0,dyeOn:true,dyeRate:10,dyeVol:450,run:0,col:{on:false,t:0,V:0,mode:'time',target:10,tv:5e-4},cyl:0,sumpV:0,msg:'',paused:false}}
function stepRig(s,dt,P){s.run+=dt;let q=s.Q;
 if(s.pump)s.Qe=q;else{const f=Math.sqrt(clampN(s.hT/HT_,0,1));s.Qe=s.hT<.003?0:q*f}
 if(s.pump)s.hT=clampN(s.hT+(PUMPQ-s.Qe)/AT_*dt,0,HT_);else s.hT=Math.max(0,s.hT-s.Qe/AT_*dt);
 if(s.dyeOn&&s.dyeVol>0&&s.Qe>0){s.dyeVol=Math.max(0,s.dyeVol-s.dyeRate/60*dt)}
 if(s.col.on){const c=s.col;let dv=s.Qe*dt,room=CYLMAX-s.cyl;if(dv>=room){dv=room;c.on=false;s.msg='The measuring cylinder is full.'}
  c.V+=dv;s.cyl+=dv;c.t+=dt;
  if(c.on&&c.mode==='time'&&c.t>=c.target-1e-9){c.t=c.target;c.on=false}
  if(c.on&&c.mode==='vol'&&c.V>=c.tv){c.on=false}}}
/* ---- dye model (illustrative) ---- */
function mkRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mkDye(N,seed){const rng=mkRng(seed||7),d={N,x:new Float32Array(N),y:new Float32Array(N),z:new Float32Array(N),live:new Uint8Array(N),I:new Float32Array(N),head:0,carry:0,puffs:[],pcar:0,t:0,rng,nLive:0,ph:[],mix:0,mixS:0};
 for(let m=0;m<4;m++)d.ph.push({p1:rng()*6.283,p2:rng()*6.283,q:(m%2?1:-1)*(1+rng()),w:(.6+.8*rng())*(m%2?1:-1)});return d}
const gau=r=>(r()+r()+r()-1.5)*2;
function dyeFlow(F){const R=F.D/2,U=F.U,Re=F.Re,f=fricF(Re),us=U*Math.sqrt(f/8);return{R,U,Re,us,eps:.067*us*R,lp:12*F.D,gam:sm(RE_LAM,RE_TUR,Re)}}
function localI(d,G,x){const Re=G.Re,D=2*G.R;if(Re>=RE_TUR)return sm(3*D,6*D,x);if(Re<=RE_LAM)return 0;let I=.05*G.gam;const e=.25*G.lp;for(const p of d.puffs){const a=p.x-G.lp/2,b=p.x+G.lp/2;if(x>a-e&&x<b+e){const v=.6*sm(a-e,a+e,x)*(1-sm(b-e,b+e,x));if(v>I)I=v}}return I}
function waveAmp(Re){return .55*sm(2300,3000,Re)*(1-sm(3600,4300,Re))}
function waveOff(G,F,x,t){const A=waveAmp(G.Re);if(A<=0)return null;const D=2*G.R,k=2*PI/(10*D),w=k*1.8*G.U,gr=sm(.02,.3,x),ph=k*x-w*t;return{y:A*G.R*.75*gr*Math.sin(ph),z:A*G.R*.75*gr*Math.cos(ph)}}
function stepDye(d,dt,F){const G=dyeFlow(F),R=G.R,rng=d.rng,L=F.L;d.t+=dt;
 if(F.Re>RE_LAM&&F.Re<RE_TUR){const lam=.6*Math.pow(G.gam,1.5)*G.U/G.lp;d.pcar+=lam*dt;while(d.pcar>=1){d.pcar-=1;d.puffs.push({x:-G.lp/2})}}
 for(const p of d.puffs)p.x+=.9*G.U*dt;d.puffs=d.puffs.filter(p=>p.x-G.lp/2<L);
 if(F.dyeOn&&F.U>0){d.carry+=F.dens*2*G.U*dt;let n=Math.floor(d.carry);d.carry-=n;const a0=F.a0;
  for(let k=0;k<n&&d.nLive<d.N;k++){let tries=0;while(d.live[d.head]&&tries++<d.N)d.head=(d.head+1)%d.N;if(d.live[d.head])break;const i=d.head;d.head=(d.head+1)%d.N;d.live[i]=1;d.nLive++;d.x[i]=rng()*2*G.U*dt;const ang=rng()*6.2832,rr=a0*Math.sqrt(rng());d.y[i]=rr*Math.cos(ang);d.z[i]=rr*Math.sin(ang)}}
 const cw=.8*G.U,us=G.us,am=.6*us*Math.sqrt(2/4),sx=2*PI/(3*R),kk=[1,.66,.46,.33].map(v=>v*sx);let sA=0,nA=0;
 for(let i=0;i<d.N;i++){if(!d.live[i])continue;let x=d.x[i],y=d.y[i],z=d.z[i];const I=localI(d,G,x),r=Math.hypot(y,z),rn=Math.min(1,r/R);
  let ul=2*G.U*(1-rn*rn),ut=1.2245*G.U*Math.pow(Math.max(1-rn,0),1/7),u=ul+(ut-ul)*I;
  if(I>.001){let vy=0,vz=0;for(let m=0;m<4;m++){const q=d.ph[m],a=kk[m]*(x-cw*d.t)+q.p1+q.q*z/R+q.w*d.t*us/R*.35,b=kk[m]*(x-cw*d.t)+q.p2+q.q*y/R-q.w*d.t*us/R*.35;vy+=Math.sin(a);vz+=Math.cos(b)}
   const e=Math.sqrt(2*G.eps*I*dt);y+=I*am*vy*dt+e*gau(rng);z+=I*am*vz*dt+e*gau(rng);u+=I*.2*us*gau(rng);
   const r2=Math.hypot(y,z),lim=.96*R;if(r2>lim){const s=(lim-(r2-lim))/r2;const sc_=Math.max(s,0);y*=sc_;z*=sc_}}
  x+=Math.max(u,0)*dt;if(x>=L){d.live[i]=0;d.nLive--;continue}d.x[i]=x;d.y[i]=y;d.z[i]=z;d.I[i]=I;
  if(x>.8*L){sA+=y*y+z*z;nA++}}
 if(nA>20){const m=Math.sqrt(sA/nA)/R;d.mix=m;d.mixS=d.mixS?d.mixS+(m-d.mixS)*Math.min(1,dt*1.5):m}else if(!F.dyeOn)d.mixS=d.mixS}
const DYE_REF=4000;
function fillPos(d,F,arr){const G=dyeFlow(F),R=G.R,wv=waveAmp(G.Re)>0;for(let i=0;i<d.N;i++){const j=3*i;if(!d.live[i]){arr[j]=0;arr[j+1]=-50;arr[j+2]=0;continue}let y=d.y[i],z=d.z[i];if(wv){const w=waveOff(G,F,d.x[i],d.t),k=1-d.I[i];if(w){y+=w.y*k;z+=w.z*k}}
  const r=Math.hypot(y,z),lim=.94*R;if(r>lim){y*=lim/r;z*=lim/r}arr[j]=d.x[i];arr[j+1]=y;arr[j+2]=z}}
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,L:.7,needle:.0005,dye:1,nvx:3};
const NU_REP=1.002e-6;
/* original report data (never modified). V in m3, t in s, D in m, nu = 1.002e-6 m2/s reproduces the reported Re */
const ORIG=[[6.70e-5,6.70e-6,.0854,852.3,'Laminar',.1,true],[3.70e-4,3.70e-5,.471,4700.6,'Turbulent',null,false],[4.65e-4,4.65e-5,.592,5908.2,'Turbulent',null,false],[5.43e-4,5.43e-5,.692,6906.2,'Turbulent',null,false]].map(a=>({V:a[0],t:10,tp:a[6],D:.01,T:null,nu:NU_REP,Qr:a[1],vr:a[2],Rer:a[3],rem:a[4],Dh:a[5]}));
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the calculated columns are recomputed from the readings.',work:'Student experimental data: an editable copy of the report table. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: readings recorded from the simulated apparatus. The “reported” columns hold the values set on the bench (flow control, temperature), for comparison with the measured V / t.'};
let ds='orig',sel=0,S,tab=1,CH=null,DY=null,mixCurve=null;
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['L','Length of the test pipe','m','rep',.3,1,.01],['needle','Radius of the dye injection needle','m','asm',.0001,.002,.0001],['dye','Visual density of the dye (relative)','–','asm',.3,3,.1],['nvx','Radial drawing scale of the tube','–','asm',1,6,.5]];

/* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.02,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.12;ct.maxDistance=10;ct.maxPolarAngle=Math.PI/2.02;
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.95));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);Object.assign(dl.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sc.add(dl);
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.18,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.5,shininess:80,depthWrite:false});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),blue=mat(0x1f5fa8,.5,.3),green=mat(0x2e7d32,.5,.4);
const BT=.75,YT=1.12,TX=-.15,TNW=.3,TNH=.3,TND=.2,TBY=YT-.1;
box(12,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(12,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-6,2.2,-.5,wallM);box(.1,4.4,8,6,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Reynolds Experiment',50,120);x.font='34px sans-serif';x.fillText('Re = ρ v D / μ = v D / ν',50,205);x.fillText('Re < 2300  laminar',50,270);x.fillText('2300 – 4000  transitional   > 4000  turbulent',50,335);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.07),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.4,2.7,-3);sc.add(m)})();
/* hydraulic bench */
box(4.8,.06,1,.3,BT-.03,0,wood);[[-2,-.42],[2.6,-.42],[-2,.42],[2.6,.42]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(4.7,.03,.9,.3,.25,0,dark);
/* sump, pump and supply */
const SX=-1.35,SW=.6,SZ=.5,SHt=.4;
{const g=new THREE.Mesh(new THREE.BoxGeometry(SW,SHt,SZ),glassM());g.position.set(SX,BT+SHt/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const sumpW=ubox(waterM());sumpW.position.set(SX,BT+.01,0);sumpW.scale.set(SW-.02,.3,SZ-.02);sc.add(sumpW);box(SW+.04,.02,SZ+.04,SX,BT+.01,0,dark);
const pumpG=new THREE.Group();pumpG.position.set(-.85,BT+.12,.2);sc.add(pumpG);cyl(.07,.07,.12,0,0,0,blue,pumpG,0,Math.PI/2);cyl(.09,.09,.2,.17,0,0,green,pumpG,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(.29,0,0);pumpG.add(fan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.07,.012),steel);b.rotation.x=k*Math.PI/6;fan.add(b)}box(.34,.02,.14,.08,-.095,0,dark,pumpG);
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false}),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random()});return FLOWS[FLOWS.length-1]}
/* inlet pipe: pump to the base of the head tank */
pipe([[-.7,BT+.14,.2],[-.55,BT+.14,.2],[-.55,TBY-.0,.2],[TX-.05,TBY,.2],[TX-.05,TBY+.02,.1]],.014,()=>S&&S.pump,36);
/* overflow pipe from the tank to the sump */
pipe([[TX+TNW/2-.02,YT+.15,-.06],[TX+TNW/2+.07,YT+.15,-.06],[TX+TNW/2+.07,BT+.5,-.3],[SX+.2,BT+.5,-.3],[SX+.2,BT+.3,-.2]],.012,()=>S&&S.pump&&S.hT>=HT_-.002,36);
/* return channel (open trough) from the collection tank to the sump */
box(1.95,.012,.1,-.03,BT+.006,-.33,dark);box(1.95,.04,.008,-.03,BT+.026,-.38,steel);box(1.95,.04,.008,-.03,BT+.026,-.28,steel);
pipe([[.9,BT+.03,-.33],[-.2,BT+.03,-.33],[SX+.1,BT+.03,-.33],[SX+.1,BT+.25,-.25]],.01,()=>S&&(S.Qe>0||(S.pump&&S.hT>=HT_-.002)),30);
/* constant-head reservoir with marbles, weir and overflow */
{const g=new THREE.Mesh(new THREE.BoxGeometry(TNW,TNH,TND),glassM());g.position.set(TX,TBY+TNH/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const tankW=ubox(waterM());tankW.position.set(TX,TBY,0);tankW.scale.set(TNW-.01,TNH*.83,TND-.01);tankW.renderOrder=2;sc.add(tankW);
{const mm=new THREE.MeshPhongMaterial({color:0x5fb3a1,transparent:true,opacity:.75,shininess:90});for(let i=0;i<46;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.0105,10,8),mm);s.position.set(TX-TNW/2+.03+(i%9)*.0215,TBY+.012+Math.floor(i/9)*.019,-.07+((i*7)%5)*.035);sc.add(s)}}
box(.012,.12,TND,TX+TNW/2-.06,TBY+.18,0,steel);
/* support frame */
[[TX-TNW/2+.02,.1],[TX+TNW/2-.02,.1],[TX-TNW/2+.02,-.1],[TX+TNW/2-.02,-.1]].forEach(a=>box(.02,TBY-BT,.02,a[0],BT+(TBY-BT)/2,a[1],steel));box(TNW+.06,.012,TND+.06,TX,TBY-.006,0,dark);
[.18,.52].forEach(x=>{box(.02,YT-.04-BT,.02,x,BT+(YT-.04-BT)/2,0,steel);box(.06,.012,.06,x,YT-.045,0,dark)});
/* test tube group */
let tubeG=new THREE.Group();tubeG.position.set(0,YT,0);sc.add(tubeG);let tubeObjs=[],VX=3;
function glassTube(R,L){const m=new THREE.Mesh(new THREE.CylinderGeometry(R+.0012,R+.0012,L,32,1,true),glassM());m.rotation.z=Math.PI/2;m.position.set(L/2,0,0);m.renderOrder=4;return m}
const wTubeM=new THREE.MeshPhongMaterial({color:0x9fd0ff,transparent:true,opacity:.1,depthWrite:false});
function buildTube(){tubeObjs.forEach(o=>{tubeG.remove(o);if(o.geometry)o.geometry.dispose()});tubeObjs=[];const R=S.D/2,L=P.L;
 const gl=glassTube(R,L);tubeG.add(gl);tubeObjs.push(gl);
 const w=new THREE.Mesh(new THREE.CylinderGeometry(R,R,L,32),wTubeM);w.rotation.z=Math.PI/2;w.position.set(L/2,0,0);tubeG.add(w);tubeObjs.push(w);
 const bm=new THREE.Mesh(new THREE.CylinderGeometry(R,R*2.6,.03,32,1,true),glassM());bm.rotation.z=-Math.PI/2;bm.position.set(-.015,0,0);bm.renderOrder=4;tubeG.add(bm);tubeObjs.push(bm);
 [-.03,L+.005].forEach(x=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(R+.004,R+.004,.012,24),steel);f.rotation.z=Math.PI/2;f.position.set(x,0,0);tubeG.add(f);tubeObjs.push(f)});
  setVX()}
function setVX(){VX=$('chkVX')&&$('chkVX').checked?P.nvx:1;tubeG.scale.set(1,VX,VX)}
/* dye needle runs down from the dye bottle through the tank to the bell mouth */
const needleV=box(.004,TNH*.85,.004,TX-.06,TBY+TNH*.58,0,steel);
const needleH=box(-(TX-.06)-.004,.0035,.0035,(TX-.06)/2-.002,YT,0,steel);
/* dye bottle, control valve */
const bottle=new THREE.Group();bottle.position.set(TX-.06,TBY+TNH+.17,0);sc.add(bottle);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.18,24),glassM());g.renderOrder=3;bottle.add(g);const n=new THREE.Mesh(new THREE.CylinderGeometry(.008,.04,.04,24),glassM());n.position.y=-.11;bottle.add(n);}
const dyeL=ubox(new THREE.MeshPhongMaterial({color:0x4a2fd0,transparent:true,opacity:.82}));dyeL.scale.set(.074,.17,.074);dyeL.position.set(0,-.09,0);bottle.add(dyeL);
cyl(.004,.004,.03,TX-.06,TBY+TNH+.045,0,steel);
const dvalve=new THREE.Group();dvalve.position.set(TX-.06,TBY+TNH+.018,0);sc.add(dvalve);cyl(.012,.012,.03,0,0,0,red,dvalve);const dhd=box(.05,.008,.012,0,.02,0,dark,dvalve);
const dyeTubeM=new THREE.MeshPhongMaterial({color:0x4a2fd0,transparent:true,opacity:.8});box(.0025,TNH*.85,.0025,TX-.06,TBY+TNH*.58,0,dyeTubeM);
/* flow control valve on the outlet */
const OX=.88;
cyl(.011,.011,.2,.8,YT,0,steel,null,0,Math.PI/2);
const vG=new THREE.Group();vG.position.set(.8,YT,0);sc.add(vG);box(.07,.07,.07,0,0,0,mat(0x2c6e9e,.4,.6),vG);cyl(.006,.006,.08,0,.07,0,steel,vG);const wheel=new THREE.Group();wheel.position.set(0,.115,0);vG.add(wheel);{const tr=new THREE.Mesh(new THREE.TorusGeometry(.04,.006,8,24),red);tr.rotation.x=Math.PI/2;wheel.add(tr);for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.08,.004,.006),red);b.rotation.y=k*Math.PI/4;wheel.add(b)}}
pipe([[.7,YT,0],[OX,YT,0],[OX,BT+.52,0]],.011,()=>S&&S.Qe>0,30);
/* measuring cylinder, collection tank, stopwatch */
const CX=OX,CH_=.36;
box(.46,.03,.34,CX,BT+.015,0,dark);box(.46,.06,.012,CX,BT+.06,.17,steel);box(.46,.06,.012,CX,BT+.06,-.17,steel);box(.012,.06,.34,CX-.23,BT+.06,0,steel);box(.012,.06,.34,CX+.23,BT+.06,0,steel);
const trayW=ubox(waterM());trayW.position.set(CX,BT+.03,0);trayW.scale.set(.44,.004,.32);sc.add(trayW);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,CH_,32,1,true),glassM());g.position.set(CX,BT+.03+CH_/2,0);g.renderOrder=4;sc.add(g);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.012,24),dark);base.position.set(CX,BT+.036,0);sc.add(base)}
const cylW=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,1,32),waterM());cylW.position.set(CX,BT+.04,0);cylW.scale.set(1,.001,1);cylW.renderOrder=2;sc.add(cylW);
{const c=document.createElement('canvas');c.width=128;c.height=1024;const x=c.getContext('2d');x.fillStyle='rgba(255,255,255,.0)';x.fillRect(0,0,128,1024);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 for(let ml=0;ml<=1000;ml+=50){const y=1010-ml*1.0,mj=ml%100===0;x.lineWidth=mj?3:1.4;x.beginPath();x.moveTo(6,y);x.lineTo(mj?60:38,y);x.stroke();if(mj&&ml>0)x.fillText(ml,64,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.06,CH_*.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(CX,BT+.04+CH_*.49,.047);sc.add(m)}
const swC=document.createElement('canvas');swC.width=256;swC.height=128;const swT=new THREE.CanvasTexture(swC);
box(.2,.1,.1,CX+.38,BT+.05,.1,dark);const swM=new THREE.Mesh(new THREE.PlaneGeometry(.17,.07),new THREE.MeshBasicMaterial({map:swT}));swM.position.set(CX+.38,BT+.058,.1505);sc.add(swM);
let swLast='';function drawSw(t,on){const k=t.toFixed(2)+(on?'1':'0');if(k===swLast)return;swLast=k;const g=swC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=on?'#6dff9c':'#38d27a';g.font='bold 64px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toFixed(2)+' s',128,66);swT.needsUpdate=true}
/* graduated scale beside the test tube */
{const c=document.createElement('canvas');c.width=2048;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.94)';x.fillRect(0,0,2048,96);x.strokeStyle='#234';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textAlign='center';
 for(let mm=0;mm<=700;mm+=10){const px=mm/700*2040+4,mj=mm%100===0;x.lineWidth=mj?3:1.4;x.beginPath();x.moveTo(px,0);x.lineTo(px,mj?44:26);x.stroke();if(mj)x.fillText(mm,px,76)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.033),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(.35,YT-.06,.045);sc.add(m)}
/* flow direction arrows */
[[-.15,YT+.07],[.35,YT+.07],[.77,YT+.07]].forEach(a=>{const ar=new THREE.ArrowHelper(new V3(1,0,0),new V3(a[0]-.03,a[1],0),.06,0x1565c0,.02,.014);sc.add(ar)});
/* dye particles */
const DN=14000,dpos=new Float32Array(DN*3),dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));
const dmat=new THREE.PointsMaterial({color:0x3b1fd6,size:.0016,sizeAttenuation:true,transparent:true,opacity:.92,depthWrite:false});
const dpts=new THREE.Points(dgeo,dmat);dpts.frustumCulled=false;dpts.renderOrder=5;tubeG.add(dpts);
/* ---------- labels ---------- */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const on=$('chkLab')?$('chkLab').checked:true;
 lab('CONSTANT-HEAD WATER RESERVOIR',[TX,TBY+TNH,0],[TX-.2,YT+.52,.35],.78);lab('DYE RESERVOIR',[TX-.06,TBY+TNH+.2,0],[TX-.36,YT+.62,.1],.4);lab('DYE CONTROL VALVE',[TX-.06,TBY+TNH+.02,0],[TX-.4,YT+.42,.2],.5);lab('DYE INJECTION NEEDLE',[-.03,YT,0],[-.1,YT+.28,.28],.52);
 lab('GLASS TEST TUBE (D = 10 mm, L = 700 mm)',[.35,YT+.015,0],[.35,YT+.42,.3],.9);lab('GRADUATED SCALE (mm)',[.2,YT-.06,.045],[.15,YT-.28,.3],.58);lab('BELL-MOUTH ENTRY',[-.015,YT,0],[-.2,YT-.2,.3],.42);
 lab('INLET WATER PIPE',[-.55,BT+.5,.2],[-.45,BT+.75,.45],.4);lab('OVERFLOW PIPE',[TX+TNW/2+.07,BT+.7,-.12],[.05,YT+.3,-.3],.38);
 lab('OUTLET WATER PIPE',[OX,YT-.2,0],[OX+.3,YT-.05,.2],.46);lab('FLOW CONTROL VALVE',[.8,YT+.1,0],[.72,YT+.33,.3],.54);
 lab('MEASURING CYLINDER',[CX,BT+.34,.04],[CX+.28,BT+.62,.3],.5);lab('COLLECTION TANK',[CX+.2,BT+.05,.15],[CX+.4,BT+.3,.4],.44);lab('STOPWATCH',[CX+.38,BT+.1,.1],[CX+.62,BT+.35,.3],.3);
 lab('SUPPORT FRAME',[TX+TNW/2-.02,BT+.15,.1],[TX+.35,BT+.3,.4],.4);lab('HYDRAULIC BENCH',[.2,BT,.5],[.1,BT-.2,.7],.4);lab('PUMP',[-.85,BT+.16,.2],[-.95,BT+.45,.45],.2);lab('SUMP TANK',[SX,BT+.4,.25],[SX-.15,BT+.7,.4],.3);lab('RETURN CHANNEL',[-.3,BT+.02,-.33],[-.4,BT+.3,-.5],.46);
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- camera ---------- */
const VIEWS={ov:[[.35,1.75,2.6],[.2,1.0,0]],tube:[[.35,1.28,.62],[.35,1.1,0]],inlet:[[-.22,1.28,.42],[-.15,1.16,0]],outlet:[[.95,1.25,.5],[.82,1.05,0]],coll:[[1.15,1.15,.9],[.95,.95,0]],bench:[[-.7,1.4,1.9],[-.7,.95,0]],top:[[.15,3.4,.4],[.15,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,mm='',mt=0;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ---------- derived state ---------- */
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const water=()=>props(S.T);
function flowNow(){const w=water(),A=areaOf(S.D),Q=S.Qe,U=Q/A,Re=reOf(Q,S.D,w.nu);return{w,A,Q,U,Re,reg:classify(Re)}}
function Fdye(){const f=flowNow();return{U:f.U,Re:f.Re,D:S.D,L:P.L,dyeOn:S.dyeOn&&S.dyeVol>0,dens:DYE_REF*P.dye*Math.sqrt(S.dyeRate/10),a0:P.needle*.5*Math.pow(S.dyeRate/10,.25)}}
const dspd=()=>+$('dspd').value;
function resetDye(){DY=mkDye(DN,11)}
function setMsg(t){S.msg=t}

/* ---------- 3D update ---------- */
function update3D(dt){const f=flowNow(),s=S;
 tankW.scale.y=Math.max(.001,TNH*.83*s.hT/HT_);dyeL.scale.y=Math.max(.001,.17*s.dyeVol/450);
 cylW.scale.y=Math.max(.001,CH_*.96*s.cyl/CYLMAX);
 wheel.rotation.y=-(s.Q/1e-4)*7;dhd.rotation.y=s.dyeOn?0:Math.PI/2;
 drawSw(s.col.t,s.col.on);
 pw+=((s.pump?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;sumpW.scale.y=.3;
 const fl=$('chkFl').checked;
 FLOWS.forEach(q=>{const on=!!q.on()&&fl;q.o.visible=on;if(!on)return;q.ph=(q.ph+dt*.4)%1;const a=q.o.geometry.attributes.position;for(let k=0;k<q.N;k++){const p=q.path.getPoint((q.ph+k/q.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true});
 fillPos(DY,Fdye(),dpos);dgeo.attributes.position.needsUpdate=true;
 const dist=cam.position.distanceTo(new V3(.35,YT,0));dmat.size=Math.max(.0011,dist*.0030)}

/* ---------- tables ---------- */
const SCL={V:1e-6,D:1e-3};const DSP={V:1e6,D:1e3};
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,t,i,f,v){const dv=v==null?null:(DSP[f]?+(v*DSP[f]).toPrecision(6):v);if(!ed)return'<td>'+(dv==null?'—':dv)+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-t="'+t+'" data-i="'+i+'" data-f="'+f+'" value="'+(dv==null?'':dv)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function dataNotes(){const rc=ORIG.map(rowCalc),n=[],Dr=ORIG[0].Dh,vr=ORIG[0].vr;
 n.push('<b>Pipe diameter.</b> The first row of the report lists a hydraulic diameter of '+Dr+' m, while the technical data give the test pipe diameter as 0.01 m and the area as 7.854×10⁻⁵ m², which belongs to D = 0.01 m. The reported velocities and Re values are consistent with D = 0.01 m only (with D = 0.1 m the first reading would give Re = '+(vr*Dr/NU_REP).toFixed(0)+', a turbulent flow, against the remark “laminar”). The value of 0.1 m is kept in the table as reported and all calculations use D = 0.01 m.');
 n.push('<b>Collection time.</b> The time of 10 s is printed once, in the first row. Q = V / t of every row of the report corresponds to t = 10 s, so that time is used for all four rows (marked † in the table).');
 n.push('<b>Water properties.</b> The temperature of the water is not recorded. The reported Re values are reproduced exactly from the reported velocities with ν = 1.002×10⁻⁶ m²/s (ρ = 1000 kg/m³, μ = 1.002×10⁻³ Pa·s, about 20 °C); this value is used for the report rows. Tabulated water at 20 °C has ν = '+sci(props(20).nu,4)+' m²/s, which is 0.14 % higher.');
 n.push('<b>Rounding.</b> The reported velocities are rounded (0.0854 against V / t / A = '+rc[0].v.toFixed(4)+' m/s in row 1 and 0.692 against '+rc[3].v.toFixed(4)+' m/s in row 4). The calculated Re therefore differs from the reported one by at most '+Math.max(...rc.map((c,i)=>Math.abs(c.Re-ORIG[i].Rer)/ORIG[i].Rer*100)).toFixed(2)+' %; the reported values are not changed.');
 n.push('<b>Range of the readings.</b> The report has one laminar reading (Re ≈ 850) and three turbulent readings (Re ≈ 4700 to 6900); none lies in the transitional range 2300 to 4000. The virtual bench can be set to that range for observation.');
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',rc=D.map(rowCalc);$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>#</th><th>Volume V (mL)</th><th>Time t (s)</th><th>Pipe diameter D (mm)</th><th>Water temperature (°C)</th><th>Area A (m²)</th><th>Q = V / t (m³/s)</th><th>Q reported (m³/s)</th><th>v = Q / A (m/s)</th><th>v reported (m/s)</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>#</th><th>ρ (kg/m³)</th><th>μ (Pa·s)</th><th>ν (m²/s)</th><th>Re calculated</th><th>Re reported</th><th>Difference</th><th>Regime (guideline)</th><th>Remark reported</th><th>Hydraulic diameter reported (m)</th></tr>';
 $('tbA').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+inCell(ed,'A',i,'V',r.V)+(ed||ds==='sess'&&false?inCell(ed,'A',i,'t',r.t):'<td>'+(r.t==null?'—':r.t+(r.tp===false?' †':''))+'</td>')+inCell(ed,'A',i,'D',r.D)+(ed?inCell(ed,'A',i,'T',r.T):'<td>'+(r.T==null?'not recorded':r.T)+'</td>')+'<td>'+sci(c.A,4)+'</td><td>'+sci(c.Q,3)+'</td><td>'+sci(r.Qr,3)+'</td><td>'+fx(c.v,4)+'</td><td>'+fx(r.vr,4)+'</td>'+(del?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="11" style="text-align:left;color:var(--mu)">No readings yet. Start a collection, then press Record reading.</td></tr>';
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=rc[i],dv=(r.Rer!=null&&c.Re!=null)?(c.Re-r.Rer)/r.Rer*100:null;return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td><td>'+fx(c.rho,2)+'</td><td>'+sci(c.mu,4)+'</td><td>'+sci(c.nu,4)+'</td><td><b>'+fx(c.Re,1)+'</b></td><td>'+fx(r.Rer,1)+'</td><td>'+(dv!=null?(dv>0?'+':'')+dv.toFixed(2)+' %':'—')+'</td><td>'+(c.reg?cap(c.reg):'—')+'</td><td>'+(r.rem||'—')+'</td><td>'+(r.Dh!=null?r.Dh:'—')+'</td></tr>'}).join(''):'<tr><td colspan="10" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbA input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,r=D[+inp.dataset.i],ok=isFinite(v)&&v>0&&(f!=='T'||(v>=0&&v<=60))&&(f!=='D'||(v>=2&&v<=60));
  if(!ok&&!(f==='T'&&inp.value==='')){renderAll();return}
  if(f==='T'){r.T=inp.value===''?null:v;r.nu=r.T==null?NU_REP:null}else r[f]=ok?v*(SCL[f]||1):null;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);if(sel>=D.length)sel=Math.max(0,D.length-1);renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add row</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{D.push({V:null,t:10,tp:true,D:.01,T:20,nu:null,Qr:null,vr:null,Rer:null,rem:null,Dh:null});sel=D.length-1;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 const re=rc.map(c=>c.Re).filter(x=>x!=null),cnt=k=>rc.filter(c=>c.reg===k).length,kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 const dr=D.map((r,i)=>(r.Rer!=null&&rc[i].Re!=null)?Math.abs(rc[i].Re-r.Rer)/r.Rer*100:null).filter(x=>x!=null);
 $('stats').innerHTML=(re.length?kv('Readings',re.length)+kv('Smallest and largest Re',Math.min(...re).toFixed(0)+' and '+Math.max(...re).toFixed(0))+kv('Laminar / transitional / turbulent',cnt('laminar')+' / '+cnt('transitional')+' / '+cnt('turbulent')):'')+(dr.length?kv('Mean |Re calculated − Re reported|',mean(dr).toFixed(2)+' %')+kv('Largest difference',Math.max(...dr).toFixed(2)+' %'):'');
 $('valid').innerHTML=ds!=='sess'?'<h3>Data notes</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
function renderAll(){renderTable();renderChart();dash();syncUI();renderSamp();renderDisc();renderWP()}
function renderWP(){const T=[0,10,20,30,40,50,60],cur=S?S.T:20,w=water?(S?props(S.T):props(20)):props(20);
 $('wth').innerHTML='<tr><th>T (°C)</th><th>ρ (kg/m³)</th><th>μ (Pa·s)</th><th>ν (m²/s)</th></tr>';
 $('wtb').innerHTML=T.map(t=>{const p=props(t);return'<tr><td>'+t+'</td><td>'+p.rho.toFixed(2)+'</td><td>'+sci(p.mu,4)+'</td><td>'+sci(p.nu,4)+'</td></tr>'}).join('')+'<tr class="sel"><td>'+cur.toFixed(1)+' (bench)</td><td>'+w.rho.toFixed(2)+'</td><td>'+sci(w.mu,4)+'</td><td>'+sci(w.nu,4)+'</td></tr>'}
function renderSamp(){const blk=(r,k)=>{const c=rowCalc(r);return'<p><b>Reading '+k+' (V = '+sci(r.V,2)+' m³, t = '+r.t+' s, D = '+r.D+' m)</b></p><span class="eq">Q = V / t = '+sci(r.V,2)+' / '+r.t+' = '+sci(c.Q,3)+' m³/s    (reported '+sci(r.Qr,2)+')</span><span class="eq">v = Q / A = '+sci(c.Q,3)+' / '+sci(c.A,4)+' = '+c.v.toFixed(4)+' m/s    (reported '+r.vr+')</span><span class="eq">Re = v D / ν = '+c.v.toFixed(4)+' × '+r.D+' / '+sci(r.nu,3)+' = '+c.Re.toFixed(1)+'    (reported '+r.Rer+')  →  '+c.reg+'</span>'};
 const w=props(20);$('samp').innerHTML='<p><b>Pipe area</b></p><span class="eq">A = π D² / 4 = π × 0.01² / 4 = '+sci(areaOf(.01),4)+' m²    (reported 7.854×10⁻⁵)</span>'+blk(ORIG[0],1)+blk(ORIG[3],4)+'<p><b>Water properties at 20 °C (tables)</b></p><span class="eq">ρ = '+w.rho.toFixed(2)+' kg/m³    μ = '+sci(w.mu,4)+' Pa·s    ν = μ / ρ = '+sci(w.nu,4)+' m²/s</span><p><b>Flow rate for a chosen Reynolds number</b></p><span class="eq">Q = Re π D ν / 4 : Re = 3150, D = 0.01 m, 20 °C  →  Q = '+sci(qOfRe(3150,.01,w.nu),3)+' m³/s = '+(qOfRe(3150,.01,w.nu)*1e6).toFixed(1)+' mL/s</span>'}
function renderDisc(){const rc=ORIG.map(rowCalc);$('disc').innerHTML='<p>Original readings — the four Reynolds numbers of the report are reproduced by Q = V / t, v = Q / A and Re = v D / ν to within '+Math.max(...rc.map((c,i)=>Math.abs(c.Re-ORIG[i].Rer)/ORIG[i].Rer*100)).toFixed(2)+' % (rounding of the reported velocities). The flow rates are 6.7, 37.0, 46.5 and 54.3 mL/s; the corresponding velocities are 0.085, 0.471, 0.592 and 0.691 m/s.</p><p>The first reading, Re = '+rc[0].Re.toFixed(0)+', is well below 2300 and is laminar: the dye runs as a thin straight line. The other three readings, Re = '+rc.slice(1).map(c=>c.Re.toFixed(0)).join(', ')+', are above 4000 and are turbulent, in agreement with the remarks of the report. The lowest turbulent value is only about 18 % above the upper guideline limit, so it is a reading where the flow is likely to have been close to the end of the transitional range.</p><p>Hydraulic diameter: the report gives 0.1 m in the first row while the pipe diameter is 0.01 m. The results of the report are consistent with 0.01 m, which is used for all calculations.</p><p>The virtual bench shows how the dye responds across the whole range. The dispersion graph gives the trend: it stays at the filament width until Re ≈ 2300, rises through the transitional range and reaches a high, steady level above 4000. The limits are guidelines, not sharp boundaries.</p>'}

/* ---------- dashboard ---------- */
function dash(){const f=flowNow(),s=S,w=f.w,c=s.col,Qc=c.t>0?c.V/c.t:null,Rc=Qc!=null?reOf(Qc,s.D,w.nu):null,reg=f.reg,vc=reg==='laminar'?2*f.U:reg==='turbulent'?1.2245*f.U:null;
 const le=reg==='laminar'?lamEntry(f.Re,s.D):reg==='turbulent'?turbEntry(f.Re,s.D):null;
 const dsc=reg==='laminar'?'Thin straight filament, no mixing':reg==='transitional'?'Oscillating filament with intermittent bursts of turbulence':'Dye mixed across the section by eddies';
 const rows=[['Flow rate Q',sci(f.Q,3)+' m³/s = '+(f.Q*1e3).toFixed(4)+' L/s = '+(f.Q*6e4).toFixed(3)+' L/min'],['Pipe diameter D / length L',(s.D*1000).toFixed(1)+' mm / '+(P.L*1000).toFixed(0)+' mm'],['Pipe area A = π D² / 4',sci(f.A,4)+' m²'],['Mean velocity v = Q / A',f.U.toFixed(4)+' m/s'],['Velocity on the axis',vc!=null?vc.toFixed(3)+' m/s':'—  (profile not fully developed)'],
 ['Water temperature',s.T.toFixed(1)+' °C'],['Density ρ',w.rho.toFixed(2)+' kg/m³'],['Dynamic viscosity μ',sci(w.mu,4)+' Pa·s'],['Kinematic viscosity ν = μ / ρ',sci(w.nu,4)+' m²/s'],['Reynolds number Re = v D / ν',f.Re.toFixed(1)],['Flow classification (guideline)',cap(reg)+' — '+dsc],['Entrance length (fully developed flow)',le!=null?(le*1000).toFixed(0)+' mm'+(le>P.L?' (longer than the tube)':''):'—'],
 ['Dye injection rate',s.dyeOn?s.dyeRate.toFixed(1)+' mL/min':'valve closed'],['Dye left in the reservoir',s.dyeVol.toFixed(0)+' of 450 mL'],['Dye dispersion at the outlet (model)',DY.mixS?DY.mixS.toFixed(2)+' of the pipe radius (rms)':'—'],
 ['Collected volume V',(c.V*1e6).toFixed(1)+' mL = '+sci(c.V,3)+' m³'],['Collection time t',c.t.toFixed(2)+' s'+(c.on?'  (running)':'')],['Q from the collection V / t',Qc!=null?sci(Qc,3)+' m³/s':'—'],['Re from the collection',Rc!=null?Rc.toFixed(1):'—'],['Head tank level',(s.hT/HT_*100).toFixed(0)+' % of the overflow level'+(s.pump?' (constant head)':'')]];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hQ').textContent=(f.Q*1e6).toFixed(1)+' mL/s';$('hV').textContent=f.U.toFixed(3)+' m/s';$('hRe').textContent=f.Re.toFixed(0);$('hS').textContent=f.Q>0?cap(reg):'No flow';$('hM').textContent=DY.mixS?DY.mixS.toFixed(2)+' R':'—';$('runtag').textContent='Run time '+s.run.toFixed(2)+' s';
 let m=s.msg;if(!m){if(!s.pump&&s.hT<.003)m='The head tank is empty: there is no flow. Start the pump to fill it.';else if(!s.pump)m='The pump is stopped: the head falls as the tank empties and the flow decreases.';else if(s.dyeOn&&s.dyeVol<=0)m='The dye reservoir is empty. Refill it to continue the injection.';else if(f.Q>0&&reg==='transitional')m='Transitional range: the dye alternates between a wavy filament and bursts of mixing. The limits 2300 and 4000 are guidelines.'}
 $('msg').textContent=m;
 $('last').innerHTML=f.Q>0?'<b>'+cap(reg)+'</b>: Re = '+f.Re.toFixed(0)+' ('+(reg==='laminar'?'below 2300':reg==='transitional'?'between 2300 and 4000':'above 4000')+'). '+dsc+'.':'No flow: the flow control valve is closed or the head tank is empty.';
 $('swk').innerHTML='<div><span>Stopwatch</span><b>'+c.t.toFixed(2)+' s'+(c.on?' ▶':'')+'</b></div><div><span>Volume in the cylinder</span><b>'+(s.cyl*1e6).toFixed(0)+' mL</b></div><div><span>V / t</span><b>'+(Qc!=null?(Qc*1e6).toFixed(2)+' mL/s':'—')+'</b></div><div><span>Re from V / t</span><b>'+(Rc!=null?Rc.toFixed(0):'—')+'</b></div>'}

/* ---------- graphs ---------- */
const TABS=['Reynolds number vs velocity','Reynolds number vs flow rate','Velocity vs flow rate','Dye-flow regime comparison','Experimental vs calculated Re'];
const REGC={laminar:PAL[0],transitional:PAL[2],turbulent:PAL[1]};
function computeMix(){if(mixCurve)return mixCurve;const out=[],w=props(20),D=.01;for(const Re of [2000,2300,2500,2800,3150,3500,3800,4000,4300,5000,6000,8000,10000]){const Q=qOfRe(Re,D,w.nu),U=Q/areaOf(D),d=mkDye(5000,5),F={U,Re,D,L:.7,dyeOn:true,dens:DYE_REF,a0:.00025};let s=0,n=0;const secs=7,st=.03;for(let t=0;t<secs;t+=st){stepDye(d,st,F);if(t>secs*.6){s+=d.mix;n++}}out.push({x:Re,y:s/n})}
 out.unshift({x:0,y:out[0].y});mixCurve=out;return out}
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],rc=D.map(rowCalc),f=flowNow(),w=f.w;
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,wd)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:wd||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,pointStyle:st||'circle'});
 const rows=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.Re!=null);const dn=ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings';
 let cfg,nt='';
 const thr=(x0,x1,vx)=>[line('Re = 2300',[{x:vx?0:x0,y:vx?0:2300},{x:x1,y:2300}],'#8a97a5',[6,4],1.2),line('Re = 4000',[{x:vx?0:x0,y:4000},{x:x1,y:4000}],'#8a97a5',[2,3],1.2)];
 if(tab===1||tab===2||tab===3){
  const Dm=S.D,pl=[[Dm,PAL[0],[],'D = '+(Dm*1000).toFixed(1)+' mm'],[Dm*.8,PAL[2],[6,4],'D = '+(Dm*800).toFixed(1)+' mm'],[Dm*1.25,PAL[3],[2,3],'D = '+(Dm*1250).toFixed(1)+' mm']];
  if(tab===1){const vm=Math.max(1.6,...rows.map(o=>o.c.v||0),f.U*1.1),ds_=[];
   [[S.T,PAL[0],[]],[Math.max(0,S.T-20),PAL[2],[6,4]],[Math.min(60,S.T+20),PAL[3],[2,3]]].filter((a,i,arr)=>i===0||a[0]!==S.T).forEach(a=>{const p=props(a[0]);ds_.push(line('Re = v D / ν, D = '+(Dm*1000).toFixed(1)+' mm, '+a[0].toFixed(0)+' °C',[{x:0,y:0},{x:vm,y:vm*Dm/p.nu}],a[1],a[2],2))});
   ds_.push(...thr(0,vm,1));if(rows.length)ds_.push(dots(dn,rows.map(o=>({x:o.c.v,y:o.c.Re})),PAL[4],6));ds_.push(dots('Bench now',[{x:f.U,y:f.Re}],'#111',7,'star'));
   const o=base('Mean velocity v (m/s)','Reynolds number Re');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Re rises in proportion to v D; warmer water (smaller ν) gives a larger Re for the same velocity. The dashed lines are the guideline limits 2300 and 4000.'}
  else if(tab===2){const qm=Math.max(80,...rows.map(o=>o.c.Q*1e6||0),f.Q*1.1e6),ds_=pl.map(a=>line('Re = 4 Q / ( π D ν ), '+a[3]+', '+S.T.toFixed(0)+' °C',[{x:0,y:0},{x:qm,y:reOf(qm*1e-6,a[0],w.nu)}],a[1],a[2],2));
   ds_.push(...thr(0,qm,1));if(rows.length)ds_.push(dots(dn,rows.map(o=>({x:o.c.Q*1e6,y:o.c.Re})),PAL[4],6));ds_.push(dots('Bench now',[{x:f.Q*1e6,y:f.Re}],'#111',7,'star'));
   const o=base('Flow rate Q (mL/s)','Reynolds number Re');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='For a given flow rate a narrower pipe gives a larger velocity and (for Re = 4Q / πDν) a larger Reynolds number.'}
  else{const qm=Math.max(80,...rows.map(o=>o.c.Q*1e6||0),f.Q*1.1e6),ds_=pl.map(a=>line('v = Q / A, '+a[3],[{x:0,y:0},{x:qm,y:qm*1e-6/areaOf(a[0])}],a[1],a[2],2));
   if(rows.length)ds_.push(dots(dn,rows.map(o=>({x:o.c.Q*1e6,y:o.c.v})),PAL[4],6));ds_.push(dots('Bench now',[{x:f.Q*1e6,y:f.U}],'#111',7,'star'));
   const o=base('Flow rate Q (mL/s)','Mean velocity v (m/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The velocity is proportional to the flow rate; its slope is 1 / A, which depends only on the pipe diameter.'}}
 else if(tab===4){const mc=computeMix(),ds_=[line('Dye dispersion at the outlet from the model (rms radius ÷ pipe radius)',mc,PAL[0],[],2.4),line('Re = 2300',[{x:2300,y:-.05},{x:2300,y:.8}],'#8a97a5',[6,4],1.2),line('Re = 4000',[{x:4000,y:-.05},{x:4000,y:.8}],'#8a97a5',[2,3],1.2)];
  const mism=[];rows.forEach(o=>{const rem=o.r.rem&&o.r.rem.toLowerCase();if(rem&&rem!==o.c.reg)mism.push(o)});
  ['laminar','transitional','turbulent'].forEach(k=>{const pr=rows.filter(o=>(o.r.rem?o.r.rem.toLowerCase():o.c.reg)===k);if(pr.length)ds_.push(dots(dn+': remark '+k,pr.map(o=>({x:o.c.Re,y:-.03})),REGC[k],7,'triangle'))});
  ds_.push(dots('Bench now: dispersion measured on the particles',[{x:f.Re,y:DY.mixS||0}],'#111',8,'star'));
  const o=base('Reynolds number Re','Dye dispersion (rms radius ÷ pipe radius)');o.scales.x.min=0;o.scales.y.min=-.06;o.scales.y.max=.8;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The curve is produced by the particle model of the dye (illustrative, not CFD): the filament stays thin below Re ≈ 2300, spreads through the transitional range and is mixed across the section above 4000. The triangles mark the readings of the data set at the foot of the graph, coloured by the remark of the report'+(mism.length?'; '+mism.length+' reading(s) have a remark different from the guideline classification of the calculated Re':'; the remarks agree with the guideline classification of the calculated Re')+'.'}
 else{const pr=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.r.Rer!=null&&o.c.Re!=null),mx=Math.max(7500,...pr.map(o=>o.r.Rer*1.05),...pr.map(o=>o.c.Re*1.05)),ds_=[line('Re calculated = Re reported',[{x:0,y:0},{x:mx,y:mx}],'#8a97a5',[6,4],1.4),line('± 1 %',[{x:0,y:0},{x:mx,y:mx*1.01}],'#b8c2cc',[2,3],1),line('− 1 %',[{x:0,y:0},{x:mx,y:mx*.99}],'#b8c2cc',[2,3],1)];
  if(pr.length)ds_.push(dots(dn+(ds==='sess'?' (reported = value set on the bench)':''),pr.map(o=>({x:o.r.Rer,y:o.c.Re})),PAL[4],7));
  const o=base('Reynolds number, reported','Reynolds number, calculated from V, t, D and ν');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt=pr.length?'Largest difference between the calculated and the reported Re: '+Math.max(...pr.map(o=>Math.abs(o.c.Re-o.r.Rer)/o.r.Rer*100)).toFixed(2)+' %. The differences come from the rounding of the reported velocities.':'This data set has no reported Re to compare with.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 '<tr><td>Test pipe diameter D (m)</td><td>0.01</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Hydraulic diameter, first row of the report (m)</td><td>0.1</td><td><span class="chip bad">Conflicts with D</span></td></tr><tr><td>Pipe area A (m²)</td><td>7.854×10⁻⁵</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Dye reservoir capacity (L)</td><td>0.45</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Collection time (s)</td><td>10</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Kinematic viscosity of the report ν (m²/s)</td><td>1.002×10⁻⁶</td><td><span class="chip asm">Implied by the report</span></td></tr><tr><td>Water temperature of the report</td><td>not recorded</td><td><span class="chip asm">Not given</span></td></tr><tr><td>Laminar / turbulent limits of Re</td><td>2300 / 4000</td><td><span class="chip asm">Guideline</span></td></tr><tr><td>Pump delivery (mL/s)</td><td>350</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Plan area of the head tank (cm²)</td><td>450</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Capacity of the measuring cylinder (mL)</td><td>1000</td><td><span class="chip asm">Assumed</span></td></tr>';
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';buildTube();resetDye();renderAll()}

/* ---------- actions ---------- */
const QMAX=1e-4;
function setQ(q,note){S.Q=clampN(q,0,QMAX);if(note&&q>QMAX+1e-12)setMsg('The flow control valve cannot pass this flow in the pipe: set to its maximum, '+(QMAX*1e6).toFixed(0)+' mL/s.');syncUI()}
function setRe(Re){setQ(qOfRe(Re,S.D,water().nu),true)}
function setDiam(mmv){S.D=clampN(mmv/1000,.006,.02);buildTube();resetDye();setQ(S.Q);renderAll()}
$('qsl').oninput=e=>setQ(+e.target.value*1e-6);$('iQ').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setQ(v*1e-6,true);syncUI()};
$('iRe').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>=0)setRe(v);syncUI()};
$('bLam').onclick=()=>setRe(1000);$('bTra').onclick=()=>setRe(3150);$('bTur').onclick=()=>setRe(6000);
$('iD').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setDiam(v);else syncUI()};
$('tsl').oninput=e=>{S.T=+e.target.value;renderWP();syncUI()};
$('bpump').onclick=()=>{S.pump=!S.pump;syncUI()};
$('bdye').onclick=()=>{S.dyeOn=!S.dyeOn;syncUI()};$('bfill').onclick=()=>{S.dyeVol=450;setMsg('The dye reservoir is refilled to 0.45 L.')};
$('dsl').oninput=e=>{S.dyeRate=+e.target.value;syncUI()};
$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('chkVX').onchange=()=>setVX();
$('bcol').onclick=()=>{const c=S.col;if(c.on){c.on=false;setMsg('Collection stopped at '+c.t.toFixed(2)+' s with '+(c.V*1e6).toFixed(1)+' mL.');return}
 c.mode=$('cmode').value;c.target=clampN(parseFloat($('ctime').value)||10,1,120);c.tv=clampN((parseFloat($('cvol').value)||500)*1e-6,1e-5,CYLMAX);S.cyl=0;c.t=0;c.V=0;c.on=true;if(S.Qe<=0)setMsg('There is no flow to collect.')};
$('bcemp').onclick=()=>{S.col.on=false;S.col.t=0;S.col.V=0;S.cyl=0;setMsg('The measuring cylinder is emptied and the stopwatch is reset.')};
$('bcrec').onclick=()=>{const c=S.col;if(c.on){setMsg('Stop the collection (or wait for it to end) before recording.');return}if(!(c.V>0&&c.t>0)){setMsg('Make a collection first: start it, wait for the stopwatch to stop and then record.');return}
 const w=water(),A=areaOf(S.D),Rec=reOf(c.V/c.t,S.D,w.nu),Rs=reOf(S.Q,S.D,w.nu);DS.sess.push({V:c.V,t:+c.t.toFixed(2),tp:true,D:S.D,T:S.T,nu:null,Qr:S.Q,vr:S.Q/A,Rer:Rs,rem:cap(classify(Rec)),Dh:null});ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1;renderAll()};
$('breset').onclick=()=>{S=mkRig();S.paused=false;S.Q=1e-5;S.D=.01;S.T=20;setDefaults();buildTube();resetDye();swLast='';syncUI();renderAll();setMsg('The experiment is reset.')};
function setDefaults(){$('ctime').value=10;$('cvol').value=500;$('cmode').value='time';$('dspd').value='1'}
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r)return;if(r.D>0)S.D=clampN(r.D,.006,.02);S.T=r.T!=null?clampN(r.T,0,60):20;if(r.V>0&&r.t>0)S.Q=clampN(r.V/r.t,0,QMAX);buildTube();resetDye();setMsg('Bench set to row '+(sel+1)+': D = '+(S.D*1000).toFixed(1)+' mm, Q = V / t'+(r.T==null?', water at 20 °C (the report does not give the temperature).':'.'));renderAll()};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v};
 $('bpump').textContent=s.pump?'Pump: running':'Pump: stopped';$('bpump').classList.toggle('on',s.pump);$('bpause').textContent=s.paused?'Resume':'Pause';$('bpause').classList.toggle('on',!!s.paused);
 $('bdye').textContent=s.dyeOn?'Dye valve: open':'Dye valve: closed';$('bdye').classList.toggle('on',s.dyeOn);$('bcol').textContent=s.col.on?'Stop collection':'Start collection';$('bcol').classList.toggle('on',s.col.on);
 $('qv').textContent=(s.Q*1e6).toFixed(1)+' mL/s';$('qsl').value=s.Q*1e6;set('iQ',+(s.Q*1e6).toFixed(2));set('iRe',+reOf(s.Q,s.D,water().nu).toFixed(0));set('iD',+(s.D*1000).toFixed(1));
 $('tv').textContent=s.T.toFixed(1)+' °C';$('tsl').value=s.T;$('dv').textContent=s.dyeRate.toFixed(1)+' mL/min';$('dsl').value=s.dyeRate;
 const w=water();$('wnote').textContent='ρ = '+w.rho.toFixed(1)+' kg/m³, μ = '+sci(w.mu,3)+' Pa·s, ν = '+sci(w.nu,3)+' m²/s at '+s.T.toFixed(1)+' °C. Q for Re = 2300: '+(qOfRe(2300,s.D,w.nu)*1e6).toFixed(1)+' mL/s; for Re = 4000: '+(qOfRe(4000,s.D,w.nu)*1e6).toFixed(1)+' mL/s.';
 document.querySelectorAll('#trb button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.q-s.Q)<1e-12&&Math.abs(s.D-.01)<1e-9))}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;
 if(sd>0){stepRig(S,sd,P);const dd=sd*dspd(),n=Math.max(1,Math.ceil(dd/.02));for(let i=0;i<n;i++)stepDye(DY,dd/n,Fdye())}
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const f=flowNow(),k=[Math.round(f.Re/20),S.D,S.T,ds].join('|');if(k!==loop.k){loop.k=k;if(tab!==4)renderChart();else if(Math.abs(f.Re-(loop.re||0))>150){loop.re=f.Re;renderChart()}}}
 rd.render(sc,cam)}
function init(){S=mkRig();S.paused=false;S.Q=1e-5;buildTube();resetDye();buildPars();buildLabels();
 $('trb').innerHTML=ORIG.map((r,i)=>'<button data-q="'+(r.V/r.t)+'">Run '+(i+1)+' · '+(r.V*1e6).toFixed(0)+' mL</button>').join('');
 document.querySelectorAll('#trb button').forEach(b=>b.onclick=()=>{S.D=.01;S.T=20;buildTube();resetDye();setQ(+b.dataset.q);setMsg('Bench set to the report run: Q = V / 10 s, D = 10 mm, water at 20 °C.');renderAll()});
 syncUI();renderAll();go('tube');tw.t=1;loop()}
init();
