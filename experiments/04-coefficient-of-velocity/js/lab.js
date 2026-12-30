/*PHYS-START*/
function areaOf(dmm){return Math.PI*dmm*dmm/4e6}
function jetDrop(xm,H,Cv){return xm*xm/(4*Cv*Cv*H)}
function jetX(ym,H,Cv){return Cv*Math.sqrt(4*H*ym)}
function mkRig(P){return{supply:true,open:true,swap:false,H:P.h0,hset:P.h0,Qo:0,over:false,clock:0,vol:0,sv:0,sw:{run:false,t:0}}}
function stepRig(s,dt,P){
 const A=areaOf(P.d),Qs=s.supply?P.qs/1000:0;
 s.Qo=(s.open&&!s.swap&&s.H>1e-4)?P.Cc*P.Cv*A*Math.sqrt(2*P.g*s.H):0;
 s.H+=(Qs-s.Qo)/P.At*dt;if(s.H<0)s.H=0;
 s.over=false;if(s.H>s.hset){s.H=Math.max(s.hset,s.H-.08*dt);s.over=true}
 s.vol=Math.min(P.basinMax,s.vol+s.Qo*dt*1e6);
 if(s.sw.run){s.sw.t+=dt;s.sv+=s.Qo*dt*1e6}
 s.clock+=dt}
/* Cc = (dc/d)^2 : area of the contracted jet / area of the orifice */
function ccOf(r){return(r.d>0&&r.dc>0)?Math.pow(r.dc/r.d,2):null}
/* Cd = Qactual / Qth from a collected volume V (mL) and time t (s) */
function calcQ(r,g){if(!(r.d>0&&r.h>0&&r.V>0&&r.t>0))return null;const Qa=r.V*1e-6/r.t,Qt=areaOf(r.d)*Math.sqrt(2*g*r.h);return{Qa,Qt,Cd:Qa/Qt}}
/* trajectory reading: x, y, h in metres; u in mm */
function calcRow(r,g,u){
 if(!(r.d>0&&r.h>0&&r.x>0&&r.y>0))return null;
 const Va=r.x*Math.sqrt(g/(2*r.y)),Vt=Math.sqrt(2*g*r.h),Cv=Va/Vt,Cc=ccOf(r);
 const rel=Math.sqrt(Math.pow(u.x/1000/r.x,2)+Math.pow(u.y/1000/(2*r.y),2)+Math.pow(u.h/1000/(2*r.h),2));
 return{Va,Vt,Cv,uc:Cv*rel,t:r.x/Va,A:areaOf(r.d),Cc,Cd:Cc==null?null:Cc*Cv}}
/* least-squares line x = (2 Cv) sqrt(y h) through the origin */
function calcSet(rows,g,u){
 const c=rows.map(r=>calcRow(r,g,u)),ok=c.filter(Boolean),n=ok.length,m=n?ok.reduce((a,b)=>a+b.Cv,0)/n:NaN;
 const sd=n>1?Math.sqrt(ok.reduce((a,b)=>a+(b.Cv-m)*(b.Cv-m),0)/(n-1)):0;
 let sxy=0,sxx=0;rows.forEach((r,i)=>{if(!c[i])return;const s=Math.sqrt(r.y*r.h);sxy+=s*r.x;sxx+=s*s});
 const slope=sxx>0?sxy/sxx:NaN,cd=ok.filter(o=>o.Cd!=null);
 return{c,n,m,sd,slope,cvFit:slope/2,mCd:cd.length?cd.reduce((a,b)=>a+b.Cd,0)/cd.length:NaN}}
/*PHYS-END*/


