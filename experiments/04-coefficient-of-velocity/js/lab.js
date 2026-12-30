/*PHYS-START*/
const PH={Cv:0.97,qs:0.30,drop:0.30,park:1.15,vmax:1.5,spill:0.02,cylCap:1000};
function areaOf(dmm){return Math.PI*dmm*dmm/4e6}
function landX(H,Cv,drop){return Cv*Math.sqrt(4*Math.max(H,0)*drop)}
function mkRig(P){return{supply:true,plug:false,swap:false,d:P.d0,dAct:P.d0,hset:.30,H:.30,Qo:0,over:false,cd:P.cd,mode:'time',stopT:20,stopV:225,cylV:0,funX:PH.park,clock:0,ph1:Math.random()*6.28,ph2:Math.random()*6.28,tm:{st:'idle',t:0,V:0,hs:0},last:null,lastId:0,msg:''}}
function startTimer(s,P,autoEmpty){if(s.tm.st!=='idle')return false;if(!(s.Qo>0)){s.msg='There is no jet to collect. Open the supply and the orifice first.';return false}
 if(autoEmpty)s.cylV=0;s.tm={st:'moving',t:0,V:0,hs:0};s.msg='';return true}
function finish(s,P,end,tEnd,Vend){s.cylV=Math.max(0,s.cylV-(s.tm.V-Vend));const mean=s.tm.hs/Math.max(s.tm.t,1e-9),rd=end==='vol'?Vend:Math.round(Vend/P.res)*P.res;
 s.lastId++;s.last={id:s.lastId,d:s.dAct,h:+(Math.round(mean*1000)/1000).toFixed(3),Vml:+rd.toFixed(3),V:+(rd/1e6).toFixed(9),t:Math.round(tEnd*100)/100,mode:end};s.tm={st:'idle',t:tEnd,V:Vend,hs:0};if(end==='full')s.msg='Measuring cylinder full: stopwatch stopped.'}
function stopTimer(s,P){if(s.tm.st==='run')finish(s,P,'manual',s.tm.t,s.tm.V);else if(s.tm.st==='moving')s.tm={st:'idle',t:0,V:0,hs:0}}
function stepRig(s,h,P){
 const A=areaOf(s.dAct),Qs=s.supply?PH.qs/1000:0;
 const fl=1+.003*Math.sin(1.3*s.clock+s.ph1)+.002*Math.sin(3.1*s.clock+s.ph2);
 s.Qo=(s.plug||s.swap||s.H<=0)?0:s.cd*A*Math.sqrt(2*P.g*s.H)*fl;
 s.H+=((Qs-s.Qo)/P.At)*h;if(s.H<0)s.H=0;s.over=false;
 if(s.H>s.hset){const ex=s.H-s.hset;s.H-=Math.min(ex,PH.spill*h);s.over=true}
 const xL=landX(s.H,PH.Cv,PH.drop);
 if(s.tm.st==='run'){s.funX=xL}else if(s.tm.st==='moving'){const dx=xL-s.funX,st=PH.vmax*h;s.funX+=Math.abs(dx)<=st?dx:Math.sign(dx)*st;if(Math.abs(s.funX-xL)<.004){s.tm={st:'run',t:0,V:0,hs:0}}}
 else{const dx=PH.park-s.funX,st=PH.vmax*h;s.funX+=Math.abs(dx)<=st?dx:Math.sign(dx)*st}
 if(s.tm.st==='run'){const dv=s.Qo*h*1e6;s.tm.t+=h;s.tm.V+=dv;s.cylV+=dv;s.tm.hs+=s.H*h;let end=null,tE=s.tm.t,VE=s.tm.V;
  if(s.mode==='time'&&s.tm.t>=s.stopT){const f=(s.stopT-(s.tm.t-h))/h;tE=s.stopT;VE=s.tm.V-dv+dv*f;end='time'}
  else if(s.mode==='vol'&&s.tm.V>=s.stopV&&dv>0){const f=(s.stopV-(s.tm.V-dv))/dv;tE=s.tm.t-h+f*h;VE=s.stopV;end='vol'}
  else if(s.cylV>=PH.cylCap)end='full';
  if(end)finish(s,P,end,tE,VE)}
 s.clock+=h}
function calcAll(rows,g,u){
 const c=rows.map(r=>{if(!(r.d>0&&r.h>0&&r.V>0&&r.t>0))return null;const A=areaOf(r.d),v=Math.sqrt(2*g*r.h),Qth=A*v,Qa=r.V/r.t,cd=Qa/Qth,rel=Math.sqrt(Math.pow(u.V/r.V,2)+Math.pow(u.t/r.t,2)+Math.pow(2*u.d/r.d,2)+Math.pow(.5*u.h/r.h,2));return{A,v,Qth,Qa,cd,df:(cd-1)*100,ucd:cd*rel}});
 const map=new Map();rows.forEach((r,i)=>{if(!c[i])return;const k=(+r.d).toFixed(2);if(!map.has(k))map.set(k,{d:+r.d,idx:[]});map.get(k).idx.push(i)});
 const groups=[...map.values()].sort((a,b)=>a.d-b.d).map(gr=>{const n=gr.idx.length,cds=gr.idx.map(i=>c[i].cd),m=cds.reduce((a,b)=>a+b,0)/n,sd=n>1?Math.sqrt(cds.reduce((a,x)=>a+(x-m)*(x-m),0)/(n-1)):0,avg=f=>gr.idx.reduce((a,i)=>a+f(i),0)/n;
  return Object.assign(gr,{n,cd:m,sd,cv:m?sd/m*100:0,Qa:avg(i=>c[i].Qa),Qth:avg(i=>c[i].Qth),h:avg(i=>rows[i].h),t:avg(i=>rows[i].t),V:avg(i=>rows[i].V),A:areaOf(gr.d),min:Math.min(...cds),max:Math.max(...cds),uc:Math.sqrt((sd*sd+avg(i=>c[i].ucd*c[i].ucd))/n)})});
 const ok=c.filter(x=>x);return{c,groups,n:ok.length,cd:ok.length?ok.reduce((a,x)=>a+x.cd,0)/ok.length:NaN}}
/*PHYS-END*/

const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=THREE.Vector3;
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(!isFinite(x)||x===0)return'0';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,At:.0181,zo:.04,qs:.30,Cv:.97,cd:.71,pitch:50,res:5,uV:2.5,ut:.2,ud:.05,uh:1,d0:3};
const ORIG=[
 {d:3,h:.263,V:.000225,t:20,Qr:.00001125},{d:3,h:.320,V:.000250,t:20,Qr:.00001250},{d:3,h:.329,V:.000260,t:20,Qr:.00001300},{d:3,h:.360,V:.000265,t:20,Qr:.00001325},{d:3,h:.385,V:.000275,t:20,Qr:.00001375},
 {d:6,h:.260,V:.000440,t:10,Qr:.00004400},{d:6,h:.288,V:.000450,t:10,Qr:.00004500},{d:6,h:.324,V:.000470,t:10,Qr:.00004700},{d:6,h:.349,V:.000520,t:10,Qr:.00005200},{d:6,h:.377,V:.000530,t:10,Qr:.00005300}];
