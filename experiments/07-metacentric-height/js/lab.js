/*PHYS-START*/
const D2R=Math.PI/180,clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
/* hydrostatics of a rectangular body of length L, breadth b, height H, mass m (G at height y above the keel) */
function hydro(p){const V=p.m/p.rho,A=p.L*p.b,d=V/A,I=p.L*Math.pow(p.b,3)/12,BM=I/V,KB=d/2,BG=p.y-KB;
 return{V,A,d,I,BM,KB,KM:KB+BM,BG,GM:BM-BG,W:p.m*p.g,FB:p.rho*p.g*V,sink:d>p.H,Vmax:A*p.H}}
/* report expression for the theoretical metacentric height: GM = b^2/(12 di) - (y - di/2) */
function gmReport(b,di,y){return b*b/(12*di)-(y-di/2)}
/* inclining test: GM = P x / (W tan(theta)), P = shifted mass, W = total mass of the floating body */
function gmExp(P,x,W,th){const t=Math.tan(th*D2R);return(P>0&&W>0&&x>0&&th>0&&t>0)?P*x/(W*t):null}
function gmExpUnc(P,x,W,th,dx,dth){const r=th*D2R;if(!(x>0&&th>0))return null;const e=Math.sqrt(Math.pow(dx/x,2)+Math.pow(dth*D2R/(Math.sin(r)*Math.cos(r)),2));return gmExp(P,x,W,th)*e}
/* cross-section (y across, z up) clipped by the free surface  n.p <= h,  n = (-sin t, cos t) */
function clip(b,H,thR,h){const nx=-Math.sin(thR),nz=Math.cos(thR),pts=[[-b/2,0],[b/2,0],[b/2,H],[-b/2,H]],out=[],wl=[];
 for(let i=0;i<4;i++){const a=pts[i],c=pts[(i+1)%4],fa=nx*a[0]+nz*a[1]-h,fc=nx*c[0]+nz*c[1]-h;if(fa<=0)out.push(a);
  if((fa<0&&fc>0)||(fa>0&&fc<0)){const t=fa/(fa-fc),q=[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])];out.push(q);wl.push(q)}}
 let A=0,cy=0,cz=0;for(let i=0;i<out.length;i++){const a=out[i],c=out[(i+1)%out.length],w=a[0]*c[1]-c[0]*a[1];A+=w;cy+=(a[0]+c[0])*w;cz+=(a[1]+c[1])*w}
 A/=2;if(Math.abs(A)<1e-14)return{A:0,cy:0,cz:0,wl};return{A,cy:cy/(6*A),cz:cz/(6*A),wl}}
function solveH(b,H,thR,At){const nx=-Math.sin(thR),nz=Math.cos(thR),cs=[[-b/2,0],[b/2,0],[b/2,H],[-b/2,H]].map(p=>nx*p[0]+nz*p[1]);let lo=Math.min(...cs),hi=Math.max(...cs);if(At>=b*H)return hi;
 for(let i=0;i<56;i++){const m=(lo+hi)/2;if(clip(b,H,thR,m).A<At)lo=m;else hi=m}return(lo+hi)/2}
/* static equilibrium heel for a lateral shift delta of the centre of gravity (delta = P*shift/W) */
function equil(p,delta){const hy=hydro(p),At=Math.min(hy.V/p.L,p.b*p.H*.999),sg=delta<0?-1:1,dl=Math.abs(delta);
 const F=t=>{const r=t*D2R,h=solveH(p.b,p.H,r,At),c=clip(p.b,p.H,r,h);return{f:(dl-c.cy)*Math.cos(r)+(p.y-c.cz)*Math.sin(r),h,c}};
 let th=0,capsize=false;
 if(dl>1e-12||hy.GM<=0){let a=dl>1e-12?0:.05,b2=null;if(dl>1e-12&&hy.GM>0&&F(0).f<=0)b2=0;
  if(b2==null){for(let t=a+.5;t<=60;t+=.5){if(F(t).f<=0){b2=t;break}a=t}}
  if(b2==null){th=60;capsize=true}else if(b2===0)th=0;else{let lo=a,hi=b2;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(F(m).f>0)lo=m;else hi=m}th=(lo+hi)/2}}
 const r=th*D2R,e=F(th),c=e.c,nx=-Math.sin(r),nz=Math.cos(r);
 return{theta:sg*th,h:e.h,B:[sg*c.cy,c.cz],wl:c.wl.map(q=>[sg*q[0],q[1]]),capsize,deckWet:(nx*(p.b/2)+nz*p.H)<=e.h+1e-9,bilgeOut:(nx*(-p.b/2))>e.h+1e-9,hy,small:hy.GM>0?sg*Math.atan(dl/hy.GM)/D2R:null}}
/* righting arm of the upright-loaded body at heel theta (deg) */
function gz(p,th){const hy=hydro(p),At=Math.min(hy.V/p.L,p.b*p.H*.999),r=th*D2R,h=solveH(p.b,p.H,r,At),c=clip(p.b,p.H,r,h);return c.cy*Math.cos(r)-(p.y-c.cz)*Math.sin(r)}
function classify(GM,tol){return GM>tol?'stable':GM<-tol?'unstable':'neutral'}
function rowCalc(r,P){const th=r.th,t=th>0?Math.tan(th*D2R):null,GMe=gmExp(r.P,r.x,r.W,th),unc=gmExpUnc(r.P,r.x,r.W,th,P.dx,P.dth),BM=(r.b>0&&r.di>0)?r.b*r.b/(12*r.di):null,BG=(r.y!=null&&r.di>0)?r.y-r.di/2:null,GMt=(BM!=null&&BG!=null)?BM-BG:null;
 return{tan:t,GMe,unc,BM,BG,GMt,Mh:(r.P>0&&r.x>0)?r.P*P.g*r.x:null,yi:(BM!=null&&GMe!=null)?BM+r.di/2-GMe:null}}
