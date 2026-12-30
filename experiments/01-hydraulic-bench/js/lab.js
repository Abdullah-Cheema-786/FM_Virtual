/*PHYS-START*/
const PH={Qmax:1.2,c:4.0,kd:1.2e-2,tauP:0.8,tauF:0.3,hold:6,trip:5};
function pumpQ(n,v){n/=100;v/=100;if(n<=0||v<=0)return 0;return n*PH.Qmax/Math.sqrt(1+PH.c/(v*v))}
function matchSpeed(Q,v){const q=pumpQ(100,v);return q>0?Math.min(100,Math.max(0,Q/q*100)):0}
function mkRig(P){return{pumpOn:false,tripped:false,n:80,v:75,omega:0,Qp:0,Qf:0,Qd:0,tankV:0,dump:true,Vtot:P.fill,sump:P.fill-PH.hold,clock:0,ph1:Math.random()*6.28,ph2:Math.random()*6.28,full:false,target:5,autoStop:true,tm:{run:false,t:0,V0:0,coll:0,auto:false},auto:null,wait:0,last:null,lastId:0,msg:''}}
function startTimer(s,auto){if(s.tm.run)return false;s.tm={run:true,t:0,V0:s.tankV,coll:0,auto:!!auto};return true}
function stopTimer(s,P,exact){s.tm.run=false;const Vl=exact?s.tm.coll:Math.round(s.tm.coll/P.res)*P.res;s.lastId++;s.last={id:s.lastId,Vl:+Vl.toFixed(4),V:+(Vl/1000).toFixed(7),t:Math.round(s.tm.t*100)/100,auto:s.tm.auto}}
function stepRig(s,h,P){
 if(s.pumpOn&&s.sump<PH.trip){s.tripped=true;s.pumpOn=false;s.msg='Pump tripped: sump level too low. Reset the bench or raise the initial sump fill.'}
 const tgt=s.pumpOn?s.n:0;s.omega+=(tgt-s.omega)*(1-Math.exp(-h/PH.tauP));if(s.omega<0.01&&tgt===0)s.omega=0;
 const fl=1+0.003*Math.sin(0.9*s.clock+s.ph1)+0.002*Math.sin(2.3*s.clock+s.ph2);
 s.Qp=pumpQ(s.omega,s.v)*fl;s.Qf+=(s.Qp-s.Qf)*(1-Math.exp(-h/PH.tauF));if(s.Qf<1e-6&&s.Qp===0)s.Qf=0;
 const hm=s.tankV/1000/P.A;s.Qd=s.dump?1000*PH.kd*Math.sqrt(Math.max(hm,0)):0;
 const prev=s.tankV;let nv=prev+(s.Qf-s.Qd)*h;if(nv<0)nv=0;if(nv>P.cap){nv=P.cap}
 s.tankV=nv;s.full=nv>=P.cap-1e-9&&s.Qf>0.01;s.sump=Math.max(0,s.Vtot-PH.hold-s.tankV);s.clock+=h;let ev=null;
 if(s.auto==='flush'){s.wait+=h;if(s.tankV<0.6&&s.omega>0.985*s.n&&s.Qf>0.985*Math.max(s.Qp,1e-9)&&s.Qf>0.02){s.dump=false;startTimer(s,true);s.auto='run';s.wait=0}
  else if(s.wait>25){s.auto=null;s.msg='Auto collect cancelled: no flow reached the tank. Open the flow control valve and start the pump.'}}
 if(s.tm.run){const c0=prev-s.tm.V0;s.tm.t+=h;const c1=s.tankV-s.tm.V0;s.tm.coll=c1;
  if(s.autoStop&&c1>=s.target&&c1>c0){const f=Math.min(1,Math.max(0,(s.target-c0)/(c1-c0)));s.tm.t=s.tm.t-h+f*h;s.tm.coll=s.target;stopTimer(s,P,true);ev='stop'}
  else if(s.full){stopTimer(s,P,false);s.msg='Measuring tank full: timer stopped. Open the dump valve.';ev='stop'}
  if(ev&&s.auto==='run')s.auto=null}
 return ev}
function stats(rows,uV,ut){const n=rows.length;if(!n)return null;
 const Q=rows.map(r=>r.V/r.t),mean=Q.reduce((a,b)=>a+b,0)/n,sd=n>1?Math.sqrt(Q.reduce((a,q)=>a+(q-mean)*(q-mean),0)/(n-1)):0,se=sd/Math.sqrt(n);
 const uq=rows.map((r,i)=>Q[i]*Math.sqrt((uV/r.V)*(uV/r.V)+(ut/r.t)*(ut/r.t)));
 const uB=Math.sqrt(uq.reduce((a,u)=>a+u*u,0))/n,uc=Math.sqrt(se*se+uB*uB);
 const SV=rows.reduce((a,r)=>a+r.V,0),St=rows.reduce((a,r)=>a+r.t,0),mn=Math.min(...Q),mx=Math.max(...Q);
 return{n,Q,mean,sd,se,cv:mean?sd/mean*100:0,uq,uB,uc,pooled:SV/St,dev:Q.map(q=>(q-mean)/mean*100),min:mn,max:mx,spread:(mx-mn)/mean*100,tm:St/n,Vm:SV/n}}
function checkRows(rows,tol){return rows.map(r=>{if(r.Qr==null)return null;const d=r.V/r.t-r.Qr;return{d,bad:Math.abs(d)>tol}})}
/*PHYS-END*/