const DS={orig:ORIG,work:ORIG.map(r=>({d:r.d,h:r.h,V:r.V,t:r.t})),sess:[]},DSN={orig:'Original report readings (locked): 3 mm and 6 mm orifices, five trials each',work:'Editable working copy of the report readings. Edited cells are outlined.',sess:'Trials recorded from the simulated bench'};
let ds='orig',sel=0,S,handled=0,tab=1,CH=null,trace=[],lastTr=0;
const U=()=>({V:P.uV/1e6,t:P.ut,d:P.ud,h:P.uh/1000});
const GR=()=>calcAll(DS[ds],P.g,U());
const PARS=[
 ['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['At','Tank cross-sectional area (from the Experiment 5 report data)','m²','rep',.005,.05,.0001],['zo','Height of the orifice axis above the tank base','m','asm',.02,.1,.005],
 ['qs','Water supply rate to the tank','L/s','asm',.1,1,.01],['Cv','Jet velocity coefficient used for the trajectory (model)','–','asm',.9,1,.005],['cd','Orifice C_d used by the simulated bench','–','asm',.5,1,.001],
 ['pitch','Needle pitch','mm','rep',10,100,5],['res','Measuring-cylinder reading resolution','mL','asm',1,20,1],
 ['uV','Uncertainty of volume u(V)','mL','asm',.5,20,.5],['ut','Uncertainty of time u(t)','s','asm',.01,2,.01],['ud','Uncertainty of diameter u(d)','mm','asm',.01,.5,.01],['uh','Uncertainty of head u(h)','mm','asm',.1,10,.1]];

/* ---------- three.js scene ---------- */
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
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||14);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.85));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(1024,1024);dl.shadow.camera.left=-4;dl.shadow.camera.right=4;dl.shadow.camera.top=4;dl.shadow.camera.bottom=-4;dl.shadow.camera.near=.5;dl.shadow.camera.far=14;sc.add(dl);
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),trayM=mat(0xb9c5d0,.6,.2);
const BT=.75,BY=.78,PLAT=1.46,TH=.6;
/* room */
box(10,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(10,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-5,2.2,-.5,wallM);box(.1,4.4,8,5,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Coefficient of Discharge',60,90);x.font='46px sans-serif';x.fillText('Q = Cd · A · √(2gh)',60,185);x.fillText('Cd = Q actual / Q theoretical',60,265);x.font='32px sans-serif';x.fillText('Fluid Mechanics Laboratory — Orifice discharge',60,360);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.5,2.4,-3);sc.add(m)})();
/* workbench and basin */
box(2.9,.06,.95,.5,.72,0,wood);[[-.85,-.4],[1.85,-.4],[-.85,.4],[1.85,.4]].forEach(a=>box(.06,.72,.06,a[0],.36,a[1],dark));box(2.8,.03,.85,.5,.25,0,dark);
box(1.5,.02,.62,.5,.77,0,trayM);[[.5,.31,1.5,.1,.02],[.5,-.31,1.5,.1,.02]].forEach(a=>box(a[2],a[3],a[4],a[0],.82,a[1],trayM));[[-.25,0],[1.25,0]].forEach(a=>box(.02,.1,.62,a[0],.82,a[1],trayM));
const basW=add(ubox(waterM()));basW.position.set(.5,.78,0);basW.scale.set(1.46,.008,.58);basW.visible=false;
box(1.4,.012,.08,.5,.79,.0,mat(0x5a6877,.6,.3));
/* support frame */
[[-.32,-.14],[-.32,.14],[.06,-.14],[.06,.14]].forEach(a=>box(.04,PLAT-BT-.005,.04,a[0],(PLAT+BT)/2,a[1],dark));
box(.42,.02,.36,-.13,PLAT-.01,0,dark);[1.0,1.3].forEach(y=>{box(.42,.025,.025,-.13,y,.14,dark);box(.42,.025,.025,-.13,y,-.14,dark);box(.025,.025,.28,-.32,y,0,dark);box(.025,.025,.28,.06,y,0,dark)});
/* shape helpers */
function shapeGeom(dmm,R,depth){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);const h=new THREE.Path();h.absarc(0,0,dmm/2000,0,Math.PI*2,true);s.holes.push(h);return new THREE.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false,curveSegments:40})}
/* tank, scales, orifice assembly (rebuilt when the tank area or the axis height changes) */
let tankG=null,tW,pzW,sp,drain,plF,plugM,plateD=3,Wt=.1345,YO=PLAT+.04;
function rulerTex(zero){const c=document.createElement('canvas');c.width=120;c.height=1200;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,120,1200);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 26px sans-serif';x.textBaseline='middle';
 for(let mm=0;mm<=600;mm+=10){const y=1200-mm*2,rel=mm-(zero?P.zo*1000:0),mj=Math.abs(rel%100)<1e-6,md=Math.abs(rel%50)<1e-6;x.lineWidth=mj?3:md?2:1;x.beginPath();x.moveTo(0,y);x.lineTo(mj?50:md?36:22,y);x.stroke();if(mj&&mm>0&&mm<600)x.fillText(Math.round(rel),54,y)}
 if(zero){const y=1200-P.zo*2000;x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,y);x.lineTo(120,y);x.stroke();x.fillStyle='#d32f2f';x.fillText('0',60,y-14)}return new THREE.CanvasTexture(c)}
function buildTank(){
 if(tankG){sc.remove(tankG);tankG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 tankG=new THREE.Group();sc.add(tankG);Wt=Math.sqrt(P.At);YO=PLAT+P.zo;const cx=-Wt/2;
 const gl=new THREE.Mesh(new THREE.BoxGeometry(Wt,TH,Wt),glassM());gl.position.set(cx,PLAT+TH/2,0);gl.renderOrder=3;tankG.add(gl);
 const ed=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Wt,TH,Wt)),new THREE.LineBasicMaterial({color:0x5b6f80}));ed.position.copy(gl.position);tankG.add(ed);
 box(Wt+.03,.012,Wt+.03,cx,PLAT+.006,0,dark,tankG);
 tW=ubox(waterM());tW.position.set(cx,PLAT+.012,0);tW.scale.set(Wt-.008,.01,Wt-.008);tankG.add(tW);
 /* overflow standpipe and drain */
 const sx=cx-Wt/2+.03,sz=-Wt/2+.03;sp=ucyl(steel,12);sp.position.set(sx,PLAT+.012,sz);sp.scale.set(.009,.3,.009);tankG.add(sp);
 const dp=ucyl(pipeM2(),12);dp.position.set(sx,.93,sz);dp.scale.set(.012,PLAT-.93,.012);tankG.add(dp);
 const N=14,gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const dpt=new THREE.Points(gg,new THREE.PointsMaterial({color:0xffffff,size:.01}));dpt.frustumCulled=false;tankG.add(dpt);drain={o:dpt,N,sx,sz,ph:Math.random()};
 /* water-level scale on the tank front, head scale with piezometer tube beside the tank */
 const m1=new THREE.Mesh(new THREE.PlaneGeometry(.036,TH),new THREE.MeshBasicMaterial({map:rulerTex(false)}));m1.position.set(-.032,PLAT+TH/2,Wt/2+.004);tankG.add(m1);
 const px=-Wt-.035,pz=Wt/2-.01;const tube=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,TH,12),glassM());tube.position.set(px,PLAT+TH/2,pz);tube.renderOrder=3;tankG.add(tube);
 const hc=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.04,10),steel);hc.rotation.z=Math.PI/2;hc.position.set(-Wt-.01,PLAT+.02,pz);tankG.add(hc);
 pzW=ucyl(waterM(),10);pzW.position.set(px,PLAT,pz);pzW.scale.set(.0052,.01,.0052);tankG.add(pzW);
 const m2=new THREE.Mesh(new THREE.PlaneGeometry(.04,TH),new THREE.MeshBasicMaterial({map:rulerTex(true)}));m2.position.set(px-.03,PLAT+TH/2,pz+.003);tankG.add(m2);
 /* flange, orifice plate, bolts and plug */
 const fl=new THREE.Mesh(shapeGeom(25,.04,.01),steel);fl.rotation.y=Math.PI/2;fl.position.set(0,YO,0);fl.castShadow=true;tankG.add(fl);
 plF=new THREE.Mesh(shapeGeom(plateD,.03,.004),mat(0xc8d0d8,.3,.9));plF.rotation.y=Math.PI/2;plF.position.set(.01,YO,0);plF.castShadow=true;tankG.add(plF);
 for(let k=0;k<6;k++){const a=k*Math.PI/3,b=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.0035,.008,8),dark);b.rotation.z=Math.PI/2;b.position.set(.017,YO+.033*Math.cos(a),.033*Math.sin(a));tankG.add(b)}
 plugM=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.01,16),red);plugM.rotation.z=Math.PI/2;plugM.position.set(.019,YO,0);plugM.visible=false;tankG.add(plugM)}
