/*PHYS-START*/
const PI=Math.PI,clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=clampN((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/* free surface of a forced vortex in a cylinder of radius R: z(r) = z0 + k r^2, k = w^2 / 2g (z from the tank floor).
   z0 follows from conservation of the water volume V = pi R^2 H0 (the bottom is dry for r < r0 when the paraboloid reaches the floor);
   when the surface at the wall would pass the rim Ht, the water above it spills and only the retained volume is kept. */
function surf(H0,R,om,g,Ht){const k=om*om/(2*g);let z0=H0-k*R*R/2,r0=0,dry=false,spill=false;
 if(k<1e-12)return{k:0,z0:H0,r0:0,dry:false,spill:false,zw:H0,V:PI*R*R*H0,k0:0};
 if(z0<0){dry=true;r0=Math.sqrt(Math.max(0,R*R-R*Math.sqrt(2*H0/k)));z0=-k*r0*r0}
 let zw=z0+k*R*R;
 if(zw>Ht){spill=true;zw=Ht;z0=Ht-k*R*R;if(z0<0){dry=true;r0=Math.sqrt(-z0/k)}else{dry=false;r0=0}}
 const V=dry?PI*k/2*Math.pow(R*R-r0*r0,2):PI*R*R*(z0+k*R*R/2);return{k,z0,r0,dry,spill,zw,V}}
const zAt=(sf,r)=>Math.max(0,sf.z0+sf.k*r*r);
/* numerical volume of the surface (check of the conservation) */
function volNum(sf,R,n){n=n||4000;let v=0;for(let i=0;i<n;i++){const r=(i+.5)*R/n;v+=zAt(sf,r)*2*PI*r*R/n}return v}
/* rows: {n,r,hm,hc,N,t,om} -> results (om from the revolution count, or given) */
function omOf(r){return(r.N>0&&r.t>0)?2*PI*r.N/r.t:(r.om>0?r.om:null)}
function rowCalc(r,P){const om=omOf(r),o={om,hd:null,hth:null,df:null,pc:null,v:null,ac:null};if(r.hc!=null&&r.hm!=null)o.hd=r.hc-r.hm;
 if(om!=null&&r.r!=null){o.hth=om*om*r.r*r.r/(2*P.g);o.v=om*r.r;o.ac=om*om*r.r}
 if(o.hd!=null&&o.hth!=null){o.df=o.hd-o.hth;o.pc=o.hth>1e-9?o.df/o.hth*100:null}return o}
/* least-squares parabola h = k r^2 through the origin and the log-log exponent */
function fitK(pts){let a=0,b=0;pts.forEach(p=>{a+=p.h*p.r*p.r;b+=Math.pow(p.r,4)});return b>0?a/b:null}
function fitN(pts){const q=pts.filter(p=>p.r>0&&p.h>0);if(q.length<3)return null;const xs=q.map(p=>Math.log(p.r)),ys=q.map(p=>Math.log(p.h)),mx=xs.reduce((s,v)=>s+v,0)/xs.length,my=ys.reduce((s,v)=>s+v,0)/ys.length;let a=0,b=0;xs.forEach((v,i)=>{a+=(v-mx)*(ys[i]-my);b+=(v-mx)*(v-mx)});return b>0?a/b:null}
/* profile through measured points (rise above the centre), parabolic beyond the last point */
function expProfile(pts){const p=pts.filter(q=>q.r>=0&&q.h!=null).sort((a,b)=>a.r-b.r);if(!p.length||p[0].r>0)p.unshift({r:0,h:0});
 return r=>{if(r<=0)return 0;const n=p.length,last=p[n-1];if(r>=last.r)return last.r>0?last.h*Math.pow(r/last.r,2):0;let i=1;while(i<n-1&&p[i].r<r)i++;const a=p[i-1],b=p[i],t=(r-a.r)/(b.r-a.r||1);return a.h+(b.h-a.h)*(3*t*t-2*t*t*t)}}
/* ---- apparatus ---- */
const D0=.25,HT0=.22,H00=.1,OM_REP=2*PI*70/60,ZH0=H00-OM_REP*OM_REP/(2*9.81)*Math.pow(D0/2,2)/2+.161;
function mkRig(){const R=D0/2;return{R,Ht:HT0,H0:H00,Vw:PI*R*R*H00,spilled:0,rpm:70,dir:1,run:false,wm:0,ww:0,th:0,thw:0,time:0,radii:[.11,.09,.07,.05,.03,0],steady:false,cnt:{on:false,th0:0,t:0,N:null},fill:0,coll:0,msg:'',paused:false,Zh:ZH0}}
const tgt=s=>s.run?s.dir*s.rpm*2*PI/60:0;
function stepRig(s,dt,P){s.time+=dt;const T=tgt(s),am=1-Math.exp(-dt/P.tm),aw=1-Math.exp(-dt/P.tw);s.wm+=(T-s.wm)*am;if(s.steady||P.tw<=0)s.ww=s.wm;else s.ww+=(s.wm-s.ww)*aw;if(Math.abs(s.wm-T)<1e-4)s.wm=T;
 s.th+=s.wm*dt;s.thw+=s.ww*dt;if(s.cnt.on)s.cnt.t+=dt;
 const A=PI*s.R*s.R;if(s.fill!==0){const q=3e-4*dt,H=s.Vw/A;if(s.fill>0&&H<.18){s.Vw=Math.min(.18*A,s.Vw+q)}else if(s.fill<0&&H>.03){const d=Math.min(q,s.Vw-.03*A);s.Vw-=d;s.coll+=d}else s.fill=0}
 const sf=surf(s.Vw/A,s.R,s.ww,P.g,s.Ht);if(sf.spill){const lost=s.Vw-sf.V;if(lost>0){s.Vw=sf.V;s.spilled+=lost;s.coll+=lost}}}
function state(s,P){const A=PI*s.R*s.R,sf=surf(s.Vw/A,s.R,s.ww,P.g,s.Ht);return{sf,H:s.Vw/A,om:s.ww,k:sf.k}}
const hmAt=(s,sf,r)=>s.Zh-zAt(sf,r);
const readM=(x,res)=>Math.round(x/res)*res;
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b','#13a8a8'];
const P={g:9.81,res:.001,tm:1.5,tw:3};
/* original report data (never modified). Needle 6 is on the axis (r = 0) and gives the datum reading hc.
   hm: needle reading (m); hd: height of the surface above the centre, reported; h: reported theoretical height; ht: reported sum hd + h. */
const RR=[.11,.09,.07,.05,.03,0],RHM=[.116,.132,.146,.156,.159,.161],RHD=[.045,.029,.015,.005,.002,0],RH=[.0425,.0285,.0172,.0088,.0032,0],RHT=[.0875,.0575,.0322,.0138,.0052,0];
const ORIG=RR.map((r,i)=>({rec:1,n:i+1,r,hm:RHM[i],N:70,t:60,om:null,hdR:RHD[i],hR:RH[i],htR:RHT[i],wR:1.167}));
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the other columns are calculated from the readings.',work:'Student experimental data: an editable copy of the report table. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: six needle readings recorded from the simulated apparatus at the present speed (each record is one set of six rows).'};
let ds='orig',sel=0,S,tab=1,CH=null,BN=null;
const PARS=[['g','Gravitational acceleration (the report uses 9.81; other values show the effect of g)','m/s²','rep',1,25,.01],['res','Resolution of the needle readings (one division of the graduated scale)','m','asm',.0005,.005,.0005],['tm','Time constant of the motor speed (inertia of the rotating assembly)','s','asm',.1,10,.1],['tw','Time constant of the spin-up of the water (water follows the tank wall)','s','asm',0,15,.5]];
/* reading datum of the row: the centre needle (r = 0) of the same record */
function hcOf(D,r){const z=D.find(q=>q.rec===r.rec&&q.r===0&&q.hm!=null);return z?z.hm:null}
function calc(D){return D.map(r=>rowCalc(Object.assign({},r,{hc:hcOf(D,r)}),P))}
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
function ucyl(m,n){const g=new THREE.CylinderGeometry(1,1,1,n||20);g.translate(0,.5,0);return new THREE.Mesh(g,m)}
const steel=mat(0x9aa5b1,.35,.8),dark=mat(0x39485a,.6,.4),wallM=mat(0xe9edf1,.9),red=mat(0xd32f2f,.5),wood=mat(0x8a6a44,.7),blue=mat(0x1f5fa8,.5,.3),green=mat(0x2e7d32,.5,.4),brass=mat(0xc9a14a,.35,.8);
const BT=.75,YP=1.05,TX=-.3,TNW=.3,TNH=.3,TND=.2,TBY=YP-.12,XV=1.2;
box(12,.1,8,0,-.05,-.5,mat(0x8f99a3,.85));box(12,4.4,.1,0,2.2,-3.05,wallM);box(.1,4.4,8,-6,2.2,-.5,wallM);box(.1,4.4,8,6,2.2,-.5,wallM);
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Forced Vortex',50,120);x.font='34px sans-serif';x.fillText('z = z0 + ω² r² / 2g',50,205);x.fillText('v = ω r',50,270);x.fillText('z0 from conservation of volume',50,335);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.07),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(.4,2.7,-3);sc.add(m)})();
box(5,.06,1,.4,BT-.03,0,wood);[[-2.05,-.42],[2.85,-.42],[-2.05,.42],[2.85,.42]].forEach(a=>box(.06,BT-.06,.06,a[0],(BT-.06)/2,a[1],dark));box(4.9,.03,.9,.4,.25,0,dark);
const SX=-1.45,SW=.6,SZ=.5,SHt=.4;
{const g=new THREE.Mesh(new THREE.BoxGeometry(SW,SHt,SZ),glassM());g.position.set(SX,BT+SHt/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const sumpW=ubox(waterM());sumpW.position.set(SX,BT+.01,0);sumpW.scale.set(SW-.02,.3,SZ-.02);sc.add(sumpW);box(SW+.04,.02,SZ+.04,SX,BT+.01,0,dark);
const pumpG=new THREE.Group();pumpG.position.set(-.95,BT+.12,.2);sc.add(pumpG);cyl(.07,.07,.12,0,0,0,blue,pumpG,0,Math.PI/2);cyl(.09,.09,.2,.17,0,0,green,pumpG,0,Math.PI/2);
const fan=new THREE.Group();fan.position.set(.29,0,0);pumpG.add(fan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.07,.012),steel);b.rotation.x=k*Math.PI/6;fan.add(b)}box(.34,.02,.14,.08,-.095,0,dark,pumpG);
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.4,depthWrite:false}),FLOWS=[];
function pipe(pts,r,on,N){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=add(new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*10,r,12,false),pipeM));m.renderOrder=2;
 for(let i=1;i<vs.length-1;i++){const s=add(new THREE.Mesh(new THREE.SphereGeometry(r,12,12),pipeM));s.position.copy(vs[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;
 FLOWS.push({path,len:path.getLength(),o,N,on,ph:Math.random()});return FLOWS[FLOWS.length-1]}

/* ---------- rotating tank, water surface, needles ---------- */
const TXc=.55,YF=.995,NR=44,NA=72,NTR=260,COLL_A=.0696,COLL_CAP=.016;
const stat=new THREE.Group();stat.position.set(TXc,YF,0);sc.add(stat);
box(.34,.17,.34,TXc,BT+.085,0,steel);box(.30,.012,.30,TXc,BT+.176,0,dark);
const shaft=new THREE.Group();shaft.position.set(TXc,BT+.19,0);sc.add(shaft);cyl(.012,.012,.04,0,0,0,steel,shaft);box(.006,.04,.004,.012,0,0,red,shaft);
/* the rotating tank: glass wall, base plate with a marked floor and the stirrer */
const tk=new THREE.Group();tk.position.set(TXc,YF,0);sc.add(tk);
const wallG=new THREE.Group();tk.add(wallG);
{const g=new THREE.CylinderGeometry(1,1,1,64,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,glassM());m.renderOrder=5;wallG.add(m);
 const pts=[];for(let k=0;k<12;k++){const a=k*Math.PI/6;pts.push(new V3(Math.cos(a),0,Math.sin(a)),new V3(Math.cos(a),1,Math.sin(a)))}
 wallG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x6f8396,transparent:true,opacity:.55})))}