const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=THREE.Vector3;
const fx=(x,d)=>isFinite(x)?(+x).toFixed(d):'–';
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,rho:998,mu:1.0e-3,Cv:.97,Cc:.9184,At:.0181,zo:.06,qs:.60,pitch:50,nN:10,res:1,sc:.5,ux:1,uy:1,uh:1,d:12,h0:.30,basinMax:36000};
const REP={d:12,dc:[11.4,11.5,11.6],Cc:[.902,.908,.934]};
const ORIG=REP.dc.map((dc,i)=>({d:REP.d,dc,h:null,x:null,y:null,V:null,t:null,Cr:REP.Cc[i]}));
const FIELDS=['d','dc','h','x','y','V','t'];
const cp=r=>({d:r.d,dc:r.dc,h:r.h,x:r.x,y:r.y,V:r.V,t:r.t,Cr:r.Cr==null?null:r.Cr});
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report readings (locked): orifice diameter 12 mm, vena contracta diameters 11.4, 11.5 and 11.6 mm, and the three reported coefficients of contraction. The head, the trajectory coordinates and the collection readings are not recorded in the report, so those cells are blank.',work:'Editable working copy of the report table. Enter h, x and y (in metres) to calculate Cv, and V and t to calculate Cd from the discharge. Edited cells are outlined.',sess:'Readings recorded from the bench with the needles and the stopwatch (head at the time of recording).'};
let ds='orig',sel=0,S,tab=1,CH=null,PS=0,alignCount=1,XC=.006;
const PR={x:200,man:false,y:0};
const nd=[];let Dmax=330;
const U=()=>({x:P.ux,y:P.uy,h:P.uh});
const PARS=[
 ['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['rho','Water density','kg/m³','asm',900,1100,1],['mu','Dynamic viscosity of water','Pa·s','asm',.0003,.002,.0001],
 ['Cv','Coefficient of velocity of the simulated bench (value quoted for sharp-edged orifices in the report)','–','asm',.8,1,.001],['Cc','Coefficient of contraction of the simulated jet, Cc = (dc/d)² (report mean dc = 11.5 mm, d = 12 mm)','–','asm',.5,1,.0001],
 ['At','Tank cross-sectional area (value of the Experiment 5 report)','m²','asm',.005,.05,.0001],['zo','Height of the orifice axis above the tank base','m','asm',.03,.2,.005],['qs','Water supply rate to the tank','L/s','asm',.1,1.5,.01],
 ['pitch','Needle pitch on the board','mm','asm',25,100,5],['nN','Number of needles','–','asm',4,16,1],['res','Needle reading resolution','mm','asm',.5,5,.5],['sc','Needle reading scatter (±)','mm','asm',0,3,.1],
 ['ux','Uncertainty of x, u(x)','mm','asm',.1,5,.1],['uy','Uncertainty of y, u(y)','mm','asm',.1,5,.1],['uh','Uncertainty of head, u(h)','mm','asm',.1,10,.1]];

/* ---------- scene ---------- *//* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xdfe6ec);
const cam=new THREE.PerspectiveCamera(42,1.5,.05,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.2;ct.maxDistance=9;ct.maxPolarAngle=Math.PI/2.02;
const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.5:r,metalness:m||0});
const glassM=()=>new THREE.MeshPhongMaterial({color:0xd7ecff,transparent:true,opacity:.2,shininess:100,depthWrite:false,side:THREE.DoubleSide});
const waterM=()=>new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.74,shininess:80});
function add(o,p){(p||sc).add(o);return o}
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function cyl(rt,rb,h,x,y,z,m,p){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,20),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return add(o,p)}
function ubox(m){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||14);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.85));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);dl.shadow.camera.left=-4;dl.shadow.camera.right=4;dl.shadow.camera.top=4;dl.shadow.camera.bottom=-4;sc.add(dl);
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),trayM=mat(0xb9c5d0,.6,.2);
const BT=.75,PLAT=1.2,TH=.55,BZ=-.2,BX0=0,BW=1.0,BH=.46;
/* room */
box(10,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(10,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-5,2.2,-.5,wallM);box(.1,4.4,8,5,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Coefficient of Velocity',60,120);x.font='34px sans-serif';x.fillText('V actual = x √(g / 2y)',60,200);x.fillText('V theoretical = √(2 g h)',60,260);x.fillText('C v = V actual / V theoretical',60,320);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.5,2.5,-3);sc.add(m)})();
/* bench */
box(2.6,.06,.9,.45,BT-.03,-.02,wood);[[-.8,-.4],[1.7,-.4],[-.8,.4],[1.7,.4]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(2.5,.03,.8,.45,.25,0,dark);
/* collection tank */
const CX0=.2,CX1=1.0,CZ=.17,CWALL=.2;
box(CX1-CX0,.02,2*CZ,(CX0+CX1)/2,BT+.01,0,trayM);box(CX1-CX0,CWALL,.012,(CX0+CX1)/2,BT+CWALL/2,CZ,trayM);box(CX1-CX0,CWALL,.012,(CX0+CX1)/2,BT+CWALL/2,-CZ,trayM);box(.012,CWALL,2*CZ,CX0,BT+CWALL/2,0,trayM);box(.012,CWALL,2*CZ,CX1,BT+CWALL/2,0,trayM);
const basW=ubox(waterM());basW.position.set((CX0+CX1)/2,BT+.02,0);basW.scale.set(CX1-CX0-.02,.004,2*CZ-.02);basW.visible=false;sc.add(basW);
cyl(.012,.012,.06,CX1+.03,BT+.04,0,steel);{const dv=cyl(.012,.012,.05,CX1+.07,BT+.09,0,red);dv.rotation.z=Math.PI/2}
/* support stand */
const Wt0=Math.sqrt(P.At);
[[-Wt0-.025,-.09],[-Wt0-.025,.09],[.025,-.09],[.025,.09]].forEach(a=>box(.035,PLAT-BT-.01,.035,a[0],(PLAT+BT)/2,a[1],dark));
box(Wt0+.08,.02,.24,-Wt0/2,PLAT-.01,0,dark);
/* backboard */
[-.02,BW+.02].forEach(x=>box(.03,PLAT+.22-BT,.03,x,(PLAT+.22+BT)/2,BZ-.02,dark));box(BW+.07,.025,.03,BW/2,PLAT+.21,BZ-.02,dark);
/* tank, scale, orifice */
let tankG=null,tW,sp,spDrain,plF,plateG,plugM,plateD=P.d,YO=PLAT+P.zo,Wt=.1345,hold=null;
function rulerTex(){const c=document.createElement('canvas');c.width=120;c.height=1100;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,120,1100);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 24px sans-serif';
 for(let mm=-Math.round(P.zo*1000);mm<=550-Math.round(P.zo*1000);mm+=10){const y=1100-(mm+P.zo*1000)*2,mj=mm%100===0,md=mm%50===0;x.lineWidth=mj?3:md?2:1;x.beginPath();x.moveTo(0,y);x.lineTo(mj?50:md?36:22,y);x.stroke();if(mj&&mm>0)x.fillText(mm,54,y+8)}
 const y=1100-P.zo*2000;x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,y);x.lineTo(120,y);x.stroke();x.fillStyle='#d32f2f';x.fillText('0',60,y-10);return new THREE.CanvasTexture(c)}
function shapeGeom(dmm,R,depth){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);const h=new THREE.Path();h.absarc(0,0,dmm/2000,0,Math.PI*2,true);s.holes.push(h);return new THREE.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false,curveSegments:40})}
function buildTank(){
 if(tankG){sc.remove(tankG);tankG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 tankG=new THREE.Group();sc.add(tankG);Wt=Math.sqrt(P.At);YO=PLAT+P.zo;const cx=-Wt/2;
 const gl=new THREE.Mesh(new THREE.BoxGeometry(Wt,TH,Wt),glassM());gl.position.set(cx,PLAT+TH/2,0);gl.renderOrder=3;tankG.add(gl);
 const ed=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Wt,TH,Wt)),new THREE.LineBasicMaterial({color:0x5b6f80}));ed.position.copy(gl.position);tankG.add(ed);
 box(Wt+.03,.012,Wt+.03,cx,PLAT+.006,0,dark,tankG);
 tW=ubox(waterM());tW.position.set(cx,PLAT+.012,0);tW.scale.set(Wt-.008,.01,Wt-.008);tankG.add(tW);
 const sx=cx-Wt/2+.03,sz=-Wt/2+.03;sp=ucyl(steel,12);sp.position.set(sx,PLAT+.012,sz);sp.scale.set(.009,.3,.009);tankG.add(sp);
 spDrain=ucyl(pipeM2(),12);spDrain.position.set(sx,BT+.2,sz);spDrain.scale.set(.012,PLAT-BT-.2,.012);tankG.add(spDrain);
 const m1=new THREE.Mesh(new THREE.PlaneGeometry(.036,TH),new THREE.MeshBasicMaterial({map:rulerTex()}));m1.position.set(-.032,PLAT+TH/2,Wt/2+.004);tankG.add(m1);
 const fl=new THREE.Mesh(shapeGeom(26,.04,.01),steel);fl.rotation.y=Math.PI/2;fl.position.set(0,YO,0);fl.castShadow=true;tankG.add(fl);
 plateG=new THREE.Group();plateG.position.set(0,YO,0);tankG.add(plateG);
 plF=new THREE.Mesh(shapeGeom(P.d,.032,.004),mat(0xc8d0d8,.3,.9));plF.rotation.y=Math.PI/2;plF.position.set(.01,0,0);plF.castShadow=true;plateG.add(plF);plateD=P.d;
 for(let k=0;k<6;k++){const a=k*Math.PI/3,b=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.0035,.008,8),dark);b.rotation.z=Math.PI/2;b.position.set(.017,.035*Math.cos(a),.035*Math.sin(a));tankG.add(b);b.position.y+=YO}
 plugM=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.012,18),red);plugM.rotation.z=Math.PI/2;plugM.position.set(.021,YO,0);plugM.visible=false;tankG.add(plugM)}
function pipeM2(){return new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false})}
const pipeM=pipeM2(),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random()})}
pipe([[-.6,BT+.03,.05],[-.6,1.9,.05],[-Wt/2,1.9,.05],[-Wt/2,1.9,0],[-Wt/2,PLAT+TH-.04,0]],.014,()=>S&&S.supply,34);
box(.05,.04,.05,-.6,BT+.04,.05,dark);
const vWheel=new THREE.Group();vWheel.position.set(-.6,1.6,.05);sc.add(vWheel);{const t=new THREE.Mesh(new THREE.TorusGeometry(.055,.008,8,24),red);t.rotation.x=Math.PI/2;vWheel.add(t);vWheel.add(new THREE.Mesh(new THREE.BoxGeometry(.11,.008,.008),red))}
cyl(.01,.01,.07,-.6,1.555,.05,steel);{const b=add(new THREE.Mesh(new THREE.SphereGeometry(.04,16,16),mat(0x37474f,.4,.6)));b.position.set(-.6,1.5,.05)}
const ovp=(function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(14*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.01})));o.frustumCulled=false;return o})();
/* jet */
const NR=70,NSD=12,jPos=new Float32Array(NR*(NSD+1)*3),jg=new THREE.BufferGeometry();jg.setAttribute('position',new THREE.BufferAttribute(jPos,3));
(function(){const idx=[];for(let i=0;i<NR-1;i++)for(let j=0;j<NSD;j++){const a=i*(NSD+1)+j,b=a+1,c=a+NSD+1,d=c+1;idx.push(a,c,b,b,c,d)}jg.setIndex(idx)})();
const jet=add(new THREE.Mesh(jg,new THREE.MeshPhongMaterial({color:0x6bb8ff,transparent:true,opacity:.82,shininess:120,side:THREE.DoubleSide})));jet.frustumCulled=false;jet.visible=false;
const NPD=160,dPos=new Float32Array(NPD*3),dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dPos,3));
const drops=add(new THREE.Points(dg,new THREE.PointsMaterial({color:0xffffff,size:.007})));drops.frustumCulled=false;
const NSP=50,spPos=new Float32Array(NSP*3),spg=new THREE.BufferGeometry();spg.setAttribute('position',new THREE.BufferAttribute(spPos,3));
const spray=add(new THREE.Points(spg,new THREE.PointsMaterial({color:0xffffff,size:.008})));spray.frustumCulled=false;
/* board, needles, probe */
let board,ndG=[],guide,probeG;
function needleMesh(col,big){const g=new THREE.Group(),m=mat(col,.4,.5),L=.19;
 const blk=new THREE.Mesh(new THREE.BoxGeometry(.016,.012,.012),m);g.add(blk);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(big?.0016:.0011,big?.0016:.0011,L,6),m);rod.rotation.x=Math.PI/2;rod.position.z=L/2;g.add(rod);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(big?.0035:.0026,.014,8),m);tip.rotation.x=-Math.PI/2;tip.position.z=L+.005;g.add(tip);return g}