function pipeM2(){return new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false})}
const pipeM=pipeM2(),FLOWS=[];
function pipe(pts,r,vel,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const inner=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r*.8,10,false),new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:0,depthWrite:false})));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,ph:Math.random(),vel,inner})}
const SX=-.067;
pipe([[-.55,BT+.03,0],[-.55,2.18,0],[SX,2.18,0],[SX,2.02,0]],.014,()=>S&&S.supply?PH.qs/1000/(Math.PI*.014*.014):0,34);
box(.05,.04,.05,-.55,BT+.04,0,dark);
const vWheel=new THREE.Group();vWheel.position.set(-.55,1.9,0);sc.add(vWheel);{const t=new THREE.Mesh(new THREE.TorusGeometry(.055,.008,8,24),red);t.rotation.x=Math.PI/2;vWheel.add(t);vWheel.add(new THREE.Mesh(new THREE.BoxGeometry(.11,.008,.01),red));vWheel.add(new THREE.Mesh(new THREE.BoxGeometry(.01,.008,.11),red))}
cyl(.01,.01,.07,-.55,1.855,0,steel);{const b=add(new THREE.Mesh(new THREE.SphereGeometry(.04,16,16),mat(0x37474f,.4,.6)));b.position.set(-.55,1.8,0)}
const strm=add(ucyl(waterM(),10));strm.visible=false;
/* orifice jet (swept tube) */
const NR=60,NSD=12,jPos=new Float32Array(NR*(NSD+1)*3),jg=new THREE.BufferGeometry();jg.setAttribute('position',new THREE.BufferAttribute(jPos,3));
(function(){const idx=[];for(let i=0;i<NR-1;i++)for(let j=0;j<NSD;j++){const a=i*(NSD+1)+j,b=a+1,c=a+NSD+1,d=c+1;idx.push(a,c,b,b,c,d)}jg.setIndex(idx)})();
const jet=add(new THREE.Mesh(jg,new THREE.MeshPhongMaterial({color:0x6bb8ff,transparent:true,opacity:.85,shininess:120,side:THREE.DoubleSide})));jet.frustumCulled=false;jet.visible=false;
/* needle board and needles */
let ndl=[],board;
function buildNeedles(){ndl.forEach(o=>sc.remove(o));ndl=[];if(board){sc.remove(board);board.geometry.dispose()}
 const c=document.createElement('canvas');c.width=1150;c.height=800;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.92)';x.fillRect(0,0,1150,800);x.font='bold 20px sans-serif';x.fillStyle='#345';
 for(let k=0;k*P.pitch<=1100;k++){const px=k*P.pitch,mj=k%2===0;x.strokeStyle=mj?'#6a7d90':'#c3ccd6';x.lineWidth=mj?2:1;x.beginPath();x.moveTo(px,0);x.lineTo(px,800);x.stroke();if(mj&&px>0)x.fillText(px,px+4,20)}
 for(let k=0;k*50<=750;k++){const py=50+k*50;x.strokeStyle=k%2===0?'#6a7d90':'#c3ccd6';x.lineWidth=k%2===0?2:1;x.beginPath();x.moveTo(0,py);x.lineTo(1150,py);x.stroke();if(k%2===0&&k>0)x.fillText(k*50,6,py-4)}
 x.strokeStyle='#d32f2f';x.lineWidth=3;x.beginPath();x.moveTo(0,50);x.lineTo(1150,50);x.stroke();x.fillStyle='#d32f2f';x.fillText('orifice axis',8,40);x.fillStyle='#456';x.font='18px sans-serif';x.fillText('x from the orifice plane (mm)  |  drop below the axis (mm)',500,790);
 board=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));board.position.set(.018+.575,YO+.05-.4,-.17);sc.add(board);
 const n=Math.floor(1000/P.pitch);for(let k=1;k<=n;k++){const m=new THREE.Group();const rod=new THREE.Mesh(new THREE.CylinderGeometry(.0012,.0012,.17,6),steel);rod.rotation.x=Math.PI/2;rod.position.z=-.085;m.add(rod);const tip=new THREE.Mesh(new THREE.SphereGeometry(.0035,8,8),red);m.add(tip);m.userData.k=k;sc.add(m);ndl.push(m)}}
/* spray particles and basin splash */
const NPS=140,sPos=new Float32Array(NPS*3),sVel=[],sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sPos,3));for(let i=0;i<NPS;i++){sVel.push({v:new V3(),l:-1});sPos[i*3+1]=-5}
const spray=add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.008})));spray.frustumCulled=false;let sAcc=0;
/* collection funnel and measuring cylinder */
const CR=.0315,CAP=1000,CH_=1e-3/(Math.PI*CR*CR);const fg=new THREE.Group();fg.position.set(PH.park,BY,0);sc.add(fg);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.34,20,1,true),glassM());g.position.y=.17;g.renderOrder=3;fg.add(g);cyl(.04,.04,.01,0,.005,0,dark,fg);
 const f=new THREE.Mesh(new THREE.CylinderGeometry(.06,.012,.08,20,1,true),new THREE.MeshPhongMaterial({color:0xe8edf2,transparent:true,opacity:.7,side:THREE.DoubleSide,shininess:90}));f.position.y=.38;fg.add(f);cyl(.006,.006,.12,0,.34,0,steel,fg);
 const sc2=document.createElement('canvas');sc2.width=96;sc2.height=1000;const x=sc2.getContext('2d');x.fillStyle='rgba(250,252,255,.9)';x.fillRect(0,0,96,1000);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 for(let v=0;v<=CAP;v+=20){const y=1000-v/CAP*1000*(CH_/.34),mj=v%100===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(0,y);x.lineTo(mj?44:26,y);x.stroke();if(mj&&v>0)x.fillText(v,48,y)}
 const sm=new THREE.Mesh(new THREE.PlaneGeometry(.03,.34),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc2),transparent:true}));sm.position.set(.012,.17,.0365);fg.add(sm)}