const rimM=new THREE.Mesh(new THREE.TorusGeometry(1,.022,8,72),mat(0xb9c4cf,.3,.6));rimM.rotation.x=Math.PI/2;tk.add(rimM);
const plateM=ucyl(mat(0x55657a,.5,.5),48);tk.add(plateM);
const floorM=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#e9eef3';x.fillRect(0,0,512,512);x.translate(256,256);
 for(let k=0;k<12;k++){x.rotate(Math.PI/6);x.fillStyle=k%2?'#c9d3dd':'#dfe6ed';x.beginPath();x.moveTo(0,0);x.arc(0,0,256,-Math.PI/12,Math.PI/12);x.closePath();x.fill()}
 x.setTransform(1,0,0,1,0,0);x.strokeStyle='#6b7b8c';x.lineWidth=2;for(let r=64;r<=256;r+=64){x.beginPath();x.arc(256,256,r-1,0,7);x.stroke()}x.fillStyle='#d32f2f';x.beginPath();x.arc(256+200,256,10,0,7);x.fill();
 const t=new THREE.CanvasTexture(c),g=new THREE.CircleGeometry(1,64);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.7}));m.position.y=.0002;m.receiveShadow=true;tk.add(m);return m})();
const paddle=new THREE.Group();tk.add(paddle);{const b1=new THREE.Mesh(new THREE.BoxGeometry(.05,.035,.004),steel),b2=new THREE.Mesh(new THREE.BoxGeometry(.004,.035,.05),steel);b1.position.y=b2.position.y=.0175;paddle.add(b1,b2);const h=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.035,12),steel);h.position.y=.0175;paddle.add(h)}
/* water: a polar mesh of the free surface (updated every frame from z = z0 + k r²), the water wall and tracer particles */
const wsurf=new THREE.Group();stat.add(wsurf);
const surfGeo=new THREE.BufferGeometry(),sPos=new Float32Array((NR+1)*(NA+1)*3),sNor=new Float32Array((NR+1)*(NA+1)*3),sUv=new Float32Array((NR+1)*(NA+1)*2),sIdx=[];
for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){const q=j*(NA+1)+i;sUv[q*2]=i/NA;sUv[q*2+1]=j/NR;if(j<NR&&i<NA){const a=q,b=q+1,c=q+NA+1,d=q+NA+2;sIdx.push(a,c,b,b,c,d)}}
surfGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));surfGeo.setAttribute('normal',new THREE.BufferAttribute(sNor,3));surfGeo.setAttribute('uv',new THREE.BufferAttribute(sUv,2));surfGeo.setIndex(sIdx);
const surfTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#4d9fff';x.fillRect(0,0,512,256);x.fillStyle='rgba(255,255,255,.38)';for(let k=0;k<16;k++)x.fillRect(k*32-2,0,4,256);x.fillStyle='rgba(255,255,255,.22)';for(let k=1;k<8;k++)x.fillRect(0,k*32-1,512,2);return new THREE.CanvasTexture(c)})();
const surfM=new THREE.MeshPhongMaterial({map:surfTex,color:0xffffff,transparent:true,opacity:.7,shininess:90,side:THREE.DoubleSide,depthWrite:false});
const surfMesh=new THREE.Mesh(surfGeo,surfM);surfMesh.renderOrder=6;surfMesh.frustumCulled=false;wsurf.add(surfMesh);
const COS=[],SIN=[];for(let i=0;i<=NA;i++){COS.push(Math.cos(2*Math.PI*i/NA));SIN.push(Math.sin(2*Math.PI*i/NA))}
const shell=(()=>{const g=new THREE.CylinderGeometry(1,1,1,64,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=4;stat.add(m);return m})();
const trG=new THREE.BufferGeometry();trG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NTR*3),3));
const trU=[],trP=[],trF=[];for(let k=0;k<NTR;k++){trU.push(.04+.93*Math.sqrt(Math.random()));trP.push(Math.random()*2*Math.PI);trF.push(k<150?1:.12+.8*Math.random())}
const trPts=new THREE.Points(trG,new THREE.PointsMaterial({color:0xfff3b0,size:.0085,depthWrite:false}));trPts.frustumCulled=false;trPts.renderOrder=8;stat.add(trPts);
/* radial measuring line and rings of the needle radii on the surface */
const radLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff}));radLine.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NR+1)*3),3));radLine.frustumCulled=false;radLine.renderOrder=9;stat.add(radLine);
const rings=[];for(let q=0;q<5;q++){const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffd54f}));l.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NA+1)*3),3));l.frustumCulled=false;l.renderOrder=9;stat.add(l);rings.push(l)}
/* theoretical (blue) and experimental (orange) surfaces drawn as wire grids */
const GR=9,GM=16,GS=56,GN=(GR*GS+GM*40)*2;
function wireGrid(col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(GN*3),3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:col}));l.frustumCulled=false;l.renderOrder=10;stat.add(l);return l}
const wgT=wireGrid(0x0d47a1),wgE=wireGrid(0xff7a00);
function fillGrid(l,R,zf){const a=l.geometry.attributes.position.array;let n=0;const put=(x,y,z)=>{a[n++]=x;a[n++]=y;a[n++]=z};
 for(let q=1;q<=GR;q++){const r=R*q/GR;for(let i=0;i<GS;i++){const a0=2*Math.PI*i/GS,a1=2*Math.PI*(i+1)/GS,y=zf(r)+.002;put(r*Math.cos(a0),y,-r*Math.sin(a0));put(r*Math.cos(a1),y,-r*Math.sin(a1))}}
 for(let m=0;m<GM;m++){const an=2*Math.PI*m/GM;for(let j=0;j<40;j++){const r0=R*j/40,r1=R*(j+1)/40;put(r0*Math.cos(an),zf(r0)+.002,-r0*Math.sin(an));put(r1*Math.cos(an),zf(r1)+.002,-r1*Math.sin(an))}}
 l.geometry.attributes.position.needsUpdate=true}