const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=THREE.Vector3;
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(!isFinite(x)||x===0)return'0';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const P={D:20,g:9.81,uV:0.05,ut:0.2,res:0.05,TL:400,TB:300,cap:40,sumpCap:160,fill:120,tol:0.5e-5,Qmax:1.2,c:4.0,A:0.12};
const ORIG=[{V:.005,t:11.85,Qr:.00042},{V:.005,t:11.62,Qr:.00043},{V:.005,t:11.18,Qr:.00044},{V:.005,t:10.71,Qr:.00046},{V:.005,t:12.82,Qr:.00039}];
const REP_AVG=0.00043127,DS={orig:ORIG,sess:[],cust:[]},DSN={orig:'Original report readings (Experiment 01, five trials)',sess:'Trials recorded from the simulated bench',cust:'Custom readings entered by the user'};
let ds='orig',sel=0,S,handled=0,trace=[],tab=1,CH=null,liveIdx=-1;
const PARS=[
 ['D','Bench outlet / nozzle diameter','mm','asm',2,60,0.5],['g','Gravitational acceleration','m/s²','rep',9.7,9.9,0.01],
 ['uV','Volume reading uncertainty u(V)','L','asm',0.001,1,0.01],['ut','Time measurement uncertainty u(t)','s','asm',0.01,2,0.01],['res','Scale reading resolution','L','asm',0.01,0.5,0.01],
 ['TL','Measuring tank length','mm','asm',300,450,5],['TB','Measuring tank breadth','mm','asm',200,330,5],['cap','Measuring tank capacity','L','asm',10,50,1],
 ['sumpCap','Sump tank capacity','L','rep',100,300,1],['fill','Initial water in the system','L','asm',30,160,1],
 ['tol','Rounding tolerance for reported Q','m³/s','rep',0,5e-5,1e-6],['Qmax','Pump model: discharge at full speed, valve fully open (limit)','L/s','asm',0.6,2.5,0.05],['c','Pump model: valve resistance constant','–','asm',0.5,10,0.1]];
const PP=()=>({A:P.TL*P.TB/1e6,cap:P.cap,res:P.res,fill:P.fill});

/* ---------- three.js scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.05,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.3;ct.maxDistance=8;ct.maxPolarAngle=Math.PI/2.02;
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.2,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.72,shininess:80});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.8));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);Object.assign(dl.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:14});sc.add(dl);
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),deckM=mat(0xb9c5d0,.7,.1),wallM=mat(0xe9edf1,.9),blue=mat(0x1e5fa8,.4,.4),yel=mat(0xf2c200,.7),red=mat(0xd32f2f,.5);
/* room */
box(10,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(10,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-5,2.2,-.5,wallM);box(.1,4.4,8,5,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Measurement of Flow Rate',60,90);x.font='46px sans-serif';x.fillText('Q = V / t',60,185);x.fillText('Q = A · V',60,265);x.font='32px sans-serif';x.fillText('Fluid Mechanics Laboratory — Hydraulic Bench',60,360);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.4,2.3,-2.98);sc.add(m)})();
(function(){const t=.05,y=.004;box(2.8,.004,t,0,y,.72,yel);box(2.8,.004,t,0,y,-.72,yel);box(t,.004,1.44,-1.4,y,0,yel);box(t,.004,1.44,1.4,y,0,yel)})();
/* bench frame */
const LG=[[-.95,-.37],[.95,-.37],[-.95,.37],[.95,.37]];LG.forEach(p=>box(.05,.88,.05,p[0],.44,p[1],dark));
box(1.95,.02,.76,0,.10,0,dark);box(1.95,.04,.04,0,.86,.37,dark);box(1.95,.04,.04,0,.86,-.37,dark);box(.04,.04,.74,-.95,.86,0,dark);box(.04,.04,.74,.95,.86,0,dark);
const TX=.17,TXR=.76,TZ=.17; /* deck cut-out for the measuring tank */
box(TX+.975,.04,.8,(-.975+TX)/2,.88,0,deckM);box(.975-TXR,.04,.8,(TXR+.975)/2,.88,0,deckM);box(TXR-TX,.04,.4-TZ,(TX+TXR)/2,.88,(TZ+.4)/2,deckM);box(TXR-TX,.04,.4-TZ,(TX+TXR)/2,.88,-(TZ+.4)/2,deckM);
/* sump */
const sump=new THREE.Mesh(new THREE.BoxGeometry(.85,.32,.6),glassM());sump.position.set(.405,.27,0);sump.renderOrder=3;sc.add(sump);
(function(){const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.85,.32,.6)),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.set(.405,.27,0);sc.add(e)})();
const sumpW=add(ubox(waterM()));sumpW.position.set(.405,.11,0);
box(.85,.012,.6,.405,.436,0,mat(0xc9d3dc,.6,.2));
/* pump and motor */
box(.34,.06,.2,-.66,.14,0,dark);cyl(.10,.10,.10,-.50,.27,0,blue,null,0,Math.PI/2);cyl(.085,.085,.28,-.69,.27,0,mat(0x2e7dd1,.5,.3),null,0,Math.PI/2);
for(let i=0;i<6;i++)cyl(.09,.09,.006,-.57-i*.043,.27,0,mat(0x1a4f8a,.5,.4),null,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(-.85,.27,0);sc.add(fan);cyl(.012,.012,.03,0,0,0,steel,fan,0,Math.PI/2);[0,1,2,3].forEach(k=>{const b=box(.012,.13,.012,0,0,0,mat(0x222a33),fan);b.rotation.x=k*Math.PI/4});
cyl(.095,.095,.008,-.835,.27,0,mat(0x5a6877,.6,.3),null,0,Math.PI/2);
/* pipes */
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.35,shininess:100,depthWrite:false}),FLOWS=[];
function pipe(pts,r,vel,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i]);s.renderOrder=2}
 const inner=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r*.8,10,false),new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:0,depthWrite:false})));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.012})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,ph:Math.random(),vel,r,inner});return path}