const cylW=ucyl(waterM(),16);cylW.scale.set(.0305,.001,.0305);cylW.position.y=.012;fg.add(cylW);
/* plate rack with the two report plates */
{const x0=-.62,z0=.30;box(.34,.025,.13,x0,BT+.04,z0,wood);box(.02,.14,.02,x0-.15,BT+.12,z0,wood);box(.02,.14,.02,x0+.15,BT+.12,z0,wood);box(.34,.015,.02,x0,BT+.19,z0,wood);
 [[-.07,3],[.07,6]].forEach(a=>{const m=new THREE.Mesh(shapeGeom(a[1],.03,.004),mat(0xc8d0d8,.3,.9));m.position.set(x0+a[0],BT+.14,z0);m.castShadow=true;sc.add(m)})}
/* stopwatch */
const sw=new THREE.Group();sw.position.set(1.62,BT+.1,.28);sw.rotation.x=-.9;sc.add(sw);cyl(.05,.05,.02,0,0,0,mat(0x222a33,.4,.5),sw,Math.PI/2);cyl(.009,.009,.03,0,.065,0,steel,sw);
const swc=document.createElement('canvas');swc.width=128;swc.height=128;const swg=swc.getContext('2d'),swTex=new THREE.CanvasTexture(swc);{const m=new THREE.Mesh(new THREE.CircleGeometry(.043,24),new THREE.MeshBasicMaterial({map:swTex}));m.position.set(0,0,.0115);sw.add(m)}
/* labels with leader lines */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;sc.add(ln);LABS.push(s,ln)}
lab('TRANSPARENT TANK',[-.1,1.9,.07],[-.62,2.12,.3]);lab('OVERFLOW STANDPIPE',[-.1,1.6,-.04],[-.62,1.58,-.28],.5);lab('SUPPLY VALVE',[-.55,1.84,0],[-.95,1.84,.2],.38);lab('WATER SUPPLY',[-.55,1.3,0],[-.95,1.3,.2],.38);
lab('WATER-LEVEL SCALE',[-.032,1.85,.14],[.4,2.1,.4],.5);lab('HEAD SCALE + PIEZOMETER',[-.18,1.85,.1],[-.45,2.3,.3],.6);lab('ORIFICE PLATE + FLANGE',[.015,YO,.03],[.35,1.78,.2],.6);
lab('NEEDLE BOARD (50 mm)',[.6,1.32,-.17],[1.0,1.7,-.1],.56);lab('JET',[.3,1.45,0],[.9,1.55,.2],.2);lab('FUNNEL',[1.15,1.2,0],[1.2,1.45,.2],.3);lab('MEASURING CYLINDER',[1.15,.95,.04],[1.45,.98,.35],.55);
lab('JET COLLECTION TANK',[.1,.8,.3],[.1,.5,.55],.56);lab('PLATE RACK',[-.62,.97,.3],[-.78,1.2,.5],.34);lab('SUPPORT FRAME',[-.32,1.15,.14],[-.62,1.0,.55],.42);lab('STOPWATCH',[1.62,.87,.28],[1.62,1.15,.3],.34);lab('WORKBENCH',[1.6,.73,.45],[1.7,.55,.6],.34);
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);

/* ---------- state and 3D update ---------- */
let swap=null,lastLab=null;const clock=new THREE.Clock();
function startSwap(){if(swap||Math.abs(S.d-plateD)<1e-9)return;swap={t:0,done:false};S.swap=true}
function updateJet(){const s=S,H=s.H,on=s.Qo>1e-9&&H>.002;jet.visible=on;if(!on)return;
 const Cv=P.Cv,Cd=s.cd,Cc=Math.min(1,Cd/Cv),dm=s.dAct/1000,r0=dm/2,rc=r0*Math.sqrt(Cc),v0=Cv*Math.sqrt(2*P.g*H);
 const xF=landX(H,PH.Cv,PH.drop),caught=Math.abs(s.funX-xF)<.055,drop=caught?PH.drop:(YO-.79),xEnd=Cv*Math.sqrt(4*H*drop),x0=.02,k4=4*Cv*Cv*H,amp=dm<.0045?.22:.08;
 for(let i=0;i<NR;i++){const u=i/(NR-1)*xEnd,y=u*u/k4,sl=u/(2*Cv*Cv*H),L=Math.sqrt(1+sl*sl),v=Math.sqrt(v0*v0+2*P.g*y);
  let r=(r0-(r0-rc)*(1-Math.exp(-u/(.35*dm))))*Math.sqrt(v0/v);const f=clamp((u/xEnd-.3)/.7,0,1);r*=1+amp*f*f*Math.sin(u*6.2832/(4.5*dm)-s.clock*22);r=Math.max(r,.0004);
  const cx=x0+u,cy=YO-y,nx=sl/L,ny=1/L;
  for(let j=0;j<=NSD;j++){const a=j/NSD*6.2832,k=(i*(NSD+1)+j)*3;jPos[k]=cx+r*Math.cos(a)*nx;jPos[k+1]=cy+r*Math.cos(a)*ny;jPos[k+2]=r*Math.sin(a)}}
 jg.attributes.position.needsUpdate=true;jg.computeVertexNormals();
 /* needles follow the modelled jet */
 const show=$('chkNdl').checked;board.visible=show;ndl.forEach(m=>{const u=m.userData.k*P.pitch/1000,ok=show&&u<=xEnd;m.visible=ok;if(ok)m.position.set(x0+u,YO-u*u/k4,0)});
 /* spray where the jet lands */
 const lx=x0+xEnd,ly=YO-drop;sAcc+=s.Qo*1e6*.02*(dm<.0045?.7:.25);
 return{lx,ly}}
