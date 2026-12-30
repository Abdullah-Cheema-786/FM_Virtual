/*PHYS-START*/
const PH={qmax:.5,park:1.05,vmax:1.5,cylCap:1000,Cv:.97,drop:.31,spill:.0};
function areaOf(dmm){return Math.PI*dmm*dmm/4e6}
function landX(H,Cv,drop){return Cv*Math.sqrt(4*Math.max(H,0)*drop)}
/* Cd of the simulated orifice: 3 mm (constant or varying head) and 6 mm, each taken from the report graphs */
function cdModel(P,mode,d){return d<4.5?(mode==='V'?P.cd3v:P.cd3):P.cd6}
/* dH/dt = -k sqrt(H) with k = Cd Ao sqrt(2g) / At */
function kOf(P,cd,dmm){return cd*areaOf(dmm)*Math.sqrt(2*P.g)/P.At}
function headAt(h1,k,t){const s=Math.sqrt(h1)-k*t/2;return s>0?s*s:0}
function drainTime(h1,h2,k){return 2*(Math.sqrt(h1)-Math.sqrt(h2))/k}
/* varying head: Cd = 2 At (sqrt h1 - sqrt h2) / (t Ao sqrt(2g)); needs h1, h2 and t */
function cdVary(r,P){if(!(r.d>0&&r.h1>0&&r.h2!=null&&r.h2>=0&&r.h1>r.h2&&r.t>0))return null;return 2*P.At*(Math.sqrt(r.h1)-Math.sqrt(r.h2))/(r.t*areaOf(r.d)*Math.sqrt(2*P.g))}
/* constant head: Cd = (V/t) / (A sqrt(2 g h)) */
function cdConst(r,g){if(!(r.d>0&&r.V>0&&r.h>0&&r.t>0))return null;const A=areaOf(r.d),Qa=r.V/r.t,Qt=A*Math.sqrt(2*g*r.h);return{A,Qa,Qt,cd:Qa/Qt}}
function mkRig(P){return{mode:'C',pump:false,valve:1,plug:true,swap:false,d:P.d0,dAct:P.d0,hset:.30,H:.30,Qo:0,Qin:0,Qover:0,over:false,clock:0,ph1:Math.random()*6.28,ph2:Math.random()*6.28,
 stopMode:'time',stopT:20,stopV:260,cylV:0,funX:PH.park,tm:{st:'idle',t:0,V:0,hs:0},sw:{run:false,t:0,h1:0,V:0},hStop:0,h1set:.33,vD:0,basV:0,last:null,lastId:0,msg:''}}
function rnd(x,r){return Math.round(x/r)*r}
function finishA(s,P,end,tEnd,Vend){s.cylV=Math.max(0,s.cylV-(s.tm.V-Vend));const mean=s.tm.hs/Math.max(s.tm.t,1e-9),rd=end==='vol'?Vend:rnd(Vend,P.resV);
 s.lastId++;s.last={id:s.lastId,mode:'C',d:s.dAct,h:+(rnd(mean,P.resH/1000)).toFixed(4),V:+(rd/1e6).toFixed(9),t:Math.round(tEnd*100)/100,end};s.tm={st:'idle',t:tEnd,V:Vend,hs:0};if(end==='full')s.msg='The measuring cylinder is full.'}
function startTimer(s,P,autoEmpty){if(s.tm.st!=='idle')return false;if(!(s.Qo>0)){s.msg='There is no jet to collect. Start the pump and uncover the orifice first.';return false}
 if(autoEmpty)s.cylV=0;s.tm={st:'moving',t:0,V:0,hs:0};s.msg='';return true}
function stopTimer(s,P){if(s.tm.st==='run')finishA(s,P,'manual',s.tm.t,s.tm.V);else if(s.tm.st==='moving')s.tm={st:'idle',t:0,V:0,hs:0}}
function startDrain(s,P){if(s.sw.run)return false;if(s.pump&&s.valve>0){s.msg='Close the inlet before starting the drainage.';return false}if(!(s.H>.002)){s.msg='The tank is empty. Fill it to the initial head first.';return false}
 s.plug=false;s.sw={run:true,t:0,h1:s.H,V:0};s.msg='';return true}
function finishB(s,P){if(!s.sw.run)return;s.sw.run=false;s.lastId++;s.last={id:s.lastId,mode:'V',d:s.dAct,h1:+rnd(s.sw.h1,P.resH/1000).toFixed(4),h2:+rnd(s.H,P.resH/1000).toFixed(4),t:Math.round(s.sw.t*100)/100}}
function stepRig(s,dt,P){
 const A=areaOf(s.dAct),cd=cdModel(P,s.mode,s.dAct),k=cd*A*Math.sqrt(2*P.g)/P.At;
 const Qin=s.pump?PH.qmax/1000*s.valve:0,open=!s.plug&&!s.swap,Hold=s.H;
 const fl=s.mode==='C'?1+.003*Math.sin(1.3*s.clock+s.ph1)+.002*Math.sin(3.1*s.clock+s.ph2):1;
 s.Qin=Qin;let Qo=0;
 if(!open){s.H+=Qin/P.At*dt}
 else if(Qin===0){const q=Math.sqrt(s.H)-.5*k*fl*dt;s.H=q>0?q*q:0;Qo=(Hold-s.H)*P.At/dt}
 else{const f=H=>(Qin-cd*A*Math.sqrt(2*P.g*Math.max(H,0))*fl)/P.At;let H=s.H;const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;
  for(let i=0;i<n;i++){const k1=f(H),k2=f(H+h*k1/2),k3=f(H+h*k2/2),k4=f(H+h*k3);H=Math.max(0,H+h*(k1+2*k2+2*k3+k4)/6)}s.H=H;Qo=cd*A*Math.sqrt(2*P.g*H)*fl}
 s.over=false;s.Qover=0;
 if(s.H>s.hset){s.H=s.hset;s.over=true;if(open)Qo=cd*A*Math.sqrt(2*P.g*s.H)*fl;s.Qover=Math.max(0,Qin-Qo)}
 s.Qo=open?Qo:0;s.vD+=s.Qo*dt;
 s.basV=Math.max(0,s.basV+s.Qo*dt-Math.min(s.basV,.0004*dt));
 const xL=landX(s.H,PH.Cv,PH.drop);
 if(s.tm.st==='run'){s.funX=xL}else if(s.tm.st==='moving'){const dx=xL-s.funX,st=PH.vmax*dt;s.funX+=Math.abs(dx)<=st?dx:Math.sign(dx)*st;if(Math.abs(s.funX-xL)<.004)s.tm={st:'run',t:0,V:0,hs:0}}
 else{const dx=PH.park-s.funX,st=PH.vmax*dt;s.funX+=Math.abs(dx)<=st?dx:Math.sign(dx)*st}
 if(s.tm.st==='run'){const dv=s.Qo*dt*1e6;s.tm.t+=dt;s.tm.V+=dv;s.cylV+=dv;s.tm.hs+=s.H*dt;let end=null,tE=s.tm.t,VE=s.tm.V;
  if(s.stopMode==='time'&&s.tm.t>=s.stopT){const f=(s.stopT-(s.tm.t-dt))/dt;tE=s.stopT;VE=s.tm.V-dv+dv*f;end='time'}
  else if(s.stopMode==='vol'&&s.tm.V>=s.stopV&&dv>0){const f=(s.stopV-(s.tm.V-dv))/dv;tE=s.tm.t-dt+f*dt;VE=s.stopV;end='vol'}
  else if(s.cylV>=PH.cylCap)end='full';
  if(end)finishA(s,P,end,tE,VE)}
 if(s.sw.run){s.sw.t+=dt;s.sw.V+=s.Qo*dt;if(s.hStop>0&&s.H<=s.hStop+1e-9)finishB(s,P);else if(s.H<=1e-6)finishB(s,P)}
 s.clock+=dt}
/*PHYS-END*/