function mkRig(P){return{xp:0,xt:0,th:0,w:0,t0:0,run:0,water:.25,wt:.25,msg:''}}
function stepHeel(s,dt,thEq,GM,P){const k=P.kyy,w2=P.g*Math.max(Math.abs(GM),.004)/(k*k),n=Math.max(1,Math.ceil(dt/.01)),h=dt/n;for(let i=0;i<n;i++){const a=-2*P.zeta*Math.sqrt(w2)*s.w-w2*(s.th-thEq);s.w+=a*h;s.th+=s.w*h}}
function stepWeight(s,dt,P){const d=s.xt-s.xp,m=P.vx*dt;s.xp=Math.abs(d)<=m?s.xt:s.xp+Math.sign(d)*m;s.run+=dt}
/* heel for the chosen model: exact waterline geometry, or the small-angle relation tan(theta) = P x / (W GM) */
function heel(p,delta,model){if(model!=='small')return equil(p,delta);const hy=hydro(p),sg=delta<0?-1:1,At=Math.min(hy.V/p.L,p.b*p.H*.999);let th=0,cap=false;
 if(hy.GM>1e-9)th=Math.atan(Math.abs(delta)/hy.GM)/D2R;else if(Math.abs(delta)>1e-12||hy.GM<-1e-9){th=60;cap=true}
 if(th>=60){th=60;cap=true}const r=th*D2R,h=solveH(p.b,p.H,r,At),c=clip(p.b,p.H,r,h),nx=-Math.sin(r),nz=Math.cos(r);
 return{theta:sg*th,h,B:[sg*c.cy,c.cz],wl:c.wl.map(q=>[sg*q[0],q[1]]),capsize:cap,deckWet:(nx*(p.b/2)+nz*p.H)<=h+1e-9,bilgeOut:(nx*(-p.b/2))>h+1e-9,hy,small:hy.GM>0?sg*Math.atan(Math.abs(delta)/hy.GM)/D2R:null}}
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,rho:1000,dx:.001,dth:.5,rth:.1,kyy:.09,zeta:.25,vx:.25,tol:.001};
const K={L:.35,b:.2,H:.075,m:1.71,y:.115,Pm:.306,x0:0,Hm:.3};
/* original report data (never modified). x in m, th in degrees, P and W in kg */
const ORIG=[[.015,1.5,.1025],[.030,3.7,.0830],[.045,6.5,.0707],[.060,8.7,.0703],[.075,11.3,.0673]].map(a=>({x:a[0],th:a[1],P:.306,W:1.71,L:.35,b:.2,d:.075,y:.115,di:.024,GMe:a[2],GMt:.0358}));
const REP_AVG=.065;
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the calculated columns are recomputed from the readings.',work:'Student experimental data: an editable copy of the report table. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: readings recorded from the simulated apparatus (simulated values).'};
let ds='orig',sel=0,S,tab=1,CH=null,EQ=null,eqKey='';
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['dx','Uncertainty of the weight position x','m','asm',.0002,.005,.0001],['dth','Uncertainty of the plumb-line reading θ','°','asm',.05,2,.05],['rth','Resolution of the recorded angle','°','asm',.05,1,.05],['kyy','Radius of gyration of the body (speed of the rolling only)','m','asm',.03,.3,.005],['zeta','Damping ratio of the rolling (speed of the rolling only)','–','asm',.05,1,.01],['vx','Speed of the sliding weight','m/s','asm',.05,.6,.01],['tol','Neutral band of GM','m','asm',.0002,.01,.0002]];
const bodyP=()=>({L:K.L,b:K.b,H:K.H,m:K.m,rho:P.rho,y:K.y,g:P.g});

/* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.03,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.2;ct.maxDistance=10;ct.maxPolarAngle=Math.PI/2.02;
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.9));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);Object.assign(dl.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sc.add(dl);
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.18,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.5,shininess:80,depthWrite:false});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||20);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),blue=mat(0x1f5fa8,.5,.3);
const BT=.75,TW=1.3,TD=.55,TH=.5,TF=BT+.04,AT=(TW-.04)*(TD-.04);
box(12,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(12,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-6,2.2,-.5,wallM);box(.1,4.4,8,6,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Metacentric Height',50,120);x.font='34px sans-serif';x.fillText('GM = BM − BG = I / V − BG',50,205);x.fillText('GM exp = P x / ( W tan θ )',50,270);x.fillText('M above G: stable',50,335);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.07),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(0,2.7,-3);sc.add(m)})();
/* bench and supporting stand */
box(4.6,.06,1,.5,BT-.03,0,wood);[[-1.7,-.42],[2.7,-.42],[-1.7,.42],[2.7,.42]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(4.5,.03,.9,.5,.25,0,dark);
box(TW+.1,.04,TD+.1,0,BT+.02,0,dark);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(a=>box(.05,.02,.05,a[0]*(TW/2+.03),BT+.05,a[1]*(TD/2+.03),steel));
/* transparent tank and water */
{const g=new THREE.Mesh(new THREE.BoxGeometry(TW,TH,TD),glassM());g.position.set(0,TF+TH/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const tankW=ubox(waterM());tankW.position.set(0,TF,0);tankW.scale.set(TW-.04,.25,TD-.04);tankW.renderOrder=2;sc.add(tankW);
{const c=document.createElement('canvas');c.width=90;c.height=1000;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.92)';x.fillRect(0,0,90,1000);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 26px sans-serif';x.textBaseline='middle';
 for(let mm=0;mm<=500;mm+=10){const y=1000-mm*2,mj=mm%50===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(0,y);x.lineTo(mj?40:24,y);x.stroke();if(mj&&mm>0&&mm<500)x.fillText(mm/10,44,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.07,TH),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(-TW/2+.06,TF+TH/2,TD/2+.004);sc.add(m)}
/* hydraulic bench: sump, pump, supply and drain pipes */
const SX=1.65,SW=.6,SZ=.5,SHt=.4;
{const g=new THREE.Mesh(new THREE.BoxGeometry(SW,SHt,SZ),glassM());g.position.set(SX,BT+SHt/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const sumpW=ubox(waterM());sumpW.position.set(SX,BT+.01,0);sumpW.scale.set(SW-.02,.3,SZ-.02);sc.add(sumpW);box(SW+.04,.02,SZ+.04,SX,BT+.01,0,dark);
const pumpG=new THREE.Group();pumpG.position.set(1.0,BT+.12,.12);sc.add(pumpG);cyl(.07,.07,.12,0,0,0,blue,pumpG,0,Math.PI/2);cyl(.09,.09,.2,.17,0,0,mat(0x2e7d32,.5,.4),pumpG,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(.29,0,0);pumpG.add(fan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.07,.012),steel);b.rotation.x=k*Math.PI/6;fan.add(b)}box(.34,.02,.14,.08,-.095,0,dark,pumpG);
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false}),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random()});return FLOWS[FLOWS.length-1]}
pipe([[1.0,BT+.14,.12],[.9,BT+.14,.12],[.9,BT+.75,.12],[.45,BT+.75,.12],[.45,BT+.48,.12]],.014,()=>S&&S.filling>0,44);
pipe([[.5,TF+.01,.2],[1.3,TF+.01,.2],[1.3,BT+.42,.2],[1.5,BT+.42,.2]],.014,()=>S&&S.filling<0,40);
const valveG=new THREE.Group();valveG.position.set(.9,BT+.45,.12);sc.add(valveG);cyl(.03,.03,.09,0,0,0,red,valveG);const wheel=new THREE.Group();wheel.position.y=.06;valveG.add(wheel);cyl(.045,.045,.012,0,0,0,red,wheel);box(.09,.01,.012,0,.008,0,dark,wheel);box(.012,.01,.09,0,.008,0,dark,wheel);
/* floating body */
const bodyG=new THREE.Group();sc.add(bodyG);
const hullM=new THREE.MeshPhongMaterial({color:0xe08a2e,transparent:true,opacity:.88,shininess:60}),bodyKids=[];
const slideG=new THREE.Group(),refW=new THREE.Group(),plumbL=ucyl(mat(0x222a33,.4),6),bob=new THREE.Mesh(new THREE.SphereGeometry(.012,16,16),mat(0x37474f,.3,.8)),wlLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3(1,0,0)]),new THREE.LineBasicMaterial({color:0xff1744,depthTest:false}));
plumbL.rotation.x=Math.PI;plumbL.scale.set(.0012,.2,.0012);sc.add(plumbL);sc.add(bob);wlLine.renderOrder=12;wlLine.frustumCulled=false;bodyG.add(wlLine);
function ruler(len){const c=document.createElement('canvas');c.width=1200;c.height=70;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,1200,70);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 24px sans-serif';
 for(let mm=-Math.floor(len*500);mm<=Math.floor(len*500);mm+=5){const px=(mm/1000+len/2)/len*1200,mj=mm%50===0,md=mm%10===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(px,0);x.lineTo(px,mj?36:md?24:14);x.stroke();if(mj)x.fillText(Math.abs(mm/10),px-10,58)}
 return new THREE.CanvasTexture(c)}