function update3D(dt){
 const s=S,L=Wt,showFlow=$('chkFlow').checked;
 const hw=P.zo+s.H;tW.scale.y=Math.max(hw,.001);pzW.scale.y=Math.max(hw,.001);sp.scale.y=Math.max(P.zo+s.hset,.01);
 vWheel.rotation.y=s.supply?0:Math.PI*.6;plugM.visible=s.plug&&!swap;
 if(swap){swap.t+=dt/.7;const e=Math.sin(Math.min(1,swap.t)*Math.PI);plF.position.y=YO+.22*e;plF.position.z=0;if(swap.t>=.5&&!swap.done){swap.done=true;plateD=S.d;S.dAct=S.d;plF.geometry.dispose();plF.geometry=shapeGeom(plateD,.03,.004);dLab.update('Ø '+plateD.toFixed(1)+' mm plate')}
  if(swap.t>=1){swap=null;S.swap=false;plF.position.y=YO;startSwap()}}
 const j=updateJet();
 strm.visible=s.supply;if(s.supply){const top=2.02,bot=PLAT+hw+.002;strm.position.set(SX,bot,0);strm.scale.set(.0035,top-bot,.0035)}
 basW.visible=s.Qo>1e-9||s.over;
 FLOWS.forEach(f=>{const v=f.vel(),q=Math.abs(v)>1e-4;f.o.visible=q&&showFlow;f.inner.material.opacity=q?.5:0;if(!q)return;f.ph=(f.ph+clamp(v,0,3)*dt/f.len)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true});
 drain.o.visible=s.over&&showFlow;if(s.over){drain.ph=(drain.ph+dt*.9)%1;const a=drain.o.geometry.attributes.position;for(let k=0;k<drain.N;k++){a.array[k*3]=drain.sx;a.array[k*3+1]=PLAT-((drain.ph+k/drain.N)%1)*(PLAT-.93);a.array[k*3+2]=drain.sz}a.needsUpdate=true}
 fg.position.x=s.funX;const cH=clamp(s.cylV/1e6/(Math.PI*.0305*.0305),.001,.33);cylW.scale.y=cH;
 /* spray */
 if(j&&showFlow){const n=Math.floor(sAcc);sAcc-=n;for(let q=0;q<n;q++){const i=sVel.findIndex(o=>o.l<=0);if(i<0)break;const o=sVel[i];o.l=.45+Math.random()*.3;o.v.set((Math.random()-.3)*.25,.35+Math.random()*.5,(Math.random()-.5)*.35);sPos[i*3]=j.lx;sPos[i*3+1]=j.ly;sPos[i*3+2]=(Math.random()-.5)*.01}}
 for(let i=0;i<NPS;i++){const o=sVel[i];if(o.l>0){o.l-=dt;o.v.y-=9.81*dt;sPos[i*3]+=o.v.x*dt;sPos[i*3+1]+=o.v.y*dt;sPos[i*3+2]+=o.v.z*dt;if(o.l<=0)sPos[i*3+1]=-5}}sg.attributes.position.needsUpdate=true}
const dLab=(function(){const c=document.createElement('canvas');c.width=300;c.height=60;const g=c.getContext('2d'),tx=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}));s.scale.set(.28,.056,1);s.position.set(.16,1.43,.12);s.renderOrder=21;sc.add(s);
 const o={update(t){g.fillStyle='rgba(180,95,0,.92)';g.fillRect(0,0,300,60);g.fillStyle='#fff';g.font='bold 28px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,150,31);tx.needsUpdate=true},s};LABS.push(s);return o})();
let swc_t=0;function drawSw(){const g=swg,t=S.tm.t;g.fillStyle='#f4f6f8';g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='bold 30px monospace';g.textAlign='center';g.fillText(t.toFixed(2),64,70);g.font='14px sans-serif';g.fillText(S.tm.st==='run'?'RUN':'STOP',64,100);swTex.needsUpdate=true}
const VW={ov:[[.5,1.45,3.9],[.35,1.3,0]],tank:[[-.2,1.85,1.0],[-.18,1.75,0]],ori:[[.35,1.58,.45],[.02,1.5,0]],jet:[[.6,1.3,2.2],[.55,1.2,0]],col:[[.85,1.05,1.4],[.8,.95,0]],rack:[[-.6,1.05,1.0],[-.62,.9,.3]],top:[[.4,4.3,.6],[.4,.9,0]]};let tw=null;
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(...VW[k][0]),new V3(...VW[k][1])),t1:new V3(...VW[k][1]),t:0}}
$('views').onclick=e=>{if(e.target.dataset.v)go(e.target.dataset.v)};