pipe([[.02,.27,0],[-.45,.27,0]],.022,()=>S.Qp/1000/(Math.PI*.022*.022),20);
pipe([[-.50,.37,0],[-.50,.37,-.28],[-.50,1.22,-.28],[-.40,1.22,-.28],[-.40,1.22,0],[-.40,1.10,0]],.016,()=>S.Qf/1000/(Math.PI*.016*.016),32);
pipe([[.40,.60,0],[.40,.38,0]],.02,()=>S.Qd/1000/(Math.PI*.02*.02),10);
[[-.50,.90,-.28]].forEach(p=>cyl(.03,.03,.02,p[0],p[1],p[2],steel));
/* flow control valve */
const vBody=add(new THREE.Mesh(new THREE.SphereGeometry(.05,20,20),mat(0x37474f,.4,.6)));vBody.position.set(-.50,1.05,-.28);vBody.castShadow=true;
cyl(.012,.012,.08,-.50,1.11,-.28,steel);const wheel=new THREE.Group();wheel.position.set(-.50,1.16,-.28);sc.add(wheel);
const tor=new THREE.Mesh(new THREE.TorusGeometry(.065,.009,8,24),red);tor.rotation.x=Math.PI/2;wheel.add(tor);wheel.add(new THREE.Mesh(new THREE.BoxGeometry(.13,.009,.012),red));const sp2=new THREE.Mesh(new THREE.BoxGeometry(.012,.009,.13),red);wheel.add(sp2);
/* nozzle, jet and channel */
cyl(.016,.008,.03,-.40,1.085,0,steel);
const jet=add(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,12),waterM()));jet.visible=false;
const CHY=.965,CH0=-.55,CH1=.28;
box(CH1-CH0,.01,.2,(CH0+CH1)/2,CHY-.005,0,mat(0xcfd8df,.5,.3));box(CH1-CH0,.06,.012,(CH0+CH1)/2,CHY+.03,.106,mat(0xcfd8df,.5,.3));box(CH1-CH0,.06,.012,(CH0+CH1)/2,CHY+.03,-.106,mat(0xcfd8df,.5,.3));box(.012,.06,.2,CH0,CHY+.03,0,mat(0xcfd8df,.5,.3));
[-.45,.10].forEach(x=>[-.09,.09].forEach(z=>box(.02,.065,.02,x,.9325,z,dark)));
const chW=add(ubox(waterM()));chW.position.set(CH0/2+CH1/2,CHY,0);chW.scale.set(CH1-CH0-.03,.001,.19);
const stream=add(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,12),waterM()));stream.visible=false;
const chFlow=(function(){const N=26,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;return{o,N,ph:Math.random(),seed:Array.from({length:N},()=>Math.random()*2-1)}})();
/* measuring tank (rebuilt when its size changes) */
const CX=.40,Y0=.60;let tankG=null,tW,sW,tkH=.333,sightW;
function scaleTex(H){const c=document.createElement('canvas');c.width=128;c.height=900;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,128,900);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 for(let i=0;i<=P.cap;i++){const y=890-i/P.cap*880,mj=i%5===0;x.lineWidth=mj?3:1.4;x.beginPath();x.moveTo(0,y);x.lineTo(mj?58:34,y);x.stroke();if(mj&&i>0)x.fillText(i,64,y)}x.font='bold 26px sans-serif';x.fillText('L',64,16);return new THREE.CanvasTexture(c)}
function holesTex(){const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle='#8a97a5';x.fillRect(0,0,256,256);x.globalCompositeOperation='destination-out';for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.beginPath();x.arc(16+i*32,16+j*32,8,0,6.283);x.fill()}return new THREE.CanvasTexture(c)}
function buildTank(){
 if(tankG){sc.remove(tankG);tankG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 tankG=new THREE.Group();sc.add(tankG);const L=P.TL/1000,B=P.TB/1000,H=P.cap/1000/(L*B);tkH=H;
 const gl=new THREE.Mesh(new THREE.BoxGeometry(L,H,B),glassM());gl.position.set(CX,Y0+H/2,0);gl.renderOrder=3;tankG.add(gl);
 const ed=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L,H,B)),new THREE.LineBasicMaterial({color:0x5b6f80}));ed.position.copy(gl.position);tankG.add(ed);
 const pl=new THREE.Mesh(new THREE.BoxGeometry(L+.02,.012,B+.02),dark);pl.position.set(CX,Y0-.006,0);tankG.add(pl);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(a=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.02,Y0-.436,.02),dark);p.position.set(CX+a[0]*(L/2-.01),(Y0+.436)/2,a[1]*(B/2-.01));tankG.add(p)});
 tW=ubox(waterM());tW.position.set(CX,Y0+.002,0);tW.scale.set(L-.008,.001,B-.008);tankG.add(tW);
 const bm=new THREE.MeshBasicMaterial({map:holesTex(),transparent:true,side:THREE.DoubleSide,alphaTest:.3}),bf=new THREE.Mesh(new THREE.PlaneGeometry(B-.02,H*.78),bm);bf.rotation.y=Math.PI/2;bf.position.set(CX-L/2+.14,Y0+.03+H*.39,0);tankG.add(bf);
 const sx=CX+L/2+.05,sz=.10;
 const tube=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,H,12),glassM());tube.position.set(sx,Y0+H/2,sz);tube.renderOrder=3;tankG.add(tube);
 const hc=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.05,10),steel);hc.rotation.z=Math.PI/2;hc.position.set(CX+L/2+.025,Y0+.012,sz);tankG.add(hc);
 sightW=ubox(waterM());sightW.geometry.dispose();sightW.geometry=new THREE.CylinderGeometry(.0065,.0065,1,10);sightW.geometry.translate(0,.5,0);sightW.position.set(sx,Y0,sz);sightW.scale.set(1,.001,1);tankG.add(sightW);
 const pm=new THREE.Mesh(new THREE.PlaneGeometry(.075,H),new THREE.MeshBasicMaterial({map:scaleTex(H)}));pm.position.set(sx+.05,Y0+H/2,sz);tankG.add(pm);
 /* dump valve and its drain pipe */
 }