function buildNeedles(){
 ndG.forEach(o=>sc.remove(o));ndG=[];if(board){sc.remove(board);board.geometry.dispose()}if(probeG)sc.remove(probeG);if(guide)sc.remove(guide);
 const PX=1000,PY=460,c=document.createElement('canvas');c.width=PX;c.height=PY;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.93)';x.fillRect(0,0,PX,PY);x.font='bold 17px sans-serif';x.fillStyle='#345';
 for(let k=0;k*P.pitch<=1000;k++){const px=k*P.pitch,mj=k%2===0;x.strokeStyle=mj?'#6a7d90':'#c3ccd6';x.lineWidth=mj?2:1;x.beginPath();x.moveTo(px,0);x.lineTo(px,PY);x.stroke();if(mj&&px>0)x.fillText(px,px+3,18)}
 for(let k=0;k*10<=400;k++){const py=50+k*10,mj=k%5===0;x.strokeStyle=mj?'#6a7d90':'#dde3ea';x.lineWidth=mj?2:1;x.beginPath();x.moveTo(0,py);x.lineTo(PX,py);x.stroke();if(k%10===0&&k>0)x.fillText(k*10,5,py-3)}
 x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,50);x.lineTo(PX,50);x.stroke();x.fillStyle='#d32f2f';x.fillText('orifice axis',8,42);x.fillStyle='#456';x.font='16px sans-serif';x.fillText('x: distance from the vena contracta (mm)',PX-250,34);x.save();x.translate(PX-12,PY-20);x.rotate(-Math.PI/2);x.fillText('y: drop below the axis (mm)',0,0);x.restore();
 board=new THREE.Mesh(new THREE.PlaneGeometry(BW,BH),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));board.position.set(BX0+BW/2,YO+.05-BH/2,BZ);sc.add(board);
 for(let k=1;k<=P.nN;k++){const g=needleMesh(0x37474f,false);g.position.set(k*P.pitch/1000,YO,BZ+.012);sc.add(g);ndG.push(g)}
 probeG=needleMesh(0xd32f2f,true);sc.add(probeG);
 guide=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0,0,0),new V3(0,0,0),new V3(0,0,0)]),new THREE.LineBasicMaterial({color:0xd32f2f}));guide.frustumCulled=false;sc.add(guide);
 nd.length=P.nN;Dmax=(YO-(BT+.18))*1000;alignNeedles()}
function jetDropMM(k){return jetDrop(k*P.pitch/1000,S?S.H:P.h0,P.Cv)*1000}
function alignNeedles(inc){if(inc)alignCount++;for(let k=1;k<=P.nN;k++){const y=jetDropMM(k);nd[k-1]=(y<=Dmax&&isFinite(y)&&S&&S.H>.001)?Math.max(P.res,Math.round((y+P.sc*((Math.sin(k*12.9898+alignCount*78.233)*43758.5453)%1))/P.res)*P.res):null}}
/* stopwatch */
const swC=document.createElement('canvas');swC.width=256;swC.height=128;const swT=new THREE.CanvasTexture(swC);
{const g=new THREE.Group();g.position.set(1.62,BT+.04,.28);g.rotation.y=-.45;sc.add(g);const b=new THREE.Mesh(new THREE.BoxGeometry(.16,.06,.1),dark);b.castShadow=true;g.add(b);const f=new THREE.Mesh(new THREE.PlaneGeometry(.14,.07),new THREE.MeshBasicMaterial({map:swT}));f.rotation.x=-Math.PI/2;f.position.y=.031;g.add(f);
 [-.05,.05].forEach(x=>{const k=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.012,12),red);k.position.set(x,.036,.035);g.add(k)})}
function drawSw(){const g=swC.getContext('2d');g.fillStyle='#0c1a12';g.fillRect(0,0,256,128);g.fillStyle='#7dffb0';g.font='bold 56px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';const t=S.sw.t,m=Math.floor(t/60);g.fillText((m<10?'0':'')+m+':'+(t-60*m<10?'0':'')+(t-60*m).toFixed(2),128,64);swT.needsUpdate=true}
/* labels */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;sc.add(ln);LABS.push(s,ln)}

lab('TRANSPARENT TANK',[-.07,1.55,.07],[-.65,2.05,.35]);lab('OVERFLOW STANDPIPE',[-.1,1.45,-.04],[-.5,1.42,-.3],.5);lab('SUPPLY VALVE',[-.6,1.6,.05],[-1.0,1.62,.25],.38);lab('WATER SUPPLY',[-.6,1.1,.05],[-1.0,1.1,.25],.38);
lab('LEVEL SCALE',[-.032,1.55,.07],[.35,1.95,.4],.4);lab('ORIFICE PLATE + FLANGE',[.015,1.26,.03],[.3,1.5,.35],.6);lab('JET + VENA CONTRACTA',[.02,1.25,0],[.45,1.5,.45],.5);
lab('NEEDLE BOARD',[.85,1.2,-.2],[1.2,1.5,-.15],.46);lab('HORIZONTAL SCALE x (mm)',[.5,1.3,-.2],[.5,1.75,-.3],.62);lab('VERTICAL SCALE y (mm)',[.02,1.1,-.2],[-.4,.95,-.3],.6);lab('NEEDLES (50 mm pitch)',[.35,1.15,-.19],[.1,1.55,-.4],.6);
lab('COLLECTION TANK',[.9,.88,.17],[1.3,.95,.4],.5);lab('DRAIN VALVE',[1.07,.84,0],[1.4,.8,.0],.3);lab('STOPWATCH',[1.62,.82,.28],[1.62,1.05,.3],.34);lab('SUPPORT STAND',[.025,1.0,.09],[-.3,.95,.5],.42);lab('WORKBENCH',[1.7,.74,.4],[1.9,.55,.5],.34);
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);
$('chkFlow').onchange=e=>{FLOWS.forEach(f=>f.o.visible=e.target.checked);drops.visible=e.target.checked};
$('chkNdl').onchange=e=>{const v=e.target.checked;board.visible=v;ndG.forEach(g=>g.visible=v);probeG.visible=v;guide.visible=v};