/* ---------- tables, statistics, validation ---------- */
const f6=v=>sci(v,3),fm=v=>String(+v.toFixed(7));
function renderTable(){const rows=DS[ds],G=GR(),orig=ds==='orig',work=ds==='work',sess=ds==='sess';
 $('dsName').textContent=DSN[ds]+(rows.length?' Select a row to use it with “Set bench to selected reading”.':'');
 const H=['Reading','d (mm)','h (m)','V (mL)','V (m³)','t (s)'].concat(orig?['Reported Q (m³/s)']:[],['A (m²)','V_th (m/s)','Q_th (m³/s)','Q_act = V/t (m³/s)','C_d','Q_act vs Q_th (%)','C_d vs orifice mean (%)','u(C_d)'],orig?['Check']:[],orig?[]:['']);
 $('th').innerHTML='<tr>'+H.map(h=>'<th>'+h+'</th>').join('')+'</tr>';
 if(!rows.length){$('tb').innerHTML='<tr><td colspan="16" style="text-align:left;color:var(--mu)">No readings in this data set yet.</td></tr>'}
 else{const cnt={};$('tb').innerHTML=rows.map((r,i)=>{const c=G.c[i],gk=(+r.d).toFixed(2);cnt[gk]=(cnt[gk]||0)+1;const gm=G.groups.find(g=>g.d.toFixed(2)===gk);
  const ed=(k,v,st)=>{const o=work&&ORIG[i]?ORIG[i][k]:null,ch=work&&ORIG[i]&&Math.abs(o-r[k])>1e-12;return work?'<input type="number" step="'+st+'" data-r="'+i+'" data-k="'+k+'" value="'+v+'"'+(ch?' class="ed"':'')+'>':v};
  const cells=[(r.d+' mm · '+cnt[gk]),ed('d',r.d,.1),ed('h',r.h,.001),work?'<input type="number" step="1" data-r="'+i+'" data-k="Vml" value="'+(+(r.V*1e6).toFixed(3))+'"'+(ORIG[i]&&Math.abs(ORIG[i].V-r.V)>1e-12?' class="ed"':'')+'>':(r.V*1e6).toFixed(1),fm(r.V),ed('t',r.t,.01)];
  if(orig)cells.push(r.Qr.toFixed(8));
  if(c){cells.push(sci(c.A,3),c.v.toFixed(3),f6(c.Qth),f6(c.Qa),c.cd.toFixed(4),c.df.toFixed(2),gm?((c.cd-gm.cd)/gm.cd*100).toFixed(2):'–',c.ucd.toFixed(4))}else cells.push('–','–','–','–','–','–','–','–');
  if(orig){const dd=Math.abs((r.V/r.t)-r.Qr);cells.push(dd<5e-10?'<span class="chip ok">Matches</span>':'<span class="chip bad">Check</span>')}else{cells.push((c&&(c.cd>1||c.cd<.3))?'<span class="chip bad">C_d range</span> ':'')}
  if(!orig)cells[cells.length-1]=(cells[cells.length-1]||'')+'<button data-del="'+i+'">Remove</button>';
  return'<tr data-i="'+i+'" class="'+(i===sel?'sel':'')+'">'+cells.map(a=>'<td>'+a+'</td>').join('')+'</tr>'}).join('')}
 $('tbtools').innerHTML=work?'<button id="badd">Add a reading</button><button id="brestore">Restore the report readings</button>':sess?'<button id="bclrs">Clear recorded trials</button>':'';
 const kv=[['Valid readings',G.n+' of '+rows.length],['Mean C_d, all readings',isFinite(G.cd)?G.cd.toFixed(4):'–']];G.groups.forEach(g=>{kv.push(['Mean C_d, '+g.d+' mm',g.cd.toFixed(4)+' ± '+g.uc.toFixed(4)]);kv.push(['Standard deviation, '+g.d+' mm',g.sd.toFixed(4)+' ('+g.cv.toFixed(2)+' %)'])});
 if(G.groups.length>1){const a=G.groups[0],b=G.groups[G.groups.length-1];kv.push(['Area ratio '+b.d+' / '+a.d+' mm',(b.A/a.A).toFixed(2)]);kv.push(['Mean Q_act ratio',(b.Qa/a.Qa).toFixed(2)])}
 $('stats').innerHTML=kv.map(a=>'<div><span>'+a[0]+'</span><b>'+a[1]+'</b></div>').join('');
 $('gh').innerHTML='<tr>'+['d (mm)','n','A (m²)','Mean h (m)','Mean Q_th (m³/s)','Mean Q_act (m³/s)','Mean C_d','SD','Min','Max'].map(h=>'<th>'+h+'</th>').join('')+'</tr>';
 $('gb').innerHTML=G.groups.map(g=>'<tr>'+[g.d,g.n,sci(g.A,3),g.h.toFixed(4),f6(g.Qth),f6(g.Qa),g.cd.toFixed(4),g.sd.toFixed(4),g.min.toFixed(4),g.max.toFixed(4)].map(a=>'<td>'+a+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="10" style="text-align:left;color:var(--mu)">No valid readings.</td></tr>';
 renderValid(G)}
function renderValid(G){const el=$('valid'),rows=DS[ds];let h='';
 if(ds==='orig'){const bad=rows.map((r,i)=>Math.abs(r.V/r.t-r.Qr)>=5e-10?i:-1).filter(i=>i>=0);
  h+=bad.length?'<div class="note"><b>Reported Q differs from V / t</b> for reading(s) '+bad.map(i=>i+1).join(', ')+'.</div>':'<div class="okbox">The reported discharge agrees with V / t for all '+rows.length+' readings (difference below 5×10⁻¹⁰ m³/s).</div>'}
 else h+='<div class="okbox">This data set has no reported discharge. Q_act is calculated directly from V and t.</div>';
 const bad2=rows.map((r,i)=>({i,c:G.c[i]})).filter(o=>!o.c||o.c.cd>1||o.c.cd<.3);
 if(bad2.length)h+='<div class="note"><b>Reading(s) '+bad2.map(o=>o.i+1).join(', ')+' cannot be used</b> — a value is not positive, or C_d is outside the physical range 0.3 to 1.</div>';
 if(G.groups.length){const lo=Math.min(...G.groups.map(g=>g.cd)),hi=Math.max(...G.groups.map(g=>g.cd));
  h+='<div class="'+(lo>=.55&&hi<=.7?'okbox':'note')+'">Mean C_d: '+G.groups.map(g=>g.d+' mm = '+g.cd.toFixed(3)).join(', ')+'. '+((hi>.65)?'Values around 0.60 to 0.65 are commonly quoted for sharp-edged circular orifices, so these results are higher than that range. For review: the head reference (it must be measured to the orifice axis), the small volumes collected, the volume reading resolution, and the edge condition of the plates.':'These values are within the range commonly quoted for sharp-edged circular orifices.')+'</div>';
  if(G.groups.length>1){const a=G.groups[0],b=G.groups[G.groups.length-1];h+='<div class="okbox">Area ratio '+b.d+' mm / '+a.d+' mm = '+(b.A/a.A).toFixed(2)+'; ratio of mean Q_act = '+(b.Qa/a.Qa).toFixed(2)+' (the ratio is lower than the area ratio only because the mean heads and C_d differ).</div>'}}
 el.innerHTML=h}
function renderLast(){const l=S.last,el=$('last');if(!l){el.textContent='No timed collection yet. Start the stopwatch to collect the jet in the measuring cylinder.';return}
 const A=areaOf(l.d),Qth=A*Math.sqrt(2*P.g*l.h),Q=l.V/l.t,cd=Q/Qth;el.innerHTML='<div class="kv"><div><span>Orifice / head</span><b>'+l.d+' mm · '+l.h.toFixed(3)+' m</b></div><div><span>Collected volume</span><b>'+l.Vml.toFixed(1)+' mL ('+fm(l.V)+' m³)</b></div><div><span>Collection time</span><b>'+l.t.toFixed(2)+' s</b></div><div><span>Q_act = V / t</span><b>'+f6(Q)+' m³/s</b></div><div><span>Q_th</span><b>'+f6(Qth)+' m³/s</b></div><div><span>C_d</span><b>'+cd.toFixed(4)+'</b></div></div>'+(l.rec?'<div class="sub" style="margin-top:6px">Stored as reading '+l.rec+' in “My recorded trials”.</div>':'<div class="row"><button id="brec">Add this reading to my recorded trials</button></div>')}
function recordLast(){const l=S.last;if(!l||l.rec||l.V<=0||l.t<=0)return;DS.sess.push({d:l.d,h:l.h,V:l.V,t:l.t});l.rec=DS.sess.length;if(ds==='sess')renderTable();renderChart();renderLast()}

/* ---------- dashboard ---------- */
function dash(){const s=S,A=areaOf(s.dAct),vth=Math.sqrt(2*P.g*s.H),Qth=A*vth,G=GR(),gm=G.groups.find(g=>Math.abs(g.d-s.dAct)<.005),l=s.last;
 const lc=l?(l.V/l.t)/(areaOf(l.d)*Math.sqrt(2*P.g*l.h)):null;
 const r=[['Orifice diameter d',s.dAct.toFixed(1)+' mm'+(swap?' (plate being changed)':'')],['Orifice area A',sci(A,4)+' m²'],['Water head h (to the orifice axis)',(s.H*1000).toFixed(1)+' mm · set '+(s.hset*1000).toFixed(0)+' mm'],
 ['Theoretical velocity V_th',vth.toFixed(3)+' m/s'],['Theoretical discharge Q_th',f6(Qth)+' m³/s'],['Actual discharge, jet now',f6(s.Qo)+' m³/s ('+(s.Qo*1e6).toFixed(2)+' mL/s)'],
 ['Actual discharge, last reading',l?f6(l.V/l.t)+' m³/s':'—'],['Coefficient of discharge, last reading',lc?lc.toFixed(4):'—'],['Average C_d, this orifice ('+(ds==='orig'?'report':ds==='work'?'working copy':'recorded')+')',gm?gm.cd.toFixed(4)+' ± '+gm.uc.toFixed(4):'—'],['Average C_d, all readings',isFinite(G.cd)?G.cd.toFixed(4):'—'],
 ['Water supply',s.supply?(s.over?'Open, overflowing':'Open'):'Closed'],['Orifice',s.plug?'Plugged':'Open'],
 ['Stopwatch',s.tm.st==='run'?'Running':s.tm.st==='moving'?'Moving cylinder under the jet':'Stopped'],['Collection time',s.tm.t.toFixed(2)+' s'],['Collected volume',s.tm.V.toFixed(1)+' mL'],['Cylinder content',s.cylV.toFixed(1)+' mL']];
 $('dash').innerHTML=r.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 let m=s.msg||'';if(!m&&!s.supply&&!s.plug&&s.H>.003)m='Supply is closed: the head is falling, so readings are not steady.';$('msg').textContent=m;
 $('hT').textContent=s.tm.t.toFixed(2)+' s';$('hV').textContent=s.tm.V.toFixed(1)+' mL';$('hH').textContent=(s.H*1000).toFixed(0)+' mm'}

/* ---------- graphs ---------- */
const TN={1:'Discharge vs head',2:'Actual vs theoretical discharge',3:'Cd vs head',4:'3 mm vs 6 mm comparison',5:'Observations vs predictions',6:'Bench: head and discharge vs time'};
$('tabs').innerHTML=Object.keys(TN).map(k=>'<button data-t="'+k+'" class="'+(k==1?'on':'')+'">'+TN[k]+'</button>').join('');
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;tab=+t;[...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t===t));renderChart()};
function renderChart(){if(CH){CH.destroy();CH=null}const rows=DS[ds],G=GR(),cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}}),gs=G.groups,c=G.c;let cfg;$('cmpTxt').innerHTML='';
 const curve=(d,k)=>{const a=areaOf(d),o=[];for(let i=0;i<=24;i++){const h=.05+i*.0188;o.push({x:+h.toFixed(4),y:k*a*Math.sqrt(2*P.g*h)*1e5})}return o};
 const line=(label,data,col,dash,w)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:w||2,borderDash:dash||[]});
 const pts=(label,data,col)=>({label,data,showLine:false,pointRadius:6,backgroundColor:col});
 if(tab===6){const o=base('Time (s)','Head h (mm)');o.scales.y1={position:'right',title:{display:true,text:'Discharge (mL/s)'},grid:{drawOnChartArea:false}};
  cfg={type:'scatter',data:{datasets:[Object.assign(line('Head h (mm)',trace.map(p=>({x:p.t,y:p.H*1000})),PAL[0]),{}),Object.assign(line('Discharge (mL/s)',trace.map(p=>({x:p.t,y:p.Q*1e6})),PAL[1]),{yAxisID:'y1'})]},options:o}}
 else if(!gs.length){cfg={type:'bar',data:{labels:[],datasets:[]},options:base('','')}}
 else if(tab===1){const d=[];gs.forEach((g,i)=>{const col=PAL[i%5];d.push(line('Theoretical, '+g.d+' mm (C_d = 1)',curve(g.d,1),col,[6,4],1.5));d.push(line('Mean C_d curve, '+g.d+' mm',curve(g.d,g.cd),col,[],2));d.push(pts('Experimental, '+g.d+' mm',g.idx.map(k=>({x:rows[k].h,y:c[k].Qa*1e5})),col))});
  if(S.Qo>0)d.push(pts('Bench now',[{x:S.H,y:S.Qo*1e5}],'#e0457b'));cfg={type:'scatter',data:{datasets:d},options:base('Head h (m)','Discharge Q (×10⁻⁵ m³/s)')}}
 else if(tab===2){const d=[];let mx=0;gs.forEach((g,i)=>{const col=PAL[i%5];g.idx.forEach(k=>mx=Math.max(mx,c[k].Qth*1e5));d.push(pts('Readings, '+g.d+' mm',g.idx.map(k=>({x:c[k].Qth*1e5,y:c[k].Qa*1e5})),col))});
  gs.forEach((g,i)=>d.push(line('Slope = mean C_d, '+g.d+' mm',[{x:0,y:0},{x:mx*1.05,y:g.cd*mx*1.05}],PAL[i%5],[],2)));d.push(line('C_d = 1 (ideal)',[{x:0,y:0},{x:mx*1.05,y:mx*1.05}],'#8a97a5',[6,4],1.5));cfg={type:'scatter',data:{datasets:d},options:base('Theoretical discharge Q_th (×10⁻⁵ m³/s)','Actual discharge Q_act (×10⁻⁵ m³/s)')}}
 else if(tab===3){const d=[];let lo=9,hi=0;gs.forEach((g,i)=>{const col=PAL[i%5],hs=g.idx.map(k=>rows[k].h),a=Math.min(...hs)-.02,b=Math.max(...hs)+.02;g.idx.forEach(k=>{lo=Math.min(lo,c[k].cd);hi=Math.max(hi,c[k].cd)});d.push(pts('C_d, '+g.d+' mm',g.idx.map(k=>({x:rows[k].h,y:c[k].cd})),col));d.push(line('Mean, '+g.d+' mm',[{x:a,y:g.cd},{x:b,y:g.cd}],col,[6,4],1.5))});
  const o=base('Head h (m)','Coefficient of discharge C_d');o.scales.y.min=Math.max(0,+(lo-.08).toFixed(2));o.scales.y.max=Math.min(1.1,+(hi+.08).toFixed(2));cfg={type:'scatter',data:{datasets:d},options:o}}
 else if(tab===4){cfg={type:'bar',data:{labels:gs.map(g=>g.d+' mm'),datasets:[{label:'Mean Q_th (×10⁻⁵ m³/s)',data:gs.map(g=>g.Qth*1e5),backgroundColor:'#8fb8e8'},{label:'Mean Q_act (×10⁻⁵ m³/s)',data:gs.map(g=>g.Qa*1e5),backgroundColor:'#ff9f1c'}]},options:base('Orifice','Discharge (×10⁻⁵ m³/s)')};
  $('cmpTxt').innerHTML='<table><tr><th>Orifice</th><th>A (m²)</th><th>Mean h (m)</th><th>Mean Q_th (m³/s)</th><th>Mean Q_act (m³/s)</th><th>Mean C_d</th></tr>'+gs.map(g=>'<tr><td>'+g.d+' mm</td><td>'+sci(g.A,3)+'</td><td>'+g.h.toFixed(4)+'</td><td>'+f6(g.Qth)+'</td><td>'+f6(g.Qa)+'</td><td>'+g.cd.toFixed(4)+'</td></tr>').join('')+'</table>'}
 else{const labs=[],e=[],id=[],pr=[],cnt={};rows.forEach((r,i)=>{if(!c[i])return;const gk=(+r.d).toFixed(2);cnt[gk]=(cnt[gk]||0)+1;const g=gs.find(x=>x.d.toFixed(2)===gk);labs.push(r.d+' mm · '+cnt[gk]);e.push(c[i].Qa*1e5);id.push(c[i].Qth*1e5);pr.push(g.cd*c[i].Qth*1e5)});
  cfg={type:'line',data:{labels:labs,datasets:[{label:'Experimental Q_act',data:e,showLine:false,pointRadius:6,backgroundColor:PAL[1]},{label:'Ideal Q_th (C_d = 1)',data:id,borderColor:'#8a97a5',borderDash:[6,4],pointRadius:3,borderWidth:1.5},{label:'Predicted with the mean C_d of the orifice',data:pr,borderColor:PAL[0],pointRadius:3,borderWidth:2}]},options:base('Reading','Discharge (×10⁻⁵ m³/s)')}}
 CH=new Chart($('ch'),cfg)}

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('');PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const old={At:P.At,zo:P.zo,pitch:P.pitch},bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});
 $('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';PH.Cv=P.Cv;PH.qs=P.qs;S.cd=P.cd;
 if(old.At!==P.At||old.zo!==P.zo){buildTank();buildNeedles()}else if(old.pitch!==P.pitch)buildNeedles();renderTable();renderChart();dash()}