buildTank();
const dumpG=new THREE.Group();dumpG.position.set(CX,.50,0);sc.add(dumpG);dumpG.add(new THREE.Mesh(new THREE.SphereGeometry(.035,16,16),mat(0x37474f,.4,.6)));const lever=new THREE.Mesh(new THREE.BoxGeometry(.1,.012,.014),red);lever.position.x=.05;dumpG.add(lever);
/* electrical panel */
cyl(.03,.03,1.0,-1.25,.5,.0,dark);box(.5,.02,.4,-1.25,.01,0,dark);box(.34,.37,.09,-1.25,1.2,0,mat(0x2b3642,.6,.3));
const pc=document.createElement('canvas');pc.width=272;pc.height=300;const pg=pc.getContext('2d'),pTex=new THREE.CanvasTexture(pc);
(function(){const m=new THREE.Mesh(new THREE.PlaneGeometry(.31,.34),new THREE.MeshBasicMaterial({map:pTex}));m.position.set(-1.25,1.2,.046);sc.add(m)})();
const knob=new THREE.Group();knob.position.set(-1.25,1.09,.06);sc.add(knob);cyl(.025,.025,.02,0,0,0,steel,knob,Math.PI/2);(function(){const m=new THREE.Mesh(new THREE.BoxGeometry(.004,.02,.012),red);m.position.set(0,.014,.012);knob.add(m)})();
/* work bench with stopwatch and jug */
box(.9,.04,.6,1.58,.75,-.05,mat(0x8a6a44,.7));[[-.4,-.25],[.4,-.25],[-.4,.25],[.4,.25]].forEach(a=>box(.04,.73,.04,1.58+a[0],.365,-.05+a[1],dark));
const sw=new THREE.Group();sw.position.set(1.42,.83,.05);sw.rotation.x=-.9;sc.add(sw);cyl(.05,.05,.02,0,0,0,mat(0x222a33,.4,.5),sw,Math.PI/2);cyl(.009,.009,.03,0,.065,0,steel,sw);
const swc=document.createElement('canvas');swc.width=128;swc.height=128;const swg=swc.getContext('2d'),swTex=new THREE.CanvasTexture(swc);(function(){const m=new THREE.Mesh(new THREE.CircleGeometry(.043,24),new THREE.MeshBasicMaterial({map:swTex}));m.position.set(0,0,.0115);sw.add(m)})();
const jugM=new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.35,depthWrite:false});cyl(.055,.05,.16,1.75,.85,-.05,jugM);cyl(.048,.045,.06,1.75,.82,-.05,waterM());box(.2,.012,.14,1.62,.776,-.2,mat(0xfaf3d6,.9));
(function(){const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#f2c200';x.fillRect(0,0,256,160);x.fillStyle='#111';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText('CAUTION',128,60);x.font='bold 26px sans-serif';x.fillText('WET FLOOR',128,100);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.26,.16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(-.5,.1,.9);m.rotation.x=-.25;sc.add(m)})();
/* labels with leader lines */
const LABS=[];
function lab(t,a,p,w){w=w||.44;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;sc.add(ln);LABS.push(s,ln)}
lab('SUMP TANK (160 L)',[.62,.20,.30],[1.15,.22,.52]);lab('CENTRIFUGAL PUMP',[-.50,.20,.10],[-.42,.04,.55]);lab('MOTOR',[-.72,.22,.09],[-.92,.12,.55],.3);
lab('SUPPLY PIPE',[-.50,.80,-.28],[-.95,.68,-.45],.34);lab('FLOW CONTROL VALVE',[-.50,1.05,-.28],[-.95,1.30,-.45]);lab('DELIVERY NOZZLE',[-.40,1.085,0],[-.08,1.34,-.05]);
lab('RETURN CHANNEL',[-.20,.97,.10],[-.22,.72,.50]);lab('STILLING BAFFLE',[.34,.85,0],[.14,1.46,-.1]);lab('MEASURING TANK',[.55,.80,.15],[.62,1.40,0]);
lab('SIGHT TUBE & SCALE',[.70,.82,.10],[.98,1.02,.5]);lab('DUMP VALVE',[.43,.50,.0],[.98,.60,.5],.32);lab('CONTROL PANEL',[-1.25,1.38,.05],[-1.25,1.68,.1],.4);lab('STOPWATCH',[1.42,.88,.05],[1.55,1.22,-.1],.3);
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- 3D update ---------- */
const clock=new THREE.Clock();let fanRot=0,lastPanel=0;
function update3D(dt){
 const s=S,showFlow=$('chkFlow').checked,L=P.TL/1000,B=P.TB/1000;
 const sh=clamp(s.sump/1000/(.85*.6),.0005,.32);sumpW.scale.set(.84,sh,.59);
 const th=clamp(s.tankV/1000/P.A,.0005,tkH);tW.scale.set(L-.008,th,B-.008);sightW.scale.set(1,th,1);
 fanRot+=s.omega/100*18*dt;fan.rotation.x=fanRot;
 wheel.rotation.y=-(s.v/100)*Math.PI*3;knob.rotation.z=-(s.n/100)*Math.PI*1.5+Math.PI*.75;dumpG.rotation.z=s.dump?0:Math.PI/2;
 FLOWS.forEach(f=>{const v=f.vel(),q=Math.abs(v)>1e-4;f.o.visible=q&&showFlow;f.inner.material.opacity=q?.5:0;if(!q)return;f.ph=(f.ph+clamp(v,0,3)*dt/f.len)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true});
 const Q=s.Qf,flow=Q>.01;jet.visible=flow;if(flow){const r=.0035+.0035*Math.sqrt(Q/.6);jet.scale.set(r,.10,r);jet.position.set(-.40,1.02,0)}
 const dh=flow?.004+.012*Math.min(1,Q/.6):0;chW.scale.y=Math.max(dh,.0005);chW.visible=flow;
 const wl=Y0+th,fallH=Math.max(CHY-wl,.001);stream.visible=flow;if(flow){const r=.003+.004*Math.sqrt(Q/.6);stream.scale.set(r,fallH,r);stream.position.set(CH1-.01,wl+fallH/2,0)}
 chFlow.o.visible=flow&&showFlow;if(flow&&showFlow){chFlow.ph=(chFlow.ph+(.15+Q*.2)*dt/(CH1-CH0))%1;const a=chFlow.o.geometry.attributes.position;for(let k=0;k<chFlow.N;k++){const u=(chFlow.ph+k/chFlow.N)%1;a.array[k*3]=-.40+u*(CH1+.40);a.array[k*3+1]=CHY+dh+.002;a.array[k*3+2]=chFlow.seed[k]*.085}a.needsUpdate=true}
}
function drawPanel(){const g=pg,s=S;g.fillStyle='#e8edf2';g.fillRect(0,0,272,300);g.fillStyle='#14202e';g.font='bold 17px sans-serif';g.textAlign='center';g.fillText('HYDRAULIC BENCH',136,24);
 g.fillStyle='#0f1f14';g.fillRect(16,36,240,104);g.fillStyle='#7dffa0';g.font='bold 22px monospace';g.textAlign='left';g.fillText('Q '+s.Qf.toFixed(3)+' L/s',26,66);g.fillText('N '+s.omega.toFixed(0)+' %',26,96);g.font='bold 16px monospace';g.fillText(s.tripped?'TRIPPED':s.pumpOn?'PUMP RUN':'PUMP STOP',26,126);
 [['RUN',s.pumpOn&&!s.tripped,'#2fbf5f'],['FAULT',s.tripped,'#e53935'],['DUMP',!s.dump,'#f2a900']].forEach((a,i)=>{const x=50+i*86;g.fillStyle=a[1]?a[2]:'#7b8794';g.beginPath();g.arc(x,176,14,0,6.283);g.fill();g.fillStyle='#14202e';g.font='bold 13px sans-serif';g.textAlign='center';g.fillText(a[0],x,208)});
 g.font='bold 14px sans-serif';g.fillText('PUMP SPEED',136,262);pTex.needsUpdate=true}
function drawSw(){const g=swg,t=S.tm.t;g.fillStyle='#f4f6f8';g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='bold 30px monospace';g.textAlign='center';g.fillText(t.toFixed(2),64,70);g.font='14px sans-serif';g.fillText(S.tm.run?'RUN':'STOP',64,100);swTex.needsUpdate=true}

/* ---------- camera views ---------- */
const VW={ov:[[.15,1.5,4.2],[-.05,.72,0]],pump:[[-.6,.62,1.55],[-.5,.28,0]],valve:[[-.4,1.4,1.4],[-.45,1.1,-.1]],tank:[[.6,1.25,1.5],[.4,.85,0]],sight:[[.8,.95,1.0],[.68,.8,.1]],panel:[[-1.15,1.3,1.5],[-1.25,1.2,0]],top:[[0,4.2,.6],[0,.8,0]]};let tw=null;
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(...VW[k][0]),new V3(...VW[k][1])),t1:new V3(...VW[k][1]),t:0}}
$('views').onclick=e=>{if(e.target.dataset.v)go(e.target.dataset.v)};