/* ---------- camera ---------- */
const VIEWS={ov:[[.9,1.6,2.4],[.45,1.1,0]],tank:[[-.55,1.55,.95],[-.07,1.3,0]],ori:[[.28,1.4,.32],[0,1.26,0]],jet:[[.55,1.35,1.05],[.4,1.12,-.05]],board:[[.5,1.1,1.55],[.5,1.08,-.2]],col:[[1.0,1.25,.95],[.6,.95,0]],top:[[.5,3.3,.3],[.5,1,0]]};
let FL={t:'',u:0};function flash(t){FL={t:t,u:Date.now()+6000};$('msg').textContent=t}
let tw=null,lw=0,lh=0,acc=0,swap=null,lastH=-1;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t0:ct.target.clone(),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ---------- helpers ---------- */
const r3=x=>Math.round(x*1000)/1000;
const dcOf=()=>P.d*Math.sqrt(P.Cc);
function flowing(){return S.Qo>1e-9&&S.H>.002}
function probeY(){if(PR.man)return PR.y;if(S.H<.002)return NaN;const y=jetDrop(PR.x/1000,S.H,P.Cv)*1000;return Math.max(P.res,Math.round(y/P.res)*P.res)}
function startSwap(){if(swap)return;swap={t:0,done:false};S.swap=true}
function setDia(d){d=clamp(+d||P.d,4,20);if(Math.abs(d-P.d)<1e-9)return;P.d=d;startSwap();renderAll()}
function setDc(v){v=+v;if(!(v>0))return;let m='';if(v>P.d){v=P.d;m='The jet at the vena contracta cannot be larger than the orifice, so dc was limited to d.'}
 const c=Math.pow(v/P.d,2);if(c<.5){m='dc was limited to '+(P.d*Math.SQRT1_2).toFixed(1)+' mm (Cc = 0.5), the smallest value the bench model allows.'}P.Cc=clamp(c,.5,1);$('p_Cc').value=+P.Cc.toFixed(4);renderAll();if(m)flash(m)}
function updateJet(){const s=S,H=s.H,on=flowing()&&!s.swap;jet.visible=on;spray.visible=on&&$('chkFlow').checked;if(!on){drops.visible=false;return}drops.visible=$('chkFlow').checked;
 const D=Dmax/1000,Cv=P.Cv,xEnd=jetX(D,H,Cv),r0=P.d/2000,rj=dcOf()/2000,pa=jg.attributes.position.array,xt=XC+xEnd;
 for(let i=0;i<NR;i++){const u=i/(NR-1),X=xt*u*u,xp=Math.max(0,X-XC),dy=xp/(2*Cv*Cv*H),yy=YO-jetDrop(xp,H,Cv),w=Math.min(1,X/XC),r=r0-(r0-rj)*w*w*(3-2*w),L=Math.sqrt(1+dy*dy),nx=dy/L,ny=1/L;
  for(let j=0;j<=NSD;j++){const a=j/NSD*Math.PI*2,c=Math.cos(a)*r,z=Math.sin(a)*r,k=(i*(NSD+1)+j)*3;pa[k]=X+nx*c;pa[k+1]=yy+ny*c;pa[k+2]=z}}
 jg.attributes.position.needsUpdate=true;
 const V=Cv*Math.sqrt(2*P.g*H),Te=xEnd/V,dp=dg.attributes.position.array;
 for(let i=0;i<NPD;i++){const tau=(s.clock+i*Te/NPD)%Te,x=V*tau,y=.5*P.g*tau*tau;dp[i*3]=XC+x;dp[i*3+1]=YO-y;dp[i*3+2]=Math.sin(i*7.3)*rj*.5}
 dg.attributes.position.needsUpdate=true;
 const sp_=spg.attributes.position.array;for(let i=0;i<NSP;i++){const a=Math.sin(i*91.7+s.clock*9)*.5+.5,b=Math.sin(i*37.1+s.clock*13)*.5+.5;sp_[i*3]=xt+(a-.5)*.06;sp_[i*3+1]=BT+CWALL-.015+b*.05;sp_[i*3+2]=(Math.sin(i*5.1+s.clock*7))*.02}spg.attributes.position.needsUpdate=true}
function update3D(dt){const s=S;XC=P.d/2000;
 if(swap){swap.t+=dt/1.4;const t=swap.t,e=t<.5?Math.sin(t/.5*Math.PI/2):Math.cos((t-.5)/.5*Math.PI/2);plateG.position.y=YO+e*.12;plateG.position.x=e*.1;
  if(t>=.5&&!swap.done){swap.done=true;plF.geometry.dispose();plF.geometry=shapeGeom(P.d,.032,.004);plateD=P.d}
  if(t>=1){swap=null;plateG.position.set(0,YO,0);s.swap=false;if(Math.abs(plateD-P.d)>1e-9)startSwap();else syncUI()}}
 tW.scale.y=Math.min(TH-.01,P.zo+s.H);sp.scale.y=Math.min(TH-.01,P.zo+s.hset);
 const lev=s.vol*1e-6/((CX1-CX0-.02)*(2*CZ-.02));basW.visible=s.vol>1;basW.scale.y=Math.max(.004,lev);
 plugM.visible=!s.open&&!s.swap;updateJet();
 board.position.x=XC+BW/2;
 for(let k=0;k<ndG.length;k++){const g=ndG[k],y=nd[k];if(y==null||!$('chkNdl').checked){g.visible=false;continue}g.visible=true;g.position.x=XC+(k+1)*P.pitch/1000;g.position.y=YO-y/1000}
 const py=probeY(),show=isFinite(py)&&$('chkNdl').checked;probeG.visible=show;guide.visible=show;
 if(show){const px=XC+PR.x/1000,yy=YO-py/1000;probeG.position.set(px,yy,BZ+.012);const pa=guide.geometry.attributes.position.array;pa.set([px,YO+.04,BZ+.004,px,yy,BZ+.004,XC,yy,BZ+.004]);guide.geometry.attributes.position.needsUpdate=true}
 FLOWS.forEach(f=>{const on=f.on()&&$('chkFlow').checked;f.o.visible=on;if(!on)return;const pa=f.o.geometry.attributes.position.array;for(let i=0;i<f.N;i++){const u=((f.ph+i/f.N+s.clock*.4)%1),p=f.path.getPointAt(u);pa[i*3]=p.x;pa[i*3+1]=p.y;pa[i*3+2]=p.z}f.o.geometry.attributes.position.needsUpdate=true});
 {const pa=ovp.geometry.attributes.position.array,sx=sp.position.x,sz=sp.position.z;for(let i=0;i<14;i++){if(!s.over){pa[i*3+1]=-5;continue}const u=((i/14+s.clock*.8)%1);pa[i*3]=sx;pa[i*3+1]=PLAT+.01-u*(PLAT-BT-.2);pa[i*3+2]=sz}ovp.geometry.attributes.position.needsUpdate=true}}