/* ---------- bench actions ---------- */
function groupCd(d){const G=calcAll(ORIG,P.g,U()),g=G.groups.find(x=>Math.abs(x.d-d)<.005);return g?g.cd:null}
function syncUI(){const s=S;$('dIn').value=s.d;$('dchip').innerHTML='<span class="chip '+(Math.abs(s.d-3)<.005||Math.abs(s.d-6)<.005?'rep':'asm')+'">'+(Math.abs(s.d-3)<.005||Math.abs(s.d-6)<.005?'Report size':'Edited size')+'</span>';
 $('hs').value=s.hset;$('hv').textContent=(s.hset*1000).toFixed(0)+' mm';$('o3').classList.toggle('on',Math.abs(s.d-3)<.005);$('o6').classList.toggle('on',Math.abs(s.d-6)<.005);
 $('bsup').textContent='Supply: '+(s.supply?'open':'closed');$('bplug').textContent='Orifice: '+(s.plug?'plugged':'open');$('bsup').classList.toggle('on',s.supply);$('bplug').classList.toggle('on',!s.plug);
 $('mode').value=s.mode;$('stopT').value=s.stopT;$('stopV').value=s.stopV;$('stopT').disabled=s.mode!=='time';$('stopV').disabled=s.mode!=='vol';$('bts').disabled=s.tm.st!=='idle';$('btp').disabled=s.tm.st==='idle';$('dsSel').value=ds}