/* ---------- tables, statistics and validation ---------- */
function fmtV(v){return String(+v.toFixed(7))}
function renderTable(){const rows=DS[ds],st=stats(rows,P.uV/1000,P.ut),ck=ds==='orig'?checkRows(rows,P.tol):[],orig=ds==='orig';
 $('dsName').textContent=DSN[ds]+(rows.length?' — select a row to use it with “Set bench to reproduce selected trial”.':'');
 $('th').innerHTML='<tr>'+['Trial','V (m³)','V (L)','t (s)'].concat(orig?['Reported Q (m³/s)']:[]).concat(['Q = V/t (m³/s)','Q (L/s)','Q (L/min)'],orig?['Calc − reported (m³/s)']:[],['Deviation from mean (%)','u(Q) (%)'],orig?['Check']:[],ds==='orig'?[]:['']).map(h=>'<th>'+h+'</th>').join('')+'</tr>';
 if(!rows.length){$('tb').innerHTML='<tr><td colspan="12" style="text-align:left;color:var(--mu)">No readings in this data set yet.</td></tr>';$('stats').innerHTML='';return}
 $('tb').innerHTML=rows.map((r,i)=>{const q=st.Q[i],c=ck[i],v=[i+1,fmtV(r.V),(r.V*1000).toFixed(3),r.t.toFixed(2)];if(orig)v.push(r.Qr.toFixed(5));v.push(q.toFixed(6),(q*1000).toFixed(4),(q*60000).toFixed(2));if(orig)v.push(sci(c.d,2));v.push(st.dev[i].toFixed(2),(st.uq[i]/q*100).toFixed(2));
  if(orig)v.push(c.bad?'<span class="chip bad">Check</span>':'<span class="chip ok">OK</span>');if(!orig)v.push('<button data-del="'+i+'">Remove</button>');
  return'<tr data-i="'+i+'" class="'+(i===sel?'sel':'')+'">'+v.map(a=>'<td>'+a+'</td>').join('')+'</tr>'}).join('');
 const kv=[['Number of trials',st.n],['Mean Q (V/t), m³/s',st.mean.toFixed(8)],['Mean Q, L/s',(st.mean*1000).toFixed(4)],['Mean Q, L/min',(st.mean*60000).toFixed(2)],['Sample standard deviation, m³/s',sci(st.sd,3)],['Coefficient of variation',st.cv.toFixed(2)+' %'],['Spread (max − min) / mean',st.spread.toFixed(2)+' %'],['Mean collection time',st.tm.toFixed(3)+' s'],['Mean collected volume',(st.Vm*1000).toFixed(3)+' L'],['Pooled ΣV / Σt, m³/s',st.pooled.toFixed(8)],['Standard error of mean',sci(st.se,3)],['Mean Q with uncertainty',st.mean.toFixed(6)+' ± '+st.uc.toFixed(6)+' m³/s']];
 $('stats').innerHTML=kv.map(a=>'<div><span>'+a[0]+'</span><b>'+a[1]+'</b></div>').join('');
 renderValid(st,ck)}