function arcTex(){const c=document.createElement('canvas');c.width=600,c.height=360;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.94)';x.fillRect(0,0,600,360);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 22px sans-serif';x.textAlign='center';
 for(let a=-30;a<=30;a++){const r=a*Math.PI/180,mj=a%5===0,r0=330,r1=r0-(a%10===0?44:mj?30:16);x.lineWidth=a%10===0?3:1.2;x.beginPath();x.moveTo(300+Math.sin(r)*r0,Math.cos(r)*r0);x.lineTo(300+Math.sin(r)*r1,Math.cos(r)*r1);x.stroke();if(a%10===0)x.fillText(Math.abs(a),300+Math.sin(r)*(r1-22),Math.cos(r)*(r1-22)+8)}
 x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(300,0);x.lineTo(300,350);x.stroke();return new THREE.CanvasTexture(c)}
let rodLen=.3;
function buildBody(){bodyKids.forEach(o=>{bodyG.remove(o);if(o.geometry)o.geometry.dispose()});bodyKids.length=0;const{L,b,H,Hm}=K,k=o=>{bodyKids.push(o);return o};rodLen=Math.max(b,.2)+.08;
 const hull=k(add(new THREE.Mesh(new THREE.BoxGeometry(b,H,L),hullM),bodyG));hull.position.y=H/2;hull.castShadow=true;
 const he=k(add(new THREE.LineSegments(new THREE.EdgesGeometry(hull.geometry),new THREE.LineBasicMaterial({color:0x6d3b00})),bodyG));he.position.y=H/2;
 k(box(b-.004,.004,L-.004,0,H+.002,0,mat(0xb5651d,.6),bodyG));
 const rt=new THREE.Mesh(new THREE.PlaneGeometry(rodLen,.03),new THREE.MeshBasicMaterial({map:ruler(rodLen)}));rt.rotation.x=-Math.PI/2;rt.position.set(0,H+.0055,.06);k(add(rt,bodyG));
 k(cyl(.004,.004,rodLen+.02,0,H+.05,0,steel,bodyG,0,Math.PI/2));[-1,1].forEach(s=>{k(box(.006,.05,.006,s*rodLen/2,H+.025,0,steel,bodyG))});
 k(cyl(.0055,.0055,Hm,0,H+Hm/2,0,steel,bodyG));
 const pv=k(add(new THREE.Mesh(new THREE.PlaneGeometry(.3,.18),new THREE.MeshBasicMaterial({map:arcTex(),transparent:true,side:THREE.DoubleSide})),bodyG));pv.position.set(0,H+Hm-.09,.03);
 k(cyl(.004,.004,.04,0,H+Hm,.015,steel,bodyG,Math.PI/2));
 slideG.clear();const rW=.017+.012*Math.cbrt(K.Pm/.3);const sw=new THREE.Mesh(new THREE.CylinderGeometry(rW,rW,.04,28),mat(0x546e7a,.35,.8));sw.rotation.x=Math.PI/2;sw.castShadow=true;slideG.add(sw);slideG.position.set(0,H+.05,0);k(add(slideG,bodyG));
 refW.clear();const rr=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.03,28),mat(0x37474f,.4,.8));rr.castShadow=true;refW.add(rr);k(add(refW,bodyG));
 bodyG.add(wlLine);bodyKids.push(wlLine)}
/* markers, forces, labels */
function mark(col){const m=new THREE.Mesh(new THREE.SphereGeometry(.0075,16,16),new THREE.MeshBasicMaterial({color:col,depthTest:false}));m.renderOrder=11;bodyG.add(m);return m}
const mG=mark(0xe53935),mG1=mark(0xff9800),mB=mark(0x2e7d32),mM=mark(0x1565c0),mB0=mark(0x9ccc9f);
const gmBar=ucyl(new THREE.MeshBasicMaterial({color:0x2e7d32,depthTest:false}),10);gmBar.renderOrder=10;bodyG.add(gmBar);
const arW=new THREE.ArrowHelper(new V3(0,-1,0),new V3(),.2,0xc62828,.03,.02),arB=new THREE.ArrowHelper(new V3(0,1,0),new V3(),.2,0x2e7d32,.03,.02);[arW,arB].forEach(a=>{a.line.material.depthTest=false;a.cone.material.depthTest=false;a.renderOrder=12;sc.add(a)});
function chip(t,col){const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');g.fillStyle=col;g.beginPath();g.arc(32,32,28,0,7);g.fill();g.fillStyle='#fff';g.font='bold 34px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,32,34);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(.05,.05,1);s.renderOrder=21;sc.add(s);return s}
const cG=chip('G','#e53935'),cB=chip('B','#2e7d32'),cM=chip('M','#1565c0'),cG1=chip('G₁','#ef6c00');
const LABS=[],DYN=[];
function lab(t,a,p,w,dyn){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln);if(dyn)DYN.push({s,ln,get:dyn.get,off:dyn.off})}
function dynLab(t,get,off,w){const a=get();lab(t,[a.x,a.y,a.z],[a.x+off[0],a.y+off[1],a.z+off[2]],w,{get,off})}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;DYN.length=0;const on=$('chkLab')?$('chkLab').checked:true;
 lab('LARGE TRANSPARENT WATER TANK',[-.65,BT+.35,TD/2],[-.95,BT+.85,.5],.78);lab('WATER-LEVEL SCALE',[-TW/2+.06,BT+.3,TD/2],[-.95,BT+.62,.6],.5);lab('SUPPORTING STAND',[-.5,BT+.02,TD/2+.05],[-.95,BT+.2,.6],.46);
 lab('HYDRAULIC BENCH WATER FILLING SYSTEM',[1.0,BT+.2,.12],[1.15,BT+.95,.5],.86);lab('CENTRIFUGAL PUMP',[1.0,BT+.15,.12],[.8,BT+.45,.5],.46);lab('FILLING VALVE',[.9,BT+.45,.12],[.75,BT+.95,.3],.4);lab('SUMP TANK',[SX,BT+.4,.2],[SX+.2,BT+.7,.4],.3);lab('DRAIN PIPE',[1.3,BT+.2,.2],[1.15,BT+.7,.5],.32);
 dynLab('FLOATING RECTANGULAR BODY (PONTOON)',()=>bodyG.localToWorld(new V3(K.b/2,K.H*.5,K.L/2)),[.5,-.18,.3],.92);
 dynLab('SLIDING WEIGHT P',()=>bodyG.localToWorld(new V3(S?S.xp:0,K.H+.07,0)),[.4,.35,.3],.44);dynLab('WEIGHT GUIDE ROD + RULER',()=>bodyG.localToWorld(new V3(-rodLen/2,K.H+.05,0)),[-.4,.2,.3],.6);
 dynLab('FIXED REFERENCE WEIGHT',()=>bodyG.localToWorld(new V3(.035,refY(),0)),[.45,.2,.2],.58);dynLab('PENDULUM + PLUMB LINE',()=>bodyG.localToWorld(new V3(0,K.H+K.Hm,.03)),[-.5,.3,.2],.52);dynLab('GRADUATED ANGULAR SCALE',()=>bodyG.localToWorld(new V3(.12,K.H+K.Hm-.12,.03)),[.5,.0,.3],.58);
 LABS.forEach(o=>o.visible=on)}
