/*PHYS-START*/
const PH={S:2,phiMax:.12,tauRef:.02,dumpQ:3e-3,tankCap:.012,ramp:.8};
const D2R=Math.PI/180,clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
function areaOf(dmm){return Math.PI*dmm*dmm/4e6}
/* beta = angle through which the vane turns the jet, measured from the original jet direction.
   theta = report angle: F = rho Q V (1 + cos theta), so theta = 180 - beta. */
function betaOf(type,ang,conv){if(type==='flat')return 90;if(type==='curved')return 180;return conv==='rep'?180-ang:ang}
function thetaOf(beta){return 180-beta}
function momentum(c){const A=areaOf(c.d),Q=Math.max(c.Q,0),md=c.rho*Q,V=A>0?Q/A:0,Vi=Math.sqrt(Math.max(V*V-2*c.g*c.s,0)),b=betaOf(c.type,c.ang,c.conv),Vo=c.k*Vi,
 Pin=md*Vi,Pox=md*Vo*Math.cos(b*D2R),Pr=md*Vo*Math.sin(b*D2R);
 return{A,Q,md,V,Vi,beta:b,theta:thetaOf(b),Vo,Pin,Pox,Pr,F:Pin-Pox}}
/* general vane: outgoing velocity vector (axial, radial) for any turning angle */
function outVec(Vi,k,beta){return[k*Vi*Math.cos(beta*D2R),k*Vi*Math.sin(beta*D2R)]}
/* one observation row: d (mm), th (report angle, deg), V (m3), t (s), m (kg) */
function rowCalc(r,P){const A=areaOf(r.d),Q=(r.V>0&&r.t>0)?r.V/r.t:null,v=(Q!=null&&A>0)?Q/A:null,fac=(r.th!=null&&isFinite(r.th))?1+Math.cos(r.th*D2R):null,
 Fth=(v!=null&&fac!=null)?P.rho*A*v*v*fac:null,Fmg=(r.m>0)?r.m*P.g*P.Lw/P.Lj:null;
 return{A,Q,v,v2:v!=null?v*v:null,fac,Fth,Fmg,slope:fac!=null?P.rho*A*fac:null}}
function mkRig(P){return{pump:false,valve:.5,d:8,type:'defl',ang:120,conv:'rep',m:0,Q:0,F:0,phi:0,tankV:0,dump:false,full:false,
 stopMode:'vol',stopV:.002,stopT:10,tm:{st:'idle',t:0,V:0},last:null,lastId:0,msg:'',clock:0}}
function curMom(s,P){return momentum({rho:P.rho,Q:s.Q,d:s.d,type:s.type,ang:s.ang,conv:s.conv,k:P.k,s:P.s,g:P.g})}
function balMass(s,P){return curMom(s,P).F*P.Lj/(P.g*P.Lw)}
function dFOf(s,P){const F=curMom(s,P).F;return s.m*P.g*P.Lw/P.Lj-F}
function isBal(s,P){const F=curMom(s,P).F;return F>0&&Math.abs(dFOf(s,P))<=Math.max(.01,.02*F)}
function startTimer(s,P){if(s.tm.st==='run')return false;if(s.dump){s.msg='Close the dump valve before collecting.';return false}if(!(s.Q>1e-9)){s.msg='There is no flow. Start the pump and open the valve.';return false}
 s.tankV=0;s.full=false;s.tm={st:'run',t:0,V:0};s.msg='';return true}
function finishT(s,P,V,t,end){s.lastId++;s.last={id:s.lastId,d:s.d,th:Math.round(thetaOf(betaOf(s.type,s.ang,s.conv))*10)/10,V:+(Math.round(V*1e6)/1e6).toFixed(6),t:Math.round(t*100)/100,end};s.tm={st:'idle',t:t,V:V}}
function stopTimer(s,P){if(s.tm.st==='run')finishT(s,P,s.tm.V,s.tm.t,'manual')}
function stepRig(s,dt,P){s.clock+=dt;
 const Qt=s.pump?s.valve*P.qmax:0;s.Q+=(Qt-s.Q)*(1-Math.exp(-dt/PH.ramp));if(Math.abs(Qt-s.Q)<1e-9)s.Q=Qt;
 const mo=curMom(s,P);s.F=mo.F;
 const tau=mo.F*P.Lj-s.m*P.g*P.Lw,pt=PH.phiMax*Math.tanh(tau/PH.tauRef);s.phi+=(pt-s.phi)*(1-Math.exp(-dt/.3));
 const dq=s.Q*dt;let drained=s.dump?Math.min(s.tankV+dq,PH.dumpQ*dt):0;s.tankV=Math.max(0,s.tankV+dq-drained);
 if(s.tankV>=PH.tankCap){s.tankV=PH.tankCap;if(!s.full){s.full=true;s.msg='The volumetric tank is full. Stop the collection and open the dump valve.';if(s.tm.st==='run')finishT(s,P,s.tm.V,s.tm.t,'full')}}else s.full=false;
 if(s.tm.st==='run'){const t0=s.tm.t,V0=s.tm.V;s.tm.t+=dt;s.tm.V+=dq;
  if(s.stopMode==='vol'&&s.tm.V>=s.stopV&&dq>0){const f=(s.stopV-V0)/dq;finishT(s,P,s.stopV,t0+f*dt,'vol')}
  else if(s.stopMode==='time'&&s.tm.t>=s.stopT){const f=(s.stopT-t0)/dt;finishT(s,P,V0+(s.tm.V-V0)*f,s.stopT,'time')}}}
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,rho:1000,Lj:.15,Lw:.15,s:0,k:1,qmax:4e-4};
/* original report data (never modified). d in mm, th in degrees, V in m3, t in s, m in kg */
const ORIG=[{d:8,th:120,V:.002,t:27.7,m:.490,Qr:7.2e-5,vr:1.44,v2r:2.07,Fr:.051,sx:.487,st:.0244},
 {d:8,th:120,V:.002,t:10.9,m:.981,Qr:18e-5,vr:3.6,v2r:12.9,Fr:.322,sx:.487,st:.0249},
 {d:8,th:120,V:.002,t:10.4,m:1.471,Qr:19e-5,vr:3.8,v2r:14.4,Fr:.360,sx:.487,st:.0250},
 {d:8,th:120,V:.002,t:9.13,m:1.962,Qr:21e-5,vr:4.2,v2r:17.64,Fr:.440,sx:.487,st:.0502},
 {d:8,th:120,V:.002,t:6.13,m:2.452,Qr:32e-5,vr:6.4,v2r:40.9,Fr:.020,sx:.487,st:.0502}];
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the calculated columns are recomputed from the readings.',work:'Student experimental data: an editable copy of the report table. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: trials recorded from the simulated bench (simulated values).'};
let ds='orig',sel=0,S,tab=1,CH=null,handled=0,selTab=0;
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['rho','Water density','kg/m³','asm',990,1010,1],['Lj','Lever arm of the jet force L_j','m','asm',.05,.3,.005],['Lw','Lever arm of the weight pan L_w','m','asm',.05,.3,.005],['s','Height of the vane above the nozzle (neglected in the report)','m','asm',0,.1,.005],['k','Exit-speed ratio V_out / V_in (1 = no loss on the vane)','–','asm',.5,1,.01],['qmax','Maximum flow rate of the bench (valve fully open)','m³/s','asm',1e-4,6e-4,1e-5]];

/* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.05,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.25;ct.maxDistance=10;ct.maxPolarAngle=Math.PI/2.02;
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.85));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);Object.assign(dl.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sc.add(dl);
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.2,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.74,shininess:80});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||20);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),trayM=mat(0xb9c5d0,.6,.2),blue=mat(0x1f5fa8,.5,.3),brass=mat(0xc9a24a,.4,.7);
const BT=.75,XC=.45,YN=BT+.22,YP=BT+.88,SC=PH.S;
/* room and bench */
box(12,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(12,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-6,2.2,-.5,wallM);box(.1,4.4,8,6,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Impact of a Water Jet on Vanes',50,120);x.font='34px sans-serif';x.fillText('F = ρ Q ( V in − V out cos β )',50,205);x.fillText('F exp = m g ( Lw / Lj )',50,270);x.fillText('Q = V / t     V = Q / A',50,335);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.07),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.5,2.7,-3);sc.add(m)})();
box(4.7,.06,.95,.55,BT-.03,0,wood);[[-1.7,-.42],[2.8,-.42],[-1.7,.42],[2.8,.42]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(4.6,.03,.85,.55,.25,0,dark);
/* sump tank, pump and motor */
const SX=-1.3,SZ=.5,SW=.55,SH=.4;
{const g=new THREE.Mesh(new THREE.BoxGeometry(SW,SH,SZ),glassM());g.position.set(SX,BT+SH/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const sumpW=ubox(waterM());sumpW.position.set(SX,BT+.01,0);sumpW.scale.set(SW-.02,.3,SZ-.02);sc.add(sumpW);box(SW+.04,.02,SZ+.04,SX,BT+.01,0,dark);
const pumpG=new THREE.Group();pumpG.position.set(-.92,BT+.12,.05);sc.add(pumpG);
cyl(.07,.07,.12,0,0,0,blue,pumpG,0,Math.PI/2);cyl(.09,.09,.2,.17,0,0,mat(0x2e7d32,.5,.4),pumpG,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(.29,0,0);pumpG.add(fan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.07,.012),steel);b.rotation.x=k*Math.PI/6;fan.add(b)}
box(.34,.02,.14,.08,-.095,0,dark,pumpG);
/* pipes with flow indicators */
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false}),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random()});return FLOWS[FLOWS.length-1]}
/* test chamber, nozzle */
const CHR=.12,CHH=.5;
cyl(.15,.15,.06,XC,BT+.03,0,steel);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(CHR,CHR,CHH,36,1,true),glassM());g.position.set(XC,BT+.06+CHH/2,0);g.renderOrder=3;sc.add(g)}
cyl(.14,.14,.02,XC,BT+.06+CHH+.01,0,steel);cyl(.021,.021,.03,XC,BT+.06+CHH+.01,0,dark);
const puddle=ucyl(waterM(),28);puddle.position.set(XC,BT+.061,0);puddle.scale.set(CHR-.004,.004,CHR-.004);sc.add(puddle);
cyl(.02,.02,YN-.03-(BT+.06),XC,(YN-.03+BT+.06)/2,0,steel);
const tipM=ucyl(mat(0xc9d1d9,.3,.8),20);tipM.position.set(XC,YN-.03,0);sc.add(tipM);
const ring=new THREE.Mesh(new THREE.RingGeometry(.002,.01,24),new THREE.MeshBasicMaterial({color:0x1b2a3a,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(XC,YN+.0015,0);sc.add(ring);
/* supply and drain pipes */
const supPipe=pipe([[-.8,BT+.14,0],[-.3,BT+.14,0],[-.3,BT+.045,0],[XC,BT+.045,0]],.014,()=>S&&S.Q>1e-8,34);
const valveG=new THREE.Group();valveG.position.set(-.52,BT+.14,0);sc.add(valveG);cyl(.03,.03,.09,0,0,0,red,valveG,Math.PI/2);cyl(.006,.006,.08,0,.05,0,steel,valveG);
const wheel=new THREE.Group();wheel.position.y=.095;valveG.add(wheel);cyl(.045,.045,.012,0,0,0,red,wheel);box(.09,.01,.012,0,.008,0,dark,wheel);box(.012,.01,.09,0,.008,0,dark,wheel);
const TX=2.15,TW=.6,TD=.5,TH=.46;
pipe([[XC+.14,BT+.07,0],[1.5,BT+.07,0],[1.5,BT+.66,0],[TX-.1,BT+.66,0],[TX-.1,BT+.4,0]],.014,()=>S&&S.Q>1e-8,40);
/* volumetric tank */
{const g=new THREE.Mesh(new THREE.BoxGeometry(TW,TH,TD),glassM());g.position.set(TX,BT+.02+TH/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
box(TW+.04,.02,TD+.04,TX,BT+.01,0,dark);
const tankW=ubox(waterM());tankW.position.set(TX,BT+.02,0);tankW.scale.set(TW-.02,.001,TD-.02);tankW.visible=false;sc.add(tankW);
{const c=document.createElement('canvas');c.width=120;c.height=800;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.92)';x.fillRect(0,0,120,800);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 const cap=PH.tankCap*1000;for(let L=0;L<=cap;L+=.5){const y=800-L/cap*800*(.44/TH*TH/.44),mj=L%2===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(0,y);x.lineTo(mj?46:28,y);x.stroke();if(mj&&L>0)x.fillText(L+' L',50,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.1,.44),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(TX-TW/2+.07,BT+.02+.22,TD/2+.004);sc.add(m)}
const dumpG=new THREE.Group();dumpG.position.set(TX+.2,BT+.06,TD/2+.03);sc.add(dumpG);cyl(.025,.025,.06,0,0,0,red,dumpG,Math.PI/2);const dumpH=box(.07,.014,.014,0,.04,.0,dark,dumpG);
const retPipe=pipe([[TX+.2,BT+.05,.25],[SX+.1,BT+.05,.25],[SX+.1,BT+.4,.25],[SX+.1,BT+.4,.1]],.014,()=>S&&S.dump&&S.tankV>1e-5,36);
/* stopwatch */
const sw=new THREE.Group();sw.position.set(1.15,BT+.1,.32);sw.rotation.x=-.9;sc.add(sw);cyl(.05,.05,.02,0,0,0,mat(0x222a33,.4,.5),sw,Math.PI/2);cyl(.009,.009,.03,0,.065,0,steel,sw);
const swc=document.createElement('canvas');swc.width=128;swc.height=128;const swg=swc.getContext('2d'),swTex=new THREE.CanvasTexture(swc);{const m=new THREE.Mesh(new THREE.CircleGeometry(.043,24),new THREE.MeshBasicMaterial({map:swTex}));m.position.set(0,0,.0115);sw.add(m)}
/* lever: pivot frame, beam, weight pan, counterweight, datum gauge */
const pivotG=new THREE.Group();sc.add(pivotG);
[-.2,.2].forEach(z=>box(.04,YP-BT,.04,0,(YP-BT)/2+BT,z,dark,pivotG));box(.06,.03,.46,0,BT+.015,0,dark,pivotG);cyl(.012,.012,.44,0,YP,0,steel,pivotG,Math.PI/2);
const beamG=new THREE.Group();beamG.position.y=YP;pivotG.add(beamG);
const beamM=new THREE.Mesh(new THREE.BoxGeometry(1,.03,.05).translate(.5,0,0),mat(0x5d6d7e,.4,.6));beamM.castShadow=true;beamG.add(beamM);
cyl(.032,.032,.06,-.16,.045,0,mat(0x37474f,.5,.7),beamG);cyl(.032,.032,.02,-.16,.085,0,steel,beamG);
const panG=new THREE.Group();beamG.add(panG);cyl(.07,.07,.012,0,.03,0,steel,panG);cyl(.012,.012,.04,0,.012,0,steel,panG);
const DISCS=[];for(let i=0;i<60;i++){const d=cyl(.052,.052,.0075,0,.043+i*.0082,0,mat(i%2?0x4b5563:0x6b7280,.4,.6),panG);d.visible=false;DISCS.push(d)}
const ptr=new THREE.Mesh(new THREE.ConeGeometry(.012,.05,12),red);ptr.rotation.z=Math.PI;beamG.add(ptr);
const gaugeG=new THREE.Group();sc.add(gaugeG);box(.05,.34,.01,0,0,0,mat(0xf4f6f8,.6),gaugeG);
{const c=document.createElement('canvas');c.width=64;c.height=340;const x=c.getContext('2d');x.fillStyle='#f4f6f8';x.fillRect(0,0,64,340);x.strokeStyle='#123';for(let i=-8;i<=8;i++){const y=170-i*18;x.lineWidth=i%4===0?3:1.2;x.beginPath();x.moveTo(0,y);x.lineTo(i%4===0?34:20,y);x.stroke()}x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,170);x.lineTo(64,170);x.stroke();
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.05,.34),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.z=.0056;gaugeG.add(m)}
box(.03,.3,.03,0,-.31,0,dark,gaugeG);
/* stem and vane */
const stemG=new THREE.Group();sc.add(stemG);const stemM=ucyl(steel,12);stemM.rotation.x=Math.PI;stemM.scale.set(.008,1,.008);stemG.add(stemM);
const vaneG=new THREE.Group();stemG.add(vaneG);cyl(.014,.014,.02,0,.01,0,steel,vaneG);
const vaneMat=new THREE.MeshStandardMaterial({color:0xb8c2cc,roughness:.3,metalness:.85,side:THREE.DoubleSide});
let vaneM=new THREE.Mesh(new THREE.BufferGeometry(),vaneMat),vaneKey='',rimY=0;vaneM.castShadow=true;vaneG.add(vaneM);
function vaneGeom(type,beta){const R=.06,pts=[],V2=(a,b)=>new THREE.Vector2(a,b);
 if(type==='flat'){pts.push(V2(.001,0),V2(R,0));rimY=0}
 else if(type==='curved'){for(let i=0;i<=18;i++){const a=i/18*Math.PI/2;pts.push(V2(Math.max(.001,R*Math.sin(a)),R*Math.cos(a)-R))}rimY=-R}
 else{const b=clampN(beta,12,168)*D2R;rimY=R/Math.tan(b);pts.push(V2(.001,0),V2(R,rimY))}
 return new THREE.LatheGeometry(pts,40)}
/* jet, impact spray */
const JS=16,jg=new THREE.CylinderGeometry(1,1,1,JS,1,true),jDir=[];{const pa=jg.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),h=Math.hypot(x,z)||1;jDir.push([x/h,z/h])}}
const jet=add(new THREE.Mesh(jg,new THREE.MeshPhongMaterial({color:0x6bb8ff,transparent:true,opacity:.82,shininess:120,side:THREE.DoubleSide})));jet.frustumCulled=false;jet.visible=false;
const NJ=36,jdP=new Float32Array(NJ*3),jdG=new THREE.BufferGeometry();jdG.setAttribute('position',new THREE.BufferAttribute(jdP,3));const jdots=add(new THREE.Points(jdG,new THREE.PointsMaterial({color:0xffffff,size:.007})));jdots.frustumCulled=false;let jph=0;
const NPS=320,sPos=new Float32Array(NPS*3),sVel=[],sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sPos,3));for(let i=0;i<NPS;i++){sVel.push({v:new V3(),l:-1});sPos[i*3+1]=-5}
const spray=add(new THREE.Points(sg,new THREE.PointsMaterial({color:0x9fd0ff,size:.011})));spray.frustumCulled=false;let sAcc=0;
/* force arrows */
const arF=new THREE.ArrowHelper(new V3(0,1,0),new V3(XC,BT+.5,.17),.2,0xe53935,.04,.025),arW=new THREE.ArrowHelper(new V3(0,-1,0),new V3(0,YP+.3,0),.2,0xef6c00,.04,.025);sc.add(arF);sc.add(arW);
/* lever layout (depends on the lever arms) */
let xp=XC-P.Lj*SC,Lb=.6;
function layout(){xp=XC-P.Lj*SC;Lb=Math.max(P.Lj,P.Lw)*SC+.24;pivotG.position.x=xp;beamM.position.x=-.22;beamM.scale.x=Lb+.22;panG.position.x=P.Lw*SC;ptr.position.set(Lb,-.03,.04);gaugeG.position.set(xp+Lb+.05,YP,.06);buildLabels()}
/* labels */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const px=xp+P.Lw*SC,on=$('chkLab')?$('chkLab').checked:true;
 lab('TRANSPARENT TEST CHAMBER',[XC+.1,BT+.4,.09],[XC+.55,BT+.62,.45],.6);lab('WATER JET NOZZLE',[XC,YN,.02],[XC-.55,BT+.12,.45],.5);lab('INTERCHANGEABLE VANE',[XC+.05,BT+.3,.02],[XC+.62,BT+.38,.5],.52);
 lab('LEVER (BEAM)',[xp+.2,YP,.03],[xp+.1,YP+.35,.3],.3);lab('WEIGHT PAN + MASSES',[px,YP+.06,0],[px+.35,YP+.42,.3],.52);lab('SLIDING COUNTERWEIGHT',[xp-.16,YP+.08,0],[xp-.45,YP+.32,.3],.58);lab('PIVOT + SUPPORT FRAME',[xp,YP-.1,.2],[xp-.35,YP-.4,.5],.58);
 lab('DATUM LEVEL GAUGE (SCALE)',[xp+Lb+.05,YP+.1,.06],[xp+Lb+.5,YP+.42,.3],.64);lab('FLOW CONTROL VALVE',[-.52,BT+.2,0],[-.55,BT+.55,.4],.5);lab('SUPPLY PIPE',[-.2,BT+.14,0],[-.15,BT+.42,.4],.32);
 lab('SUMP TANK',[SX,BT+.4,.25],[SX-.1,BT+.7,.45],.3);lab('CENTRIFUGAL PUMP + MOTOR',[-.8,BT+.2,.05],[-.85,BT+.5,.5],.7);lab('COLLECTION (VOLUMETRIC) TANK',[TX,BT+.5,.25],[TX,BT+.9,.45],.78);
 lab('DRAIN PIPE',[1.2,BT+.07,0],[1.2,BT+.35,.4],.28);lab('RETURN WATER PIPE',[1.3,BT+.05,.25],[1.2,BT+.3,.55],.5);lab('DUMP VALVE',[TX+.2,BT+.06,TD/2+.03],[TX+.5,BT+.3,.5],.34);lab('STOPWATCH',[1.15,BT+.12,.32],[1.1,BT+.4,.55],.32);lab('LABORATORY WORKBENCH',[2.5,BT,.4],[2.75,BT-.3,.7],.62);
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- camera ---------- */
const VIEWS={ov:[[.5,1.8,4.3],[.55,1.15,0]],ch:[[.45,1.25,1.2],[.45,1.15,0]],vane:[[.8,1.15,.6],[.45,1.08,0]],lev:[[.55,2.1,2.0],[.6,1.65,0]],col:[[2.1,1.35,1.9],[2.05,1.1,0]],pump:[[-1.05,1.3,1.8],[-1.0,1.0,0]],top:[[.5,4.7,.8],[.5,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,stKey='';const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,mo=curMom(s,P),on=$('chkFlow').checked,fa=$('chkFor').checked,Lj=P.Lj*SC;
 beamG.rotation.z=s.phi;
 const yL=YP+Lj*Math.sin(s.phi),gap=.07+1.2*P.s,Lst=Math.max(.2,YP-(YN+gap));
 stemG.position.set(XC,yL,0);stemM.scale.y=Lst;vaneG.position.y=-Lst;
 const key=s.type+'|'+(s.type==='defl'?Math.round(mo.beta):0);if(key!==vaneKey){vaneKey=key;vaneM.geometry.dispose();vaneM.geometry=vaneGeom(s.type,mo.beta)}
 const rj=Math.max(.0025,s.d/2000*1.5);tipM.scale.set(rj+.007,.03,rj+.007);ring.scale.set(rj/.01,rj/.01,1);
 const yV=yL-Lst,y0=YN+.002,jetOn=s.Q>1e-8,reach=mo.Vi>0;
 jet.visible=jetOn;jdots.visible=jetOn&&on;
 if(jetOn){let len=yV-y0;if(!reach)len*=.45;len=Math.max(len,.01);const rt=reach?Math.min(rj*1.8,rj*Math.sqrt(mo.V/mo.Vi)):rj,pa=jg.attributes.position;
  for(let i=0;i<pa.count;i++){const up=pa.getY(i)>0,r=up?rt:rj;pa.setXYZ(i,jDir[i][0]*r,up?.5:-.5,jDir[i][1]*r)}pa.needsUpdate=true;jet.position.set(XC,y0+len/2,0);jet.scale.set(1,len,1);
  jph=(jph+dt*Math.min(3,.4+mo.V*.25))%1;for(let k=0;k<NJ;k++){const f=(jph+k/NJ)%1,a=k*2.4;jdP[k*3]=XC+Math.cos(a)*rj*.55;jdP[k*3+1]=y0+len*f;jdP[k*3+2]=Math.sin(a)*rj*.55}jdG.attributes.position.needsUpdate=true}
 puddle.visible=jetOn;puddle.scale.y=.004+Math.min(.02,s.Q*40);
 /* water leaving the vane */
 if(jetOn&&reach&&on)sAcc+=dt*Math.min(260,60+Math.sqrt(s.Q*1e6)*9);else sAcc=0;
 const nn=Math.floor(sAcc);sAcc-=nn;
 for(let q=0;q<nn;q++){const i=sVel.findIndex(o=>o.l<=0);if(i<0)break;const o=sVel[i],az=Math.random()*6.283,bj=(mo.beta+(Math.random()-.5)*14)*D2R,vs=Math.min(1.7,(.5+.1*mo.Vi)*Math.max(.3,P.k));
  o.l=1.8;o.v.set(Math.cos(az)*Math.sin(bj)*vs,Math.cos(bj)*vs,Math.sin(az)*Math.sin(bj)*vs);sPos[i*3]=XC+Math.cos(az)*.055;sPos[i*3+1]=yV+rimY;sPos[i*3+2]=Math.sin(az)*.055}
 for(let i=0;i<NPS;i++){const o=sVel[i];if(o.l>0){o.l-=dt;o.v.y-=3.2*dt;let x=sPos[i*3]+o.v.x*dt,y=sPos[i*3+1]+o.v.y*dt,z=sPos[i*3+2]+o.v.z*dt;const rr=Math.hypot(x-XC,z);
   if(rr>CHR-.008){const f=(CHR-.008)/rr;x=XC+(x-XC)*f;z*=f;o.v.x*=.05;o.v.z*=.05;if(o.v.y>0)o.v.y*=.3}
   if(y>BT+.56&&o.v.y>0)o.v.y=-o.v.y*.2;if(y<BT+.065||o.l<=0){o.l=0;y=-5}sPos[i*3]=x;sPos[i*3+1]=y;sPos[i*3+2]=z}}
 sg.attributes.position.needsUpdate=true;
 /* weights and force arrows */
 const nD=Math.min(60,Math.ceil(s.m/.05-1e-9));DISCS.forEach((d,i)=>d.visible=i<nD);
 const Fe=s.m*P.g*P.Lw/P.Lj,pxw=xp+P.Lw*SC*Math.cos(s.phi),pyw=YP+P.Lw*SC*Math.sin(s.phi);
 arF.visible=fa&&mo.F>1e-4;if(arF.visible){arF.position.set(XC,yV-.01,.17);arF.setLength(clampN(.07+.05*mo.F,.07,.55),.04,.025)}
 arW.visible=fa&&Fe>1e-4;if(arW.visible){const L=clampN(.07+.05*Fe,.07,.55);arW.position.set(pxw,pyw+.06+nD*.0082+L,0);arW.setLength(L,.04,.025)}
 wheel.rotation.y=(1-s.valve)*Math.PI*1.2;dumpH.rotation.z=s.dump?Math.PI/2:0;
 pw+=((s.pump?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 const lev=s.tankV/PH.tankCap*.44;tankW.visible=lev>.001;tankW.scale.y=Math.max(.001,lev);sumpW.scale.y=clampN(.3-s.tankV/(SW*SZ),.05,.3);
 FLOWS.forEach(f=>{const vis=f.on()&&on;f.o.visible=vis;if(!vis)return;f.ph=(f.ph+dt*.35)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true})}
function drawSw(){const g=swg,t=S.tm.t,run=S.tm.st==='run';g.fillStyle='#f4f6f8';g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='bold 30px monospace';g.textAlign='center';g.fillText(t.toFixed(2),64,70);g.font='14px sans-serif';g.fillText(run?'RUN':'STOP',64,100);swTex.needsUpdate=true}

/* ---------- tables ---------- */
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,i,f,v){if(!ed)return'<td>'+(v==null?'—':v)+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
function regress(x,y){const n=x.length;if(n<3)return null;const mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)*(x[i]-mx)}return sxx>0?sxy/sxx:null}
function looksLikeWeights(D){const a=D.filter(r=>r.m>0);return a.length>=3&&a.every(r=>{const k=r.m/P.g/.05;return Math.abs(k-Math.round(k))*.05<.0015&&Math.round(k)>=1})}
function dataNotes(D){const n=[],rc=D.map(r=>rowCalc(r,P));
 const q=[];D.forEach((r,i)=>{if(r.Qr!=null&&rc[i].Q!=null){const e=(r.Qr-rc[i].Q)/rc[i].Q*100;if(Math.abs(e)>3)q.push('row '+(i+1)+': reported '+sci(r.Qr,2)+' m³/s, V/t = '+sci(rc[i].Q,3)+' m³/s')}});
 if(q.length)n.push('<b>Flow rate.</b> The reported value is lower than V/t by more than rounding ('+q.join('; ')+'), as if it had been truncated. The reported value is kept; the calculated columns use V/t.');
 const f=[];D.forEach((r,i)=>{if(r.Fr!=null&&r.v2r!=null&&rc[i].fac!=null){const Fc=P.rho*rc[i].A*r.v2r*rc[i].fac;if(Math.abs(r.Fr-Fc)/Fc>.1)f.push('row '+(i+1)+': reported F = '+r.Fr+' N, but ρA·v²(1 + cos θ) with the reported v² = '+r.v2r+' m²/s² gives '+Fc.toFixed(3)+' N')}});
 if(f.length)n.push('<b>Reported force.</b> '+f.join('; ')+'. The value is kept as reported.');
 const s=[];D.forEach((r,i)=>{if(r.st!=null&&rc[i].slope!=null&&Math.abs(r.st-rc[i].slope)/rc[i].slope>.1)s.push(i+1)});
 if(s.length)n.push('<b>Theoretical slope.</b> In row'+(s.length>1?'s ':' ')+s.join(', ')+' the reported slope ('+D[s[0]-1].st+') differs from ρA(1 + cos θ) = '+rc[s[0]-1].slope.toFixed(4)+'. The value '+D[s[0]-1].st+' equals ρA, which belongs to θ = 90° (flat plate).');
 const w=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.Fmg!=null&&o.c.Fth>0);
 if(ds!=='sess'&&w.length&&Math.min(...w.map(o=>o.c.Fmg/o.c.Fth))>5){const a=w.map(o=>o.c.Fmg),b=w.map(o=>o.c.Fth);n.push('<b>Applied mass.</b> With the mass column read in kilograms, m g L<sub>w</sub>/L<sub>j</sub> is '+Math.min(...a).toFixed(2)+' to '+Math.max(...a).toFixed(1)+' N, while the momentum equation gives '+Math.min(...b).toFixed(2)+' to '+Math.max(...b).toFixed(2)+' N ('+(Math.min(...w.map(o=>o.c.Fmg/o.c.Fth))).toFixed(0)+' to '+(Math.max(...w.map(o=>o.c.Fmg/o.c.Fth))).toFixed(0)+' times larger). The reported force column follows the momentum equation, not m g.'+(looksLikeWeights(D)?' The mass values equal 9.81 × 0.05, 0.10, 0.15, 0.20 and 0.25, so they may be weights in newtons of 50 to 250 g masses; this cannot be confirmed from the report.':'')+' The values are kept as reported.')}
 const sx=D.find(r=>r.sx!=null);if(sx){const ok=D.filter(r=>rowCalc(r,P).v2!=null&&r.m>0),b1=regress(ok.map(r=>rowCalc(r,P).v2),ok.map(r=>r.m)),fr=D.filter(r=>r.Fr!=null&&r.v2r!=null),b2=regress(fr.map(r=>r.v2r),fr.map(r=>r.Fr));if(b1!=null)n.push('<b>Experimental slope.</b> The reported experimental slope is '+sx.sx+'. A least-squares line through the tabulated data gives '+b1.toFixed(4)+' for the mass against v²'+(b2!=null?' and '+b2.toFixed(4)+' for the reported force against v²':'')+'; the value '+sx.sx+' cannot be reproduced from the table.')}
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess';$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>#</th><th>d (mm)</th><th>θ (°)</th><th>V (m³)</th><th>t (s)</th><th>m (kg)</th><th>Q calculated (m³/s)</th><th>Q reported</th><th>v calculated (m/s)</th><th>v reported</th><th>v² calculated</th><th>v² reported</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>#</th><th>F = ρAv²(1+cosθ) (N)</th><th>F reported (N)</th><th>Reported vs formula</th><th>m g L<sub>w</sub>/L<sub>j</sub> (N)</th><th>Slope ρA(1+cosθ)</th><th>Theoretical slope reported</th><th>Experimental slope reported</th></tr>';
 const rc=D.map(r=>rowCalc(r,P));
 $('tbA').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+['d','th','V','t','m'].map(f=>inCell(ed,i,f,r[f])).join('')+'<td>'+(c.Q!=null?sci(c.Q,3):'—')+'</td><td>'+(r.Qr!=null?sci(r.Qr,2):'—')+'</td><td>'+fx(c.v,3)+'</td><td>'+fx(r.vr,2)+'</td><td>'+fx(c.v2,2)+'</td><td>'+fx(r.v2r,2)+'</td>'+(del?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="13" style="text-align:left;color:var(--mu)">No readings yet. Run a timed collection on the bench.</td></tr>';
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=rc[i],Fc=(r.Fr!=null&&r.v2r!=null&&c.fac!=null)?P.rho*c.A*r.v2r*c.fac:null,dv=(r.Fr!=null&&Fc!=null)?(r.Fr-Fc)/Fc*100:null;
  return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td><td>'+fx(c.Fth,4)+'</td><td>'+fx(r.Fr,3)+'</td><td>'+(dv!=null?(dv>0?'+':'')+dv.toFixed(1)+' %':'—')+'</td><td>'+fx(c.Fmg,3)+'</td><td>'+fx(c.slope,4)+'</td><td>'+fx(r.st,4)+'</td><td>'+fx(r.sx,3)+'</td></tr>'}).join(''):'<tr><td colspan="8" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbA input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,ok=isFinite(v)&&(f==='th'?(v>=0&&v<=180):f==='m'?v>=0:v>0);D[+inp.dataset.i][f]=ok?v:null;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);if(sel>=D.length)sel=Math.max(0,D.length-1);renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add row</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{D.push({d:S.d,th:Math.round(thetaOf(curMom(S,P).beta)),V:null,t:null,m:null});sel=D.length-1;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 const ok=D.filter(r=>rowCalc(r,P).v2!=null),qs=ok.map(r=>rowCalc(r,P).Q),mm=D.filter(r=>rowCalc(r,P).v2!=null&&r.m>0),b1=regress(mm.map(r=>rowCalc(r,P).v2),mm.map(r=>r.m)),fr=D.filter(r=>r.Fr!=null&&r.v2r!=null),b2=regress(fr.map(r=>r.v2r),fr.map(r=>r.Fr)),sl=ok.map(r=>rowCalc(r,P).slope).filter(x=>x!=null);
 const kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 $('stats').innerHTML=(ok.length?kv('Mean flow rate (V/t, '+ok.length+' readings)',sci(qs.reduce((a,b)=>a+b,0)/qs.length,3)+' m³/s'):'')+(sl.length?kv('Theoretical slope ρA(1+cosθ)',(sl.reduce((a,b)=>a+b,0)/sl.length).toFixed(4)):'')+(b1!=null?kv('Slope of applied mass against v² (least squares)',b1.toFixed(4)+' kg·s²/m²'):'')+(b2!=null?kv('Slope of reported force against v² (least squares)',b2.toFixed(4)+' N·s²/m²'):'')+(D.some(r=>r.sx!=null)?kv('Experimental slope in the report',D.find(r=>r.sx!=null).sx.toFixed(3)):'');
 const nt=dataNotes(D);$('valid').innerHTML=(nt.length&&ds!=='sess'?'<h3>Data notes</h3>'+nt.map(t=>'<div class="note">'+t+'</div>').join(''):'')}
function renderAll(){renderTable();renderChart();dash();syncUI();renderSamp();renderDisc()}
function renderSamp(){const blk=(r,k)=>{const c=rowCalc(r,P),A=c.A;return'<p><b>Reading '+k+' (d = '+r.d+' mm, V = '+r.V+' m³, t = '+r.t+' s, m = '+r.m+' kg, θ = '+r.th+'°)</b></p><span class="eq">A = π d² / 4 = π × '+(r.d/1000)+'² / 4 = '+sci(A,4)+' m²</span><span class="eq">Q = V / t = '+r.V+' / '+r.t+' = '+sci(c.Q,4)+' m³/s    (reported '+sci(r.Qr,2)+')</span><span class="eq">v = Q / A = '+sci(c.Q,4)+' / '+sci(A,4)+' = '+c.v.toFixed(3)+' m/s    (reported '+r.vr+')</span><span class="eq">v² = '+c.v2.toFixed(2)+' m²/s²    (reported '+r.v2r+')</span><span class="eq">F = ρ A v² (1 + cos θ) = '+P.rho+' × '+sci(A,4)+' × '+c.v2.toFixed(2)+' × '+c.fac.toFixed(3)+' = '+c.Fth.toFixed(4)+' N    (reported '+r.Fr+' N)</span><span class="eq">m g = '+r.m+' × '+P.g+' = '+(r.m*P.g).toFixed(3)+' N</span>'};
 const o=ORIG,m=momentum({rho:P.rho,Q:2e-4,d:8,type:'curved',ang:120,conv:'rep',k:1,s:0,g:P.g});
 $('samp').innerHTML=blk(o[0],1)+blk(o[1],2)+'<p><b>Vane comparison at Q = 2×10⁻⁴ m³/s, d = 8 mm (V = '+m.V.toFixed(3)+' m/s)</b></p><span class="eq">flat plate: F = ρQV = '+(P.rho*2e-4*m.V).toFixed(3)+' N</span><span class="eq">curved vane: F = 2ρQV = '+m.F.toFixed(3)+' N</span><span class="eq">deflector, θ = 120° (β = 60°): F = ρQV(1 + cos 120°) = '+(P.rho*2e-4*m.V*.5).toFixed(3)+' N</span>'}
function renderDisc(){const rc=ORIG.map(r=>rowCalc(r,P)),e=ORIG.slice(0,4).map((r,i)=>(r.Fr-P.rho*rc[i].A*r.v2r*rc[i].fac)/(P.rho*rc[i].A*r.v2r*rc[i].fac)*100);
 $('disc').innerHTML='<p>Original readings — the first four reported forces agree with ρA v²(1 + cos θ), calculated from the reported v², within '+Math.max(...e.map(Math.abs)).toFixed(1)+' %. The flow rate rose from '+sci(rc[0].Q,2)+' to '+sci(rc[4].Q,2)+' m³/s and the force given by the momentum equation from '+rc[0].Fth.toFixed(3)+' to '+rc[4].Fth.toFixed(2)+' N, a rise roughly in proportion to v². The fifth reported force (0.020 N) does not follow this trend and is flagged in the data notes.</p><p>The momentum equation shows that, at the same flow rate and nozzle, the curved vane (β = 180°) gives twice the force of the flat plate (β = 90°), and a deflector gives F = ρQV(1 − cos β). The graph of force against vane angle shows this increase, and the force comparison graph shows the three vanes side by side at the present flow rate.</p><p>On the virtual bench the applied mass needed to bring the lever to the datum is m = F L<sub>j</sub> / (g L<sub>w</sub>). The <i>Balance the lever</i> button sets this mass; the measured balancing force then equals the force from the momentum equation, apart from the 1 % reading tolerance of the datum. In the original table the applied masses are far larger than this balancing mass; the reason is given in the data notes.</p>'}

/* ---------- dashboard ---------- */
function dash(){const s=S,mo=curMom(s,P),Fe=s.m*P.g*P.Lw/P.Lj,dif=mo.F>1e-6&&s.m>0?(Fe-mo.F)/mo.F*100:null,L=s.last,th=thetaOf(mo.beta);
 const vn=s.type==='flat'?'Flat plate':s.type==='curved'?'Curved (hemispherical) vane':'Deflector vane';
 const rows=[['Vane',vn+', turning angle β = '+mo.beta.toFixed(0)+'° (report angle θ = '+th.toFixed(0)+'°)'],['Flow rate Q',s.Q>0?sci(s.Q,3)+' m³/s = '+(s.Q*1000).toFixed(4)+' L/s = '+(s.Q*6e4).toFixed(2)+' L/min':'0'],['Mass flow rate ṁ = ρQ',(mo.md).toFixed(4)+' kg/s'],['Nozzle diameter / area',s.d.toFixed(1)+' mm / '+sci(mo.A,4)+' m²'],['Jet velocity at the nozzle V = Q/A',mo.V.toFixed(3)+' m/s'],['Velocity at the vane',mo.Vi.toFixed(3)+' m/s'],
 ['Incoming momentum flux ṁV<sub>in</sub>',mo.Pin.toFixed(4)+' N'],['Outgoing momentum flux, axial ṁV<sub>out</sub>cos β',mo.Pox.toFixed(4)+' N'],['Theoretical reaction force F',mo.F.toFixed(4)+' N'],['Applied mass m',s.m.toFixed(3)+' kg'],['Experimental balancing force m g L<sub>w</sub>/L<sub>j</sub>',Fe.toFixed(4)+' N'],['Difference (experimental − theoretical)',dif!=null?(dif>0?'+':'')+dif.toFixed(2)+' %':'—'],
 ['Collected volume',s.tm.V>0?(s.tm.V*1000).toFixed(3)+' L':'—'],['Collection time',s.tm.t>0?s.tm.t.toFixed(2)+' s':'—'],['Q from V / t (last collection)',L?sci(L.V/L.t,3)+' m³/s':'—']];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hQ').textContent=(s.Q*1e5).toFixed(2)+' ×10⁻⁵ m³/s';$('hV').textContent=mo.V.toFixed(2)+' m/s';$('hF').textContent=mo.F.toFixed(3)+' N';$('hE').textContent=Fe.toFixed(3)+' N';$('hT').textContent=s.tm.t.toFixed(2)+' s';$('runtag').textContent='Run time '+s.tm.t.toFixed(2)+' s';
 let m=s.msg;if(!m){if(!s.pump)m='Start the pump to produce the jet.';else if(s.Q<1e-7)m='Open the flow control valve.';else if(isBal(s,P))m='The lever is at the datum: the weight balances the jet force. Start the collection to time the flow.';else if(Fe<mo.F)m='The jet force is larger than the weight: the lever is above the datum. Add mass or press Balance the lever.';else m='The weight is larger than the jet force: the lever is below the datum. Remove mass or press Balance the lever.'}
 $('msg').textContent=m;
 $('last').innerHTML=!L?'No collection timed yet. Close the dump valve and press Start collection.':'Nozzle '+L.d+' mm: V = <b>'+(L.V*1000).toFixed(3)+' L</b> in t = <b>'+L.t.toFixed(2)+' s</b> → Q = <b>'+sci(L.V/L.t,3)+' m³/s</b>, jet velocity <b>'+(L.V/L.t/areaOf(L.d)).toFixed(3)+' m/s</b>.'}

/* ---------- graphs ---------- */
const TABS=['Force vs mass flow rate','Force vs jet velocity','Force vs vane angle','Experimental vs theoretical force','Momentum change vs flow rate','Force for different vanes','Force vs v² (report slope)'];
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],rc=D.map(r=>rowCalc(r,P)),mo=curMom(S,P),Fe=S.m*P.g*P.Lw/P.Lj;
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,w)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:w||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,pointStyle:st||'circle'});
 const cc=(type,Q,ang)=>momentum({rho:P.rho,Q,d:S.d,type,ang:ang==null?S.ang:ang,conv:S.conv,k:P.k,s:P.s,g:P.g}),N=48,qM=P.qmax,note='';let cfg,nt='';
 const mgHide=(pts,ref)=>{const mx=Math.max(0,...pts.map(p=>p.y)),mr=Math.max(1e-9,ref);return{hid:mx>8*mr,ratio:mx/mr}};
 const rowPts=(fx_,fy_)=>D.map((r,i)=>({r,c:rc[i]})).filter(o=>fx_(o)!=null&&fy_(o)!=null).map(o=>({x:fx_(o),y:fy_(o)}));
 const vcol={flat:PAL[0],curved:PAL[2],defl:PAL[1]},vname={flat:'Flat plate',curved:'Curved vane',defl:'Deflector, β = '+mo.beta.toFixed(0)+'°'};
 const sets=[];
 if(tab===1||tab===2){const xs=tab===1?(q=>cc('flat',q).md):(q=>cc('flat',q).V),xl=tab===1?'Mass flow rate ṁ (kg/s)':'Jet velocity V (m/s)',ds_=[];
  ['flat','curved','defl'].forEach(t=>{const o=[];for(let i=0;i<=N;i++){const q=qM*i/N;o.push({x:xs(q),y:cc(t,q).F})}ds_.push(line(vname[t]+' (theory)',o,vcol[t],t==='defl'?[]:[6,4],t==='defl'?2.4:1.6))});
  const xr=o=>tab===1?P.rho*o.c.Q:o.c.v;const pF=rowPts(xr,o=>o.c.Fth),pR=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.r.Fr!=null&&o.c.Q!=null).map(o=>({x:xr(o),y:o.r.Fr})),pM=rowPts(xr,o=>o.c.Fmg);
  if(pF.length)ds_.push(dots('Data set: formula, θ of each row',pF,PAL[3],5));if(pR.length)ds_.push(dots('Data set: force as reported',pR,PAL[4],5,'triangle'));
  const refMax=Math.max(cc('curved',qM).F,...pF.map(p=>p.y),...pR.map(p=>p.y)),h=mgHide(pM,refMax);if(pM.length){const d=dots('Data set: m g L_w/L_j',pM,'#6b7280',5,'rectRot');d.hidden=h.hid;ds_.push(d);if(h.hid)nt='The balancing force m g of the data set is up to '+h.ratio.toFixed(0)+' times larger than the momentum force, so it is hidden to keep the scale readable. Click its name in the legend to show it.'}
  ds_.push(dots('Bench operating point (momentum)',[{x:tab===1?mo.md:mo.V,y:mo.F}],'#111',7,'star'));if(S.m>0)ds_.push(dots('Bench balancing force m g L_w/L_j',[{x:tab===1?mo.md:mo.V,y:Fe}],'#e53935',6,'rect'));
  const o=base(xl,'Force F (N)');o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o}}
 else if(tab===3){const ds_=[],o1=[];for(let b=0;b<=180;b+=3){const m=momentum({rho:P.rho,Q:S.Q>1e-7?S.Q:2e-4,d:S.d,type:'defl',ang:b,conv:'turn',k:P.k,s:P.s,g:P.g});o1.push({x:b,y:m.F})}
  const Qu=S.Q>1e-7?S.Q:2e-4;ds_.push(line('Deflector at Q = '+sci(Qu,2)+' m³/s',o1,PAL[1],[],2.2));
  ds_.push(dots('Flat plate (β = 90°)',[{x:90,y:cc('flat',Qu).F}],PAL[0],7,'rect'));ds_.push(dots('Curved vane (β = 180°)',[{x:180,y:cc('curved',Qu).F}],PAL[2],7,'rect'));
  const pd=rowPts(o=>o.r.th!=null?180-o.r.th:null,o=>o.c.Fth);if(pd.length)ds_.push(dots('Data set rows (β = 180° − θ, flow of the row)',pd,PAL[3],5));
  ds_.push(dots('Bench vane',[{x:mo.beta,y:mo.F}],'#111',7,'star'));const o=base('Turning angle β (°); report angle θ = 180° − β','Force F (N)');o.scales.x.min=0;o.scales.x.max=180;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='At constant flow the force follows F = ρQV(1 − cos β): zero for no turning, ρQV at 90° and 2ρQV at 180°. The data-set points use each row’s own flow rate, so they lie on different curves.'}
 else if(tab===4){const pA=rowPts(o=>o.c.Fth,o=>o.c.Fmg).filter(p=>p.x>0&&p.y>0),pB=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.r.Fr>0&&o.c.Fth>0).map(o=>({x:o.c.Fth,y:o.r.Fr})),all=[...pA,...pB].map(p=>p.x).concat([...pA,...pB].map(p=>p.y)).concat(S.m>0&&mo.F>0?[Fe,mo.F]:[]),lo=Math.min(...all,.01)*.6,hi=Math.max(...all,1)*1.6,ds_=[];
  ds_.push(line('Perfect agreement (1 : 1)',[{x:lo,y:lo},{x:hi,y:hi}],'#8a97a5',[6,4],1.5));if(pA.length)ds_.push(dots('Experimental m g L_w/L_j',pA,PAL[0],6));if(pB.length)ds_.push(dots('Force as reported',pB,PAL[4],6,'triangle'));if(S.m>0&&mo.F>0)ds_.push(dots('Bench now',[{x:mo.F,y:Fe}],'#111',7,'star'));
  const o=base('Theoretical force F = ρQV(1 − cos β) (N)','Experimental force (N)');o.scales.x={type:'logarithmic',min:lo,max:hi,title:o.scales.x.title};o.scales.y={type:'logarithmic',min:lo,max:hi,title:o.scales.y.title};cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Both axes are logarithmic. Points on the dashed line mean that the measured force equals the force given by the momentum equation.'}
 else if(tab===5){const ds_=[],a=[],b=[],c=[];for(let i=0;i<=N;i++){const q=qM*i/N,m=cc(S.type,q);a.push({x:q*1e5,y:m.Pin});b.push({x:q*1e5,y:m.Pox});c.push({x:q*1e5,y:m.F})}
  ds_.push(line('Incoming momentum flux ṁV_in',a,PAL[0],[6,4],1.8));ds_.push(line('Outgoing axial momentum flux ṁV_out cos β',b,PAL[2],[6,4],1.8));ds_.push(line('Change of momentum = force on the vane',c,PAL[4],[],2.4));
  const pd=rowPts(o=>o.c.Q!=null?o.c.Q*1e5:null,o=>o.c.Fth);if(pd.length)ds_.push(dots('Data set: formula force',pd,PAL[3],5));ds_.push(dots('Bench now',[{x:S.Q*1e5,y:mo.F}],'#111',7,'star'));
  const o=base('Flow rate Q (×10⁻⁵ m³/s)','Momentum flux (N)');cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Vane: '+vname[S.type]+'. The curves use the nozzle and vane selected on the bench. The rows of a data set are drawn with the formula for their own angle.'}
 else if(tab===6){const Qu=S.Q>1e-7?S.Q:2e-4,types=['flat','curved','defl'],cls=r=>r.th===90?'flat':(r.th===0?'curved':'defl'),th=types.map(t=>cc(t,Qu).F),dF=types.map(t=>{const a=D.map((r,i)=>({r,c:rc[i]})).filter(o=>cls(o.r)===t&&o.c.Fth!=null);return a.length?a.reduce((x,o)=>x+o.c.Fth,0)/a.length:null}),dM=types.map(t=>{const a=D.map((r,i)=>({r,c:rc[i]})).filter(o=>cls(o.r)===t&&o.c.Fmg!=null);return a.length?a.reduce((x,o)=>x+o.c.Fmg,0)/a.length:null});
  const o=base('','Force F (N)');o.scales.y.min=0;cfg={type:'bar',data:{labels:['Flat plate','Curved vane','Deflector, β = '+mo.beta.toFixed(0)+'°'],datasets:[{label:'Theory at Q = '+sci(Qu,2)+' m³/s, d = '+S.d+' mm',data:th,backgroundColor:PAL[0]},{label:'Data set: formula (mean of rows)',data:dF,backgroundColor:PAL[1]},{label:'Data set: m g L_w/L_j (mean of rows)',data:dM,backgroundColor:PAL[2]}]},options:o};nt='A missing bar means that the data set has no reading for that vane. The original report readings were all taken with the 120° deflector.'}
 else{const ds_=[],vm=Math.max(10,...rc.map(c=>c.v2||0),...D.map(r=>r.v2r||0))*1.1,fac=1+Math.cos(thetaOf(mo.beta)*D2R);
  ds_.push(line('Theory: slope ρA(1 + cos θ) = '+(P.rho*mo.A*fac).toFixed(4),[{x:0,y:0},{x:vm,y:P.rho*mo.A*fac*vm}],'#8a97a5',[6,4],1.6));
  const pf=rowPts(o=>o.c.v2,o=>o.c.Fth),pr=D.filter(r=>r.Fr!=null&&r.v2r!=null).map(r=>({x:r.v2r,y:r.Fr})),pm=rowPts(o=>o.c.v2,o=>o.c.Fmg);
  if(pf.length)ds_.push(dots('Data set: formula force',pf,PAL[3],5));if(pr.length)ds_.push(dots('Data set: force as reported',pr,PAL[4],6,'triangle'));
  const h=mgHide(pm,Math.max(P.rho*mo.A*fac*vm,...pr.map(p=>p.y)));if(pm.length){const d=dots('Data set: m g L_w/L_j',pm,'#6b7280',5,'rectRot');d.hidden=h.hid;ds_.push(d);if(h.hid)nt='The balancing force m g of the data set is up to '+h.ratio.toFixed(0)+' times larger than the force from momentum theory and is hidden; use the legend to show it.'}
  ds_.push(dots('Bench now',[{x:mo.V*mo.V,y:mo.F}],'#111',7,'star'));const o=base('v² (m²/s²)','Force F (N)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o}}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+'<tr><td>Nozzle diameter (mm)</td><td>8</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Deflector angle (°, report convention)</td><td>120</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Collected volume per trial (m³)</td><td>0.002</td><td><span class="chip rep">Reported</span></td></tr>';PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const oldL=[P.Lj,P.Lw],bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});
 $('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';if(oldL[0]!==P.Lj||oldL[1]!==P.Lw)layout();renderAll()}

/* ---------- actions ---------- */
function recordLive(L){DS.sess.push({d:L.d,th:L.th,V:L.V,t:L.t,m:S.m});ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1}
const toRig=(v)=>{S.valve=clampN(v/P.qmax,0,1)};
$('cpump').onclick=()=>{S.pump=!S.pump;if(S.pump&&S.valve===0)S.valve=.5;renderAll()};
$('cvs').oninput=e=>{S.valve=+e.target.value;syncUI()};
$('qIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>=0)toRig(v*1e-5);renderAll()};
$('dIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.d=clampN(v,5,12);renderAll()};
$('vIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>=0)toRig(v*areaOf(S.d));renderAll()};
$('vf').onclick=()=>{S.type='flat';renderAll()};$('vc').onclick=()=>{S.type='curved';renderAll()};$('vd').onclick=()=>{S.type='defl';renderAll()};
$('angIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.ang=clampN(v,0,180);renderAll()};
$('convSel').onchange=e=>{const c=e.target.value;if(c!==S.conv){S.ang=180-S.ang;S.conv=c}renderAll()};
$('msl').oninput=e=>{S.m=+e.target.value;syncUI()};$('mIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.m=clampN(v,0,5);renderAll()};
$('bbal').onclick=()=>{if(S.Q<1e-7){S.msg='There is no jet to balance. Start the pump and open the valve.';return}S.m=Math.round(balMass(S,P)*1000)/1000;renderAll()};$('bm0').onclick=()=>{S.m=0;renderAll()};
$('cmode').onchange=e=>{S.stopMode=e.target.value};$('cV').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.stopV=clampN(v,.5,10)/1000};$('cT').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.stopT=clampN(v,1,300)};
$('cstart').onclick=()=>{S.msg='';startTimer(S,P);syncUI()};$('cstop').onclick=()=>{stopTimer(S,P);syncUI()};
$('cdump').onclick=()=>{if(S.tm.st==='run'){S.msg='Stop the collection before opening the dump valve.';return}S.dump=!S.dump;renderAll()};
$('brec').onclick=()=>{if(!S.last){S.msg='Time a collection first, then record the trial.';return}recordLive(S.last);renderAll()};
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r)return;if(S.tm.st==='run')stopTimer(S,P);const c=rowCalc(r,P);
 if(r.d>0)S.d=clampN(r.d,5,12);if(r.th!=null){if(r.th===90)S.type='flat';else if(r.th===0)S.type='curved';else{S.type='defl';S.conv='rep';S.ang=r.th}}
 if(c.Q!=null)toRig(c.Q);S.m=r.m>0?clampN(r.m,0,5):0;S.pump=true;S.msg='Bench set to row '+(sel+1)+'.'+(r.m>0&&c.Fmg>1.5*Math.max(1e-6,curMom(S,P).F)?' The applied mass is larger than the jet force, so the lever rests on its lower stop.':'');renderAll()};
$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
function syncUI(){const s=S,mo=curMom(s,P),q=(id,t,on)=>{const e=$(id);e.textContent=t;e.classList.toggle('on',!!on)},act=document.activeElement;
 q('cpump',s.pump?'Stop pump':'Start pump',s.pump);q('bpause',s.paused?'Resume':'Pause',s.paused);q('vf','Flat plate',s.type==='flat');q('vc','Curved vane',s.type==='curved');q('vd','Deflector',s.type==='defl');
 q('cdump',s.dump?'Close dump valve':'Open dump valve',s.dump);$('cvv').textContent=Math.round(s.valve*100)+' %';$('mv').textContent=s.m.toFixed(3)+' kg';
 $('cvs').value=s.valve;$('msl').value=Math.min(3,s.m);if(act!==$('qIn'))$('qIn').value=(s.valve*P.qmax*1e5).toFixed(2);if(act!==$('dIn'))$('dIn').value=s.d;if(act!==$('vIn'))$('vIn').value=(s.valve*P.qmax/areaOf(s.d)).toFixed(3);if(act!==$('mIn'))$('mIn').value=s.m;
 $('angIn').disabled=s.type!=='defl';$('convSel').disabled=s.type!=='defl';if(act!==$('angIn'))$('angIn').value=s.ang;$('convSel').value=s.conv;
 $('angNote').textContent=s.type==='defl'?'Report angle θ = '+thetaOf(mo.beta).toFixed(0)+'°, turning angle β = '+mo.beta.toFixed(0)+'°, force factor 1 + cos θ = '+(1+Math.cos(thetaOf(mo.beta)*D2R)).toFixed(3)+'.':s.type==='flat'?'The flat plate turns the jet through β = 90° (θ = 90°): factor 1.':'The curved vane reverses the jet, β = 180° (θ = 0°): factor 2.';
 $('dchip').innerHTML='<span class="chip '+(Math.abs(s.d-8)<.01?'rep':'asm')+'">'+(Math.abs(s.d-8)<.01?'Report nozzle':'Custom value')+'</span>';
 const run=s.tm.st==='run';$('cstart').disabled=run;$('cstop').disabled=!run}

/* ---------- main loop ---------- */
let mm='',mt=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const ts=S.paused?0:(+$('tsc').value||1),sd=dt*ts,n=Math.max(1,Math.ceil(sd/.05)),hh=sd/n;if(sd>0)for(let i=0;i<n;i++)stepRig(S,hh,P);
 if(S.last&&S.last.id!==handled){handled=S.last.id;if($('cRec').checked)recordLive(S.last);renderAll()}
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(S.paused?0:dt);acc+=dt;
 if(acc>.25){acc=0;dash();drawSw();const k=[S.d,S.type,S.ang,S.conv,Math.round(S.Q*1e8),Math.round(S.m*1000)].join('|');if(k!==stKey){stKey=k;renderChart()}if($('cstart').disabled!==(S.tm.st==='run'))syncUI()}
 rd.render(sc,cam)}
function init(){S=mkRig(P);S.paused=false;buildPars();layout();$('cV').value=S.stopV*1000;$('cT').value=S.stopT;stKey='';syncUI();renderAll();go('ov');tw.t=1;loop()}
init();