const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,At:.0181,zo:.04,TH:.6,qmax:.5,cd3:.735,cd6:.96,cd3v:.69,d0:3,resV:5,resH:1};
/* original report data (never modified) */
const ORIG_C=[{d:3,V:.00026,h:.30,t:20,Cr:.765,Cg:.735},{d:3,V:.00025,h:.28,t:20,Cr:.762,Cg:.735},{d:3,V:.00028,h:.36,t:20,Cr:.736,Cg:.735},{d:3,V:.00026,h:.34,t:20,Cr:.719,Cg:.735},{d:3,V:.00025,h:.32,t:20,Cr:.713,Cg:.735},
 {d:6,V:.00067,h:.36,t:10,Cr:.900,Cg:.96},{d:6,V:.00068,h:.24,t:10,Cr:.940,Cg:.96},{d:6,V:.00066,h:.32,t:10,Cr:.934,Cg:.96},{d:6,V:.00067,h:.30,t:10,Cr:.986,Cg:.96},{d:6,V:.00063,h:.28,t:10,Cr:.960,Cg:.96}];
const ORIG_V=[{d:3,h1:.33,h2:null,t:29.75,Cr:.60,Cg:.69},{d:3,h1:.31,h2:null,t:28.75,Cr:.65,Cg:.69},{d:3,h1:.29,h2:null,t:30.26,Cr:.66,Cg:.69},{d:3,h1:.27,h2:null,t:30.29,Cr:.68,Cg:.69},{d:3,h1:.25,h2:null,t:31.90,Cr:.69,Cg:.69}];
const cpC=r=>Object.assign({},r),cpV=r=>Object.assign({},r);
const DS={orig:{C:ORIG_C,V:ORIG_V},work:{C:ORIG_C.map(cpC),V:ORIG_V.map(cpV)},sess:{C:[],V:[]}};
const DSN={orig:'Original report data (locked). The varying-head table has no final head and no volume in the report, so those cells are blank and Cd is not recalculated for them.',work:'Student experimental data: an editable copy of the report tables. Edited cells are outlined; enter h2 to calculate the varying-head Cd.',sess:'Live virtual experiment data: readings recorded from the simulated bench. These are simulated values.'};
let ds='orig',selC=0,selV=0,S,tab=1,CH=null,handled=0,trace=[],lastTr=-1,runKey=0;
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['At','Tank cross-sectional area','m²','rep',.005,.05,.0001],['cd3','Cd of the 3 mm orifice, constant head (graph value of the report)','–','asm',.5,1,.001],['cd6','Cd of the 6 mm orifice, constant head (graph value of the report)','–','asm',.5,1,.001],['cd3v','Cd of the 3 mm orifice, varying head (graph value of the report)','–','asm',.5,1,.001],
 ['TH','Height of the reservoir','m','asm',.5,.8,.01],['zo','Height of the orifice axis above the reservoir base','m','asm',.02,.15,.005],['qmax','Pump discharge with the inlet valve fully open','L/s','asm',.05,1,.01],['resV','Measuring-cylinder reading resolution','mL','asm',1,20,1],['resH','Head reading resolution (level scale)','mm','asm',.5,5,.5]];

/* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.05,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.2;ct.maxDistance=9;ct.maxPolarAngle=Math.PI/2.02;
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.2,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.74,shininess:80});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,20),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||20);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.85));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);dl.shadow.camera.left=-4;dl.shadow.camera.right=4;dl.shadow.camera.top=4;dl.shadow.camera.bottom=-4;sc.add(dl);
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),trayM=mat(0xb9c5d0,.6,.2),blue=mat(0x1f5fa8,.5,.3);
const BT=.75,PLAT=1.46;
/* room and bench */
box(10,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(10,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-5,2.2,-.5,wallM);box(.1,4.4,8,5,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 50px sans-serif';x.fillText('Constant and Varying Head',50,120);x.font='34px sans-serif';x.fillText('Cd = Q actual / ( A √(2gh) )',50,200);x.fillText('t = 2At (√h1 − √h2) / ( Cd Ao √(2g) )',50,270);x.fillText('At dh/dt = − Cd Ao √(2gh)',50,340);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.3,2.5,-3);sc.add(m)})();
box(3.5,.06,.9,.3,BT-.03,-.02,wood);[[-1.4,-.4],[1.95,-.4],[-1.4,.4],[1.95,.4]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(3.4,.03,.8,.3,.25,0,dark);
/* collection basin */
const CX0=.1,CX1=1.15,CZ=.19,CW=.2;
box(CX1-CX0,.02,2*CZ,(CX0+CX1)/2,BT+.01,0,trayM);box(CX1-CX0,CW,.012,(CX0+CX1)/2,BT+CW/2,CZ,trayM);box(CX1-CX0,CW,.012,(CX0+CX1)/2,BT+CW/2,-CZ,trayM);box(.012,CW,2*CZ,CX0,BT+CW/2,0,trayM);box(.012,CW,2*CZ,CX1,BT+CW/2,0,trayM);
const basW=ubox(waterM());basW.position.set((CX0+CX1)/2,BT+.02,0);basW.scale.set(CX1-CX0-.02,.004,2*CZ-.02);basW.visible=false;sc.add(basW);
/* sump, pump and motor of the hydraulic bench */
const SX=-1.05,SZ=.5,SW=.55,SH=.4;
{const g=new THREE.Mesh(new THREE.BoxGeometry(SW,SH,SZ),glassM());g.position.set(SX,BT+SH/2,0);g.renderOrder=3;sc.add(g);sc.add(new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}))).position.copy(g.position)}
const sumpW=ubox(waterM());sumpW.position.set(SX,BT+.01,0);sumpW.scale.set(SW-.02,.25,SZ-.02);sc.add(sumpW);
box(SW+.04,.02,SZ+.04,SX,BT+.01,0,dark);
const pumpG=new THREE.Group();pumpG.position.set(-.7,BT+.12,.05);sc.add(pumpG);
cyl(.07,.07,.12,0,0,0,blue,pumpG,0,Math.PI/2);cyl(.09,.09,.2,.17,0,0,mat(0x2e7d32,.5,.4),pumpG,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(.29,0,0);pumpG.add(fan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.07,.012),steel);b.rotation.x=k*Math.PI/6;fan.add(b)}
box(.34,.02,.14,.08,-.095,0,dark,pumpG);
/* reservoir (cylindrical), platform and stand */
let tankG=null,tW,sp,plF,plateG,plugM,Rt=.0759,YO=PLAT+.04,plateD=3,spDrain,sx0=0,sz0=0;
function rulerTex(){const c=document.createElement('canvas');c.width=120;c.height=1200;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,120,1200);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 24px sans-serif';
 const hmm=Math.round(P.TH*1000),z=Math.round(P.zo*1000);for(let mm=-z;mm<=hmm-z;mm+=10){const y=1200-(mm+z)/hmm*1200,mj=mm%100===0,md=mm%50===0;x.lineWidth=mj?3:md?2:1;x.beginPath();x.moveTo(0,y);x.lineTo(mj?50:md?36:22,y);x.stroke();if(mj&&mm>0)x.fillText(mm,54,y+8)}
 const y=1200-z/hmm*1200;x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,y);x.lineTo(120,y);x.stroke();x.fillStyle='#d32f2f';x.fillText('0',60,y-10);return new THREE.CanvasTexture(c)}