/* ---------- tables ---------- */
const dsRows=()=>DS[ds];
const f3=(x,d)=>x==null?'—':(+x).toFixed(d);
function renderTable(){const rows=dsRows(),G=calcSet(rows,P.g,U()),ed=ds==='work';$('dsName').textContent=DSN[ds];
 $('th').innerHTML='<tr><th>#</th><th>d (mm)</th><th>dc (mm)</th><th>h (m)</th><th>x (m)</th><th>y (m)</th><th>V (mL)</th><th>t (s)</th><th>Cc = (dc/d)²</th><th>Cc reported</th><th>Δ Cc</th><th>V_act (m/s)</th><th>V_th (m/s)</th><th>Cv</th><th>± u(Cv)</th><th>Cd = Cc·Cv</th><th>Cd = Q/Q_th</th>'+(ed||ds==='sess'?'<th></th>':'')+'</tr>';
 const cell=(i,f,v)=>{if(!ed)return'<td>'+(v==null?'—':v)+'</td>';const o=ORIG[i]?ORIG[i][f]:null,chg=(v==null?null:v)!==(o==null?null:o);return'<td><input type="number" step="any" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"'+(chg?' class="ed"':'')+'></td>'};
 $('tb').innerHTML=rows.map((r,i)=>{const c=G.c[i],cc=ccOf(r),q=calcQ(r,P.g),dl=cc!=null&&r.Cr!=null?cc-r.Cr:null;
  return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+FIELDS.map(f=>cell(i,f,r[f])).join('')+
  '<td>'+f3(cc,4)+(cc!=null&&cc>1?'<span class="chip bad">dc &gt; d</span>':'')+'</td><td>'+f3(r.Cr,3)+'</td><td>'+(dl!=null?(dl>0?'+':'')+dl.toFixed(4)+(Math.abs(dl)>.001?'<span class="chip bad">differs</span>':''):'—')+'</td>'+
  '<td>'+(c?c.Va.toFixed(3):'—')+'</td><td>'+(c?c.Vt.toFixed(3):'—')+'</td><td>'+(c?c.Cv.toFixed(4):'—')+(c&&(c.Cv>1||c.Cv<.5)?'<span class="chip bad">check</span>':'')+'</td><td>'+(c?c.uc.toFixed(4):'—')+'</td><td>'+(c&&c.Cd!=null?c.Cd.toFixed(4):'—')+'</td><td>'+(q?q.Cd.toFixed(4):'—')+'</td>'+(ed||ds==='sess'?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join('');
 if(!rows.length)$('tb').innerHTML='<tr><td colspan="18" style="text-align:left;color:var(--mu)">No readings yet. Use <i>Record needle readings</i> or <i>Record 5-head series</i> on the bench.</td></tr>';
 $('tb').querySelectorAll('tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable();dash()});
 $('tb').querySelectorAll('input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value);rows[+inp.dataset.i][inp.dataset.f]=(isFinite(v)&&v>0)?v:null;renderAll()});
 $('tb').querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.del,1);sel=Math.max(0,Math.min(sel,rows.length-1));renderAll()});
 $('tbtools').innerHTML=ed?'<button id="tAdd">Add row</button><button id="tRes">Restore report readings</button>':ds==='sess'?'<button id="tClr">Clear recorded readings</button>':'';
 if(ed){$('tAdd').onclick=()=>{DS.work.push({d:P.d,dc:null,h:null,x:null,y:null,V:null,t:null,Cr:null});renderAll()};$('tRes').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('tClr').onclick=()=>{DS.sess.length=0;sel=0;renderAll()};
 const ok=G.c.filter(Boolean),mu=ok.length?ok.reduce((a,b)=>a+b.uc,0)/ok.length:NaN,ccs=rows.map(ccOf).filter(v=>v!=null),mcc=ccs.length?ccs.reduce((a,b)=>a+b,0)/ccs.length:NaN,rp=rows.filter(r=>r.Cr!=null),mr=rp.length?rp.reduce((a,r)=>a+r.Cr,0)/rp.length:NaN;
 $('stats').innerHTML=[['Readings with x, y and h',G.n+' of '+rows.length],['Mean Cv (trajectory)',fx(G.m,4)],['Standard deviation of Cv',G.n>1?fx(G.sd,4):'–'],['Scatter (SD / mean)',G.n>1?fx(G.sd/G.m*100,2)+' %':'–'],['Cv from the slope of x vs √(yh)',fx(G.cvFit,4)],['Mean u(Cv)',fx(mu,4)],['Mean Cc from diameters (n = '+ccs.length+')',fx(mcc,4)],['Mean reported Cc',fx(mr,4)],['Mean Cd = Cc·Cv',fx(G.mCd,4)]].map(a=>'<div><span>'+a[0]+'</span><b>'+a[1]+'</b></div>').join('')}
function renderValid(){const rows=dsRows(),G=calcSet(rows,P.g,U()),out=[];
 const cc=REP.dc.map(dc=>Math.pow(dc/REP.d,2)),df=cc.map((c,i)=>c-REP.Cc[i]),ag=df.map(x=>Math.abs(x)<=.001);
 out.push('<div class="note"><b>Check of the report table.</b> The report gives an orifice diameter of '+REP.d+' mm and vena contracta diameters of '+REP.dc.join(', ')+' mm. The area ratio Cc = (dc/d)² is '+cc.map(c=>c.toFixed(4)).join(', ')+' and the report gives '+REP.Cc.join(', ')+'. '+
  (ag.every(x=>x)?'All three agree within rounding.':'Rows '+ag.map((a,i)=>a?null:i+1).filter(Boolean).join(', ')+' differ'+(ag.filter(a=>!a).length>1?'':'s')+' by more than rounding (row '+(ag.indexOf(false)+1)+': computed '+cc[ag.indexOf(false)].toFixed(4)+', reported '+REP.Cc[ag.indexOf(false)].toFixed(3)+'). The reported values are kept as recorded.')+'</div>');
 out.push('<div class="note"><b>Magnitude of Cc.</b> A sharp-edged orifice normally has Cc between 0.61 and 0.65. The values near 0.92 indicate that the jet diameter was read close to the orifice plane, or that the orifice edge is rounded. The bench uses the report values.</div>');
 out.push('<div class="note"><b>Trajectory readings.</b> The head, the x and y coordinates and the collected volumes and times are not recorded in the report. Cv and Cd are calculated only from complete readings entered or recorded in this laboratory.</div>');
 const dcb=[];rows.forEach((r,i)=>{if(r.d>0&&r.dc>r.d)dcb.push(i+1)});if(dcb.length)out.push('<div class="bad"><b>dc larger than d.</b> Row'+(dcb.length>1?'s ':' ')+dcb.join(', ')+': a contracted jet cannot be larger than the orifice. Correct the diameters; Cc is not valid for these rows.</div>');
 const bad=[];rows.forEach((r,i)=>{const c=G.c[i];if(c&&(c.Cv>1||c.Cv<.5))bad.push('row '+(i+1)+' (Cv = '+c.Cv.toFixed(3)+')')});
 if(bad.length)out.push('<div class="bad"><b>Unlikely Cv.</b> '+bad.join(', ')+'. Cv must lie below 1 and is normally 0.95 to 0.99 for a sharp-edged orifice; check the readings of x, y and h (all in metres).</div>');
 const dq=[];rows.forEach((r,i)=>{const c=G.c[i],q=calcQ(r,P.g);if(c&&q&&c.Cd!=null){const e=Math.abs(q.Cd-c.Cd)/c.Cd;if(e>.1)dq.push('row '+(i+1)+' ('+q.Cd.toFixed(3)+' from Q/Qth, '+c.Cd.toFixed(3)+' from Cc·Cv)')}});
 if(dq.length)out.push('<div class="note"><b>Cd does not agree.</b> '+dq.join(', ')+'. The two values of Cd should agree within about 10 %.</div>');
 if(G.n&&!bad.length)out.push('<div class="okbox"><b>Trajectory readings consistent.</b> All '+G.n+' complete readings give Cv between '+Math.min(...G.c.filter(Boolean).map(c=>c.Cv)).toFixed(3)+' and '+Math.max(...G.c.filter(Boolean).map(c=>c.Cv)).toFixed(3)+'.</div>');
 $('valid').innerHTML=out.join('')}
function renderRep(){const cc=REP.dc.map(dc=>Math.pow(dc/REP.d,2));$('rep').innerHTML=[['Orifice diameter d',REP.d+' mm','rep','Reported'],['Vena contracta diameter dc, reading 1',REP.dc[0]+' mm','rep','Reported'],['Vena contracta diameter dc, reading 2',REP.dc[1]+' mm','rep','Reported'],['Vena contracta diameter dc, reading 3',REP.dc[2]+' mm','rep','Reported'],
 ['Reported Cc, readings 1 to 3',REP.Cc.join(', '),'rep','Reported'],['Cc = (dc/d)² from the diameters',cc.map(c=>c.toFixed(4)).join(', '),'ok','Calculated'],['Head h, coordinates x and y, volume, time','not recorded in the report','asm','Blank']].map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td><td><span class="chip '+a[2]+'">'+a[3]+'</span></td></tr>').join('')}
function renderCoef(){$('cof').innerHTML=[['Cv','V<sub>actual</sub> / V<sub>th</sub> = x / (2√(hy))','trajectory x, y and head h',P.Cv.toFixed(3)],['Cc','A<sub>jet</sub> / A<sub>orifice</sub> = (dc / d)²','jet diameter at the vena contracta, '+dcOf().toFixed(2)+' mm of '+P.d.toFixed(1)+' mm',P.Cc.toFixed(4)],['Cd','Q<sub>actual</sub> / Q<sub>th</sub> = Cc · Cv','Cc and Cv, or collected volume and time',(P.Cc*P.Cv).toFixed(4)]].map(a=>'<tr><td style="text-align:left">'+a.join('</td><td style="text-align:left">')+'</td></tr>').join('')}
function renderNeedles(){const auto=$('chkAuto').checked;$('nh').innerHTML='<tr><th>Needle</th><th>x (mm)</th><th>y (mm)</th><th>V_act (m/s)</th><th>Cv</th></tr>';
 $('nb').innerHTML=nd.map((y,k)=>{const x=(k+1)*P.pitch,c=y==null?null:calcRow({d:P.d,h:S.H,x:x/1000,y:y/1000},P.g,U());return'<tr><td>'+(k+1)+'</td><td>'+x+'</td><td>'+(y==null?'—':auto?y:'<input type="number" step="'+P.res+'" data-k="'+k+'" value="'+y+'">')+'</td><td>'+(c?c.Va.toFixed(3):'—')+'</td><td>'+(c?c.Cv.toFixed(3):'—')+'</td></tr>'}).join('');
 $('nb').querySelectorAll('input').forEach(i=>i.onchange=()=>{const v=parseFloat(i.value);nd[+i.dataset.k]=isFinite(v)&&v>0?v:null;renderNeedles();renderChart();dash()});
 $('nnote').textContent=auto?'Needles follow the jet; x is measured from the vena contracta. Untick "Needles follow the jet" to set a needle by hand. A dash (—) marks a needle beyond the collection tank.':'Manual mode: type the vertical distance y read for each needle.'}
function renderAll(){renderTable();renderValid();renderNeedles();renderChart();dash();syncUI()}

/* ---------- dashboard ---------- */
function sci(x,d){const S2={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};if(!isFinite(x)||x===0)return'0';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>S2[c]||c).join('')}
function dash(){const s=S,py=probeY(),r={d:P.d,dc:dcOf(),h:s.H,x:PR.x/1000,y:py/1000},c=(isFinite(py)&&s.H>.002)?calcRow(r,P.g,U()):null,Vm=P.Cv*Math.sqrt(2*P.g*s.H),G=calcSet(dsRows(),P.g,U()),row=dsRows()[sel],rc=row&&calcRow(row,P.g,U());
 const Re=P.rho*(c?c.Va:Vm)*dcOf()/1000/P.mu,A=areaOf(P.d),q=(s.sw.t>0&&s.sv>0)?calcQ({d:P.d,h:s.H,V:s.sv,t:s.sw.t},P.g):null;
 const trial=row?'Row '+(sel+1)+' of '+({orig:'original data',work:'working copy',sess:'recorded data'})[ds]+(rc?', Cv '+rc.Cv.toFixed(3):', no trajectory readings'):'Live bench';
 const L=[['Experimental trial',trial],['Orifice diameter d',P.d.toFixed(2)+' mm'],['Vena contracta diameter dc',dcOf().toFixed(2)+' mm'],['Orifice area A',sci(A,3)+' m²'],['Coefficient of contraction Cc = (dc/d)²',P.Cc.toFixed(4)],['Water head h (live)',(s.H*1000).toFixed(1)+' mm (set '+(s.hset*1000).toFixed(0)+' mm)'],
 ['Horizontal distance x',(PR.x/1000).toFixed(3)+' m'],['Vertical drop y',isFinite(py)?(py/1000).toFixed(4)+' m':'–'],['Time of flight x / V',c?c.t.toFixed(3)+' s':'–'],
 ['Actual velocity V = x√(g/2y)',c?c.Va.toFixed(3)+' m/s':'–'],['Theoretical velocity √(2gh)',s.H>.002?Math.sqrt(2*P.g*s.H).toFixed(3)+' m/s':'–'],['Coefficient of velocity Cv',c?c.Cv.toFixed(4)+' ± '+c.uc.toFixed(4):'–'],['Cd = Cc · Cv (probe)',c?c.Cd.toFixed(4):'–'],['Cd = Q/Qth (stopwatch)',q?q.Cd.toFixed(4):'–'],
 ['Cv of the bench model',P.Cv.toFixed(3)],['Mean Cv of the data set',G.n?G.m.toFixed(4)+' (n = '+G.n+')':'no complete rows'],['Jet Reynolds number',isFinite(Re)?Re.toFixed(0):'–'],['Discharge Q (model)',(s.Qo*1e6).toFixed(1)+' mL/s'],['Gravity g',P.g.toFixed(2)+' m/s²'],['Run time',s.sw.t.toFixed(2)+' s']];
 $('dash').innerHTML=L.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hT').textContent=s.sw.t.toFixed(2)+' s';$('hH').textContent=(s.H*1000).toFixed(1)+' mm';$('hV').textContent=(s.vol/1000).toFixed(2)+' L';
 let m='';if(!s.open)m='The orifice is closed. The jet is stopped.';else if(!s.supply)m='The supply is closed. The head falls as the tank drains.';else if(s.H<s.hset-.004)m='The supply cannot keep pace with the discharge of this orifice, so the head is below the set value.';
 if(s.vol>=P.basinMax-1)m='The collection tank is full. Empty it to continue.';else if(isFinite(py)&&py>Dmax&&flowing())m='The probe is below the collection tank. The jet lands at x = '+(jetX(Dmax/1000,s.H,P.Cv)).toFixed(3)+' m.';
 if(PR.man&&flowing()){const yj=jetDrop(PR.x/1000,s.H,P.Cv)*1000;if(Math.abs(yj-PR.y)>P.res)m='The manual y differs from the jet at this x by '+(PR.y-yj).toFixed(1)+' mm, so the calculated Cv differs from the bench value.'}
 $('msg').textContent=(Date.now()<FL.u)?FL.t:m;
 $('last').innerHTML=c?'At <b>x = '+(PR.x/1000).toFixed(3)+' m</b> from the vena contracta the jet is <b>y = '+(py/1000).toFixed(4)+' m</b> below the axis at a head of <b>'+(s.H*1000).toFixed(1)+' mm</b>: V = '+c.Va.toFixed(3)+' m/s, V<sub>th</sub> = '+c.Vt.toFixed(3)+' m/s, <b>Cv = '+c.Cv.toFixed(4)+'</b>, Cc = '+c.Cc.toFixed(4)+', <b>Cd = Cc·Cv = '+c.Cd.toFixed(4)+'</b>.':'No jet at the probe. Open the orifice and the supply, or enter a horizontal distance within the jet.'}

/* ---------- graphs ---------- */
const TABS=['Jet trajectory','Horizontal distance vs vertical drop','Actual vs theoretical velocity','Cv vs water head','Experimental vs theoretical trajectory','x vs √(yh) (slope = 2Cv)','Cc: reported vs diameters'];
function meas(){const rows=dsRows(),G=calcSet(rows,P.g,U()),pts=[];rows.forEach((r,i)=>{if(G.c[i])pts.push(Object.assign({x:r.x,y:r.y,h:r.h,d:r.d},G.c[i]))});
 if(pts.length)return{pts,src:'data',G};
 const H=r3(S.H);nd.forEach((y,k)=>{if(y==null||y<10||S.H<.002)return;const r={d:P.d,dc:dcOf(),h:H,x:(k+1)*P.pitch/1000,y:y/1000},c=calcRow(r,P.g,U());if(c)pts.push(Object.assign({x:r.x,y:r.y,h:r.h,d:r.d},c))});
 return{pts,src:'live',G:calcSet(pts.map(p=>({d:p.d,dc:dcOf(),h:p.h,x:p.x,y:p.y})),P.g,U())}}
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const M=meas(),pts=M.pts,G=M.G,H=S.H;let cfg;
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,w)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:w||2,borderDash:dash||[]});
 const dots=(label,data,col)=>({label,data,showLine:false,pointRadius:5,backgroundColor:col});
 const curve=(h,Cv,xmax)=>{const o=[];for(let i=0;i<=40;i++){const x=xmax*i/40;o.push({x:+x.toFixed(4),y:+(x*x/(4*Cv*Cv*h)).toFixed(5)})}return o};
 const groups=()=>{const m=new Map();pts.forEach(p=>{const k=p.h.toFixed(2);if(!m.has(k))m.set(k,[]);m.get(k).push(p)});return[...m.entries()].map(([k,a])=>({h:+k,a}))};
 const rows=dsRows();
 $('cmpTxt').innerHTML=tab===1?'<div class="sub">Live bench: head '+(H*1000).toFixed(1)+' mm, orifice '+P.d.toFixed(1)+' mm, bench Cv '+P.Cv.toFixed(3)+'. x is measured from the vena contracta. The ideal curve is the trajectory for Cv = 1.</div>':tab===7?'':(M.src==='live'?'<div class="note">The selected data set has no complete trajectory rows, so this graph shows the needle readings of the live bench (head '+(H*1000).toFixed(1)+' mm).</div>':'<div class="sub">'+pts.length+' complete readings from the selected data set.</div>');
 if(tab===7){const rr=rows.map((r,i)=>({r,i,cc:ccOf(r)})).filter(o=>o.cc!=null);
  if(!rr.length){cfg={type:'bar',data:{labels:[],datasets:[]},options:base('','')};$('cmpTxt').innerHTML='<div class="note">The selected data set has no rows with both d and dc.</div>'}
  else{const o=base('Reading','Coefficient of contraction Cc');const v=rr.flatMap(a=>[a.cc,a.r.Cr]).filter(x=>x!=null);o.scales.y.min=Math.max(0,+(Math.min(...v)-.05).toFixed(2));o.scales.y.max=+(Math.max(...v,1)+.02).toFixed(2);
   cfg={type:'bar',data:{labels:rr.map(a=>'Row '+(a.i+1)+' (dc '+a.r.dc+' mm)'),datasets:[{label:'Reported Cc',data:rr.map(a=>a.r.Cr),backgroundColor:'#ff9f1c'},{label:'Cc = (dc/d)² from the diameters',data:rr.map(a=>+a.cc.toFixed(4)),backgroundColor:'#4aa3ff'}]},options:o};
   $('cmpTxt').innerHTML='<div class="sub">Cc is the area ratio of the contracted jet to the orifice. It is a different coefficient from Cv.</div>'}}
 else if(tab===1){const xe=flowing()?jetX(Dmax/1000,H,P.Cv):.4,xm=Math.ceil(xe*20)/20,d=[];
  d.push(line('Ideal jet (Cv = 1)',curve(H,1,xm),'#8a97a5',[6,4],1.5));d.push(line('Bench jet (Cv = '+P.Cv.toFixed(3)+')',curve(H,P.Cv,xm),PAL[0]));
  d.push(dots('Needle readings',nd.map((y,k)=>y==null?null:{x:(k+1)*P.pitch/1000,y:y/1000}).filter(Boolean),PAL[1]));const py=probeY();if(isFinite(py))d.push(dots('Measuring point',[{x:PR.x/1000,y:py/1000}],PAL[4]));
  const o=base('Horizontal distance x from the vena contracta (m)','Drop below the orifice axis y (m)');o.scales.y.reverse=true;o.scales.y.min=0;o.scales.y.max=+(Dmax/1000).toFixed(3);o.scales.x.min=0;o.scales.x.max=xm;cfg={type:'scatter',data:{datasets:d},options:o}}
 else if(!pts.length){cfg={type:'bar',data:{labels:[],datasets:[]},options:base('','')};$('cmpTxt').innerHTML='<div class="note">No jet at the needles. Open the orifice and the supply.</div>'}
 else if(tab===2){const d=[];let xm=0;groups().forEach((g,i)=>{const col=PAL[i%5];g.a.forEach(p=>xm=Math.max(xm,p.x));d.push(dots('Readings, h = '+(g.h*1000).toFixed(0)+' mm',g.a.map(p=>({x:p.x,y:p.y})),col))});
  groups().forEach((g,i)=>d.push(line('Fitted curve, h = '+(g.h*1000).toFixed(0)+' mm',curve(g.h,isFinite(G.cvFit)?G.cvFit:P.Cv,xm*1.1),PAL[i%5],[],1.5)));
  cfg={type:'scatter',data:{datasets:d},options:base('Horizontal distance x (m)','Vertical drop y (m)')}}
 else if(tab===3){const mx=Math.max(...pts.map(p=>p.Vt))*1.05;cfg={type:'scatter',data:{datasets:[dots('Readings',pts.map(p=>({x:p.Vt,y:p.Va})),PAL[1]),line('Slope = Cv from the fit ('+fx(G.cvFit,3)+')',[{x:0,y:0},{x:mx,y:mx*G.cvFit}],PAL[0]),line('V actual = V theoretical (Cv = 1)',[{x:0,y:0},{x:mx,y:mx}],'#8a97a5',[6,4],1.5)]},options:base('Theoretical velocity √(2gh) (m/s)','Actual velocity x√(g/2y) (m/s)')}}
 else if(tab===4){const hs=pts.map(p=>p.h),a=Math.min(...hs)-.03,b=Math.max(...hs)+.03,cvs=pts.map(p=>p.Cv),lo=Math.min(...cvs,P.Cv)-.03,hi=Math.min(1.08,Math.max(...cvs,1)+.03);
  const d=[dots('Calculated Cv',pts.map(p=>({x:p.h,y:p.Cv})),PAL[1]),line('Mean of the calculated Cv',[{x:a,y:G.m},{x:b,y:G.m}],PAL[0],[],1.5),line('Cv = 1',[{x:a,y:1},{x:b,y:1}],'#8a97a5',[6,4],1.2),line('Value quoted in the report (about 0.97)',[{x:a,y:.97},{x:b,y:.97}],'#2fbf7f',[2,3],1.2)];
  const o=base('Water head h (m)','Coefficient of velocity Cv');o.scales.y.min=+lo.toFixed(2);o.scales.y.max=+hi.toFixed(2);o.scales.x.min=Math.max(0,+a.toFixed(3));o.scales.x.max=+b.toFixed(3);cfg={type:'scatter',data:{datasets:d},options:o}}
 else if(tab===5){const gs=groups(),d=[];let xm=0;pts.forEach(p=>xm=Math.max(xm,p.x));xm*=1.15;gs.slice(0,5).forEach((g,i)=>{const col=PAL[i%5],lb=(g.h*1000).toFixed(0)+' mm';d.push(dots('Measured, h = '+lb,g.a.map(p=>({x:p.x,y:p.y})),col));d.push(line('Ideal, h = '+lb,curve(g.h,1,xm),col,[6,4],1));d.push(line('With fitted Cv, h = '+lb,curve(g.h,isFinite(G.cvFit)?G.cvFit:P.Cv,xm),col,[],1.8))});
  const o=base('Horizontal distance x (m)','Drop below the orifice axis y (m)');o.scales.y.reverse=true;o.scales.x.min=0;cfg={type:'scatter',data:{datasets:d},options:o}}
 else{const X=pts.map(p=>({x:Math.sqrt(p.y*p.h),y:p.x})),mx=Math.max(...X.map(p=>p.x))*1.1;cfg={type:'scatter',data:{datasets:[dots('Readings',X,PAL[1]),line('Fit through the origin, slope = 2Cv = '+fx(G.slope,4),[{x:0,y:0},{x:mx,y:mx*G.slope}],PAL[0]),line('Slope 2 (Cv = 1)',[{x:0,y:0},{x:mx,y:2*mx}],'#8a97a5',[6,4],1.5)]},options:base('√(y h) (m)','Horizontal distance x (m)')}}
 CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('');PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const old={At:P.At,zo:P.zo,pitch:P.pitch,nN:P.nN},bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});P.nN=Math.round(P.nN);
 $('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';
 if(old.At!==P.At||old.zo!==P.zo){buildTank();buildNeedles()}else if(old.pitch!==P.pitch||old.nN!==P.nN)buildNeedles();else alignNeedles();renderAll()}