function renderValid(st,ck){const el=$('valid');
 if(ds!=='orig'){el.innerHTML='<div class="okbox">Reported-value validation applies to the original report data set. Readings in this data set are calculated directly from the entered volume and time.</div>';return}
 const bad=ck.map((c,i)=>c&&c.bad?i:-1).filter(i=>i>=0);let h='';
 if(bad.length){h+='<div class="note"><b>Reported flow rate differs from V / t.</b> '+bad.map(i=>'Trial '+(i+1)+': reported '+ORIG[i].Qr.toFixed(5)+' m³/s, calculated '+(ORIG[i].V/ORIG[i].t).toFixed(6)+' m³/s (difference '+sci(ck[i].d,2)+' m³/s)').join('; ')+'. The tolerance for rounding is ±'+sci(P.tol,1)+' m³/s.'+(bad.every(i=>ck[i].d>0)?' Each reported value is lower than the calculated value, which is consistent with the digits having been truncated instead of rounded in the report. The original readings are kept unchanged.':' The original readings are kept unchanged.')+'</div>'}
 else h+='<div class="okbox">All reported flow rates agree with V / t within the rounding tolerance of ±'+sci(P.tol,1)+' m³/s.</div>';
 const mr=ORIG.reduce((a,r)=>a+r.Qr,0)/ORIG.length,dm=Math.abs(st.mean-REP_AVG);
 h+='<div class="'+(dm<5e-9?'okbox':'note')+'">Report average flow rate: '+REP_AVG.toFixed(8)+' m³/s. Mean of V / t: '+st.mean.toFixed(8)+' m³/s'+(dm<5e-9?' — they agree, so the report average was calculated from the unrounded V / t.':' — they differ by '+sci(dm,2)+' m³/s.')+' Mean of the five reported Q values: '+mr.toFixed(8)+' m³/s ('+(mr<st.mean?'lower':'higher')+' by '+sci(Math.abs(mr-st.mean),2)+' m³/s).</div>';el.innerHTML=h}
function renderLast(){const l=S.last,el=$('last');if(!l){el.textContent='No timed collection yet. Start the timer, or use Auto collect.';return}
 const q=l.V/l.t;el.innerHTML='<div class="kv"><div><span>Collected volume</span><b>'+l.Vl.toFixed(3)+' L ('+fmtV(l.V)+' m³)</b></div><div><span>Collection time</span><b>'+l.t.toFixed(2)+' s</b></div><div><span>Q = V / t</span><b>'+q.toFixed(6)+' m³/s</b></div><div><span>Q</span><b>'+(q*1000).toFixed(4)+' L/s · '+(q*60000).toFixed(2)+' L/min</b></div></div>'+(l.rec?'<div class="sub" style="margin-top:6px">Stored as trial '+l.rec+' in “My recorded trials”.</div>':'<div class="row"><button id="brec">Add this reading to my recorded trials</button></div>')}
function recordLast(){const l=S.last;if(!l||l.rec||l.V<=0||l.t<=0)return;DS.sess.push({V:l.V,t:l.t});l.rec=DS.sess.length;if(ds==='sess')renderTable();renderChart();renderLast()}

/* ---------- dashboard ---------- */
function dash(){const s=S,Q=s.Qf/1000,A=Math.PI*(P.D/1000)*(P.D/1000)/4,v=A>0?Q/A:0,hv=v*v/(2*P.g),st=stats(DS[ds],P.uV/1000,P.ut),th=s.tankV/1000/P.A*1000;
 const r=[['Pump',s.tripped?'Tripped (low sump level)':s.pumpOn?'Running':(s.omega>1?'Stopping':'Stopped')],['Pump speed, actual / set',s.omega.toFixed(0)+' % / '+s.n+' %'],['Flow control valve',s.v+' % open'],['Dump valve',s.dump?'Open':'Closed'],
 ['Flow rate Q',Q.toFixed(6)+' m³/s'],['Flow rate Q',(Q*1000).toFixed(4)+' L/s'],['Flow rate Q',(Q*60000).toFixed(2)+' L/min'],
 ['Velocity at D = '+P.D+' mm (assumed)',v.toFixed(3)+' m/s'],['Velocity head V²/2g',(hv*1000).toFixed(2)+' mm'],
 ['Timer',s.tm.run?'Running':(s.auto==='flush'?'Waiting (flushing tank)':'Stopped')],['Collection time',s.tm.t.toFixed(2)+' s'],['Collected volume',s.tm.coll.toFixed(3)+' L'],
 ['Measuring tank level',th.toFixed(1)+' mm · '+s.tankV.toFixed(2)+' L · '+(s.tankV/P.cap*100).toFixed(0)+' %'],['Sump water',s.sump.toFixed(1)+' L · '+(s.sump/P.sumpCap*100).toFixed(0)+' %'],
 ['Average Q, '+(ds==='orig'?'report data':ds==='sess'?'recorded trials':'custom readings'),st?st.mean.toFixed(8)+' m³/s':'—'],['Average Q',st?(st.mean*1000).toFixed(4)+' L/s ('+(st.mean*60000).toFixed(2)+' L/min)':'—']];
 $('dash').innerHTML=r.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');$('msg').textContent=s.msg||'';
 $('hT').textContent=s.tm.t.toFixed(2)+' s';$('hV').textContent=s.tm.coll.toFixed(3)+' L';$('hQ').textContent=(Q*1000).toFixed(3)+' L/s'}