/* needle gantry (fixed to the laboratory frame, not rotating), needles and the velocity arrows */
const ZHC=ZH0;
const gantry=new THREE.Group();sc.add(gantry);
const postL=ubox(steel),postR=ubox(steel),barM=ubox(dark);gantry.add(postL,postR,barM);
const needles=[];for(let i=0;i<6;i++){const rod=ucyl(mat(0xd32f2f,.4,.5),8);rod.castShadow=false;sc.add(rod);const hd=new THREE.Mesh(new THREE.BoxGeometry(.012,.012,.012),dark);sc.add(hd);const tip=new THREE.Mesh(new THREE.SphereGeometry(.0028,10,10),mat(0xffeb3b,.3));sc.add(tip);needles.push({rod,hd,tip})}
const arrows=[];for(let i=0;i<5;i++){const a=new THREE.ArrowHelper(new V3(0,0,-1),new V3(0,0,0),.1,0xff6f00,.03,.016);a.renderOrder=11;stat.add(a);arrows.push(a)}
{const c=document.createElement('canvas');c.width=128;c.height=1024;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.92)';x.fillRect(0,0,128,1024);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 26px sans-serif';x.textBaseline='middle';
 for(let mm=0;mm<=300;mm+=5){const y=1023-mm*3.4,mj=mm%50===0,mn=mm%10===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(8,y);x.lineTo(mj?62:mn?44:30,y);x.stroke();if(mj)x.fillText(mm,66,y-1)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.062,.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));gantry.add(m);gantry.userData.scale=m}

/* ---------- motor, controller, supply, drain and collection ---------- */
const motorG=new THREE.Group();motorG.position.set(TXc-.28,BT+.1,0);sc.add(motorG);cyl(.055,.055,.17,0,0,0,blue,motorG,0,Math.PI/2);cyl(.012,.012,.12,.145,0,0,steel,motorG,0,Math.PI/2);box(.2,.015,.1,0,-.1,0,dark,motorG);
const mFan=new THREE.Group();mFan.position.set(-.09,0,0);motorG.add(mFan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.09,.014),dark);b.rotation.x=k*Math.PI/6;mFan.add(b)}
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.1,12),steel);belt.rotation.z=Math.PI/2;belt.position.set(TXc-.2,BT+.1,0);sc.add(belt);
const CXc=1.22;
box(.27,.2,.2,CXc,BT+.1,.05,mat(0xdfe5ea,.6,.1));box(.275,.012,.205,CXc,BT+.206,.05,dark);
const ctC=document.createElement('canvas');ctC.width=256;ctC.height=128;const ctT=new THREE.CanvasTexture(ctC);
const ctM=new THREE.Mesh(new THREE.PlaneGeometry(.15,.075),new THREE.MeshBasicMaterial({map:ctT}));ctM.position.set(CXc-.035,BT+.15,.1515);sc.add(ctM);
const knob=new THREE.Group();knob.position.set(CXc-.075,BT+.065,.1515);sc.add(knob);{const k=new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.025,24),dark);k.rotation.x=Math.PI/2;knob.add(k);const m=new THREE.Mesh(new THREE.BoxGeometry(.004,.022,.004),mat(0xffffff,.4));m.position.set(0,.011,.015);knob.add(m)}
const lever=new THREE.Group();lever.position.set(CXc+.03,BT+.065,.1515);sc.add(lever);{const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.012,.012),dark);lever.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.008,.04,.008),red);h.position.y=.02;lever.add(h)}
const led=new THREE.Mesh(new THREE.SphereGeometry(.008,12,12),new THREE.MeshBasicMaterial({color:0x2e7d32}));led.position.set(CXc+.1,BT+.15,.1515);sc.add(led);
{const cp=new THREE.CatmullRomCurve3([new V3(CXc-.13,BT+.04,.05),new V3(CXc-.3,BT+.015,.12),new V3(TXc-.1,BT+.015,.12),new V3(TXc-.28,BT+.06,.04)]);const m=new THREE.Mesh(new THREE.TubeGeometry(cp,30,.004,8,false),mat(0x222a33,.7));sc.add(m)}
let ctLast='';function drawCt(rpm,run,dir,wm){const k=rpm.toFixed(1)+run+dir+wm.toFixed(0);if(k===ctLast)return;ctLast=k;const g=ctC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=run?'#6dff9c':'#38d27a';g.font='bold 54px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(rpm.toFixed(0)+' rpm',128,46);g.font='bold 26px ui-monospace,Consolas,monospace';g.fillText((run?'RUN ':'STOP ')+(dir>0?'CCW':'CW')+'  '+(Math.abs(wm)*60/(2*Math.PI)).toFixed(0),128,100);ctT.needsUpdate=true}
/* revolution counter and stopwatch */
const rcC=document.createElement('canvas');rcC.width=256;rcC.height=128;const rcT=new THREE.CanvasTexture(rcC);
box(.2,.1,.1,1.55,BT+.05,.22,dark);const rcM=new THREE.Mesh(new THREE.PlaneGeometry(.17,.07),new THREE.MeshBasicMaterial({map:rcT}));rcM.position.set(1.55,BT+.058,.2705);sc.add(rcM);
let rcLast='';function drawRc(n,t,on){const k=n.toFixed(1)+t.toFixed(1)+on;if(k===rcLast)return;rcLast=k;const g=rcC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=on?'#6dff9c':'#38d27a';g.font='bold 44px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toFixed(1)+' s',128,40);g.fillText(Math.round(n)+' rev',128,92);rcT.needsUpdate=true}
/* supply hose to the tank and the drain hose to the collection tank */
const SUPPLY=pipe([[-.66,BT+.12,.2],[-.66,YF+.34,.2],[TXc-.05,YF+.34,.2],[TXc-.05,YF+.31,.02]],.011,()=>S&&S.fill>0,28);
const COX=2.15;
const DRAIN=pipe([[TXc+.17,BT+.08,.0],[TXc+.34,BT+.08,0],[COX-.05,BT+.08,0],[COX-.05,BT+.34,0]],.011,()=>S&&S.fill<0,26);
{const v=new THREE.Group();v.position.set(TXc+.34,BT+.08,0);sc.add(v);box(.05,.05,.05,0,0,0,mat(0x2c6e9e,.4,.6),v);cyl(.005,.005,.06,0,.05,0,steel,v);const hb=new THREE.Mesh(new THREE.BoxGeometry(.06,.006,.008),red);hb.position.y=.08;v.add(hb)}
{const g=new THREE.Mesh(new THREE.BoxGeometry(.3,.26,.25),glassM());g.position.set(COX,BT+.13,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e);box(.32,.02,.27,COX,BT+.01,0,dark)}
const colW=ubox(waterM());colW.position.set(COX,BT+.02,0);colW.scale.set(.29,.001,.24);colW.renderOrder=2;sc.add(colW);

/* ---------- labels ---------- */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const on=$('chkLab')?$('chkLab').checked:true;if(!S)return;const R=S.R;
 lab('TRANSPARENT ROTATING TANK',[TXc+R,YF+.12,0],[TXc+R+.2,YF+.42,.3],.62);lab('ROTATING WATER (FREE SURFACE)',[TXc-R*.5,YF+.08,R*.5],[TXc-R-.35,YF+.3,.35],.74);lab('STIRRER AND ROTATING BASE PLATE',[TXc,YF-.02,R],[TXc+.05,YF-.2,.45],.86);
 lab('SIX MEASURING NEEDLES',[TXc+.05,YF+ZHC+.02,0],[TXc+.1,YF+ZHC+.28,.2],.62);lab('NEEDLE BAR AND GANTRY',[TXc+R+.06,YF+.2,0],[TXc+R+.32,YF+.3,-.12],.62);lab('GRADUATED SCALE (mm)',[TXc-R-.06,YF+.1,.02],[TXc-R-.3,YF+.45,.12],.58);
 lab('ELECTRIC MOTOR',[TXc-.28,BT+.1,0],[TXc-.45,BT+.34,.2],.4);lab('DRIVE SHAFT',[TXc,BT+.19,0],[TXc+.2,BT+.4,.3],.34);lab('VARIABLE-SPEED CONTROLLER',[CXc,BT+.22,.05],[CXc+.12,BT+.52,.3],.78);lab('REVOLUTION COUNTER AND STOPWATCH',[1.55,BT+.1,.22],[1.62,BT+.4,.42],.98);
 lab('WATER SUPPLY HOSE',[-.2,YF+.34,.2],[-.3,YF+.6,.35],.5);lab('DRAIN VALVE',[TXc+.34,BT+.1,0],[TXc+.44,BT+.32,.25],.3);lab('COLLECTION TANK',[COX,BT+.2,.125],[COX+.12,BT+.5,.35],.5);lab('SUMP TANK',[SX,BT+.4,.25],[SX-.15,BT+.7,.4],.3);lab('PUMP',[-.95,BT+.16,.2],[-1.05,BT+.45,.45],.2);lab('HYDRAULIC BENCH',[.2,BT,.5],[.1,BT-.2,.7],.4);
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);
function tag(){const c=document.createElement('canvas');c.width=256;c.height=64;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(.13,.0325,1);s.renderOrder=22;sc.add(s);return{c,s,last:''}}
function setTag(t,txt,col,pos){if(t.last!==txt){t.last=txt;const g=t.c.getContext('2d');g.clearRect(0,0,256,64);g.fillStyle=col;g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,34);t.s.material.map.needsUpdate=true}t.s.position.set(pos[0],pos[1],pos[2])}
const TG=[0,1,2,3,4,5].map(tag);