function shapeGeom(dmm,R,depth){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);const h=new THREE.Path();h.absarc(0,0,dmm/2000,0,Math.PI*2,true);s.holes.push(h);return new THREE.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false,curveSegments:40})}
function pipeM2(){return new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false})}
const pipeM=pipeM2(),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random(),keep:true});return FLOWS[FLOWS.length-1]}
function buildTank(){
 if(tankG){sc.remove(tankG);tankG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 tankG=new THREE.Group();sc.add(tankG);Rt=Math.sqrt(P.At/Math.PI);YO=PLAT+P.zo;const cx=-Rt,TH=P.TH;
 const gl=new THREE.Mesh(new THREE.CylinderGeometry(Rt,Rt,TH,48,1,true),glassM());gl.position.set(cx,PLAT+TH/2,0);gl.renderOrder=3;tankG.add(gl);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(Rt,.003,8,48),mat(0x5b6f80));rim.rotation.x=Math.PI/2;rim.position.set(cx,PLAT+TH,0);tankG.add(rim);
 cyl(Rt+.012,Rt+.012,.012,cx,PLAT+.006,0,dark,tankG);
 tW=ucyl(waterM(),48);tW.position.set(cx,PLAT+.012,0);tW.scale.set(Rt-.004,.01,Rt-.004);tankG.add(tW);
 /* adjustable overflow pipe (standpipe) through the base, with the return pipe */
 sx0=cx-Rt*.55;sz0=-Rt*.55;sp=ucyl(steel,14);sp.position.set(sx0,PLAT+.012,sz0);sp.scale.set(.009,.3,.009);tankG.add(sp);
 spDrain=ucyl(pipeM2(),12);spDrain.position.set(sx0,BT+.45,sz0);spDrain.scale.set(.012,PLAT-BT-.45,.012);tankG.add(spDrain);
 const m1=new THREE.Mesh(new THREE.PlaneGeometry(.036,TH),new THREE.MeshBasicMaterial({map:rulerTex()}));m1.position.set(cx+.02,PLAT+TH/2,Rt+.004);tankG.add(m1);
 box(.03,.1,.1,.015,YO,0,steel,tankG);
 const fl=new THREE.Mesh(shapeGeom(26,.04,.01),steel);fl.rotation.y=Math.PI/2;fl.position.set(.03,YO,0);fl.castShadow=true;tankG.add(fl);
 plateG=new THREE.Group();plateG.position.set(0,YO,0);tankG.add(plateG);
 plF=new THREE.Mesh(shapeGeom(plateD,.032,.004),mat(0xc8d0d8,.3,.9));plF.rotation.y=Math.PI/2;plF.position.set(.043,0,0);plF.castShadow=true;plateG.add(plF);
 for(let k=0;k<6;k++){const a=k*Math.PI/3,b=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.0035,.008,8),dark);b.rotation.z=Math.PI/2;b.position.set(.05,YO+.035*Math.cos(a),.035*Math.sin(a));tankG.add(b)}
 plugM=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.014,18),red);plugM.rotation.z=Math.PI/2;plugM.position.set(.054,YO,0);tankG.add(plugM)}
/* platform legs */
[[-.2,-.1],[-.2,.1],[.05,-.1],[.05,.1]].forEach(a=>box(.04,PLAT-BT-.01,.04,a[0],(PLAT+BT)/2,a[1],dark));box(.4,.02,.26,-.075,PLAT-.015,0,dark);[1.0,1.25].forEach(y=>{box(.25,.02,.02,-.075,y,.1,dark);box(.25,.02,.02,-.075,y,-.1,dark)});
/* pipework */
const sPump=[-.7,BT+.12,.05];
pipe([[-.9,BT+.12,.05],[-.78,BT+.12,.05]],.014,()=>S&&S.Qin>0,10);
const supply=pipe([[-.6,BT+.12,.05],[-.6,2.1,.05],[-.075,2.1,.05],[-.075,2.1,0]],.014,()=>S&&S.Qin>0,34);
const vWheel=new THREE.Group();vWheel.position.set(-.6,1.75,.05);sc.add(vWheel);{const t=new THREE.Mesh(new THREE.TorusGeometry(.055,.008,8,24),red);t.rotation.x=Math.PI/2;vWheel.add(t);vWheel.add(new THREE.Mesh(new THREE.BoxGeometry(.11,.008,.008),red))}
cyl(.01,.01,.07,-.6,1.705,.05,steel);{const b=add(new THREE.Mesh(new THREE.SphereGeometry(.04,16,16),mat(0x37474f,.4,.6)));b.position.set(-.6,1.65,.05)}
const strm=add(ucyl(waterM(),10));strm.visible=false;
/* overflow and basin return pipes to the sump (positions set after the tank is built) */
let ovrPipe,basPipe;
function buildReturns(){[ovrPipe,basPipe].forEach(p=>{if(p){sc.remove(p.o);FLOWS.splice(FLOWS.indexOf(p),1)}});
 ovrPipe=pipe([[sx0,BT+.45,sz0],[SX+.1,BT+.45,sz0],[SX+.1,BT+.36,sz0]],.012,()=>S&&S.over,24);
 basPipe=pipe([[CX0,BT+.05,.12],[SX+.2,BT+.05,.12],[SX+.2,BT+.3,.12]],.012,()=>S&&S.basV>2e-5,24)}
/* jet */
const NR=60,NSD=12,jPos=new Float32Array(NR*(NSD+1)*3),jg=new THREE.BufferGeometry();jg.setAttribute('position',new THREE.BufferAttribute(jPos,3));
(function(){const idx=[];for(let i=0;i<NR-1;i++)for(let j=0;j<NSD;j++){const a=i*(NSD+1)+j,b=a+1,c=a+NSD+1,d=c+1;idx.push(a,c,b,b,c,d)}jg.setIndex(idx)})();
const jet=add(new THREE.Mesh(jg,new THREE.MeshPhongMaterial({color:0x6bb8ff,transparent:true,opacity:.85,shininess:120,side:THREE.DoubleSide})));jet.frustumCulled=false;jet.visible=false;
const NPS=140,sPos=new Float32Array(NPS*3),sVel=[],sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sPos,3));for(let i=0;i<NPS;i++){sVel.push({v:new V3(),l:-1});sPos[i*3+1]=-5}
const spray=add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.008})));spray.frustumCulled=false;let sAcc=0;
/* funnel and measuring cylinder */
const BY=BT+.02,CR=.0315,CAP=1000,CH_=1e-3/(Math.PI*CR*CR);const fg=new THREE.Group();fg.position.set(PH.park,BY,0);sc.add(fg);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.34,20,1,true),glassM());g.position.y=.17;g.renderOrder=3;fg.add(g);cyl(.04,.04,.01,0,.005,0,dark,fg);
 const f=new THREE.Mesh(new THREE.CylinderGeometry(.06,.012,.08,20,1,true),new THREE.MeshPhongMaterial({color:0xe8edf2,transparent:true,opacity:.7,side:THREE.DoubleSide,shininess:90}));f.position.y=.38;fg.add(f);cyl(.006,.006,.12,0,.34,0,steel,fg);
 const c2=document.createElement('canvas');c2.width=96;c2.height=1000;const x=c2.getContext('2d');x.fillStyle='rgba(250,252,255,.9)';x.fillRect(0,0,96,1000);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 for(let v=0;v<=CAP;v+=20){const y=1000-v/CAP*1000*(CH_/.34),mj=v%100===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(0,y);x.lineTo(mj?44:26,y);x.stroke();if(mj&&v>0)x.fillText(v,48,y)}
 const sm=new THREE.Mesh(new THREE.PlaneGeometry(.03,.34),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c2),transparent:true}));sm.position.set(.012,.17,.0365);fg.add(sm)}