/* ---------- graphs ---------- */
const TN={1:'Flow rate vs trial',2:'Collection time vs trial',3:'Collected volume vs time',4:'Average flow rate comparison',5:'Experimental vs simulated discharge',6:'Pump model (simulated bench)'};
$('tabs').innerHTML=Object.keys(TN).map(k=>'<button data-t="'+k+'" class="'+(k==1?'on':'')+'">'+TN[k]+'</button>').join('');
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;tab=+t;[...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t===t));renderChart()};
function renderChart(){if(CH){CH.destroy();CH=null}liveIdx=-1;const rows=DS[ds],st=stats(rows,P.uV/1000,P.ut),cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const names=rows.map((_,i)=>'Trial '+(i+1)),sh=ds==='orig'?'Original report':ds==='sess'?'Recorded':'Custom',C={a:'#4aa3ff',b:'#2fbf7f',o:'#ff9f1c',p:'#b57bff',r:'#e0457b'};let cfg;
 if(tab===6){const ds6=[30,50,75,100].map((v,i)=>({label:'Valve '+v+' % open',data:[{x:0,y:0},{x:100,y:pumpQ(100,v)}],showLine:true,pointRadius:0,borderWidth:2,borderColor:['#8fb8e8','#4aa3ff','#2f7fd6','#1b5aa8'][i]}));
  ds6.push({label:'Present bench setting',data:[{x:S.n,y:pumpQ(S.n,S.v)}],pointRadius:7,backgroundColor:C.r,showLine:false});
  if(st)ds6.push({label:'Mean experimental Q',data:[{x:0,y:st.mean*1000},{x:100,y:st.mean*1000}],showLine:true,pointRadius:0,borderDash:[6,4],borderColor:C.o,borderWidth:2});
  cfg={type:'scatter',data:{datasets:ds6},options:base('Pump speed (%)','Flow rate Q (L/s)')}}
 else if(!st){cfg={type:'bar',data:{labels:[],datasets:[]},options:base('','')}}
 else if(tab===1){const o=base('Trial','Q (×10⁻⁴ m³/s)');o.scales.y.min=Math.max(0,st.min*.8*1e4);
  const d=[{type:'bar',label:'Q = V/t ('+sh+')',data:st.Q.map(q=>q*1e4),backgroundColor:C.a},{type:'line',label:'Mean Q',data:st.Q.map(()=>st.mean*1e4),pointRadius:0,borderDash:[6,4],borderColor:C.b,borderWidth:2}];
  if(ds==='orig')d.splice(1,0,{type:'line',label:'Reported Q',data:rows.map(r=>r.Qr*1e4),showLine:false,pointRadius:6,backgroundColor:C.o});cfg={data:{labels:names,datasets:d},options:o}}
 else if(tab===2){const o=base('Trial','Collection time t (s)');o.scales.y.min=Math.max(0,Math.min(...rows.map(r=>r.t))*.8);
  cfg={data:{labels:names,datasets:[{type:'bar',label:'t ('+sh+')',data:rows.map(r=>r.t),backgroundColor:C.p},{type:'line',label:'Mean t',data:rows.map(()=>st.tm),pointRadius:0,borderDash:[6,4],borderColor:C.b,borderWidth:2}]},options:o}}
 else if(tab===3){const mt=Math.max(...rows.map(r=>r.t),trace.length?trace[trace.length-1].x:0),dd=rows.map((r,i)=>({label:'Trial '+(i+1),data:[{x:0,y:0},{x:r.t,y:r.V*1000}],showLine:true,pointRadius:3,borderWidth:1.5}));
  dd.push({label:'Mean slope (Q̄)',data:[{x:0,y:0},{x:mt,y:st.mean*mt*1000}],showLine:true,pointRadius:0,borderDash:[6,4],borderColor:C.b,borderWidth:2.5});
  liveIdx=dd.length;dd.push({label:'Present collection',data:trace.slice(),showLine:true,pointRadius:0,borderColor:C.r,borderWidth:2});cfg={type:'scatter',data:{datasets:dd},options:base('Time t (s)','Collected volume V (L)')}}
 else if(tab===4){const L=[],V=[],K=[];if(ds==='orig'){L.push('Report (stated)');V.push(REP_AVG);K.push(C.o);L.push('Mean of reported Q');V.push(ORIG.reduce((a,r)=>a+r.Qr,0)/ORIG.length);K.push('#d4a017')}
  L.push('Mean of V/t');V.push(st.mean);K.push(C.a);L.push('Pooled ΣV/Σt');V.push(st.pooled);K.push(C.b);if(S.Qf>.01){L.push('Bench now');V.push(S.Qf/1000);K.push(C.r)}
  const o=base('','Q (×10⁻⁴ m³/s)');o.scales.y.min=Math.min(...V)*.85e4;o.plugins.legend.display=false;cfg={type:'bar',data:{labels:L,datasets:[{data:V.map(v=>v*1e4),backgroundColor:K}]},options:o};
  $('cmpTxt').innerHTML='<table><tr><th>Quantity</th><th>Q (m³/s)</th><th>Q (L/s)</th></tr>'+L.map((l,i)=>'<tr><td>'+l+'</td><td>'+V[i].toFixed(8)+'</td><td>'+(V[i]*1000).toFixed(5)+'</td></tr>').join('')+'</table>'}
 else{const sim=pumpQ(S.n,S.v)/1000,d=[{type:'line',label:'Experimental Q = V/t ('+sh+')',data:st.Q.map(q=>q*1e4),borderColor:C.a,backgroundColor:C.a,pointRadius:6,borderWidth:1.5,tension:0},{type:'line',label:'Simulated bench, present setting',data:st.Q.map(()=>sim*1e4),pointRadius:0,borderDash:[6,4],borderColor:C.b,borderWidth:2}];
  if(ds!=='sess'&&DS.sess.length)d.push({type:'line',label:'Recorded from bench',data:DS.sess.map(r=>r.V/r.t*1e4),borderColor:C.o,backgroundColor:C.o,pointRadius:6,showLine:false});
  const o=base('Trial','Q (×10⁻⁴ m³/s)');o.scales.y.min=Math.max(0,Math.min(st.min,sim||st.min)*.8*1e4);cfg={data:{labels:ds!=='sess'&&DS.sess.length?Array.from({length:Math.max(rows.length,DS.sess.length)},(_,i)=>'Trial '+(i+1)):names,datasets:d},options:o}}
 if(tab!==4||!st)$('cmpTxt').innerHTML='';if(!cfg.type)cfg.type='bar';CH=new Chart($('ch'),cfg)}

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('');PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const old={TL:P.TL,TB:P.TB,cap:P.cap,fill:P.fill,sumpCap:P.sumpCap};let bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});
 $('pmsg').textContent=bad.length?'Value outside the allowed range was ignored: '+bad.join(', ')+'.':'';P.A=P.TL*P.TB/1e6;PH.Qmax=P.Qmax;PH.c=P.c;
 const geo=old.TL!==P.TL||old.TB!==P.TB||old.cap!==P.cap||old.fill!==P.fill||old.sumpCap!==P.sumpCap;if(geo){buildTank();resetRig()}renderTable();renderChart();dash()}