const refY=()=>clampN(K.y+.05,K.H+.05,K.H+K.Hm-.06);
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- camera ---------- */
const VIEWS={ov:[[.1,1.6,2.7],[0,1.0,0]],body:[[.45,1.25,.8],[0,1.12,0]],sec:[[0,1.12,.75],[0,1.1,0]],ped:[[.25,1.45,.55],[0,1.3,0]],tank:[[.3,1.4,1.9],[0,.98,0]],bench:[[1.1,1.4,2.2],[1.1,1.0,0]],top:[[0,3.4,.5],[0,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,stKey='',HY=null;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ---------- state ---------- */
const MODEL=()=>$('mdl').value;
function delta(){return K.Pm*S.xp/K.m}
function recompute(){const k=[K.L,K.b,K.H,K.m,K.y,K.Pm,P.rho,P.g,Math.round(S.xp*2e4),MODEL()].join('|');if(k===eqKey)return;eqKey=k;HY=hydro(bodyP());EQ=heel(bodyP(),delta(),MODEL())}
function settled(){return Math.abs(S.th-EQ.theta)<.05&&Math.abs(S.w)<.3&&Math.abs(S.xt-S.xp)<1e-6}
const readTh=t=>Math.round(Math.abs(t)/P.rth)*P.rth;

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,hy=HY,on=$('chkMk').checked,fo=$('chkFor').checked,At=Math.min(hy.V/K.L,K.b*K.H*.999),sg=s.th<0?-1:1,r=Math.abs(s.th)*D2R;
 const h=solveH(K.b,K.H,r,At),c=clip(K.b,K.H,r,h),Yw=TF+s.water+hy.V/AT;
 bodyG.rotation.z=-s.th*D2R;bodyG.position.set(0,Yw-h,0);bodyG.updateMatrixWorld(true);tankW.scale.y=Math.max(.001,Yw-TF);
 const zf=K.L/2+.014,gs=K.y,dlt=delta(),B=[sg*c.cy,c.cz],W=w=>bodyG.localToWorld(new V3(w[0],w[1],w[2]));
 mG.position.set(0,gs,zf);mG1.position.set(dlt,gs,zf);mB.position.set(B[0],B[1],zf);mM.position.set(0,hy.KM,zf);mB0.position.set(0,hy.d/2,zf);
 [mG,mG1,mB,mM,mB0,gmBar].forEach(o=>o.visible=on);[cG,cB,cM,cG1].forEach(o=>o.visible=on);
 const gp=W([0,gs,zf]),g1=W([dlt,gs,zf]),bp=W([B[0],B[1],zf]),mp=W([0,hy.KM,zf]);cG.position.set(gp.x-.045,gp.y+.012,gp.z);cM.position.set(mp.x-.045,mp.y+.012,mp.z);cB.position.set(bp.x+.045,bp.y-.012,bp.z);cG1.position.set(g1.x+.05,g1.y+.025,g1.z);
 const lo=Math.min(gs,hy.KM),cls=classify(hy.GM,P.tol);gmBar.position.set(0,lo,zf);gmBar.scale.set(.0026,Math.max(.0005,Math.abs(hy.KM-gs)),.0026);gmBar.material.color.set(cls==='stable'?0x2e7d32:cls==='neutral'?0xf9a825:0xd32f2f);
 arW.visible=fo;arB.visible=fo;if(fo){arW.position.copy(g1);arB.position.copy(bp);const lw_=clampN(.012*hy.W,.06,.38);arW.setLength(lw_,.03,.02);arB.setLength(lw_,.03,.02)}
 wlLine.visible=$('chkWl').checked;if(c.wl.length===2){const a=c.wl.map(q=>[sg*q[0],q[1]]),pa=wlLine.geometry.attributes.position;pa.setXYZ(0,a[0][0],a[0][1],K.L/2+.004);pa.setXYZ(1,a[1][0],a[1][1],K.L/2+.004);pa.needsUpdate=true}
 slideG.position.x=clampN(K.x0+s.xp,-rodLen/2+.02,rodLen/2-.02);refW.position.set(0,refY(),0);
 const pv=bodyG.localToWorld(new V3(0,K.H+K.Hm,.03));plumbL.position.copy(pv);plumbL.scale.set(.0012,.2,.0012);bob.position.set(pv.x,pv.y-.2,pv.z);
 DYN.forEach(d=>{const a=d.get(),p=d.s.position;p.set(a.x+d.off[0],a.y+d.off[1],a.z+d.off[2]);d.ln.geometry.setFromPoints([new V3(a.x,a.y,a.z),new V3(p.x,p.y,p.z)])});
 wheel.rotation.y+=s.filling*dt*2;pw+=((s.filling>0?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;sumpW.scale.y=clampN(.32-(s.water-.12)*.4,.05,.32);
 FLOWS.forEach(f=>{const vis=f.on()&&$('chkFor').checked||f.on()&&true;f.o.visible=!!f.on();if(!f.on())return;f.ph=(f.ph+dt*.35)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true})}

/* ---------- tables ---------- */
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,t,i,f,v){if(!ed)return'<td>'+(v==null?'—':v)+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-t="'+t+'" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function dataNotes(D){const n=[],rc=D.map(r=>rowCalc(r,P)),ge=rc.map(c=>c.GMe).filter(x=>x!=null),m=mean(ge);
 if(ge.length>=3&&ds!=='sess'&&Math.abs(m-REP_AVG)/REP_AVG>.05&&D.some(r=>r.GMe!=null))n.push('<b>Average.</b> The report gives an average experimental GM of about '+REP_AVG+' m. The mean of the five readings is '+m.toFixed(4)+' m (calculated) and '+mean(D.map(r=>r.GMe).filter(x=>x!=null)).toFixed(4)+' m (reported values). The reported average is kept; it does not follow from the table.');
 const r0=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.GMe!=null).sort((a,b)=>a.r.th-b.r.th)[0];
 if(r0&&r0.c.unc/r0.c.GMe>.15)n.push('<b>Small heel angles.</b> At θ = '+r0.r.th+'° a reading error of ±'+P.dth+'° and ±'+(P.dx*1000)+' mm in x gives GM = '+r0.c.GMe.toFixed(4)+' ± '+r0.c.unc.toFixed(4)+' m ('+(r0.c.unc/r0.c.GMe*100).toFixed(0)+' %). The first readings are therefore much less certain than the last ones; the readings are not corrected.');
 const gt=rc.map(c=>c.GMt).filter(x=>x!=null);if(m!=null&&gt.length&&m/mean(gt)>1.3){const yi=mean(rc.map(c=>c.yi).filter(x=>x!=null));n.push('<b>Theory and experiment.</b> The mean experimental GM ('+m.toFixed(4)+' m) is '+(m/mean(gt)).toFixed(1)+' times the theoretical value ('+mean(gt).toFixed(4)+' m). The two are shown separately and not forced to agree. The theory would give the experimental value if the centre of gravity were at y = '+yi.toFixed(3)+' m instead of '+D[0].y+' m; the other possible causes are listed in the technical report.')}
 if(D.some(r=>r.d!=null)&&ds!=='sess')n.push('<b>Notation.</b> The report prints the expression for GM as “P×W cot θ”. The table is reproduced only by GM = P x / (W tan θ), with P = '+D[0].P+' kg the shifted mass and W = '+D[0].W+' kg the mass of the floating body; the masses are used as a ratio, so no conversion to newtons is needed. The distance d = '+D[0].d+' m equals the largest shift and does not enter the calculation.');
 const tr=D.find(r=>r.GMt!=null&&r.di>0&&r.b>0);if(tr&&ds!=='sess'){const g1=gmReport(tr.b,tr.di,tr.y),dr=tr.W/(P.rho*tr.L*tr.b),g2=gmReport(tr.b,dr,tr.y);if(Math.abs(g1-tr.GMt)>5e-5||Math.abs(g2-tr.GMt)>5e-4)n.push('<b>Theoretical value.</b> The report gives GM = '+tr.GMt+' m. With d<sub>i</sub> = '+tr.di+' m the expression gives '+g1.toFixed(4)+' m, and with the draft '+dr.toFixed(4)+' m that follows from W = '+tr.W+' kg it gives '+g2.toFixed(4)+' m. The reported value is kept.')}
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',rc=D.map(r=>rowCalc(r,P));$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>#</th><th>Shift x (m)</th><th>Heel θ (°)</th><th>P (kg)</th><th>W (kg)</th><th>tan θ</th><th>P g x (N·m)</th><th>GM exp, calculated (m)</th><th>GM exp, reported (m)</th><th>Reported vs calculated</th><th>Uncertainty ± (m)</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>#</th><th>Breadth b (m)</th><th>Draft d<sub>i</sub> (m)</th><th>G height y (m)</th><th>BM (m)</th><th>BG (m)</th><th>GM theory, calculated (m)</th><th>GM theory, reported (m)</th><th>GM exp ÷ GM theory</th><th>G height implied by GM exp (m)</th></tr>';
 $('tbA').innerHTML=D.length?D.map((r,i)=>{const c=rc[i],dv=(r.GMe!=null&&c.GMe!=null)?(r.GMe-c.GMe)/c.GMe*100:null;return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+[['x',r.x],['th',r.th],['P',r.P],['W',r.W]].map(a=>inCell(ed,'A',i,a[0],a[1])).join('')+'<td>'+fx(c.tan,4)+'</td><td>'+fx(c.Mh,4)+'</td><td>'+fx(c.GMe,4)+'</td><td>'+fx(r.GMe,4)+'</td><td>'+(dv!=null?(dv>0?'+':'')+dv.toFixed(1)+' %':'—')+'</td><td>'+(c.unc!=null?'± '+c.unc.toFixed(4):'—')+'</td>'+(del?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="12" style="text-align:left;color:var(--mu)">No readings yet. Shift the weight, wait until the body is at rest and press Record reading.</td></tr>';
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+[['b',r.b],['di',r.di],['y',r.y]].map(a=>inCell(ed,'B',i,a[0],a[1])).join('')+'<td>'+fx(c.BM,4)+'</td><td>'+fx(c.BG,4)+'</td><td>'+fx(c.GMt,4)+'</td><td>'+fx(r.GMt,4)+'</td><td>'+(c.GMe!=null&&c.GMt>0?(c.GMe/c.GMt).toFixed(2):'—')+'</td><td>'+fx(c.yi,4)+'</td></tr>'}).join(''):'<tr><td colspan="10" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbA input,#tbB input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,ok=isFinite(v)&&v>0&&(f!=='th'||v<90);D[+inp.dataset.i][f]=ok?v:null;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);if(sel>=D.length)sel=Math.max(0,D.length-1);renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add row</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{const l=D[D.length-1]||{};D.push({x:null,th:null,P:K.Pm,W:K.m,L:K.L,b:K.b,d:null,y:K.y,di:HY.d,GMe:null,GMt:null});sel=D.length-1;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 const ge=rc.map(c=>c.GMe).filter(x=>x!=null),gt=rc.map(c=>c.GMt).filter(x=>x!=null),yi=rc.map(c=>c.yi).filter(x=>x!=null),m=mean(ge),sd=ge.length>1?Math.sqrt(ge.reduce((a,x)=>a+(x-m)*(x-m),0)/(ge.length-1)):null,kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 $('stats').innerHTML=(m!=null?kv('Mean experimental GM, calculated ('+ge.length+' readings)',m.toFixed(4)+' m'+(sd!=null?' (s = '+sd.toFixed(4)+')':'')):'')+(D.some(r=>r.GMe!=null)?kv('Mean experimental GM, as reported',mean(D.map(r=>r.GMe).filter(x=>x!=null)).toFixed(4)+' m'):'')+(ds!=='sess'&&D.some(r=>r.GMe!=null)?kv('Average printed in the report',REP_AVG+' m'):'')+(gt.length?kv('Mean theoretical GM, calculated',mean(gt).toFixed(4)+' m'):'')+(D.some(r=>r.GMt!=null)?kv('Theoretical GM, as reported',D.find(r=>r.GMt!=null).GMt+' m'):'')+(yi.length?kv('Mean G height implied by the readings',mean(yi).toFixed(4)+' m'):'');
 const nt=dataNotes(D);$('valid').innerHTML=(nt.length&&ds!=='sess'?'<h3>Data notes</h3>'+nt.map(t=>'<div class="note">'+t+'</div>').join(''):'')}
function renderAll(){recompute();renderTable();renderChart();dash();syncUI();renderSamp();renderDisc()}
function renderSamp(){const blk=(r,k)=>{const c=rowCalc(r,P);return'<p><b>Reading '+k+' (x = '+r.x+' m, θ = '+r.th+'°, P = '+r.P+' kg, W = '+r.W+' kg)</b></p><span class="eq">tan θ = tan '+r.th+'° = '+c.tan.toFixed(5)+'</span><span class="eq">GM = P x / ( W tan θ ) = '+r.P+' × '+r.x+' / ( '+r.W+' × '+c.tan.toFixed(5)+' ) = '+c.GMe.toFixed(4)+' m    (reported '+r.GMe+' m)</span><span class="eq">forces: P g = '+(r.P*P.g).toFixed(3)+' N, W g = '+(r.W*P.g).toFixed(2)+' N, heeling moment P g x = '+c.Mh.toFixed(4)+' N·m</span>'};
 const o=ORIG[0],hy=hydro({L:o.L,b:o.b,H:.075,m:o.W,rho:1000,y:o.y,g:P.g}),g1=gmReport(o.b,o.di,o.y);
 $('samp').innerHTML=blk(ORIG[0],1)+blk(ORIG[2],3)+'<p><b>Theoretical GM (report constants: L = 0.35 m, b = 0.20 m, y = 0.115 m, d<sub>i</sub> = 0.024 m)</b></p><span class="eq">BM = b² / ( 12 d<sub>i</sub> ) = 0.04 / ( 12 × 0.024 ) = '+(o.b*o.b/(12*o.di)).toFixed(4)+' m</span><span class="eq">BG = y − d<sub>i</sub>/2 = 0.115 − 0.012 = '+(o.y-o.di/2).toFixed(4)+' m</span><span class="eq">GM = BM − BG = '+g1.toFixed(4)+' m    (reported '+o.GMt+' m)</span>'+
 '<p><b>Hydrostatic check from the mass of the body (W = 1.71 kg)</b></p><span class="eq">V = W / ρ = 1.71 / 1000 = '+sci(hy.V,4)+' m³          d<sub>i</sub> = V / ( L b ) = '+hy.d.toFixed(5)+' m</span><span class="eq">BM = I / V = '+sci(hy.I,4)+' / '+sci(hy.V,4)+' = '+hy.BM.toFixed(4)+' m          BG = '+hy.BG.toFixed(4)+' m          GM = '+hy.GM.toFixed(4)+' m</span><span class="eq">F<sub>B</sub> = ρ g V = '+hy.FB.toFixed(2)+' N = W g</span>'}
function renderDisc(){const rc=ORIG.map(c=>rowCalc(c,P)),m=mean(rc.map(c=>c.GMe)),hy=hydro({L:.35,b:.2,H:.075,m:1.71,rho:1000,y:.115,g:P.g});
 $('disc').innerHTML='<p>Original readings — the five reported values of GM are reproduced by P x / (W tan θ) to within 0.0001 m. The experimental GM falls from '+rc[0].GMe.toFixed(4)+' m at 1.5° to '+rc[4].GMe.toFixed(4)+' m at 11.3°; its mean is '+m.toFixed(4)+' m. The first reading has an uncertainty of ±'+rc[0].unc.toFixed(3)+' m for a plumb-line reading error of ±'+P.dth+'°, so the larger value at the smallest angle is within the reading error.</p><p>The theoretical GM is '+gmReport(.2,.024,.115).toFixed(4)+' m with the immersed depth of the report ('+hy.GM.toFixed(4)+' m with the depth that follows from the mass), about half of the experimental mean. Both are positive, so the body is stable. The difference is displayed and is not removed; the possible causes are listed in the technical report. On the virtual apparatus the same body with the reported centre of gravity heels more than the readings of the report; the button <i>Use the G height implied by the readings</i> sets the centre of gravity to the value for which the theory equals the experimental mean.</p><p>A wider body has a larger BM and is more stable, a higher centre of gravity reduces GM, and GM = 0 marks the limit between a stable and an unstable body. The graphs of GM against breadth and the righting-arm curve show these effects for the body on the bench.</p>'}

/* ---------- dashboard ---------- */
function dash(){const s=S,hy=HY,e=EQ,cls=classify(hy.GM,P.tol),th=Math.abs(e.theta),rd_=readTh(e.theta),gE=(Math.abs(s.xp)>1e-9&&rd_>0)?gmExp(K.Pm,Math.abs(s.xp),K.m,rd_):null,dif=gE!=null&&hy.GM>0?(gE-hy.GM)/hy.GM*100:null;
 const st=e.capsize?'Capsized: the heeling moment exceeds the maximum righting moment':cls==='stable'?'Stable equilibrium (M above G)':cls==='neutral'?'Neutral equilibrium (M at G)':'Unstable equilibrium (M below G)';
 const rows=[['Mass of the floating body W',K.m.toFixed(3)+' kg'],['Weight of the body W g',hy.W.toFixed(2)+' N'],['Displaced water volume V = W / ρ',(hy.V*1000).toFixed(3)+' L = '+sci(hy.V,4)+' m³'],['Immersed depth (draft) d_i',(hy.d*1000).toFixed(2)+' mm'],['Buoyancy force F_B = ρ g V',hy.FB.toFixed(2)+' N'],['Movable mass P / weight P g',K.Pm.toFixed(3)+' kg / '+(K.Pm*P.g).toFixed(3)+' N'],['Weight shift from the initial position',(s.xp*1000).toFixed(1)+' mm'],['Heeling moment P g x',(K.Pm*P.g*Math.abs(s.xp)).toFixed(4)+' N·m'],
 ['Heel angle θ (equilibrium)',e.theta.toFixed(2)+'°'],['Pendulum reading (now)',s.th.toFixed(2)+'°'],['Centre of gravity G, height above the keel',K.y.toFixed(4)+' m'],['Centre of buoyancy B (upright) / B₁ (heeled)',(hy.d/2).toFixed(4)+' m / '+e.B[0].toFixed(4)+' m across, '+e.B[1].toFixed(4)+' m up'],['Metacentre M, height above the keel (KM)',hy.KM.toFixed(4)+' m'],['BM = I / V',hy.BM.toFixed(4)+' m'],['BG',hy.BG.toFixed(4)+' m'],['GM theoretical = BM − BG',hy.GM.toFixed(4)+' m'],['GM from the pendulum reading P x / (W tan θ)',gE!=null?gE.toFixed(4)+' m':'—'],['Difference (reading − theory)',dif!=null?(dif>0?'+':'')+dif.toFixed(1)+' %':'—'],['Stability condition',st]];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hX').textContent=(s.xp*1000).toFixed(1)+' mm';$('hA').textContent=s.th.toFixed(2)+'°';$('hG').textContent=hy.GM.toFixed(4)+' m';$('hE').textContent=gE!=null?gE.toFixed(4)+' m':'—';$('hS').textContent=e.capsize?'Capsized':cls==='stable'?'Stable':cls==='neutral'?'Neutral':'Unstable';$('runtag').textContent='Run time '+s.tset.toFixed(2)+' s';
 let m=s.msg;if(!m){if(hy.sink)m='The body is heavier than the water it can displace: it sinks.';else if(e.capsize)m='The heeling moment is larger than the maximum righting moment of the body, which turns over. Move the weight closer to the centreline or lower the centre of gravity.';else if(e.bilgeOut)m='The keel edge on the high side has left the water: the small-angle formula is no longer accurate at this heel angle.';else if(e.deckWet)m='The deck edge is at the water surface.';else if(!settled())m='The body is rolling; wait until it comes to rest before reading the angle.'}
 $('msg').textContent=m;
 const gm=hy.GM*1000;$('last').innerHTML=hy.sink?'The body sinks.':'<b>'+(cls==='stable'?'Stable':cls==='neutral'?'Neutral':'Unstable')+'</b>: the metacentre M is '+(Math.abs(gm).toFixed(1))+' mm '+(gm>=0?'above':'below')+' the centre of gravity G (GM = '+hy.GM.toFixed(4)+' m). '+(Math.abs(s.xp)>1e-9?'The weight shifted by '+(s.xp*1000).toFixed(0)+' mm moves G to G₁ by '+(delta()*1000).toFixed(1)+' mm; the body heels until B₁ lies vertically below G₁ (θ = '+e.theta.toFixed(2)+'°).':'The weight is at its initial position, so the body floats upright'+(cls==='unstable'?' only in theory: an unstable body heels to the angle of loll ('+e.theta.toFixed(1)+'°).':'.'))}

/* ---------- graphs ---------- */
const TABS=['Heel angle vs weight shift','Experimental GM vs shift','Theoretical vs experimental GM','GM vs body breadth','Buoyancy force vs displaced volume','Righting arm curve'];
function curveHeel(maxX){const o=[],bp=bodyP();for(let i=0;i<=36;i++){const x=maxX*i/36,e=heel(bp,K.Pm*x/K.m,MODEL());o.push({x,th:Math.abs(e.theta),cap:e.capsize})}return o}
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],rc=D.map(r=>rowCalc(r,P)),hy=HY,e=EQ,bp=bodyP();
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom',labels:{filter:it=>!/^±/.test(it.text)}}}});
 const line=(label,data,col,dash,w)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:w||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,pointStyle:st||'circle'});
 let cfg,nt='';const maxX=Math.max(.1,...D.map(r=>r.x||0))*1.05;
 if(tab===1||tab===2){const cv_=curveHeel(maxX),ds_=[];
  if(tab===1){ds_.push(line('Bench: heel model'+(MODEL()==='small'?' (small angle)':' (exact geometry)'),cv_.map(p=>({x:p.x,y:p.th})),PAL[0],[],2.2));
   if(hy.GM>0)ds_.push(line('Small angle: tan θ = P x / (W GM)',cv_.map(p=>({x:p.x,y:Math.atan(K.Pm*p.x/(K.m*hy.GM))/D2R})),'#8a97a5',[6,4],1.5));
   const pr=D.filter(r=>r.x>0&&r.th>0).map(r=>({x:r.x,y:r.th}));if(pr.length)ds_.push(dots(ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings',pr,PAL[4],6));
   ds_.push(dots('Bench now',[{x:Math.abs(S.xt),y:Math.abs(e.theta)}],'#111',7,'star'));const o=base('Weight shift x (m)','Heel angle θ (°)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt=cv_.some(p=>p.cap)?'The bench body turns over at the largest shifts of the curve (shown at 60°): the heeling moment is larger than its maximum righting moment.':'The bench curve uses the centre-of-gravity height entered in the floating-body panel; the report readings lie at smaller angles than the curve because the experimental GM is larger than the theoretical GM.'}
  else{ds_.push(line('Bench: P x / (W tan θ) from the heel model',cv_.filter(p=>p.x>0&&p.th>0&&!p.cap).map(p=>({x:p.x,y:K.Pm*p.x/(K.m*Math.tan(p.th*D2R))})),PAL[0],[],2));
   ds_.push(line('Theoretical GM of the bench ('+hy.GM.toFixed(4)+' m)',[{x:0,y:hy.GM},{x:maxX,y:hy.GM}],PAL[2],[6,4],1.6));const gtr=D.find(r=>r.GMt!=null);if(gtr)ds_.push(line('Theoretical GM of the report ('+gtr.GMt+' m)',[{x:0,y:gtr.GMt},{x:maxX,y:gtr.GMt}],PAL[1],[2,3],1.6));
   const pc=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.GMe!=null);if(pc.length)ds_.push(dots('Experimental GM, calculated from the readings',pc.map(o=>({x:o.r.x,y:o.c.GMe})),PAL[4],6));
   const pr=D.filter(r=>r.GMe!=null&&r.x>0);if(pr.length)ds_.push(dots('Experimental GM, as reported',pr.map(r=>({x:r.x,y:r.GMe})),'rgba(0,0,0,0)',7,'triangle'));
   if(pr.length)ds_[ds_.length-1].borderColor=PAL[3];if(pr.length)ds_[ds_.length-1].borderWidth=2;
   pc.forEach(o=>{if(o.c.unc!=null)ds_.push(line('± '+o.r.x,[{x:o.r.x,y:Math.max(0,o.c.GMe-o.c.unc)},{x:o.r.x,y:o.c.GMe+o.c.unc}],PAL[4],[],1.2))});
   const o=base('Weight shift x (m)','Metacentric height GM (m)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Vertical bars show the uncertainty for a plumb-line reading error of ±'+P.dth+'° and a position error of ±'+P.dx*1000+' mm. The bench curve rises slightly with the shift because the sides of the body are vertical (GM + ½ BM tan² θ).'}}
 else if(tab===3){const gt=rc.map(c=>c.GMt).filter(x=>x!=null),ge=rc.map(c=>c.GMe).filter(x=>x!=null),gr=D.map(r=>r.GMe).filter(x=>x!=null),dr=D.find(r=>r.GMt!=null),s_=Math.abs(S.xp)>1e-9?(readTh(EQ.theta)>0?gmExp(K.Pm,Math.abs(S.xp),K.m,readTh(EQ.theta)):null):null;
  const L=[],V=[],C=[];const push=(l,v,c)=>{if(v!=null){L.push(l);V.push(+v.toFixed(5));C.push(c)}};
  push('Theory, as reported',dr?dr.GMt:null,PAL[1]);push('Theory, recalculated from the data set',mean(gt),PAL[2]);push('Theory, bench (draft from mass)',hy.GM,PAL[0]);push('Experiment, calculated mean',mean(ge),PAL[4]);push('Experiment, reported mean',mean(gr),PAL[3]);push('Experiment, average printed in the report',ds!=='sess'&&gr.length?REP_AVG:null,'#8a97a5');push('Bench reading',s_,'#111');
  const o=base('','Metacentric height GM (m)');o.scales.y.min=0;o.plugins.legend.display=false;cfg={type:'bar',data:{labels:L,datasets:[{label:'GM',data:V,backgroundColor:C}]},options:o};nt='The theoretical and experimental values are shown separately and are not adjusted to agree.'}
 else if(tab===4){const o1=[],bs=[];let bc=null,prev=null;for(let b=.06;b<=.4001;b+=.01){const g=hydro({...bp,b}).GM;o1.push({x:+b.toFixed(3),y:g});if(prev!=null&&prev.g<0&&g>=0)bc=prev.b+(0-prev.g)/(g-prev.g)*(b-prev.b);prev={b,g}}
  const ds_=[line('GM of the bench body (L, W, y, ρ as set)',o1,PAL[0],[],2.2),line('GM = 0 (neutral)',[{x:.06,y:0},{x:.4,y:0}],'#8a97a5',[6,4],1.4),dots('Bench body now',[{x:K.b,y:hy.GM}],'#111',7,'star')];
  const pr=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.GMt!=null&&r_ok(o.r));if(pr.length)ds_.push(dots('Data set: theoretical GM at its breadth',pr.map(o=>({x:o.r.b,y:o.c.GMt})),PAL[1],5));const o=base('Body breadth b (m)','Metacentric height GM (m)');cfg={type:'scatter',data:{datasets:ds_},options:o};nt=bc!=null?'For this body (mass, length and centre-of-gravity height as set) the metacentric height is zero at b ≈ '+bc.toFixed(3)+' m; narrower bodies are unstable.':'GM is positive over the whole range of breadths shown.'}
 else if(tab===5){const Vm=hy.Vmax*1000,ds_=[line('F_B = ρ g V, ρ = '+P.rho+' kg/m³',[{x:0,y:0},{x:Vm,y:P.rho*P.g*Vm/1000}],PAL[0],[],2.2),line('F_B, sea water (1025 kg/m³)',[{x:0,y:0},{x:Vm,y:1025*P.g*Vm/1000}],'#8a97a5',[6,4],1.4),line('Weight of the body W g = '+hy.W.toFixed(2)+' N',[{x:0,y:hy.W},{x:Vm,y:hy.W}],PAL[4],[],1.6),dots('Equilibrium: V = '+(hy.V*1000).toFixed(3)+' L',[{x:hy.V*1000,y:hy.FB}],'#111',7,'star')];
  const o=base('Displaced volume V (L)','Buoyancy force F_B (N)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The body floats where the buoyancy line crosses its weight. The volume at full immersion of the body is '+Vm.toFixed(2)+' L'+(hy.sink?'; the body is heavier than this and sinks.':'.')}
 else{const o1=[],o2=[],o3=[];for(let t=0;t<=45;t+=1){o1.push({x:t,y:gz(bp,t)});o2.push({x:t,y:delta()*Math.cos(t*D2R)});if(hy.GM>0)o3.push({x:t,y:hy.GM*Math.sin(t*D2R)})}
  const ds_=[line('Righting arm GZ',o1,PAL[0],[],2.4),line('Heeling arm (P x / W) cos θ',o2,PAL[4],[],2)];if(o3.length)ds_.push(line('Small angle: GM sin θ',o3,'#8a97a5',[6,4],1.4));ds_.push(dots('Equilibrium',[{x:Math.abs(e.theta),y:delta()*Math.cos(Math.abs(e.theta)*D2R)}],'#111',7,'star'));
  const o=base('Heel angle θ (°)','Arm (m)');o.scales.x.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The body is in equilibrium where the heeling arm meets the righting arm. If the heeling arm lies above the whole righting curve the body turns over. A negative GZ at small angles means GM &lt; 0.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
const r_ok=r=>r.b>0;
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters and body ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 '<tr><td>Body length L (m)</td><td>0.35</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Body breadth b (m)</td><td>0.20</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Body height H (m)</td><td>0.075</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Mass of the body W (kg)</td><td>1.71</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Movable mass P (kg)</td><td>0.306</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Height of the centre of gravity y (m)</td><td>0.115</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Immersed depth d<sub>i</sub> (m)</td><td>0.024</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Initial distance d (m)</td><td>0.075</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Water density ρ (kg/m³)</td><td>1000</td><td><span class="chip asm">Assumed</span></td></tr>';
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';eqKey='';renderAll()}
function bodyChanged(){eqKey='';buildBody();buildLabels();renderAll()}
const numIn=(id,key,a,b,fn)=>{$(id).onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){K[key]=clampN(v,a,b);if(fn)fn(K[key])}bodyChanged()}};
numIn('iL','L',.15,.6);numIn('ib','b',.08,.4);numIn('iH','H',.04,.2);numIn('im','m',.3,6);numIn('iy','y',.02,.3);numIn('iP','Pm',.05,1);numIn('ix0','x0',-.1,.1);
$('iV').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))K.m=clampN(v/1000*P.rho,.3,6);bodyChanged()};
$('irho').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))P.rho=clampN(v,990,1030);eqKey='';renderAll()};
$('mdl').onchange=()=>{eqKey='';renderAll()};
$('wsl').oninput=e=>{S.wt=+e.target.value;syncUI()};
$('xsl').oninput=e=>{S.xt=+e.target.value;S.run=0;syncUI()};$('xIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.xt=clampN(v,-.15,.15);S.run=0}syncUI()};
$('bctr').onclick=()=>{S.xt=0;S.run=0;syncUI()};
$('bimp').onclick=()=>{const y=mean(DS[ds].map(r=>rowCalc(r,P).yi).filter(x=>x!=null));if(y==null){S.msg='This data set has no readings to derive the G height from.';return}K.y=clampN(+y.toFixed(4),.02,.3);S.msg='G height set to '+K.y.toFixed(4)+' m, the value for which the theory equals the mean experimental GM of the data set.';bodyChanged()};
$('brec').onclick=()=>{if(!settled()){S.msg='The body is still moving. Wait until it is at rest before recording.';return}const r=readTh(EQ.theta);if(!(Math.abs(S.xp)>1e-9)||!(r>0)){S.msg='Shift the weight first: the heel angle is zero or too small to read.';return}if(EQ.capsize){S.msg='The body has turned over: no reading can be recorded.';return}
 DS.sess.push({x:+Math.abs(S.xp).toFixed(4),th:+r.toFixed(2),P:K.Pm,W:K.m,L:K.L,b:K.b,d:null,y:K.y,di:+HY.d.toFixed(5),GMe:null,GMt:null});ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1;renderAll()};
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r)return;if(r.P>0)K.Pm=clampN(r.P,.05,1);if(r.W>0)K.m=clampN(r.W,.3,6);if(r.b>0)K.b=clampN(r.b,.08,.4);if(r.L>0)K.L=clampN(r.L,.15,.6);if(r.y>0)K.y=clampN(r.y,.02,.3);K.x0=0;if(r.x>0){S.xt=clampN(r.x,-.15,.15);S.run=0}S.msg='Bench set to row '+(sel+1)+'. The body heels according to the geometry entered, not to the angle read in the table.';bodyChanged()};
$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v};
 $('bpause').textContent=s.paused?'Resume':'Pause';$('bpause').classList.toggle('on',!!s.paused);$('xv').textContent=(s.xt*1000).toFixed(0)+' mm';$('xsl').value=s.xt;set('xIn',s.xt);$('wv').textContent=(s.wt*100).toFixed(1)+' cm';$('wsl').value=s.wt;
 set('iL',K.L);set('ib',K.b);set('iH',K.H);set('im',+K.m.toFixed(4));set('iV',+(K.m/P.rho*1000).toFixed(4));set('iy',K.y);set('iP',K.Pm);set('ix0',K.x0);set('irho',P.rho);
 $('ynote').textContent='Draft d_i = '+(HY.d*1000).toFixed(1)+' mm, G height y = '+K.y.toFixed(3)+' m, M at KM = '+HY.KM.toFixed(3)+' m above the keel. The height of the centre of gravity is an input; it is not assumed.';
 document.querySelectorAll('#trb button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.x-s.xt)<1e-9))}

/* ---------- main loop ---------- */
let mm='',mt=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;
 if(sd>0){stepWeight(S,sd,P);recompute();stepHeel(S,sd,EQ.theta,HY.GM,P);if(!settled())S.tset=S.run;
  const d=S.wt-S.water,m=.03*sd;S.filling=Math.abs(d)<1e-6?0:Math.sign(d);S.water=Math.abs(d)<=m?S.wt:S.water+Math.sign(d)*m;if(Math.abs(S.wt-S.water)<1e-6)S.filling=0}
 else recompute();
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const k=[K.L,K.b,K.H,K.m,K.y,K.Pm,K.x0,P.rho,S.xt,MODEL(),ds].join('|');if(k!==stKey){stKey=k;renderChart()}}
 rd.render(sc,cam)}
function init(){S=mkRig(P);S.paused=false;S.filling=0;S.tset=0;buildPars();buildBody();buildLabels();
 $('trb').innerHTML=ORIG.map((r,i)=>'<button data-x="'+r.x+'">Trial '+(i+1)+' · '+(r.x*1000).toFixed(0)+' mm</button>').join('');document.querySelectorAll('#trb button').forEach(b=>b.onclick=()=>{S.xt=+b.dataset.x;S.run=0;syncUI()});
 recompute();S.th=0;syncUI();renderAll();go('ov');tw.t=1;loop()}
init();