function setOrifice(d,keepCd){S.d=d;if(!keepCd){const g=groupCd(d);if(g){S.cd=+g.toFixed(4);P.cd=S.cd;$('p_cd')&&($('p_cd').value=P.cd)}}
 S.stopT=Math.abs(d-6)<.005?10:Math.abs(d-3)<.005?20:S.stopT;startSwap();syncUI()}
function resetRig(){const old=S;S=mkRig({d0:3,cd:groupCd(3)||P.cd});P.cd=S.cd;if($('p_cd'))$('p_cd').value=P.cd;S.d=3;S.dAct=old?old.dAct:3;if(old){S.dAct=plateD}trace=[];lastTr=0;handled=0;startSwap();syncUI();renderLast();renderChart()}
$('o3').onclick=()=>setOrifice(3);$('o6').onclick=()=>setOrifice(6);
$('dIn').onchange=e=>{const v=+e.target.value;if(!(v>=1&&v<=12)){e.target.value=S.d;S.msg='Diameter must be between 1 and 12 mm.';return}setOrifice(+v.toFixed(2),Math.abs(v-3)>.005&&Math.abs(v-6)>.005)};
$('hs').oninput=e=>{S.hset=+e.target.value;syncUI()};document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{S.hset=+b.dataset.h;syncUI()});
$('bstart').onclick=()=>{S.supply=true;S.plug=false;S.msg='';syncUI()};$('bstop').onclick=()=>{S.supply=false;S.plug=true;syncUI()};
$('bsup').onclick=()=>{S.supply=!S.supply;syncUI()};$('bplug').onclick=()=>{S.plug=!S.plug;syncUI()};
$('mode').onchange=e=>{S.mode=e.target.value;syncUI()};$('stopT').onchange=e=>{S.stopT=clamp(+e.target.value||20,1,300);syncUI()};$('stopV').onchange=e=>{S.stopV=clamp(+e.target.value||225,10,900);syncUI()};
$('bts').onclick=()=>{startTimer(S,P,$('chkEmp').checked);syncUI()};$('btp').onclick=()=>{stopTimer(S,P);syncUI()};$('bemp').onclick=()=>{if(S.tm.st==='idle')S.cylV=0};$('brst').onclick=()=>{resetRig()};
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderTable();renderChart();dash()};
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r||!(r.d>0&&r.h>0&&r.t>0)){S.msg='Select a valid reading in the table first.';return}S.hset=clamp(r.h,.05,.5);S.stopT=clamp(r.t,1,300);S.mode='time';S.supply=true;S.plug=false;S.msg='Bench set to reading '+(sel+1)+': d = '+r.d+' mm, h = '+(r.h*1000).toFixed(0)+' mm, collection time '+r.t+' s. Start the stopwatch to collect.';setOrifice(r.d);syncUI()};
$('tb').onclick=e=>{const b=e.target.closest('[data-del]');if(b){DS[ds].splice(+b.dataset.del,1);sel=0;renderTable();renderChart();return}if(e.target.tagName==='INPUT')return;const tr=e.target.closest('tr[data-i]');if(!tr)return;sel=+tr.dataset.i;renderTable()};
$('tb').onchange=e=>{const el=e.target;if(el.tagName!=='INPUT'||ds!=='work')return;const i=+el.dataset.r,k=el.dataset.k,v=parseFloat(el.value);if(!isFinite(v))return;if(k==='Vml')DS.work[i].V=v/1e6;else DS.work[i][k]=v;renderTable();renderChart();dash()};
$('tbtools').onclick=e=>{const id=e.target.id;if(id==='badd'){DS.work.push({d:3,h:.30,V:.00025,t:20});sel=DS.work.length-1;renderTable();renderChart()}else if(id==='brestore'){DS.work=ORIG.map(r=>({d:r.d,h:r.h,V:r.V,t:r.t}));renderTable();renderChart();dash()}else if(id==='bclrs'){DS.sess=[];sel=0;if(S.last)S.last.rec=0;renderTable();renderChart();renderLast()}};
$('last').onclick=e=>{if(e.target.id==='brec')recordLast()};

/* ---------- main loop ---------- */
let lw=0,lh=0,acc=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sp_=+$('tsc').value||1,sd=dt*sp_,n=Math.max(1,Math.ceil(sd/.05)),hh=sd/n;S.cd=S.cd;for(let i=0;i<n;i++)stepRig(S,hh,P);
 update3D(dt);
 if(S.clock-lastTr>=.5){lastTr=S.clock;trace.push({t:+S.clock.toFixed(1),H:S.H,Q:S.Qo});if(trace.length>240)trace.shift()}
 if(S.last&&S.last.id!==handled){handled=S.last.id;if($('chkRec').checked)recordLast();else renderLast();renderChart();syncUI()}
 acc+=dt;if(acc>.15){acc=0;dash();drawSw();if(S.tm.st!=='idle'||$('bts').disabled!==(S.tm.st!=='idle'))syncUI();if(tab===6&&CH){CH.data.datasets[0].data=trace.map(p=>({x:p.t,y:p.H*1000}));CH.data.datasets[1].data=trace.map(p=>({x:p.t,y:p.Q*1e6}));CH.update('none')}}
 rd.render(sc,cam)}
P.cd=(function(){const g=groupCd(3);return g?+g.toFixed(4):P.cd})();
S=mkRig({d0:3,cd:P.cd});buildPars();buildTank();buildNeedles();dLab.update('Ø 3.0 mm plate');syncUI();renderTable();renderChart();renderLast();dash();go('ov');tw.t=1;loop();