/* ---------- bench actions ---------- */
function recRows(rows){rows.forEach(r=>DS.sess.push(r));ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1;renderAll()}
function noJet(){if(flowing())return false;flash('There is no jet. Open the orifice and the supply first.');return true}
function swReading(){return(!S.sw.run&&S.sw.t>0&&S.sv>0)?{V:Math.round(S.sv),t:+S.sw.t.toFixed(2)}:{V:null,t:null}}
$('bal').onclick=()=>{alignNeedles(true);renderAll()};
$('brec').onclick=()=>{if(noJet())return;const H=r3(S.H),rows=[],sw=swReading(),dc=+dcOf().toFixed(1);nd.forEach((y,k)=>{if(y!=null&&y>=10)rows.push(Object.assign({d:P.d,dc,h:H,x:(k+1)*P.pitch/1000,y:y/1000,Cr:null},sw))});if(rows.length)recRows(rows);else flash('No needle reads a drop of 10 mm or more at this head.')};
$('bser').onclick=()=>{if(noJet())return;alignCount++;const x=Math.max(P.pitch,Math.round(PR.x/P.pitch)*P.pitch),rows=[],dc=+dcOf().toFixed(1);[.20,.25,.30,.35,.40].forEach((h,i)=>{let y=jetDrop(x/1000,h,P.Cv)*1000+P.sc*((Math.sin((i+1)*12.9898+alignCount*78.233)*43758.5453)%1);y=Math.max(P.res,Math.round(y/P.res)*P.res);if(y<=Dmax&&y>=10)rows.push({d:P.d,dc,h,x:x/1000,y:y/1000,V:null,t:null,Cr:null})});
 if(!rows.length){flash('At x = '+x+' mm the drop is outside 10 mm to '+Math.round(Dmax)+' mm for these heads. Change the horizontal distance.');return}recRows(rows)};