const cylW=ucyl(waterM(),16);cylW.scale.set(.0305,.001,.0305);cylW.position.y=.012;fg.add(cylW);
/* stopwatch */
const sw=new THREE.Group();sw.position.set(1.75,BT+.1,.28);sw.rotation.x=-.9;sc.add(sw);cyl(.05,.05,.02,0,0,0,mat(0x222a33,.4,.5),sw,Math.PI/2);cyl(.009,.009,.03,0,.065,0,steel,sw);
const swc=document.createElement('canvas');swc.width=128;swc.height=128;const swg=swc.getContext('2d'),swTex=new THREE.CanvasTexture(swc);{const m=new THREE.Mesh(new THREE.CircleGeometry(.043,24),new THREE.MeshBasicMaterial({map:swTex}));m.position.set(0,0,.0115);sw.add(m)}
/* labels */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;sc.add(ln);LABS.push(s,ln)}
lab('TRANSPARENT CYLINDRICAL RESERVOIR',[-.14,1.9,.07],[-.75,2.25,.35],.7);lab('OVERFLOW PIPE (ADJUSTABLE)',[-.12,1.7,-.06],[-.75,1.85,-.35],.62);lab('INLET VALVE',[-.6,1.75,.05],[-1.0,1.95,.3],.34);lab('SUPPLY PIPE',[-.35,2.1,.05],[-.3,2.3,.4],.34);
lab('WATER-LEVEL SCALE',[-.05,1.9,.08],[.25,2.2,.4],.5);lab('ORIFICE PLATE + FLANGE',[.05,1.5,.04],[.4,1.85,.3],.62);lab('JET',[.3,1.45,0],[.75,1.75,.3],.2);
lab('FUNNEL',[1.05,1.16,0],[1.3,1.45,.25],.3);lab('MEASURING CYLINDER',[1.05,.95,.04],[1.45,.98,.35],.55);lab('COLLECTION TANK',[.6,.8,.19],[.6,.55,.5],.5);
lab('SUMP TANK',[-1.05,.95,.25],[-1.2,1.3,.45],.34);lab('CENTRIFUGAL PUMP + MOTOR',[-.65,.9,.1],[-.7,1.2,.45],.66);lab('OVERFLOW RETURN',[-.5,1.2,-.1],[-.6,1.05,-.4],.42);lab('BASIN RETURN',[-.3,.8,.12],[-.3,.55,.5],.36);
lab('STOPWATCH',[1.75,.85,.28],[1.75,1.15,.3],.34);lab('WORKBENCH',[1.8,.73,.45],[1.9,.5,.6],.34);lab('SUPPORT STAND',[.05,1.1,.1],[.35,1.05,.45],.4);
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- camera ---------- */
const VIEWS={ov:[[.35,1.6,3.6],[.3,1.25,0]],tank:[[-.2,1.9,.9],[-.08,1.75,0]],ori:[[.4,1.65,.45],[.04,1.5,0]],jet:[[.65,1.35,2.0],[.55,1.2,0]],col:[[.9,1.1,1.4],[.8,.95,0]],pump:[[-1.0,1.2,1.5],[-.85,.95,0]],top:[[.3,4.2,.6],[.3,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,swap=null,wasRun=false,pw=0,inv0=0;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ---------- 3D update ---------- */
const clampSwap=()=>S.swap;
function startSwap(){if(swap||Math.abs(S.d-plateD)<1e-9)return;swap={t:0,done:false};S.swap=true}
function updateJet(){const s=S,H=s.H,on=s.Qo>1e-9&&H>.002&&!s.swap;jet.visible=on;if(!on)return null;
 const Cv=PH.Cv,Cd=cdModel(P,s.mode,s.dAct),Cc=Math.min(1,Cd/Cv),dm=s.dAct/1000,r0=dm/2,rc=r0*Math.sqrt(Cc),v0=Cv*Math.sqrt(2*P.g*H);
 const xF=landX(H,Cv,PH.drop),caught=s.tm.st!=='idle'&&Math.abs(s.funX-xF)<.055,drop=caught?PH.drop:(YO-(BT+.2)),xEnd=Cv*Math.sqrt(4*H*drop),x0=.05,k4=4*Cv*Cv*H,amp=dm<.0045?.22:.08;
 for(let i=0;i<NR;i++){const u=i/(NR-1)*xEnd,y=u*u/k4,sl=u/(2*Cv*Cv*H),L=Math.sqrt(1+sl*sl),v=Math.sqrt(v0*v0+2*P.g*y);
  let r=(r0-(r0-rc)*(1-Math.exp(-u/(.35*dm))))*Math.sqrt(v0/v);const f=clamp((u/xEnd-.3)/.7,0,1);r*=1+amp*f*f*Math.sin(u*6.2832/(4.5*dm)-s.clock*22);r=Math.max(r,.0004);
  const cx=x0+u,cy=YO-y,nx=sl/L,ny=1/L;
  for(let j=0;j<=NSD;j++){const a=j/NSD*6.2832,k=(i*(NSD+1)+j)*3;jPos[k]=cx+r*Math.cos(a)*nx;jPos[k+1]=cy+r*Math.cos(a)*ny;jPos[k+2]=r*Math.sin(a)}}
 jg.attributes.position.needsUpdate=true;jg.computeVertexNormals();
 sAcc+=s.Qo*1e6*.02*(dm<.0045?.7:.25);return{lx:x0+xEnd,ly:YO-drop}}
function update3D(dt){const s=S,showFlow=$('chkFlow').checked;
 if(swap){swap.t+=dt/.7;const e=Math.sin(Math.min(1,swap.t)*Math.PI);plateG.position.y=YO+.22*e;if(swap.t>=.5&&!swap.done){swap.done=true;plateD=S.d;s.dAct=S.d;plF.geometry.dispose();plF.geometry=shapeGeom(plateD,.032,.004);syncUI()}
  if(swap.t>=1){swap=null;s.swap=false;plateG.position.y=YO;startSwap()}}
 const hw=P.zo+s.H;tW.scale.y=Math.max(Math.min(hw,P.TH-.01),.001);sp.scale.y=Math.max(Math.min(P.zo+s.hset,P.TH-.01),.01);
 vWheel.rotation.y=(1-s.valve)*Math.PI*1.2;plugM.visible=s.plug&&!swap;
 const j=updateJet();
 const inlet=s.Qin>0;strm.visible=inlet;if(inlet){const top=2.1,bot=Math.min(PLAT+hw+.002,top-.01);strm.position.set(-Rt,bot,0);strm.scale.set(.0035,top-bot,.0035)}
 pw+=((inlet?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 const tankV=P.At*hw,lev=(inv0-tankV-s.basV-s.cylV*1e-6)/(SW*SZ);sumpW.scale.y=clamp(lev,.02,.34);
 const bl=s.basV/((CX1-CX0-.02)*(2*CZ-.02));basW.visible=bl>.0003;basW.scale.y=Math.max(.004,Math.min(bl,.15));
 FLOWS.forEach(f=>{const on=f.on()&&showFlow;f.o.visible=on;if(!on)return;f.ph=(f.ph+dt*.35)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true});
 fg.position.x=s.funX;cylW.scale.y=clamp(s.cylV/1e6/(Math.PI*.0305*.0305),.001,.33);
 if(j&&showFlow){const n=Math.floor(sAcc);sAcc-=n;for(let q=0;q<n;q++){const i=sVel.findIndex(o=>o.l<=0);if(i<0)break;const o=sVel[i];o.l=.45+Math.random()*.3;o.v.set((Math.random()-.3)*.25,.35+Math.random()*.5,(Math.random()-.5)*.35);sPos[i*3]=j.lx;sPos[i*3+1]=j.ly;sPos[i*3+2]=(Math.random()-.5)*.01}}
 for(let i=0;i<NPS;i++){const o=sVel[i];if(o.l>0){o.l-=dt;o.v.y-=9.81*dt;sPos[i*3]+=o.v.x*dt;sPos[i*3+1]+=o.v.y*dt;sPos[i*3+2]+=o.v.z*dt;if(o.l<=0)sPos[i*3+1]=-5}}sg.attributes.position.needsUpdate=true}
function drawSw(){const g=swg,t=S.mode==='C'?S.tm.t:S.sw.t,run=S.mode==='C'?S.tm.st==='run':S.sw.run;g.fillStyle='#f4f6f8';g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='bold 30px monospace';g.textAlign='center';g.fillText(t.toFixed(2),64,70);g.font='14px sans-serif';g.fillText(run?'RUN':'STOP',64,100);swTex.needsUpdate=true}

/* ---------- tables ---------- */
const NSV=3;
function groupsC(rows){const m=new Map();rows.forEach((r,i)=>{const c=cdConst(r,P.g);if(!c)return;const k=(+r.d).toFixed(2);if(!m.has(k))m.set(k,{d:+r.d,cds:[],rep:[],g:[]});const o=m.get(k);o.cds.push(c.cd);if(r.Cr!=null)o.rep.push(r.Cr);if(r.Cg!=null)o.g.push(r.Cg)});
 return[...m.values()].sort((a,b)=>a.d-b.d).map(o=>{const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,m1=mean(o.cds),sd=o.cds.length>1?Math.sqrt(o.cds.reduce((a,x)=>a+(x-m1)*(x-m1),0)/(o.cds.length-1)):null;return{d:o.d,n:o.cds.length,cd:m1,sd,rep:mean(o.rep),g:mean(o.g)}})}
function groupsV(rows){const m=new Map();rows.forEach(r=>{const k=(+r.d).toFixed(2);if(!m.has(k))m.set(k,{d:+r.d,cds:[],rep:[],g:[]});const o=m.get(k),c=cdVary(r,P);if(c!=null)o.cds.push(c);if(r.Cr!=null)o.rep.push(r.Cr);if(r.Cg!=null)o.g.push(r.Cg)});
 const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;return[...m.values()].sort((a,b)=>a.d-b.d).map(o=>({d:o.d,n:o.cds.length,nr:o.rep.length,cd:mean(o.cds),rep:mean(o.rep),g:mean(o.g)}))}
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,tb,i,f,v,orig){if(!ed)return'<td>'+(v==null?'—':v)+'</td>';const o=orig[i]?orig[i][f]:null;return'<td><input type="number" step="any" data-t="'+tb+'" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess';$('dsName').textContent=DSN[ds];
 $('thC').innerHTML='<tr><th>#</th><th>d (mm)</th><th>V (m³)</th><th>h (m)</th><th>t (s)</th><th>Q_act (m³/s)</th><th>Q_th (m³/s)</th><th>Cd calculated</th><th>Cd reported</th><th>Δ</th><th>Cd graph</th>'+(del?'<th></th>':'')+'</tr>';
 $('tbC').innerHTML=D.C.length?D.C.map((r,i)=>{const c=cdConst(r,P.g),dl=c&&r.Cr?(c.cd-r.Cr)/r.Cr*100:null;
  return'<tr data-t="C" data-i="'+i+'"'+(i===selC&&selTab==='C'?' class="sel"':'')+'><td>'+(i+1)+'</td>'+['d','V','h','t'].map(f=>inCell(ed,'C',i,f,r[f],ORIG_C)).join('')+'<td>'+(c?sci(c.Qa,3):'—')+'</td><td>'+(c?sci(c.Qt,3):'—')+'</td><td>'+(c?c.cd.toFixed(4):'—')+(c&&c.cd>1?'<span class="chip bad">&gt; 1</span>':'')+'</td><td>'+fx(r.Cr,3)+'</td><td>'+(dl!=null?(dl>0?'+':'')+dl.toFixed(1)+' %':'—')+'</td><td>'+fx(r.Cg,3)+'</td>'+(del?'<td><button data-del="C" data-i="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="12" style="text-align:left;color:var(--mu)">No constant-head readings yet.</td></tr>';
 $('thV').innerHTML='<tr><th>#</th><th>d (mm)</th><th>Initial head h₁ (m)</th><th>Final head h₂ (m)</th><th>t (s)</th><th>Cd calculated</th><th>Cd reported</th><th>Cd graph</th>'+(del?'<th></th>':'')+'</tr>';
 $('tbV').innerHTML=D.V.length?D.V.map((r,i)=>{const c=cdVary(r,P);
  return'<tr data-t="V" data-i="'+i+'"'+(i===selV&&selTab==='V'?' class="sel"':'')+'><td>'+(i+1)+'</td>'+['d','h1','h2','t'].map(f=>inCell(ed,'V',i,f,r[f],ORIG_V)).join('')+'<td>'+(c!=null?c.toFixed(4):'—')+(c!=null&&c>1?'<span class="chip bad">&gt; 1</span>':'')+'</td><td>'+fx(r.Cr,3)+'</td><td>'+fx(r.Cg,3)+'</td>'+(del?'<td><button data-del="V" data-i="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="9" style="text-align:left;color:var(--mu)">No varying-head readings yet.</td></tr>';
 document.querySelectorAll('#tbC tr[data-i],#tbV tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;selTab=tr.dataset.t;if(selTab==='C')selC=+tr.dataset.i;else selV=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbC input,#tbV input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,ok=isFinite(v)&&(v>0||(f==='h2'&&v===0));D[inp.dataset.t][+inp.dataset.i][f]=ok?v:null;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D[b.dataset.del].splice(+b.dataset.i,1);renderAll()});
 $('toolC').innerHTML=ed?'<button id="aC">Add constant-head row</button><button id="rC">Restore report readings</button>':ds==='sess'?'<button id="xC">Clear live readings</button>':'';
 $('toolV').innerHTML=ed?'<button id="aV">Add varying-head row</button>':ds==='sess'?'<button id="xV">Clear live readings</button>':'';
 if(ed){$('aC').onclick=()=>{D.C.push({d:P.d0===3?S.d:3,V:null,h:null,t:null,Cr:null,Cg:null});renderAll()};$('rC').onclick=()=>{DS.work.C=ORIG_C.map(cpC);DS.work.V=ORIG_V.map(cpV);renderAll()};$('aV').onclick=()=>{D.V.push({d:S.d,h1:null,h2:null,t:null,Cr:null,Cg:null});renderAll()}}
 if(ds==='sess'){$('xC').onclick=()=>{D.C.length=0;renderAll()};$('xV').onclick=()=>{D.V.length=0;renderAll()}}
 const gc=groupsC(D.C),gv=groupsV(D.V);
 $('stC').innerHTML=gc.length?gc.map(g=>'<div><span>'+g.d+' mm, constant head (n = '+g.n+')</span><b>Cd = '+fx(g.cd,4)+(g.sd!=null?' ± '+fx(g.sd,4):'')+'</b><span>reported mean '+fx(g.rep,3)+' · graph '+fx(g.g,3)+'</span></div>').join(''):'';
 $('stV').innerHTML=gv.length?gv.map(g=>'<div><span>'+g.d+' mm, varying head ('+g.n+' of '+D.V.filter(r=>+r.d===g.d).length+' calculable)</span><b>Cd = '+fx(g.cd,4)+'</b><span>reported mean '+fx(g.rep,3)+' · graph '+fx(g.g,3)+'</span></div>').join(''):'';
 const notes=[];const nb=D.V.filter(r=>r.h2==null).length;if(nb&&D.V.length)notes.push('<div class="note"><b>Varying-head readings without a final head.</b> '+nb+' of '+D.V.length+' rows have no final head h₂, so their Cd is left blank. The varying-head Cd needs h₁, h₂ and t.</div>');
 const hi=[];D.C.forEach((r,i)=>{const c=cdConst(r,P.g);if(c&&c.cd>1)hi.push('row '+(i+1)+' ('+r.d+' mm, h = '+r.h+' m, Cd = '+c.cd.toFixed(3)+')')});
 if(hi.length)notes.push('<div class="note"><b>Cd above 1 in the constant-head table.</b> '+hi.join(', ')+'. A coefficient of discharge cannot exceed 1, so the volume, head or time of this reading was probably recorded incorrectly. The reading is kept as entered.</div>');
 $('valid').innerHTML=notes.join('')}
let selTab='C';
function renderAll(){renderTable();renderChart();dash();syncUI();renderSamp();renderDisc()}

/* ---------- sample calculations and discussion (computed from the data) ---------- */
function renderSamp(){const a=ORIG_C[0],b=ORIG_C[5],c1=cdConst(a,P.g),c2=cdConst(b,P.g),v=ORIG_V[0],k=kOf(P,P.cd3v,3),th=drainTime(.33,.25,k),A3=areaOf(3);
 const blk=(t,c,r)=>'<p><b>'+t+'</b></p><span class="eq">A = π d² / 4 = π ('+(c.A*4/Math.PI*1e6).toFixed(0)+'×10⁻³)²/4 → A = '+sci(c.A,4)+' m²</span><span class="eq">Q_act = V / t = '+r.V+' / '+r.t+' = '+sci(c.Qa,4)+' m³/s</span><span class="eq">Q_th = A √(2 g h) = '+sci(c.A,4)+' × √(2 × '+P.g+' × '+r.h+') = '+sci(c.Qt,4)+' m³/s</span><span class="eq">C_d = Q_act / Q_th = '+c.cd.toFixed(4)+'   (reported '+r.Cr.toFixed(3)+')</span>';
 $('samp').innerHTML=blk('Constant head, 3 mm, reading 1 (d = 3 mm, V = 0.00026 m³, h = 0.30 m, t = 20 s)',c1,a).replace('π ('+(c1.A*4/Math.PI*1e6).toFixed(0)+'×10⁻³)²/4 → A','d = 0.003 m → A')+
 blk('Constant head, 6 mm, reading 1 (d = 6 mm, V = 0.00067 m³, h = 0.36 m, t = 10 s)',c2,b).replace('π ('+(c2.A*4/Math.PI*1e6).toFixed(0)+'×10⁻³)²/4 → A','d = 0.006 m → A')+
 '<p><b>Varying head, 3 mm, reading 1 of the report (h₁ = 0.33 m, t = 29.75 s)</b></p><span class="eq">C_d = 2 A_t (√h₁ − √h₂) / ( t A_o √(2g) )</span><p>The report gives no final head h₂ for this reading, so C<sub>d</sub> is not calculated. The reported value is '+v.Cr.toFixed(2)+'.</p>'+
 '<p><b>Worked example from the equation (not report data)</b></p><p>For A<sub>t</sub> = 0.0181 m², d = 3 mm and C<sub>d</sub> = '+P.cd3v+', draining from h₁ = 0.33 m to h₂ = 0.25 m takes</p><span class="eq">t = 2 × 0.0181 × (√0.33 − √0.25) / ( '+P.cd3v+' × '+sci(A3,4)+' × √(2 × 9.81) ) = '+th.toFixed(1)+' s</span><p>and with this t the same equation returns C<sub>d</sub> = '+cdVary({d:3,h1:.33,h2:.25,t:th},P).toFixed(4)+'.</p>'}
function renderDisc(){const gc=groupsC(DS.orig.C),h=gc.map(g=>g.d+' mm: calculated mean C<sub>d</sub> '+fx(g.cd,3)+' (reported mean '+fx(g.rep,3)+', graph value '+fx(g.g,3)+')').join('; ');
 const mx=ORIG_C.map(r=>{const c=cdConst(r,P.g),d=c?(c.cd-r.Cr)/r.Cr*100:null;return d}).filter(x=>x!=null);
 $('disc').innerHTML='<p>Constant head, original readings — '+h+'.</p><p>For most readings the calculated C<sub>d</sub> is within about 1 % of the reported value; the rounding of the measured volumes (0.00001 m³), heads (0.01 m) and times affects the third digit. The 6 mm orifice gives a higher C<sub>d</sub> than the 3 mm orifice, which is consistent with the smaller relative effect of viscosity and edge irregularities on a larger jet. The coefficient does not change much with head for a given orifice, which is why the flow rate plotted against √h is nearly a straight line.</p><p>Varying head — the discharge falls as the head falls, so the time for equal falls in level increases; this is why the report records longer times for the lower heads. The drainage follows h(t) = (√h₁ − C<sub>d</sub> A<sub>o</sub> √(2g) t / 2A<sub>t</sub>)², a parabola in time. The Experimental vs Theoretical graph compares the level read from the simulated bench with this curve.</p>'}

/* ---------- dashboard ---------- */
function runT(){return S.mode==='C'?S.tm.t:S.sw.t}
function dash(){const s=S,A=areaOf(s.dAct),Qt=A*Math.sqrt(2*P.g*Math.max(s.H,0)),run=s.mode==='C'?s.tm.st==='run':s.sw.run,L=s.last;
 const cdLast=L?(L.mode==='C'?(cdConst({d:L.d,V:L.V,h:L.h,t:L.t},P.g)||{}).cd:cdVary({d:L.d,h1:L.h1,h2:L.h2,t:L.t},P)):null;
 const vol=s.mode==='C'?(s.tm.V>0||s.tm.st!=='idle'?s.tm.V:null):(s.sw.t>0?s.sw.V*1e6:null);
 const dl=s.mode==='V'&&s.sw.t>0?(s.H-s.sw.h1)*1000:(s.mode==='C'?(s.H-s.hset)*1000:null);
 const rows=[['Operating mode',s.mode==='C'?'A · Constant head':'B · Varying head'],['Orifice diameter d',s.dAct.toFixed(1)+' mm'],['Tank cross-sectional area A_t',P.At.toFixed(4)+' m²'],['Orifice area A_o',sci(A,4)+' m²'],
 ['Water level above the reservoir base',((P.zo+s.H)*1000).toFixed(1)+' mm'],['Hydraulic head h (above the orifice axis)',(s.H*1000).toFixed(1)+' mm'],['Inflow',(s.Qin*1e6).toFixed(1)+' mL/s'],['Actual discharge Q_act (live)',s.Qo>0?sci(s.Qo,3)+' m³/s':'—'],['Theoretical discharge Q_th (live)',s.H>.002?sci(Qt,3)+' m³/s':'—'],
 ['Coefficient of discharge (last reading)',cdLast!=null&&isFinite(cdLast)?cdLast.toFixed(4):'—'],['Elapsed time',run||runT()>0?runT().toFixed(2)+' s':'—'],['Collected water volume',vol!=null?vol.toFixed(1)+' mL':'—'],['Water-level change',dl!=null&&(s.mode==='C'||s.sw.t>0)?dl.toFixed(1)+' mm':'—']];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hM').textContent=s.mode==='C'?'A · Constant head':'B · Varying head';$('hT').textContent=runT().toFixed(2)+' s';$('hH').textContent=(s.H*1000).toFixed(1)+' mm';$('hV').textContent=(s.mode==='C'?s.cylV:(s.sw.V*1e6)).toFixed(0)+' mL';
 let m=s.msg;if(!m){if(s.mode==='C'){if(!s.pump)m='Start the pump to supply the reservoir.';else if(s.plug)m='Uncover the orifice to release the jet.';else if(s.over&&s.tm.st==='idle')m='Steady: the inflow is balanced by the orifice discharge and the overflow. Start the collection.';else if(!s.over&&s.H<s.hset-.003)m='The inlet flow is smaller than the discharge, so the level is below the overflow. Open the inlet valve further.'}
  else{const full=s.H>=s.h1set-.002;if(!s.sw.run&&s.sw.t===0){if(!full)m='Press 1 · Fill to h₁.';else if(s.pump&&s.valve>0)m='The reservoir is at h₁. Press 2 · Close inlet.';else m='Press 3 · Start drainage.'}else if(s.sw.run)m='Draining: the level falls and the discharge decreases.'}}
 $('msg').textContent=m;
 $('last').innerHTML=!L?'No reading recorded yet.':L.mode==='C'?'Constant head, '+L.d+' mm: V = <b>'+(L.V*1e6).toFixed(0)+' mL</b>, h = <b>'+L.h.toFixed(3)+' m</b>, t = <b>'+L.t.toFixed(2)+' s</b> → Q<sub>act</sub> = '+sci(L.V/L.t,3)+' m³/s, <b>Cd = '+(cdLast!=null?cdLast.toFixed(4):'—')+'</b>.':'Varying head, '+L.d+' mm: h₁ = <b>'+L.h1.toFixed(3)+' m</b>, h₂ = <b>'+L.h2.toFixed(3)+' m</b>, t = <b>'+L.t.toFixed(2)+' s</b> → <b>Cd = '+(cdLast!=null?cdLast.toFixed(4):'—')+'</b>.'}

/* ---------- graphs ---------- */
const TABS=['Head vs time','Discharge vs time','Cd vs head','Constant vs varying head','Experimental vs theoretical drainage curve'];
function theoryPts(h1,cd,d,tmax){const k=kOf(P,cd,d),T=drainTime(h1,0,k),te=Math.min(tmax||T,T),o=[];for(let i=0;i<=60;i++){const t=te*i/60;o.push({x:+t.toFixed(2),y:headAt(h1,k,t)})}return o}
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,w)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:w||2,borderDash:dash||[]});
 const dots=(label,data,col,r)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col});
 const d=S.dAct,cdm=cdModel(P,S.mode,d);let cfg,note='';
 const running=S.mode==='C'?S.tm.st==='run':S.sw.run,hasTr=trace.length>1,t1=hasTr&&S.mode==='V'?trace[0].H:null;
 if(tab===1){const ds_=[];
  if(S.mode==='V'){const h1=hasTr?trace[0].H:S.H,tm=hasTr?Math.max(trace[trace.length-1].t,10):null;ds_.push(line(hasTr?'Theory, equation of the drainage':'Predicted drainage from the present head',theoryPts(h1,cdm,d,tm?tm*1.15:null),'#8a97a5',[6,4],1.5));if(hasTr)ds_.push(line('Simulated bench level',trace.map(p=>({x:p.t,y:p.H})),PAL[0],[],2.2))}
  else{ds_.push(line('Overflow level (set head)',[{x:0,y:S.hset},{x:Math.max(S.stopT,trace.length?trace[trace.length-1].t:0)||20,y:S.hset}],'#8a97a5',[6,4],1.5));if(hasTr)ds_.push(line('Simulated bench level',trace.map(p=>({x:p.t,y:p.H})),PAL[0],[],2.2))}
  D.V.forEach((r,i)=>{if(r.h1>0&&r.h2!=null&&r.t>0&&ds!=='orig')ds_.push(line('Reading '+(i+1)+(ds==='sess'?' (live)':' (student)'),[{x:0,y:r.h1},{x:r.t,y:r.h2}],PAL[(i+1)%5],[],1.5))});
  const o=base('Time (s)','Head h (m)');o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};note=hasTr?'':'Start a collection or a drainage to record the level on the graph.'}
 else if(tab===2){const ds_=[];const A=areaOf(d);
  if(S.mode==='V'){const h1=hasTr?trace[0].H:S.H,k=kOf(P,cdm,d),T=drainTime(h1,0,k),te=hasTr?Math.max(trace[trace.length-1].t,10)*1.15:T,o=[];for(let i=0;i<=60;i++){const t=Math.min(te,T)*i/60;o.push({x:+t.toFixed(2),y:cdm*A*Math.sqrt(2*P.g*headAt(h1,k,t))*1e6})}ds_.push(line(hasTr?'Theory: Cd A √(2g h(t))':'Predicted discharge from the present head',o,'#8a97a5',[6,4],1.5))}
  else ds_.push(line('Theory at the set head',[{x:0,y:cdm*A*Math.sqrt(2*P.g*S.hset)*1e6},{x:Math.max(S.stopT,trace.length?trace[trace.length-1].t:0)||20,y:cdm*A*Math.sqrt(2*P.g*S.hset)*1e6}],'#8a97a5',[6,4],1.5));
  if(hasTr)ds_.push(line('Simulated bench discharge',trace.map(p=>({x:p.t,y:p.Q*1e6})),PAL[1],[],2.2));
  const o=base('Time (s)','Discharge Q (mL/s)');o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};note=hasTr?'':'Start a collection or a drainage to record the discharge on the graph.'}
 else if(tab===3){const ds_=[];const gs=[...new Set([...D.C.map(r=>+r.d),...D.V.map(r=>+r.d)])].sort((a,b)=>a-b);
  gs.forEach((dd,i)=>{const col=PAL[i%5];const c=D.C.map(r=>({r,c:cdConst(r,P.g)})).filter(o=>+o.r.d===dd&&o.c);
   if(c.length){ds_.push(dots('Constant head, calculated, '+dd+' mm',c.map(o=>({x:o.r.h,y:o.c.cd})),col,6));const rp=c.filter(o=>o.r.Cr!=null);if(rp.length)ds_.push(Object.assign(dots('Constant head, reported, '+dd+' mm',rp.map(o=>({x:o.r.h,y:o.r.Cr})),'rgba(0,0,0,0)',6),{borderColor:col,borderWidth:2,pointStyle:'triangle'}))}
   const v=D.V.filter(r=>+r.d===dd),vc=v.map(r=>({r,c:cdVary(r,P)})).filter(o=>o.c!=null);
   if(vc.length)ds_.push(Object.assign(dots('Varying head, calculated, '+dd+' mm',vc.map(o=>({x:Math.pow((Math.sqrt(o.r.h1)+Math.sqrt(o.r.h2))/2,2),y:o.c})),col,6),{pointStyle:'rectRot'}));
   const vr=v.filter(r=>r.Cr!=null&&r.h1>0);if(vr.length)ds_.push(Object.assign(dots('Varying head, reported (at initial head), '+dd+' mm',vr.map(r=>({x:r.h1,y:r.Cr})),'rgba(0,0,0,0)',6),{borderColor:col,borderWidth:2,pointStyle:'rect'}))});
  const o=base('Head h (m); for varying head the effective head ((√h₁ + √h₂)/2)²','Coefficient of discharge Cd');o.scales.y.min=.5;o.scales.y.max=1.15;cfg={type:'scatter',data:{datasets:ds_},options:o};note=ds==='orig'?'Original report data: varying-head Cd can only be shown as reported, because the final head is not recorded.':''}
 else if(tab===4){const gc=groupsC(D.C),gv=groupsV(D.V),lbl=[],cal=[],rep=[],gr=[];gc.forEach(g=>{lbl.push('Constant head, '+g.d+' mm');cal.push(g.cd);rep.push(g.rep);gr.push(g.g)});gv.forEach(g=>{lbl.push('Varying head, '+g.d+' mm');cal.push(g.cd);rep.push(g.rep);gr.push(g.g)});
  const o=base('','Coefficient of discharge Cd');o.scales.y.min=.4;o.scales.y.max=1.1;cfg={type:'bar',data:{labels:lbl,datasets:[{label:'Calculated mean',data:cal,backgroundColor:PAL[0]},{label:'Reported mean',data:rep,backgroundColor:PAL[1]},{label:'Cd from the graph (report)',data:gr,backgroundColor:PAL[2]}]},options:o};note='A missing bar means the value cannot be calculated from the data set.'}
 else{const ds_=[];const h1=S.mode==='V'&&hasTr?trace[0].H:(S.mode==='V'?S.h1set:.33),te=drainTime(h1,0,kOf(P,cdm,d)),lim=hasTr?Math.max(trace[trace.length-1].t*1.15,10):te;
  ds_.push(line('Theory, model Cd = '+cdm.toFixed(3),theoryPts(h1,cdm,d,Math.min(te,lim)),PAL[0],[],2));ds_.push(line('Ideal, Cd = 1',theoryPts(h1,1,d,Math.min(drainTime(h1,0,kOf(P,1,d)),lim)),'#8a97a5',[6,4],1.5));
  if(S.mode==='V'&&hasTr){const step=Math.max(1,Math.round(trace.length/25));ds_.push(dots('Level read on the simulated bench',trace.filter((p,i)=>i%step===0).map(p=>({x:p.t,y:Math.round(p.H*1000/P.resH)*P.resH/1000})),PAL[1],4))}
  const rr=D.V.filter(r=>r.h1>0&&r.h2!=null&&r.t>0);if(rr.length&&ds!=='orig')ds_.push(dots(ds==='sess'?'Recorded readings (t, h₂)':'Student readings (t, h₂)',rr.map(r=>({x:r.t,y:r.h2})),PAL[4],6));
  const o=base('Time from the start of drainage (s)','Head h (m)');o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};note=(S.mode==='V'&&hasTr)?'Theory for h₁ = '+h1.toFixed(3)+' m.':'Curves for h₁ = '+h1.toFixed(3)+' m. Run a drainage in mode B to compare the simulated level with the theory.'}
 $('cmpTxt').innerHTML=note?'<div class="sub">'+note+'</div>':'';CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+'<tr><td>Orifice diameters (mm)</td><td>3 and 6</td><td><span class="chip rep">Reported</span></td></tr>';PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const old={At:P.At,zo:P.zo,TH:P.TH},bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});
 $('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';PH.qmax=P.qmax;
 if(old.At!==P.At||old.zo!==P.zo||old.TH!==P.TH){buildTank();buildReturns();inv0=SW*SZ*.22+P.At*(P.zo+S.H)}renderAll()}

/* ---------- actions ---------- */
function idle(){return S.mode==='C'?S.tm.st==='idle':!S.sw.run}
function clearTrace(){trace=[];lastTr=-1}
function setOrifice(d){if(!idle()){S.msg='Stop the stopwatch before changing the orifice.';return}d=clamp(+d||S.d,1,12);S.msg='';S.d=d;startSwap();S.stopT=d<4.5?20:10;S.stopV=d<4.5?260:670;$('cT').value=S.stopT;$('cV').value=S.stopV;clearTrace();renderAll()}
function setMode(m){if(m===S.mode)return;if(S.tm.st!=='idle')stopTimer(S,P);if(S.sw.run)finishB(S,P);S.mode=m;S.msg='';clearTrace();if(m==='V'){S.hset=S.h1set;S.pump=false;S.valve=0;S.plug=true}else{S.hset=+$('chs').value;S.valve=+$('cvs').value||1}S.cylV=0;renderAll()}
function recordLive(L){if(L.mode==='C'){DS.sess.C.push({d:L.d,V:L.V,h:L.h,t:L.t,Cr:null,Cg:null});selTab='C'}else{DS.sess.V.push({d:L.d,h1:L.h1,h2:L.h2,t:L.t,Cr:null,Cg:null});selTab='V'}ds='sess';$('dsSel').value='sess'}
$('mC').onclick=()=>setMode('C');$('mV').onclick=()=>setMode('V');
$('o3').onclick=()=>setOrifice(3);$('o6').onclick=()=>setOrifice(6);$('dIn').onchange=e=>setOrifice(+e.target.value);
$('bplug').onclick=()=>{S.plug=!S.plug;renderAll()};$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('cpump').onclick=()=>{S.pump=!S.pump;if(S.pump&&S.valve===0){S.valve=1;$('cvs').value=1}renderAll()};
$('cvs').oninput=e=>{S.valve=+e.target.value;syncUI()};$('chs').oninput=e=>{if(S.mode==='C'){S.hset=+e.target.value;syncUI()}};
$('cmode').onchange=e=>{S.stopMode=e.target.value};$('cT').onchange=e=>{S.stopT=clamp(+e.target.value||20,1,300)};$('cV').onchange=e=>{S.stopV=clamp(+e.target.value||260,10,900)};
$('cstart').onclick=()=>{S.msg='';if(startTimer(S,P,$('cEmp').checked))clearTrace();syncUI()};$('cstop').onclick=()=>{stopTimer(S,P);syncUI()};$('cemp').onclick=()=>{S.cylV=0;dash()};
$('vhs').oninput=e=>{S.h1set=+e.target.value;if(S.mode==='V'&&!S.sw.run)S.hset=S.h1set;syncUI()};
$('vfill').onclick=()=>{if(S.mode!=='V')return;if(S.sw.run){S.msg='Stop the stopwatch first.';return}S.msg='';S.sw={run:false,t:0,h1:0,V:0};S.hset=S.h1set;S.plug=true;S.pump=true;S.valve=1;clearTrace();renderAll()};
$('vclose').onclick=()=>{S.pump=false;S.valve=0;S.msg='';renderAll()};
$('vstart').onclick=()=>{S.msg='';S.hStop=Math.max(0,+$('vstopH').value||0);if(startDrain(S,P))clearTrace();renderAll()};
$('vstop').onclick=()=>{finishB(S,P);renderAll()};
$('vrec').onclick=()=>{if(S.sw.t<=0){S.msg='Start the drainage first.';return}const r={d:S.dAct,h1:+(Math.round(S.sw.h1*1000/P.resH)*P.resH/1000).toFixed(4),h2:+(Math.round(S.H*1000/P.resH)*P.resH/1000).toFixed(4),t:Math.round(S.sw.t*100)/100};if(!(r.h1>r.h2)){S.msg='The head has not fallen yet.';return}recordLive(Object.assign({mode:'V'},r));renderAll()};
$('dsSel').onchange=e=>{ds=e.target.value;renderAll()};
$('bload').onclick=()=>{const D=DS[ds];if(selTab==='C'){const r=D.C[selC];if(!r)return;setMode('C');if(r.d>0)setOrifice(r.d);if(r.h>0){S.hset=S.H=r.h;$('chs').value=r.h}S.plug=false;S.pump=true}else{const r=D.V[selV];if(!r)return;setMode('V');if(r.d>0)setOrifice(r.d);if(r.h1>0){S.h1set=r.h1;S.hset=r.h1;$('vhs').value=r.h1}}renderAll()};
function syncUI(){const s=S,q=(id,t,on)=>{const e=$(id);e.textContent=t;e.classList.toggle('on',!!on)};
 q('mC','A · Constant head',s.mode==='C');q('mV','B · Varying head',s.mode==='V');$('ctlC').style.display=s.mode==='C'?'':'none';$('ctlV').style.display=s.mode==='V'?'':'none';
 $('mdesc').textContent=s.mode==='C'?'The overflow pipe holds the head constant; the discharge is collected in the measuring cylinder and timed.':'The inlet is closed and the reservoir drains through the orifice; the fall of the level is timed.';
 q('o3','3 mm orifice',Math.abs(s.d-3)<.01);q('o6','6 mm orifice',Math.abs(s.d-6)<.01);if(document.activeElement!==$('dIn'))$('dIn').value=s.d;$('dchip').innerHTML='<span class="chip '+((Math.abs(s.d-3)<.01||Math.abs(s.d-6)<.01)?'rep':'asm')+'">'+((Math.abs(s.d-3)<.01||Math.abs(s.d-6)<.01)?'Report orifice':'Custom value')+'</span>';
 q('bplug',s.plug?'Uncover orifice':'Cover orifice (thumb)',s.plug);q('bpause',s.paused?'Resume':'Pause',s.paused);q('cpump',s.pump?'Stop pump':'Start pump',s.pump);
 $('cvv').textContent=Math.round(s.valve*100)+' %';$('cvs').value=s.valve;$('chv').textContent=(s.hset*1000).toFixed(0)+' mm';if(s.mode==='C')$('chs').value=s.hset;$('vhv').textContent=(s.h1set*1000).toFixed(0)+' mm';$('vhs').value=s.h1set;
 const run=s.tm.st!=='idle';$('cstart').disabled=run;$('cstop').disabled=!run;$('vstart').disabled=s.sw.run;$('vstop').disabled=!s.sw.run;$('vfill').disabled=s.sw.run;}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const ts=S.paused?0:(+$('tsc').value||1),sd=dt*ts,n=Math.max(1,Math.ceil(sd/.05)),hh=sd/n;if(sd>0)for(let i=0;i<n;i++){stepRig(S,hh,P);
  const run=S.mode==='C'?S.tm.st==='run':S.sw.run;if(run&&!wasRun){clearTrace()}const t=runT(),dS=S.mode==='C'?.5:1;if(run&&(lastTr<0||t-lastTr>=dS)){trace.push({t:+t.toFixed(2),H:S.H,Q:S.Qo});lastTr=t}
  if(!run&&wasRun&&S.last){const t=S.last.t;if(!trace.length||trace[trace.length-1].t<t)trace.push({t,H:S.H,Q:S.Qo})}wasRun=run}
 if(S.last&&S.last.id!==handled){handled=S.last.id;const L=S.last;if((L.mode==='C'&&$('cRec').checked)||(L.mode==='V'&&$('vRec').checked))recordLive(L);renderAll()}
 update3D(dt);acc+=dt;
 if(acc>.25){acc=0;dash();drawSw();const run=S.mode==='C'?S.tm.st==='run':S.sw.run;if(run&&(tab<=2||tab===5)&&trace.length>1)renderChart();if($('cstart').disabled!==(S.tm.st!=='idle')||$('vstart').disabled!==S.sw.run)syncUI()}
 rd.render(sc,cam)}
function init(){S=mkRig(P);S.paused=false;S.h1set=.33;buildPars();buildTank();buildReturns();inv0=SW*SZ*.22+P.At*(P.zo+S.H);
 $('cT').value=S.stopT;$('cV').value=S.stopV;$('cvs').value=S.valve;$('chs').value=S.hset;$('vhs').value=S.h1set;
 syncUI();renderAll();go('ov');tw.t=1;loop()}
init();