/* ---------- bench actions ---------- */
function syncUI(){$('sn').value=S.n;$('snv').textContent=S.n+' %';$('sv').value=S.v;$('svv').textContent=S.v+' %';$('tgt').value=S.target;$('bdump').textContent='Dump valve: '+(S.dump?'open':'closed');$('bdump').classList.toggle('on',!S.dump);$('bpon').classList.toggle('on',S.pumpOn);$('bpoff').classList.toggle('on',!S.pumpOn);$('bauto').classList.toggle('on',!!S.auto);$('bts').disabled=S.tm.run;$('btp').disabled=!S.tm.run;$('dsSel').value=ds}
function resetRig(){S=mkRig(PP());S.autoStop=$('chkAuto').checked;trace=[];handled=0;syncUI();renderLast();renderChart()}
function pumpOn(){if(S.sump<PH.trip){S.msg='Cannot start: not enough water in the sump.';return}S.tripped=false;S.pumpOn=true;S.msg=''}
$('bpon').onclick=()=>{pumpOn();syncUI()};$('bpoff').onclick=()=>{S.pumpOn=false;S.auto=null;syncUI()};
$('bdump').onclick=()=>{S.dump=!S.dump;syncUI()};$('sn').oninput=e=>{S.n=+e.target.value;syncUI()};$('sv').oninput=e=>{S.v=+e.target.value;syncUI()};
$('tgt').onchange=e=>{S.target=clamp(+e.target.value||5,.5,Math.min(35,P.cap-1));syncUI()};document.querySelectorAll('[data-t]').forEach(b=>{if(b.closest('.chw')||b.parentNode.id==='tabs')return;b.onclick=()=>{S.target=clamp(+b.dataset.t,.5,P.cap-1);syncUI()}});
$('chkAuto').onchange=e=>{S.autoStop=e.target.checked};$('tsc').onchange=()=>{};
$('bts').onclick=()=>{if(S.full){S.msg='Measuring tank is full. Open the dump valve first.';return}S.auto=null;if(S.dump)S.msg='The dump valve is open: water is returning to the sump. Close it to collect water.';else S.msg='';startTimer(S,false);trace=[];syncUI()};
$('btp').onclick=()=>{if(S.tm.run){stopTimer(S,PP(),false);syncUI()}};
$('bauto').onclick=()=>{if(S.auto){S.auto=null;S.msg='Auto collect cancelled.';syncUI();return}if(S.v<=0||S.n<=0){S.msg='Set a pump speed and valve opening above zero before using Auto collect.';return}if(S.tm.run)stopTimer(S,PP(),false);pumpOn();S.dump=true;S.auto='flush';S.wait=0;S.msg='Flushing the measuring tank, then closing the dump valve and starting the timer.';trace=[];syncUI()};
$('brst').onclick=resetRig;
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderTable();renderChart();dash()};
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r){S.msg='Select a trial in the table first.';return}const Q=r.V/r.t*1000;S.v=85;S.n=+matchSpeed(Q,85).toFixed(1);S.target=clamp(+(r.V*1000).toFixed(2),.5,P.cap-1);S.msg='Bench set to trial '+(sel+1)+': valve 85 %, pump speed '+S.n+' %, collection volume '+S.target+' L. Use Auto collect to reproduce the reading.';syncUI()};
$('tb').onclick=e=>{const b=e.target.closest('[data-del]');if(b){DS[ds].splice(+b.dataset.del,1);sel=0;renderTable();renderChart();return}const tr=e.target.closest('tr[data-i]');if(!tr)return;sel=+tr.dataset.i;renderTable()};
$('badd').onclick=()=>{const v=parseFloat($('cv').value),t=parseFloat($('ct').value),m=$('cmsg');if(!(v>0)||!(t>0)){m.textContent='Enter a volume and a time greater than zero.';return}if(v>200||t>3600){m.textContent='Values are outside a realistic range (V up to 200 L, t up to 3600 s).';return}DS.cust.push({V:v/1000,t});m.textContent='Reading '+DS.cust.length+' added.';$('cv').value='';$('ct').value='';ds='cust';sel=DS.cust.length-1;syncUI();renderTable();renderChart();dash()};
$('bcopy').onclick=()=>{DS.cust=ORIG.map(r=>({V:r.V,t:r.t}));ds='cust';sel=0;$('cmsg').textContent='Report volumes and times copied. Edit by removing a row and adding your own reading.';syncUI();renderTable();renderChart();dash()};
$('bclr').onclick=()=>{DS.cust=[];sel=0;renderTable();renderChart()};$('bclrs').onclick=()=>{DS.sess=[];sel=0;if(S.last)S.last.rec=0;renderTable();renderChart();renderLast()};
$('last').onclick=e=>{if(e.target.id==='brec')recordLast()};

/* ---------- main loop ---------- */
let lw=0,lh=0,acc=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=dt*(+$('tsc').value||1),n=Math.max(1,Math.ceil(sd/.05)),hh=sd/n;
 for(let i=0;i<n;i++)stepRig(S,hh,PP());
 if(S.tm.run&&(!trace.length||S.tm.t-trace[trace.length-1].x>=.25))trace.push({x:+S.tm.t.toFixed(2),y:+(S.tm.coll).toFixed(4)});
 update3D(dt*(+$('tsc').value||1));
 if(S.last&&S.last.id!==handled){handled=S.last.id;if(trace.length&&S.last.t>0)trace.push({x:S.last.t,y:S.last.Vl});if($('chkRec').checked)recordLast();else renderLast();renderChart();syncUI()}
 acc+=dt;if(acc>.15){acc=0;dash();drawSw();drawPanel();if(tab===3&&CH&&liveIdx>=0&&S.tm.run){CH.data.datasets[liveIdx].data=trace.slice();CH.update('none')}if(!S.tm.run&&S.auto!==null)syncUI()}
 rd.render(sc,cam)}
buildPars();resetRig();renderTable();dash();$('dsSel').value='orig';go('ov');tw.t=1;loop();