$('bload').onclick=()=>{const r=dsRows()[sel];if(!r)return;if(r.d>0)setDia(r.d);if(r.dc>0&&r.d>0)P.Cc=clamp(Math.pow(r.dc/r.d,2),.5,1);$('p_Cc').value=+P.Cc.toFixed(4);if(r.h>0){S.hset=S.H=r.h;$('hs').value=r.h}if(r.x>0)PR.x=clamp(Math.round(r.x*1000),10,900);if(r.y>0&&r.x>0){PR.man=true;PR.y=r.y*1000}else PR.man=false;S.open=true;S.supply=true;alignNeedles();renderAll()};
document.querySelectorAll('button[data-d]').forEach(b=>b.onclick=()=>setDia(+b.dataset.d));
document.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>setDc(+b.dataset.c));
$('dIn').onchange=e=>setDia(+e.target.value);$('dcIn').onchange=e=>setDc(+e.target.value);
$('hs').oninput=e=>{S.hset=+e.target.value;$('hv').textContent=(S.hset*1000).toFixed(0)+' mm'};
$('bjet').onclick=()=>{S.open=!S.open;renderAll()};$('bsup').onclick=()=>{S.supply=!S.supply;renderAll()};
$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('sw1').onclick=()=>{S.sw.run=true;syncUI()};$('sw2').onclick=()=>{S.sw.run=false;syncUI()};$('sw3').onclick=()=>{S.sw.run=false;S.sw.t=0;S.sv=0;syncUI();dash()};$('bemp').onclick=()=>{S.vol=0;dash()};
$('pxs').oninput=e=>{PR.x=+e.target.value;$('pxv').textContent=(PR.x/1000).toFixed(3)+' m';if(!PR.man)$('pyIn').value=fmtY();dash();renderChart()};
$('pman').onchange=e=>{PR.man=e.target.checked;if(PR.man){const y=probeY();PR.y=isFinite(y)?y:50}syncUI();dash();renderChart()};
$('pyIn').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>0){PR.y=v;PR.man=true}syncUI();dash();renderChart()};
$('chkAuto').onchange=()=>{if($('chkAuto').checked)alignNeedles();renderNeedles();renderChart()};
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
function fmtY(){const y=probeY();return isFinite(y)?y.toFixed(1):''}
function syncUI(){const q=(id,t,on)=>{const e=$(id);e.textContent=t;e.classList.toggle('on',!!on)};
 q('bjet',S.open?'Close orifice':'Open orifice',!S.open);q('bsup',S.supply?'Close supply':'Open supply',!S.supply);q('bpause',S.paused?'Resume':'Pause',S.paused);
 $('sw1').disabled=S.sw.run;$('sw2').disabled=!S.sw.run;
 if(document.activeElement!==$('dIn'))$('dIn').value=P.d;if(document.activeElement!==$('dcIn'))$('dcIn').value=+dcOf().toFixed(2);
 $('hs').value=S.hset;$('hv').textContent=(S.hset*1000).toFixed(0)+' mm';$('pxs').value=PR.x;$('pxv').textContent=(PR.x/1000).toFixed(3)+' m';$('pman').checked=PR.man;if(document.activeElement!==$('pyIn'))$('pyIn').value=PR.man?PR.y:fmtY();
 const rp=Math.abs(P.d-REP.d)<1e-6;$('dchip').innerHTML='<span class="chip '+(rp?'rep':'asm')+'">'+(rp?'Report value':'Custom value')+'</span>';
 const rc=REP.dc.some(v=>Math.abs(dcOf()-v)<.005)&&rp;$('cchip').innerHTML='<span class="chip '+(rc?'rep':'asm')+'">'+(rc?'Report reading':'Custom value')+' · Cc '+P.Cc.toFixed(4)+'</span>';
 document.querySelectorAll('button[data-d]').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.d-P.d)<1e-6));document.querySelectorAll('button[data-c]').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.c-dcOf())<.005))}