/* ---------- camera ---------- */
const VIEWS={ov:[[.65,1.85,2.75],[.5,1.0,0]],tank:[[.55,1.32,.72],[.55,1.1,0]],side:[[.55,1.07,1.05],[.55,1.07,0]],needles:[[.55,1.42,.42],[.55,1.2,0]],motor:[[-.05,1.0,.8],[.4,.86,0]],ctrl:[[1.35,1.2,.85],[1.4,.88,.1]],top:[[.55,3.0,.35],[.55,1.0,0]],bench:[[.2,1.55,2.4],[.15,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,mm='',mt=0,hAcc=0;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const setMsg=t=>{S.msg=t};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const rowsOf=D=>{const r=D[sel]||D[0];return r?D.filter(q=>q.rec===r.rec):[]};
function selInfo(){const D=DS[ds],r=D[sel]||D[0];if(!r)return{rows:[],om:null,pts:[]};const rows=D.filter(q=>q.rec===r.rec),hc=hcOf(D,r);return{rows,om:omOf(r),pts:hc==null?[]:rows.filter(q=>q.hm!=null&&q.r!=null).map(q=>({r:q.r,h:hc-q.hm}))}}

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,st=state(s,P),sf=st.sf,R=s.R,om=st.om,res=P.res;BN=st;
 tk.rotation.y=s.th;shaft.rotation.y=s.th;wsurf.rotation.y=s.thw;
 wallG.scale.set(R,s.Ht,R);rimM.scale.set(R,R,R);rimM.position.y=s.Ht;plateM.scale.set(R+.014,.045,R+.014);plateM.position.y=-.045;floorM.scale.set(R,1,R);
 /* free surface mesh */
 for(let j=0;j<=NR;j++){const r=R*j/NR,y=zAt(sf,r)+.0007,fp=(sf.dry&&r<=sf.r0)?0:2*sf.k*r,ln=Math.sqrt(1+fp*fp),nx=-fp/ln,ny=1/ln;
  for(let i=0;i<=NA;i++){const q=(j*(NA+1)+i)*3,c=COS[i],sn=SIN[i];sPos[q]=r*c;sPos[q+1]=y;sPos[q+2]=-r*sn;sNor[q]=nx*c;sNor[q+1]=ny;sNor[q+2]=-nx*sn}}
 surfGeo.attributes.position.needsUpdate=true;surfGeo.attributes.normal.needsUpdate=true;
 shell.scale.set(R*.998,Math.max(.0008,sf.zw),R*.998);
 /* tracers: they turn with the water, the surface ones lie on the surface */
 const ta=trG.attributes.position.array,trOn=$('chkTr').checked;trPts.visible=trOn;
 if(trOn)for(let k=0;k<NTR;k++){trP[k]+=om*dt;const r=trU[k]*R,dryk=sf.dry&&r<sf.r0*1.02;ta[k*3]=r*Math.cos(trP[k]);ta[k*3+1]=dryk?-5:Math.max(.002,zAt(sf,r)*trF[k]-(trF[k]===1?0:.001)+(trF[k]===1?.0012:0));ta[k*3+2]=-r*Math.sin(trP[k])}
 if(trOn)trG.attributes.position.needsUpdate=true;
 /* gantry and needles */
 const wx=R+.06,top=YF+.31,y0=BT+.17;postL.position.set(TXc-wx,y0,0);postL.scale.set(.02,top-y0,.02);postR.position.set(TXc+wx,y0,0);postR.scale.set(.02,top-y0,.02);
 barM.position.set(TXc,YF+ZHC,-.007);barM.scale.set(2*wx,.014,.014);gantry.userData.scale.position.set(TXc-wx,YF+.15,.0125);gantry.userData.scale.visible=true;
 const showN=$('chkNeedle').checked,hms=[];
 for(let i=0;i<6;i++){const r=s.radii[i],zt=zAt(sf,r),n=needles[i],x=TXc+r;n.rod.visible=n.hd.visible=n.tip.visible=showN;n.rod.position.set(x,YF+zt,0);n.rod.scale.set(.0011,Math.max(.001,ZHC-zt),.0011);n.hd.position.set(x,YF+ZHC+.006,0);n.tip.position.set(x,YF+zt,0);
  const hm=readM(hmAt(s,sf,r),res);hms.push(hm);TG[i].s.visible=showN;setTag(TG[i],(i+1)+'  '+hm.toFixed(3)+' m','rgba(183,28,28,.92)',[x,YF+ZHC+.04+.031*i,0])}
 s._hm=hms;
 /* radial line and rings on the surface */
 const ra=radLine.geometry.attributes.position.array;for(let j=0;j<=NR;j++){const r=R*j/NR;ra[j*3]=r;ra[j*3+1]=zAt(sf,r)+.003;ra[j*3+2]=0}radLine.geometry.attributes.position.needsUpdate=true;radLine.visible=showN;
 const rg=$('chkRings').checked;for(let q=0;q<5;q++){const r=s.radii[q],a=rings[q].geometry.attributes.position.array,y=zAt(sf,r)+.003;for(let i=0;i<=NA;i++){a[i*3]=r*COS[i];a[i*3+1]=y;a[i*3+2]=-r*SIN[i]}rings[q].geometry.attributes.position.needsUpdate=true;rings[q].visible=rg&&showN}
 /* velocity arrows */
 const sg=om>=0?1:-1,vv=$('chkVec').checked&&Math.abs(om)>.02;
 for(let i=0;i<5;i++){const a=arrows[i],r=s.radii[i],v=Math.abs(om)*r,len=clampN(v*.2,.012,.25);a.visible=vv&&showN;a.position.set(r,zAt(sf,r)+.006,0);a.setDirection(new V3(0,0,-sg));a.setLength(len,Math.min(.03,len*.45),Math.min(.015,len*.25))}
 /* wire grids of the surfaces of the selected data set */
 const inf=selInfo(),A=PI*R*R;
 const shT=$('chkTh').checked&&inf.om!=null;wgT.visible=shT;if(shT){const sT=surf(s.Vw/A,R,inf.om,P.g,s.Ht);fillGrid(wgT,R,r=>zAt(sT,r))}
 const pe=inf.pts.filter(p=>p.r<R+.001),shE=$('chkExp').checked&&pe.length>=3;wgE.visible=shE;if(shE){const ex=expProfile(pe),zc=zAt(sf,0);fillGrid(wgE,R,r=>Math.min(s.Ht,zc+ex(r)))}
 /* motor, controller, counter */
 mFan.rotation.x+=s.wm*dt*2;knob.rotation.z=-(s.rpm/200)*4.7;lever.rotation.z=s.dir>0?.55:-.55;led.material.color.setHex(s.run?0x2e7d32:0xc62828);
 drawCt(s.rpm,s.run,s.dir,s.wm);const rv=s.cnt.on?Math.abs(s.th-s.cnt.th0)/(2*PI):(s.cnt.N||0);drawRc(rv,s.cnt.on?s.cnt.t:(s.cnt.tEnd||0),s.cnt.on);
 pw+=((s.fill>0?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 const lv=clampN(s.coll/COLL_A,.001,.24);colW.scale.y=lv;
 const ff=true;FLOWS.forEach(f=>{const o=!!f.on();f.o.visible=o;if(!o)return;f.ph=(f.ph+dt*.4)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true})}

/* ---------- tables ---------- */
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,i,f,v,d){const dv=v==null?null:v;if(!ed)return'<td>'+(dv==null?'—':(d!=null?(+dv).toFixed(d):dv))+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-i="'+i+'" data-f="'+f+'" value="'+(dv==null?'':dv)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
const OMI=ORIG.filter(r=>r.r>0).map(r=>Math.sqrt(2*9.81*r.hR)/r.r);
function recStats(D,rows){const hc=hcOf(D,rows[0]),om=omOf(rows[0]),pts=hc==null?[]:rows.filter(q=>q.hm!=null&&q.r>0).map(q=>({r:q.r,h:hc-q.hm})).filter(p=>p.h>0),kf=fitK(pts),nex=fitN(pts),hi=rows.filter(q=>q.hR!=null&&q.r>0).map(q=>Math.sqrt(2*P.g*q.hR)/q.r);
 return{om,rpm:om!=null?om*30/PI:null,hc,pts,kf,omF:kf!=null?Math.sqrt(2*P.g*kf):null,nex,omI:hi.length?mean(hi):null}}
function dataNotes(){const o=ORIG,c=calc(o),n=[],st=recStats(o,o),omR=2*PI*70/60,hth=c.map(x=>x.hth);
 n.push('<b>Angular speed.</b> The report prints ω = 1.167 rad/s for N = 70 revolutions in t = 60 s. That number is N / t = 70 / 60 = 1.167 revolutions per second. The angular speed is ω = 2π N / t = '+omR.toFixed(3)+' rad/s ('+(omR*30/PI).toFixed(1)+' rev/min), 2π times larger. All calculations here use ω = 2π N / t.');
 n.push('<b>Reported theoretical heights.</b> The printed ω² r² / 2g values ('+RH.slice(0,5).join(', ')+' m) follow from ω = '+fx(st.omI,2)+' rad/s ('+(st.omI*30/PI).toFixed(1)+' rev/min) at every needle ('+OMI.map(x=>x.toFixed(2)).join(', ')+' rad/s), not from the counted speed. With ω = '+omR.toFixed(3)+' rad/s the heights are '+hth.slice(0,5).map(x=>x.toFixed(4)).join(', ')+' m; the reported values are '+c.slice(0,5).map((x,i)=>((RH[i]-x.hth)/x.hth*100).toFixed(0)+' %').join(', ')+' higher. Both sets are shown side by side and neither is changed.');
 const dm=o.slice(0,5).map((r,i)=>r.hdR-RH[i]);
 n.push('<b>Measured profile.</b> The measured heights above the centre hd = h<sub>c</sub> − h<sub>m</sub> (h<sub>c</sub> = 0.161 m is the reading of the centre needle) agree with the reported theoretical column within '+(Math.max(...dm.map(Math.abs))*1000).toFixed(1)+' mm and reproduce the reported hd column exactly. A least-squares parabola h = k r² through them gives k = '+st.kf.toFixed(3)+' m⁻¹, that is ω = '+st.omF.toFixed(2)+' rad/s ('+(st.omF*30/PI).toFixed(1)+' rev/min), '+((st.omF/omR-1)*100).toFixed(0)+' % above the counted speed. The slope of ln hd against ln r is '+st.nex.toFixed(2)+' (2 for an exact paraboloid); the three inner needles (hd = 2 to 15 mm) are limited by the 1 mm reading resolution.');
 n.push('<b>The column ht.</b> The report adds the measured and the theoretical height (ht = hd + h). This sum has no physical meaning and is not used in any calculation; it is shown for completeness.');
 n.push('<b>Uncertainty.</b> A reading resolution of 1 mm in h<sub>m</sub> and in h<sub>c</sub> gives ± 1.4 mm in hd, which is ± 3 % at needle 1 and ± 28 to 70 % at needles 4 and 5 (hd = 5 and 2 mm). Counting the revolutions to ± 1 gives ± 1.4 % in ω and ± 2.9 % in h; a stopwatch error of 0.2 s adds ± 0.3 % in ω.');
 n.push('<b>Apparatus dimensions.</b> The report does not give the tank diameter, the water depth or the height of the needle bar. The virtual bench uses assumed values (tank diameter 250 mm, depth 100 mm, wall 220 mm, needle bar set so that the centre needle reads 0.161 m at 70 rev/min); they are listed in the parameter table as assumed and can be changed.');
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',rc=calc(D);$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>Record</th><th>Needle</th><th>Radius r (m)</th><th>Needle reading h<sub>m</sub> (m)</th><th>hd = h<sub>c</sub> − h<sub>m</sub> (m)</th><th>hd reported (m)</th><th>Revolutions N</th><th>Time t (s)</th><th>N / t (rev/s)</th><th>ω = 2π N / t (rad/s)</th><th>Speed (rev/min)</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>Record</th><th>Needle</th><th>r (m)</th><th>v = ω r (m/s)</th><th>a = ω² r (m/s²)</th><th>h = ω² r² / 2g (m)</th><th>h reported (m)</th><th>h reported − h (m)</th><th>hd measured (m)</th><th>hd − h (m)</th><th>(hd − h) / h (%)</th><th>ht reported (m)</th></tr>';
 $('tbA').innerHTML=D.length?D.map((r,i)=>{const c=rc[i],nt=c.om!=null&&r.N>0&&r.t>0?r.N/r.t:null;return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+r.rec+'</td><td>'+r.n+'</td>'+inCell(ed,i,'r',r.r)+inCell(ed,i,'hm',r.hm)+'<td><b>'+fx(c.hd,4)+'</b></td><td>'+fx(r.hdR,4)+'</td>'+(ed?inCell(ed,i,'N',r.N):'<td>'+(r.N==null?'—':r.N)+'</td>')+(ed?inCell(ed,i,'t',r.t):'<td>'+(r.t==null?'—':r.t)+'</td>')+'<td>'+fx(nt,4)+'</td><td><b>'+fx(c.om,3)+'</b></td><td>'+fx(c.om!=null?c.om*30/PI:null,1)+'</td>'+(del?'<td>'+(r.n===1?'<button data-del="'+r.rec+'" title="Delete this record">✕</button>':'')+'</td>':'')+'</tr>'}).join(''):'<tr><td colspan="12" style="text-align:left;color:var(--mu)">No readings yet. Set the speed, wait for the surface to settle and press Record six needle readings.</td></tr>';
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+r.rec+'</td><td>'+r.n+'</td><td>'+fx(r.r,3)+'</td><td>'+fx(c.v,4)+'</td><td>'+fx(c.ac,3)+'</td><td><b>'+fx(c.hth,4)+'</b></td><td>'+fx(r.hR,4)+'</td><td>'+(r.hR!=null&&c.hth!=null?(r.hR-c.hth>=0?'+':'')+(r.hR-c.hth).toFixed(4):'—')+'</td><td>'+fx(c.hd,4)+'</td><td>'+fx(c.df,4)+'</td><td>'+(c.pc!=null?(c.pc>=0?'+':'')+c.pc.toFixed(1):'—')+'</td><td>'+fx(r.htR,4)+'</td></tr>'}).join(''):'<tr><td colspan="12" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderAll()});
 document.querySelectorAll('#tbA input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,r=D[+inp.dataset.i];
  if(inp.value===''&&(f==='hm'||f==='N'||f==='t')){r[f]=null;renderAll();return}
  const ok=isFinite(v)&&(f==='r'?(v>=0&&v<=.5):f==='hm'?(v>=0&&v<=1):f==='N'?(v>=0&&v<=100000):v>0&&v<=100000);if(!ok){renderAll();return}
  if(f==='N'||f==='t'){D.filter(q=>q.rec===r.rec).forEach(q=>q[f]=v)}else r[f]=v;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{const k=+b.dataset.del;for(let i=D.length-1;i>=0;i--)if(D[i].rec===k)D.splice(i,1);sel=Math.max(0,Math.min(sel,D.length-1));renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add a record (six empty needle rows)</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{const k=Math.max(0,...D.map(r=>r.rec))+1;S.radii.forEach((r,i)=>D.push({rec:k,n:i+1,r,hm:null,N:null,t:null,om:null,hdR:null,hR:null,htR:null,wR:null}));sel=D.length-6;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 const info=D.length?recStats(D,rowsOf(D)):null,kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 $('stats').innerHTML=info?kv('Record shown',(D[sel]||D[0]).rec)+kv('ω = 2π N / t',fx(info.om,3)+' rad/s ('+fx(info.rpm,1)+' rev/min)')+kv('N / t (printed as ω in the report)',(function(){const r=D[sel]||D[0];return r.N>0&&r.t>0?(r.N/r.t).toFixed(3)+' rev/s':'—'})())+kv('ω implied by the reported h column',info.omI!=null?info.omI.toFixed(2)+' rad/s':'—')+kv('ω of the best-fit parabola',info.omF!=null?info.omF.toFixed(2)+' rad/s ('+fx(info.omF*30/PI,1)+' rev/min)':'—')+kv('Exponent of hd against r',fx(info.nex,2))+kv('Centre needle reading h<sub>c</sub>',fx(info.hc,3)+' m')+kv('Largest | hd − h |',(()=>{const c=calc(D),rw=rowsOf(D),ix=rw.map(q=>D.indexOf(q)),d=ix.map(i=>c[i].df).filter(x=>x!=null);return d.length?(Math.max(...d.map(Math.abs))*1000).toFixed(1)+' mm':'—'})()):'';
 $('valid').innerHTML=ds!=='sess'?'<h3>Data notes</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
function renderAll(){BN=state(S,P);renderTable();renderChart();dash();syncUI();renderSamp();renderDisc();buildLabels()}
function renderSamp(){const o=ORIG,omR=2*PI*70/60,blk=i=>{const r=o[i],c=rowCalc(Object.assign({},r,{hc:.161}),P);return'<p><b>Needle '+r.n+' (r = '+r.r+' m, h<sub>m</sub> = '+r.hm+' m)</b></p><span class="eq">v = ω r = '+omR.toFixed(3)+' × '+r.r+' = '+c.v.toFixed(4)+' m/s    a = ω² r = '+c.ac.toFixed(3)+' m/s²</span><span class="eq">h = ω² r² / 2g = '+omR.toFixed(3)+'² × '+r.r+'² / ( 2 × 9.81 ) = '+c.hth.toFixed(4)+' m    (reported '+r.hR+' m)</span><span class="eq">hd = h<sub>c</sub> − h<sub>m</sub> = 0.161 − '+r.hm+' = '+c.hd.toFixed(4)+' m    (reported '+r.hdR+' m)    hd − h = '+c.df.toFixed(4)+' m ('+c.pc.toFixed(1)+' %)</span>'};
 const R=D0/2,sf=surf(H00,R,omR,9.81,HT0);
 $('samp').innerHTML='<p><b>Angular speed</b></p><span class="eq">ω = 2π N / t = 2π × 70 / 60 = '+omR.toFixed(3)+' rad/s = '+(omR*30/PI).toFixed(1)+' rev/min    (the report prints N / t = 1.167 rev/s)</span>'+blk(0)+blk(3)+'<p><b>Free surface of the virtual tank (assumed D = 250 mm, rest depth 100 mm), ω = '+omR.toFixed(3)+' rad/s</b></p><span class="eq">k = ω² / 2g = '+sf.k.toFixed(4)+' m⁻¹    z = z<sub>0</sub> + k r²</span><span class="eq">conservation of volume: π R² H = ∫ z 2π r dr = π R² ( z<sub>0</sub> + k R² / 2 )  →  z<sub>0</sub> = H − k R² / 2 = 0.1000 − '+(sf.k*R*R/2).toFixed(4)+' = '+sf.z0.toFixed(4)+' m</span><span class="eq">wall level z<sub>w</sub> = z<sub>0</sub> + k R² = '+sf.zw.toFixed(4)+' m    rise of the wall above the rest level = ω² R² / 4g = '+(sf.k*R*R/2).toFixed(4)+' m</span>'}
function renderDisc(){const c=calc(ORIG),st=recStats(ORIG,ORIG),omR=2*PI*70/60;$('disc').innerHTML='<p>Original readings — six needles at radii of 0.11 to 0 m; 70 revolutions in 60 s (ω = '+omR.toFixed(3)+' rad/s). The surface height above the centre rises from 0.002 m at r = 0.03 m to 0.045 m at r = 0.11 m, a gradient that increases with r, as the paraboloid h = ω² r² / 2g requires.</p><p>The tangential velocity v = ω r increases linearly with the radius from 0 at the axis to '+c[0].v.toFixed(3)+' m/s at r = 0.11 m, and the centrifugal acceleration ω² r from 0 to '+c[0].ac.toFixed(2)+' m/s² (0.6 g). Because the water turns as a rigid body, the pressure gradient dp/dr = ρ ω² r balances the centrifugal acceleration, and the surface, which is a surface of constant pressure, takes the form z = z<sub>0</sub> + ω² r² / 2g.</p><p>Comparison: the measured heights are larger than the heights calculated from the counted speed by '+c.slice(0,5).map(x=>(x.pc).toFixed(0)+' %').join(', ')+' for needles 1 to 5. The best-fit parabola of the measured profile corresponds to ω = '+st.omF.toFixed(2)+' rad/s, and the reported theoretical column corresponds to ω = '+st.omI.toFixed(2)+' rad/s, so the speed during the readings may have been nearer 80 than 70 rev/min (the revolution count may not have covered the whole time of the readings), or the water had not reached steady rotation when the count was made. Possible reasons for deviations: spin-up of the water (it follows the wall in a few seconds to a minute), the secondary flow in the boundary layer of the floor, the meniscus and the needle resolution.</p>'}

/* ---------- dashboard ---------- */
function needleRows(s,sf,om){const out=[],hc=readM(hmAt(s,sf,s.radii[5]),P.res);for(let i=0;i<5;i++){const r=s.radii[i],hm=readM(hmAt(s,sf,r),P.res),hd=hc-hm,hth=om*om*r*r/(2*P.g);out.push({i,r,v:Math.abs(om)*r,a:om*om*r,hm,hd,hth,df:hd-hth})}return out}
function dash(){const s=S,b=BN,sf=b.sf,om=Math.abs(b.om),R=s.R,A=PI*R*R,vol=volNum(sf,R,1500),nr=needleRows(s,sf,om),rv=s.cnt.on?Math.abs(s.th-s.cnt.th0)/(2*PI):(s.cnt.N||0),ct_=s.cnt.on?s.cnt.t:(s.cnt.tEnd||0);
 const rows=[['Speed set on the controller / speed of the tank',s.rpm.toFixed(1)+' rev/min / '+(Math.abs(s.wm)*30/PI).toFixed(1)+' rev/min'+(s.run?'':'  (motor stopped)')],['Angular speed of the water ω = 2π N / t',om.toFixed(3)+' rad/s = '+(om*30/PI).toFixed(1)+' rev/min, '+(s.dir>0?'anticlockwise':'clockwise')+' seen from above'],['Rotational frequency ω / 2π',(om/(2*PI)).toFixed(4)+' rev/s'],
 ['Revolutions counted / time',(s.cnt.on?rv.toFixed(1):Math.round(rv))+' rev / '+ct_.toFixed(2)+' s'+(s.cnt.on?'  (counting)':'')],['Revolutions of the tank since the start / run time',(Math.abs(s.th)/(2*PI)).toFixed(1)+' rev / '+s.time.toFixed(1)+' s'],
 ['Tank radius R / diameter / wall height',(R*1000).toFixed(1)+' mm / '+(2*R*1000).toFixed(0)+' mm / '+(s.Ht*1000).toFixed(0)+' mm'],['Water volume / depth at rest',(s.Vw*1e3).toFixed(3)+' L / '+(s.Vw/A*1000).toFixed(1)+' mm'],
 ['Gravity g',P.g.toFixed(2)+' m/s²'],['Surface constant k = ω² / 2g',b.k.toFixed(4)+' m⁻¹'],
 ['Height of the surface on the axis z<sub>0</sub> (above the tank floor)',sf.dry?'0 (dry floor for r < '+(sf.r0*1000).toFixed(1)+' mm; the paraboloid would reach '+(sf.z0*1000).toFixed(1)+' mm)':(sf.z0*1000).toFixed(2)+' mm'],['Height of the surface at the wall z<sub>w</sub>',(sf.zw*1000).toFixed(2)+' mm'+(sf.spill?'  (at the rim: water spilled)':'')],
 ['Rise of the wall above the rest level / total rise from the centre to the wall',((sf.zw-s.Vw/A)*1000).toFixed(2)+' mm / '+(om*om*R*R/(2*P.g)*1000).toFixed(2)+' mm  (ω² R² / 4g and ω² R² / 2g)'],
 ['Conservation of volume, ∫ z dA against the water volume',(vol*1e3).toFixed(4)+' L against '+(s.Vw*1e3).toFixed(4)+' L  ('+((vol/s.Vw-1)*100).toFixed(3)+' %)'],['Water spilled / collected',(s.spilled*1e3).toFixed(3)+' L / '+(s.coll*1e3).toFixed(3)+' L']];
 nr.forEach(o=>rows.push(['Needle '+(o.i+1)+', r = '+(o.r*1000).toFixed(0)+' mm','v = ω r = '+o.v.toFixed(3)+' m/s;  a = ω² r = '+o.a.toFixed(2)+' m/s²;  h<sub>m</sub> = '+o.hm.toFixed(3)+' m;  experimental height hd = '+(o.hd*1000).toFixed(1)+' mm;  theoretical h = '+(o.hth*1000).toFixed(1)+' mm;  difference '+(o.df>=0?'+':'')+(o.df*1000).toFixed(1)+' mm']));
 rows.push(['Needle 6 (axis, r = 0) — datum reading h<sub>c</sub>',readM(hmAt(s,sf,s.radii[5]),P.res).toFixed(3)+' m']);
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hW').textContent=om.toFixed(3)+' rad/s';$('hRpm').textContent=(om*30/PI).toFixed(1)+' rev/min';$('hN').textContent=(s.cnt.on?rv.toFixed(1):Math.round(rv))+' rev / '+ct_.toFixed(1)+' s';$('hZ').textContent=sf.dry?'dry':(sf.z0*1000).toFixed(1)+' mm';$('hRise').textContent=(om*om*R*R/(2*P.g)*1000).toFixed(1)+' mm';$('runtag').textContent='Run time '+s.time.toFixed(2)+' s';
 let m=s.msg;if(!m){if(sf.spill)m='The water reaches the rim of the tank and spills over: reduce the speed or the water depth.';else if(sf.dry)m='The paraboloid reaches the tank floor: the centre of the floor is dry and the readings of the inner needles equal the floor level.';else if(om<.05&&!s.run)m='The motor is stopped. Start the rotation or set a speed.';else if(s.run&&Math.abs(s.ww-s.wm)>.05*Math.max(.5,Math.abs(s.wm)))m='The water is still spinning up: wait for it to rotate with the tank before taking readings.'}
 $('msg').textContent=m;
 $('last').innerHTML='The water rotates at ω = <b>'+om.toFixed(3)+' rad/s</b> ('+(om*30/PI).toFixed(1)+' rev/min). The surface is a paraboloid with its lowest point '+(sf.dry?'on the floor':(sf.z0*1000).toFixed(1)+' mm above the floor')+' and the wall level '+(sf.zw*1000).toFixed(1)+' mm; the tangential velocity at the wall is v = ω R = '+(om*R).toFixed(3)+' m/s.';
 $('swk').innerHTML='<div><span>Revolution counter</span><b>'+(s.cnt.on?rv.toFixed(1):Math.round(rv))+' rev</b></div><div><span>Counting time</span><b>'+ct_.toFixed(2)+' s'+(s.cnt.on?' ▶':'')+'</b></div><div><span>N / t</span><b>'+(ct_>0?(rv/ct_).toFixed(4)+' rev/s':'—')+'</b></div><div><span>ω = 2π N / t</span><b>'+(ct_>0?(2*PI*rv/ct_).toFixed(3)+' rad/s':'—')+'</b></div>'}

/* ---------- graphs ---------- */
const TABS=['Water height vs radius','Theoretical vs experimental surface','Tangential velocity vs radius','Centrifugal acceleration vs radius','Rise of the surface vs angular speed','Angular speed vs revolutions / time','Spin-up of the water'];
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const s=S,b=BN,sf=b.sf,R=s.R,om=Math.abs(b.om),g=P.g,D=DS[ds],inf=selInfo(),omD=inf.om!=null?inf.om:om,rows=inf.rows,hcD=hcOf(D,rows[0]||{rec:-1}),rc=calc(D);
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,wd)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:wd||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,borderColor:col,pointStyle:st||'circle'});
 const dn=ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings',ri=rows.map(q=>D.indexOf(q));
 const rmax=Math.max(R,.12),rg=geom0(0,rmax,60);let cfg,nt='';
 if(tab===1){const xs=geom0(-R,R,90),ds_=[line('Free surface now, z = z₀ + k r²',xs.map(x=>({x,y:zAt(sf,Math.abs(x))})),PAL[0],[],2.4),line('Water level at rest',[{x:-R,y:s.Vw/(PI*R*R)},{x:R,y:s.Vw/(PI*R*R)}],'#8a97a5',[5,4],1.4),line('Wall height',[{x:-R,y:s.Ht},{x:R,y:s.Ht}],'#b26a00',[2,3],1.2)];
  if(sf.dry)ds_.push(line('Paraboloid continued below the floor',xs.filter(x=>Math.abs(x)<=sf.r0*1.0001).map(x=>({x,y:sf.z0+sf.k*x*x})),PAL[0],[3,3],1.2));
  ds_.push(dots('Needle tips (surface under the needles)',s.radii.map(r=>({x:r,y:zAt(sf,r)})),'#d32f2f',5));const o=base('Radius r (m), section through the axis','Height of the surface above the tank floor z (m)');o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='Section through the axis of the tank at ω = '+om.toFixed(3)+' rad/s. The volume under the curve is the volume of the water at rest, so the centre falls by ω² R² / 4g and the wall rises by the same amount (ω² R² / 4g = '+(om*om*R*R/(4*g)*1000).toFixed(1)+' mm).'}
 else if(tab===2){const ds_=[line('Theory, h = ω² r² / 2g, ω = 2π N / t = '+omD.toFixed(3)+' rad/s',rg.map(r=>({x:r,y:omD*omD*r*r/(2*g)})),PAL[0],[],2.2)];
  const pr=rows.filter(q=>q.hR!=null&&q.r>0).map(q=>({x:q.r,y:q.hR}));if(pr.length)ds_.push(dots('Theoretical height of the report',pr,PAL[3],6,'rectRot'));
  const pm=inf.pts.filter(p=>p.r>0).map(p=>({x:p.r,y:p.h}));if(pm.length>=1)ds_.push(dots('Measured height hd, '+dn.toLowerCase(),pm,PAL[1],6));
  const kf=fitK(inf.pts.filter(p=>p.h>0));if(kf!=null)ds_.push(line('Best-fit parabola through the measured points, ω = '+Math.sqrt(2*g*kf).toFixed(2)+' rad/s',rg.map(r=>({x:r,y:kf*r*r})),PAL[1],[6,4],1.6));
  const hb=readM(hmAt(s,sf,s.radii[5]),P.res);ds_.push(dots('Bench needles now',s.radii.slice(0,5).map(r=>({x:r,y:hb-readM(hmAt(s,sf,r),P.res)})),'#111',7,'star'));
  const o=base('Radius r (m)','Height above the centre of the surface (m)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The height of the free surface above its lowest point. The line is the theoretical paraboloid at the counted speed; the report\'s theoretical points and the measured points lie above it. The best-fit parabola of the measured points corresponds to a higher speed (see the data notes).'}
 else if(tab===3){const ds_=[line('v = ω r, data set ('+omD.toFixed(3)+' rad/s)',rg.map(r=>({x:r,y:omD*r})),PAL[0],[],2.2),line('v = ω r, bench now ('+om.toFixed(3)+' rad/s)',rg.map(r=>({x:r,y:om*r})),PAL[2],[5,4],1.6)];
  const pts=rows.map((q,i)=>rc[ri[i]]).map((c,i)=>c.v!=null?{x:rows[i].r,y:c.v}:null).filter(Boolean);if(pts.length)ds_.push(dots('Needles of the data set',pts,PAL[1],6));ds_.push(dots('Bench needles now',s.radii.slice(0,5).map(r=>({x:r,y:om*r})),'#111',7,'star'));
  const o=base('Radius r (m)','Tangential velocity v (m/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The water turns as a rigid body, so v = ω r is a straight line through the origin; the free vortex of Experiment 12 has the opposite trend (v ∝ 1 / r).'}
 else if(tab===4){const ds_=[line('a = ω² r, data set',rg.map(r=>({x:r,y:omD*omD*r})),PAL[0],[],2.2),line('a = ω² r, bench now',rg.map(r=>({x:r,y:om*om*r})),PAL[2],[5,4],1.6),line('Gravity g = '+g.toFixed(2)+' m/s²',[{x:0,y:g},{x:rmax,y:g}],'#8a97a5',[3,3],1.3)];
  const pts=rows.map((q,i)=>rc[ri[i]]).map((c,i)=>c.ac!=null?{x:rows[i].r,y:c.ac}:null).filter(Boolean);if(pts.length)ds_.push(dots('Needles of the data set',pts,PAL[1],6));ds_.push(dots('Bench needles now',s.radii.slice(0,5).map(r=>({x:r,y:om*om*r})),'#111',7,'star'));
  const o=base('Radius r (m)','Centrifugal acceleration a = ω² r (m/s²)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The centrifugal acceleration increases linearly with the radius; the slope of the free surface dz/dr = ω² r / g is the ratio of this acceleration to g.'}
 else if(tab===5){const wm=Math.max(20,om*1.15,omD*1.15),ws=geom0(0,wm,50),ds_=[];s.radii.slice(0,5).forEach((r,i)=>ds_.push(line('r = '+(r*1000).toFixed(0)+' mm',ws.map(w=>({x:w,y:w*w*r*r/(2*g)*1000})),PAL[i%6],[],1.6)));
  ds_.push(line('Wall, r = R = '+(R*1000).toFixed(0)+' mm',ws.map(w=>({x:w,y:w*w*R*R/(2*g)*1000})),'#111',[6,4],2));ds_.push(dots('Bench now, wall',[{x:om,y:om*om*R*R/(2*g)*1000}],'#111',8,'star'));
  const pm=inf.pts.filter(p=>p.r>0).map(p=>({x:omD,y:p.h*1000}));if(pm.length)ds_.push(dots('Measured at the speed of the data set',pm,PAL[1],6));
  const o=base('Angular speed ω (rad/s)','Rise of the surface above the centre Δh = ω² r² / 2g (mm)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Δh grows with the square of the angular speed and with the square of the radius. The orange points are the measured heights of the selected record at its counted speed.'}
 else if(tab===6){const fs=geom0(0,3.4,40),st=recStats(DS.orig,DS.orig),r0=D[sel]||D[0],ds_=[line('ω = 2π × ( N / t )',fs.map(f=>({x:f,y:2*PI*f})),PAL[0],[],2),dots('Report: N / t = 70 / 60 = 1.167 rev/s, ω = 7.330 rad/s',[{x:70/60,y:2*PI*70/60}],PAL[1],8),dots('Report: the printed "ω = 1.167" (it is N / t)',[{x:1.167,y:1.167}],PAL[4],8,'triangle'),dots('Implied by the reported h column ('+st.omI.toFixed(2)+' rad/s)',[{x:st.omI/(2*PI),y:st.omI}],PAL[3],8,'rectRot'),dots('Best-fit parabola of the report ('+st.omF.toFixed(2)+' rad/s)',[{x:st.omF/(2*PI),y:st.omF}],PAL[5],8,'rect'),dots('Bench now',[{x:om/(2*PI),y:om}],'#111',9,'star')];
  if(r0&&r0.N>0&&r0.t>0&&ds!=='orig')ds_.push(dots('Selected record, '+dn.toLowerCase(),[{x:r0.N/r0.t,y:2*PI*r0.N/r0.t}],PAL[2],7));
  const o=base('Revolutions per second N / t (rev/s)','Angular speed ω (rad/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='ω = 2π N / t. The point at (1.167, 1.167) is the value printed in the report: it is N / t, not ω. The reported theoretical heights and the measured profile correspond to speeds above the counted one.'}
 else{const h=s.hist||[],ds_=[line('Tank (motor) speed',h.map(p=>({x:p.t,y:Math.abs(p.wm)})),PAL[1],[],2),line('Water speed ω',h.map(p=>({x:p.t,y:Math.abs(p.ww)})),PAL[0],[],2.4)];
  const o=base('Time since the start of the experiment (s)','Angular speed (rad/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The water follows the wall of the tank with a lag (time constant '+P.tw.toFixed(1)+' s, assumed), so the surface reaches its steady paraboloid only some seconds after the tank has reached its speed. The readings must be taken after this.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
function geom0(a,b,n){const o=[];for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);return o}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
const ST=(a,b,c)=>'<tr><td>'+a+'</td><td>'+b+'</td><td><span class="chip '+c[0]+'">'+c[1]+'</span></td></tr>';
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 ST('Needle radii (m)','0.11, 0.09, 0.07, 0.05, 0.03, 0 (needle 6 on the axis)',['rep','Reported'])+ST('Revolutions / time of the count','70 / 60 s  (ω = 2π N / t = 7.330 rad/s)',['rep','Reported'])+ST('Reading of the centre needle h<sub>c</sub> (m)','0.161',['rep','Reported'])+
 ST('Tank diameter / wall height','250 mm / 220 mm',['asm','Assumed'])+ST('Water depth at rest','100 mm',['asm','Assumed'])+ST('Height of the needle bar above the tank floor (m)',(ZH0).toFixed(4)+'  (centre needle reads 0.161 m at 70 rev/min)',['asm','Assumed'])+ST('Largest speed of the motor','200 rev/min',['asm','Assumed'])+ST('Fill and drain rate','0.3 L/s; depth limits 30 to 180 mm',['asm','Assumed'])+ST('Collection tank (plan area / capacity)','0.0696 m² / 16 L',['asm','Assumed']);
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1].split(' (')[0]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';renderAll()}

/* ---------- actions ---------- */
const ST_TXT=()=>{};
function geoChanged(){const R=S.R;S.radii=S.radii.map((r,i)=>i===5?0:clampN(r,.005,R-.003));S.Vw=clampN(S.Vw,PI*R*R*.03,PI*R*R*.18);renderAll()}
function setRpm(v){S.rpm=clampN(v,0,200);syncUI()}
$('rpmSl').oninput=e=>setRpm(+e.target.value);$('iRpm').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setRpm(v);else syncUI()};
$('bRun').onclick=()=>{S.run=!S.run;if(S.run&&S.rpm<=0)S.rpm=70;if(S.run)setMsg('Motor started at '+S.rpm.toFixed(0)+' rev/min. The water follows the tank within a few seconds.');syncUI()};
$('bPause').onclick=()=>{S.paused=!S.paused;syncUI()};$('bDir').onclick=()=>{S.dir=-S.dir;syncUI()};
$('bSteady').onclick=()=>{S.ww=S.wm;setMsg('The water now turns with the tank (steady state).');syncUI()};
function toRep(rpm,txt){S.rpm=rpm;S.run=true;S.dir=1;S.wm=S.ww=tgt(S);setMsg(txt);syncUI();renderAll()}
$('bRep70').onclick=()=>toRep(70,'Speed set to the counted speed of the report: 70 revolutions in 60 s, ω = 7.330 rad/s.');
$('bRepTh').onclick=()=>{const st=recStats(ORIG,ORIG);toRep(+(st.omI*30/PI).toFixed(1),'Speed set to the speed implied by the reported theoretical heights: ω = '+st.omI.toFixed(2)+' rad/s.')};
$('bCnt').onclick=()=>{const c=S.cnt;if(c.on){c.on=false;c.N=Math.round(Math.abs(S.th-c.th0)/(2*PI));c.tEnd=c.t;setMsg('Count: '+c.N+' revolutions in '+c.t.toFixed(2)+' s, ω = 2π N / t = '+(c.t>0?(2*PI*c.N/c.t).toFixed(3):'—')+' rad/s.')}else{c.on=true;c.th0=S.th;c.t=0;c.N=null;c.tEnd=0}syncUI()};
$('bCntR').onclick=()=>{S.cnt={on:false,th0:0,t:0,N:null,tEnd:0};syncUI()};
$('bFill').onclick=()=>{S.fill=S.fill>0?0:1;syncUI()};$('bDrain').onclick=()=>{S.fill=S.fill<0?0:-1;syncUI()};
$('iDia').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){const H=S.Vw/(PI*S.R*S.R);S.R=clampN(v,120,400)/2000;S.Vw=PI*S.R*S.R*H;geoChanged()}else syncUI()};
$('iDepth').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.Vw=PI*S.R*S.R*clampN(v,30,180)/1000;renderAll()}else syncUI()};
$('iGr').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){P.g=clampN(v,1,25);const f=$('p_g');if(f)f.value=P.g;renderAll()}else syncUI()};
['chkNeedle','chkTh','chkExp','chkVec','chkRings','chkTr'].forEach(id=>$(id).onchange=()=>{});
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
$('bRec').onclick=()=>{const s=S,sf=BN.sf,rec=Math.max(0,...DS.sess.map(r=>r.rec))+1,c=s.cnt,hasN=c.N>0&&c.tEnd>0;
 s.radii.forEach((r,i)=>DS.sess.push({rec,n:i+1,r,hm:+readM(hmAt(s,sf,r),P.res).toFixed(4),N:hasN?c.N:null,t:hasN?+c.tEnd.toFixed(2):null,om:Math.abs(s.ww),hdR:null,hR:null,htR:null,wR:null}));ds='sess';$('dsSel').value='sess';sel=DS.sess.length-6;renderAll();
 setMsg(Math.abs(s.ww)<.05?'The water is at rest: the readings are all equal.':hasN?'Recorded six needle readings; ω from the revolution count (N = '+c.N+', t = '+c.tEnd.toFixed(1)+' s).':'Recorded six needle readings; ω is the speed of the water (no revolution count made).')};
$('bReset').onclick=()=>{S=mkRig();S.paused=false;S.hist=[];hAcc=0;resetUI();renderAll();setMsg('The experiment is reset.');go('tank')};
function resetUI(){['chkNeedle','chkTr'].forEach(id=>$(id).checked=true);['chkTh','chkExp','chkVec','chkRings'].forEach(id=>$(id).checked=false);syncUI()}
$('bload').onclick=()=>{const D=DS[ds],r=D[sel];if(!r)return;const rows=D.filter(q=>q.rec===r.rec),om=omOf(r);if(om==null){setMsg('This record has no speed (enter N and t).');return}
 rows.sort((a,b)=>b.r-a.r);const rs=rows.filter(q=>q.r>0).map(q=>q.r).slice(0,5);while(rs.length<5)rs.push(.02);S.radii=rs.map(x=>clampN(x,.005,S.R-.003)).concat([0]);
 S.rpm=clampN(om*30/PI,0,200);S.run=true;S.dir=1;S.wm=S.ww=tgt(S);renderAll();setMsg('Bench set to record '+r.rec+': ω = '+om.toFixed(3)+' rad/s ('+(om*30/PI).toFixed(1)+' rev/min), needle radii of the record.')};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v};
 $('bRun').textContent=s.run?'Motor: running (press to stop)':'Motor: stopped (press to start)';$('bRun').classList.toggle('on',s.run);$('bPause').textContent=s.paused?'Resume':'Pause';$('bPause').classList.toggle('on',!!s.paused);
 $('bDir').textContent='Direction: '+(s.dir>0?'anticlockwise':'clockwise')+' (seen from above)';$('bCnt').textContent=s.cnt.on?'Stop the count':'Start the revolution count';$('bCnt').classList.toggle('on',s.cnt.on);
 $('bFill').classList.toggle('on',s.fill>0);$('bDrain').classList.toggle('on',s.fill<0);$('bFill').textContent=s.fill>0?'Filling (press to stop)':'Fill the tank';$('bDrain').textContent=s.fill<0?'Draining (press to stop)':'Drain the tank';
 $('rpmSl').value=s.rpm;set('iRpm',+s.rpm.toFixed(1));$('rv').textContent=s.rpm.toFixed(1)+' rev/min  (ω = '+(s.rpm*PI/30).toFixed(3)+' rad/s)';set('iDia',+(2*s.R*1000).toFixed(0));set('iDepth',+(s.Vw/(PI*s.R*s.R)*1000).toFixed(1));set('iGr',+P.g.toFixed(2));
 s.radii.slice(0,5).forEach((r,i)=>set('nr'+i,+(r*1000).toFixed(1)));
 $('tnote').textContent='Tank radius '+(s.R*1000).toFixed(1)+' mm, wall height '+(s.Ht*1000).toFixed(0)+' mm. The water volume is kept when the diameter changes. Needle 6 is on the axis (r = 0) and gives the datum.';
 $('rnote').textContent=(()=>{const A=PI*s.R*s.R,H=s.Vw/A;let lo=0,hi=80;for(let i=0;i<50;i++){const m=(lo+hi)/2;surf(H,s.R,m,P.g,s.Ht).spill?hi=m:lo=m}const w=lo,rpm=w*30/PI;return 'Speed at which the water reaches the rim (present depth and diameter): '+(hi>=79.9?'not reached':rpm.toFixed(0)+' rev/min'+(rpm>200?' (above the 200 rev/min of the motor)':''))+'. The surface touches the floor at the axis from '+(Math.sqrt(4*P.g*H)/s.R*30/PI).toFixed(0)+' rev/min.'})();
 $('hnote').textContent='Simplified physics-based model of the rotating water (rigid-body rotation, z = z₀ + ω² r² / 2g with z₀ from conservation of volume); illustrative, not CFD.'}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;if(sd>0)stepRig(S,sd,P);BN=state(S,P);
 hAcc+=sd;if(hAcc>.25){hAcc=0;S.hist.push({t:S.time,wm:S.wm,ww:S.ww});if(S.hist.length>800)S.hist.shift()}
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const k=[Math.round(Math.abs(S.ww)*100),Math.round(S.Vw*1e6),S.R,ds,sel,S.radii.join(','),DS.sess.length,P.g,tab].join('|');if(k!==loop.k){loop.k=k;renderChart()}}
 rd.render(sc,cam)}
function init(){S=mkRig();S.paused=false;S.hist=[];buildPars();BN=state(S,P);
 $('nrad').innerHTML=[0,1,2,3,4].map(i=>'<div><label class="l"><span>Needle '+(i+1)+' (mm)</span></label><input type="number" id="nr'+i+'" data-i="'+i+'" min="5" max="195" step="1"></div>').join('');
 document.querySelectorAll('#nrad input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),i=+inp.dataset.i;if(isFinite(v))S.radii[i]=clampN(v/1000,.005,S.R-.003);renderAll()});
 resetUI();renderAll();go('ov');tw.t=1;loop()}
init();