/* ---------- pointer inspection on the board ---------- */
const rc=new THREE.Raycaster(),ndc=new THREE.Vector2();let down=null;
function boardHit(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));rc.setFromCamera(ndc,cam);const h=rc.intersectObject(board);if(!h.length)return null;const p=h[0].point;return{x:(p.x-XC)*1000,y:(YO+.05-p.y)*1000-50}}
cv.addEventListener('pointermove',e=>{const h=boardHit(e);$('hC').textContent=h?'x '+(h.x/1000).toFixed(3)+' · y '+(h.y/1000).toFixed(3)+' m':'–'});
cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY}});
cv.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>4){down=null;return}down=null;const h=boardHit(e);if(!h||h.x<10||h.x>900)return;PR.x=Math.round(h.x);PR.man=false;syncUI();dash();renderChart()});

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const ts=S.paused?0:(+$('tsc').value||1),sd=dt*ts,n=Math.max(1,Math.ceil(sd/.05)),hh=sd/n;if(sd>0)for(let i=0;i<n;i++)stepRig(S,hh,P);
 if($('chkAuto').checked&&Math.abs(S.H-lastH)>2e-4){lastH=S.H;alignNeedles();PS=1}
 update3D(dt);acc+=dt;
 if(acc>.2){acc=0;dash();drawSw();if(PS){PS=0;renderNeedles();if(tab<=1||meas().src==='live')renderChart()}if($('sw1').disabled!==S.sw.run)syncUI()}
 rd.render(sc,cam)}
function init(){S=mkRig(P);S.paused=false;buildPars();buildTank();buildNeedles();alignNeedles();lastH=S.H;$('hs').value=S.hset;renderRep();renderCoef();renderAll();go('ov');tw.t=1;PS=1;loop()}
init();
