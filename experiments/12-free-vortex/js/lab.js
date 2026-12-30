/*PHYS-START*/
const PI=Math.PI,clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
const WT=[[0,999.84,1.7921],[5,999.97,1.5182],[10,999.70,1.3059],[15,999.10,1.1375],[20,998.21,1.0016],[25,997.05,.8900],[30,995.65,.7972],[35,994.03,.7194],[40,992.22,.6527],[45,990.21,.5958],[50,988.04,.5465],[55,985.69,.5040],[60,983.20,.4665]];
function props(T,rhoO,muO){T=clampN(T,0,60);let i=Math.min(WT.length-2,Math.floor(T/5));const a=WT[i],b=WT[i+1],f=(T-a[0])/5;let rho=a[1]+(b[1]-a[1])*f,mu=Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*f)*1e-3;if(rhoO>0)rho=rhoO;if(muO>0)mu=muO;return{rho,mu,nu:mu/rho}}
/* Free vortex with a finite (Lamb-Oseen) core: v = C (1 - exp(-r^2/rc^2)) / r, which is C / r outside the core.
   The pressure follows dp/dr = rho v^2 / r, so on the free surface dz/dr = v^2 / (g r); z is integrated inwards from the level zR at r = Rp. */
const NPF=640;
function profile(C,rc,Rp,zR,g){const N=NPF,h=Rp/N,z=new Float64Array(N+1),v=new Float64Array(N+1),f=r=>{if(r<1e-9)return 0;const q=1-Math.exp(-r*r/(rc*rc));return C*C*q*q/(g*r*r*r)};
 z[N]=zR;for(let i=N;i>0;i--)z[i-1]=z[i]-.5*(f(i*h)+f((i-1)*h))*h;
 for(let i=1;i<=N;i++){const r=i*h;v[i]=C*(1-Math.exp(-r*r/(rc*rc)))/r}
 let ra=0,air=z[0]<0;if(air){let i=0;while(i<N&&z[i]<0)i++;ra=i>0?(i-1+(-z[i-1])/(z[i]-z[i-1]))*h:0}
 return{N,h,Rp,z,v,C,rc,zR,air,ra}}
function zRaw(pf,r){if(r>=pf.Rp)return pf.zR;const x=Math.max(0,r)/pf.h,i=Math.min(pf.N-1,Math.floor(x)),t=x-i;return pf.z[i]+(pf.z[i+1]-pf.z[i])*t}
const zAbs=(pf,r)=>Math.max(0,zRaw(pf,r));
function vAt(pf,r){if(r<=0)return 0;if(r>=pf.Rp)return pf.C*r/(pf.Rp*pf.Rp);const x=r/pf.h,i=Math.min(pf.N-1,Math.floor(x)),t=x-i;return pf.v[i]+(pf.v[i+1]-pf.v[i])*t}
const vIdeal=(C,r)=>r>0?C/r:null;
const zIdeal=(C,Rp,zR,g,r)=>zR-C*C/(2*g)*(1/(r*r)-1/(Rp*Rp));
const pAt=(pf,rho,g,r)=>rho*g*zAbs(pf,r);
/* rows of the original report */
const PD=[40.5,25,22.5],PH=[3.5,4,6],PV=[.262,.28,.343],PK=[.00531,.0035,.00386],NR_=[.11,.09,.07,.05,.03,0];
const NDEP=[.127,.142,.158,.171,.175,null],REP_AVG=.063;
function pitCalc(r,g){const o={r:null,v:null,k:null};if(r.d>0)o.r=r.d/2000;else if(r.r>0)o.r=r.r;if(r.h>0)o.v=Math.sqrt(2*g*r.h/1000);if(o.v!=null&&o.r!=null)o.k=o.v*o.r;return o}
const fitDep=(pts)=>{if(pts.length<2)return null;const xs=pts.map(p=>1/(p.r*p.r)),ys=pts.map(p=>p.dep),n=xs.length,mx=xs.reduce((a,b)=>a+b)/n,my=ys.reduce((a,b)=>a+b)/n;let a=0,b=0;xs.forEach((x,i)=>{a+=(x-mx)*(ys[i]-my);b+=(x-mx)*(x-mx)});return b>0?{s:a/b,c:my-a/b*mx}:null};
/* apparatus */
const D0=.30,RP0=.13,RO0=.008,HT0=.22,ZB0=.30,CD0=.6;
function mkRig(){return{Ro:D0/2,Rp:RP0,ro:RO0,Ht:HT0,Zb:ZB0,H:.12,Qset:2e-4,pump:true,hold:false,rot:true,rpm:20,wt:0,th:0,C:0,T:20,rhoO:null,muO:null,outOpen:true,rcO:null,Qo:0,Qi:0,coll:0,spilled:0,time:0,speed:5,msg:'',paused:false,radii:[.11,.09,.07,.05,.03,0],probe:{r:.05,dep:.01},cnt:{on:false,t:0,V0:0,V:0,tEnd:0},hist:[]}}
const rcAuto=(s,w)=>{const A=PI*(s.Ro*s.Ro-s.ro*s.ro),tau=Math.min(600,A*Math.max(s.H,.005)/Math.max(s.Qi,1e-6));return clampN(Math.sqrt(4*w.nu*tau),.004,.03)};
function state(s,P){const w=props(s.T,s.rhoO,s.muO),rc=s.rcO>0?s.rcO:rcAuto(s,w),pf=profile(Math.max(s.C,1e-9),rc,s.Rp,s.H,P.g),rair=pf.air?Math.min(pf.ra,s.ro):0,Aeff=PI*Math.max(s.ro*s.ro-rair*rair,Math.pow(.2*s.ro,2)),Qo=(s.H>0&&s.outOpen!==false)?P.cd*Aeff*Math.sqrt(2*P.g*s.H):0;
 return{w,rc,pf,rair,Aeff,Qo,At:PI*(s.Ro*s.Ro-s.ro*s.ro),Cideal:s.C}}
function stepRig(s,dt,P){s.time+=dt;const T=s.rot?s.rpm*2*PI/60:0;s.wt+=(T-s.wt)*(1-Math.exp(-dt/P.tm));if(Math.abs(s.wt-T)<1e-4)s.wt=T;s.th+=s.wt*dt;
 const Ct=s.wt*s.Rp*s.Rp;s.C+=(Ct-s.C)*(1-Math.exp(-dt/P.tc));if(Math.abs(s.C-Ct)<1e-7)s.C=Ct;
 const st=state(s,P);s.Qi=s.hold?st.Qo:(s.pump?s.Qset:0);s.Qo=st.Qo;
 s.H+=(s.Qi-st.Qo)/st.At*dt;if(s.H>s.Ht){s.spilled+=(s.H-s.Ht)*st.At;s.H=s.Ht}if(s.H<0)s.H=0;
 s.coll+=st.Qo*dt;if(s.cnt.on){s.cnt.t+=dt;s.cnt.V=s.coll-s.cnt.V0}}
/* level at which the inflow equals the outflow (steady state), found by bisection with the vortex included */
function steadyH(s,P){const Q=s.hold?null:(s.pump?s.Qset:0);if(Q==null)return s.H;if(Q<=0)return 0;let lo=0,hi=s.Ht*1.0001,t=Object.assign({},s);for(let k=0;k<40;k++){const m=(lo+hi)/2;t.H=m;t.Qi=Q;const q=state(t,P).Qo;if(q<Q)lo=m;else hi=m}return clampN((lo+hi)/2,0,s.Ht)}
const depthAt=(s,pf,r)=>s.Zb-zAbs(pf,r);
const readM=(x,res)=>Math.round(x/res)*res;
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b','#13a8a8'];
const P={g:9.81,res:.001,hres:.0005,cd:CD0,tm:1.5,tc:3,anim:5};
/* original report data (never modified).
   Pitot table: diameter d (mm) at the measuring point, Pitot height (mm), reported velocity v and k = v r.
   Needles: radius and needle depth (m); needle 6 is on the axis and has no depth in the report. */
const ORIGP=PD.map((d,i)=>({n:i+1,d,r:null,h:PH[i],vR:PV[i],kR:PK[i],rR:d/2000}));
const ORIGN=NR_.map((r,i)=>({rec:1,n:i+1,r,dep:NDEP[i]}));
const cp=r=>Object.assign({},r);
const DS={orig:{pit:ORIGP,ndl:ORIGN},work:{pit:ORIGP.map(cp),ndl:ORIGN.map(cp)},sess:{pit:[],ndl:[]}};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the other columns are calculated from the readings.',work:'Student experimental data: an editable copy of the report tables. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: Pitot readings and needle depths recorded from the simulated apparatus at the present settings.'};
let ds='orig',sel=0,S,tab=1,CH=null,BN=null;
const PARS=[['g','Gravitational acceleration','m/s²','rep',1,25,.01],['res','Resolution of the needle readings (one division of the graduated scale)','m','asm',.0005,.005,.0005],['hres','Resolution of the Pitot manometer','m','asm',.0002,.002,.0002],['cd','Discharge coefficient of the central outlet (orifice plate)','–','asm',.4,1,.01],['tm','Time constant of the tank motor (inertia of the rotating assembly)','s','asm',.1,10,.1],['tc','Time constant of the spin-up of the circulation of the water','s','asm',.5,20,.5]];
const meanOf=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
/* velocity from the Pitot head and vortex strength of the rows; k reported conclusion */
function pcalc(D){return D.map(r=>{const c=pitCalc(r,P.g);if(c.r==null&&r.rR>0)c.r=r.rR;return c})}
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
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Free Vortex',50,120);x.font='34px sans-serif';x.fillText('v = C / r',50,205);x.fillText('z = z\u221e \u2212 C\u00b2 / 2g r\u00b2',50,270);x.fillText('angular momentum is conserved',50,335);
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

/* ---------- tank with perforated inner cylinder, central outlet, water surface, needles ---------- */
const TXc=.55,YF=.995,NR=60,NA=72,NTR=320,COLL_A=.0696,NS=7,NSP=420,KR_=[1,5,20];
const stat=new THREE.Group();stat.position.set(TXc,YF,0);sc.add(stat);
box(.34,.17,.34,TXc,BT+.085,0,steel);box(.30,.012,.30,TXc,BT+.176,0,dark);cyl(.02,.02,.05,TXc,BT+.2,0,steel);
const tk=new THREE.Group();tk.position.set(TXc,YF,0);sc.add(tk);
const wallG=new THREE.Group();tk.add(wallG);
{const g=new THREE.CylinderGeometry(1,1,1,64,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,glassM());m.renderOrder=5;wallG.add(m);
 const pts=[];for(let k=0;k<12;k++){const a=k*Math.PI/6;pts.push(new V3(Math.cos(a),0,Math.sin(a)),new V3(Math.cos(a),1,Math.sin(a)))}
 wallG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x6f8396,transparent:true,opacity:.5})))}
const rimM=new THREE.Mesh(new THREE.TorusGeometry(1,.02,8,72),mat(0xb9c4cf,.3,.6));rimM.rotation.x=Math.PI/2;tk.add(rimM);
const plateM=ucyl(mat(0x55657a,.5,.5),48);tk.add(plateM);
const floorM=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#e9eef3';x.fillRect(0,0,512,512);x.translate(256,256);
 for(let k=0;k<16;k++){x.rotate(Math.PI/8);x.fillStyle=k%2?'#c9d3dd':'#dfe6ed';x.beginPath();x.moveTo(0,0);x.arc(0,0,256,-Math.PI/16,Math.PI/16);x.closePath();x.fill()}
 x.setTransform(1,0,0,1,0,0);x.strokeStyle='#6b7b8c';x.lineWidth=2;for(let r=64;r<=256;r+=64){x.beginPath();x.arc(256,256,r-1,0,7);x.stroke()}
 const t=new THREE.CanvasTexture(c),g=new THREE.CircleGeometry(1,64);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.7}));m.position.y=.0002;m.receiveShadow=true;tk.add(m);return m})();
const holeM=(()=>{const g=new THREE.CircleGeometry(1,40);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x10151b}));m.position.y=.0012;tk.add(m);return m})();
const ringO=(()=>{const g=new THREE.RingGeometry(1,1.7,40);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xaab4bf,metalness:.8,roughness:.3}));m.position.y=.0016;tk.add(m);return m})();
/* perforated inner cylinder: steel wall with holes (alpha-tested texture) */
const perfTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle='#9aa5b1';x.fillRect(0,0,256,256);x.globalCompositeOperation='destination-out';for(let j=0;j<4;j++)for(let i=0;i<4;i++){x.beginPath();x.arc(32+i*64+(j%2)*0,32+j*64,13,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const perfM=(()=>{const g=new THREE.CylinderGeometry(1,1,1,72,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({map:perfTex,transparent:true,alphaTest:.5,side:THREE.DoubleSide,shininess:60}));m.renderOrder=3;tk.add(m);return m})();
const inArr=[];for(let k=0;k<16;k++){const a=new THREE.ArrowHelper(new V3(-1,0,0),new V3(0,0,0),.04,0x1976d2,.015,.01);tk.add(a);inArr.push(a)}
/* the free surface of the vortex: a polar mesh, its heights taken from the finite-core profile */
const wsurf=new THREE.Group();stat.add(wsurf);
const surfGeo=new THREE.BufferGeometry(),sPos=new Float32Array((NR+1)*(NA+1)*3),sNor=new Float32Array((NR+1)*(NA+1)*3),sUv=new Float32Array((NR+1)*(NA+1)*2),sCol=new Float32Array((NR+1)*(NA+1)*3),sIdx=[];
for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){const q=j*(NA+1)+i;sUv[q*2]=i/NA;sUv[q*2+1]=j/NR;if(j<NR&&i<NA){const a=q,b=q+1,c=q+NA+1,d=q+NA+2;sIdx.push(a,c,b,b,c,d)}}
surfGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));surfGeo.setAttribute('normal',new THREE.BufferAttribute(sNor,3));surfGeo.setAttribute('uv',new THREE.BufferAttribute(sUv,2));surfGeo.setAttribute('color',new THREE.BufferAttribute(sCol,3));surfGeo.setIndex(sIdx);
const surfTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#e8f2ff';x.fillRect(0,0,512,256);x.fillStyle='rgba(60,110,170,.35)';for(let k=0;k<8;k++)x.fillRect(k*64-1,0,2,256);x.fillStyle='rgba(60,110,170,.28)';for(let k=1;k<16;k++)x.fillRect(0,k*16-1,512,2);return new THREE.CanvasTexture(c)})();
const surfM=new THREE.MeshPhongMaterial({map:surfTex,vertexColors:true,transparent:true,opacity:.74,shininess:90,side:THREE.DoubleSide,depthWrite:false});
const surfMesh=new THREE.Mesh(surfGeo,surfM);surfMesh.renderOrder=6;surfMesh.frustumCulled=false;wsurf.add(surfMesh);
const COS=[],SIN=[];for(let i=0;i<=NA;i++){COS.push(Math.cos(2*Math.PI*i/NA));SIN.push(Math.sin(2*Math.PI*i/NA))}
const RJ=[];for(let j=0;j<=NR;j++)RJ.push(Math.pow(j/NR,1.6));
const shell=(()=>{const g=new THREE.CylinderGeometry(1,1,1,64,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=4;stat.add(m);return m})();
/* air core */
const airM=(()=>{const g=new THREE.CylinderGeometry(1,1,1,24,1,true);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));m.renderOrder=7;m.visible=false;stat.add(m);return m})();
/* tracers that follow the flow (inward spiral) */
const trG=new THREE.BufferGeometry();trG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NTR*3),3));
const trR=[],trT=[],trF=[];function spawn(k,Rp){trR[k]=Rp*(.55+.45*Math.sqrt(Math.random()));trT[k]=Math.random()*2*Math.PI;trF[k]=k<190?1:.12+.8*Math.random()}
for(let k=0;k<NTR;k++)spawn(k,.13);
const trPts=new THREE.Points(trG,new THREE.PointsMaterial({color:0xfff3b0,size:.0085,depthWrite:false}));trPts.frustumCulled=false;trPts.renderOrder=8;stat.add(trPts);
/* streamlines */
const SLN=[];for(let k=0;k<NS;k++){const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffd54f}));l.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NSP*3),3));l.frustumCulled=false;l.renderOrder=9;stat.add(l);SLN.push(l)}
/* radial measuring line, rings of the needle radii */
const radLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff}));radLine.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NR+1)*3),3));radLine.frustumCulled=false;radLine.renderOrder=9;stat.add(radLine);
const rings=[];for(let q=0;q<5;q++){const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffd54f}));l.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NA+1)*3),3));l.frustumCulled=false;l.renderOrder=9;stat.add(l);rings.push(l)}
/* iso-lines of the velocity magnitude (contours) */
const CNT=[];for(let q=0;q<8;q++){const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x0b1b2b}));l.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NA+1)*3),3));l.frustumCulled=false;l.renderOrder=9;stat.add(l);CNT.push(l)}
/* needle gantry, needles, velocity arrows and the Pitot probe */
const gantry=new THREE.Group();sc.add(gantry);
const postL=ubox(steel),postR=ubox(steel),barM=ubox(dark);gantry.add(postL,postR,barM);
const needles=[];for(let i=0;i<6;i++){const rod=ucyl(mat(0xd32f2f,.4,.5),8);rod.castShadow=false;sc.add(rod);const hd=new THREE.Mesh(new THREE.BoxGeometry(.012,.012,.012),dark);sc.add(hd);const tip=new THREE.Mesh(new THREE.SphereGeometry(.0028,10,10),mat(0xffeb3b,.3));sc.add(tip);needles.push({rod,hd,tip})}
const arrows=[];for(let i=0;i<5;i++){const a=new THREE.ArrowHelper(new V3(0,0,-1),new V3(0,0,0),.1,0xff6f00,.03,.016);a.renderOrder=11;stat.add(a);arrows.push(a)}
const probe=new THREE.Group();sc.add(probe);const probeTube=ucyl(mat(0x2e7d32,.4,.6),12);probe.add(probeTube);const probeTip=new THREE.Mesh(new THREE.CylinderGeometry(.0022,.0022,.018,10),mat(0x2e7d32,.4,.6));probeTip.rotation.z=Math.PI/2;probe.add(probeTip);const probeKnob=new THREE.Mesh(new THREE.SphereGeometry(.007,12,12),red);probe.add(probeKnob);
{const c=document.createElement('canvas');c.width=128;c.height=1024;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.92)';x.fillRect(0,0,128,1024);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 26px sans-serif';x.textBaseline='middle';
 for(let mm=0;mm<=300;mm+=5){const y=1023-mm*3.4,mj=mm%50===0,mn=mm%10===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(8,y);x.lineTo(mj?62:mn?44:30,y);x.stroke();if(mj)x.fillText(mm,66,y-1)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.062,.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));gantry.add(m);gantry.userData.scale=m}

/* ---------- motor, controller, supply, outlet and collection ---------- */
const motorG=new THREE.Group();motorG.position.set(TXc-.28,BT+.1,0);sc.add(motorG);cyl(.055,.055,.17,0,0,0,blue,motorG,0,Math.PI/2);cyl(.012,.012,.12,.145,0,0,steel,motorG,0,Math.PI/2);box(.2,.015,.1,0,-.1,0,dark,motorG);
const mFan=new THREE.Group();mFan.position.set(-.09,0,0);motorG.add(mFan);for(let k=0;k<6;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.004,.09,.014),dark);b.rotation.x=k*Math.PI/6;mFan.add(b)}
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.1,12),steel);belt.rotation.z=Math.PI/2;belt.position.set(TXc-.2,BT+.1,0);sc.add(belt);
const CXc=1.22;
box(.27,.2,.2,CXc,BT+.1,.05,mat(0xdfe5ea,.6,.1));box(.275,.012,.205,CXc,BT+.206,.05,dark);
const ctC=document.createElement('canvas');ctC.width=256;ctC.height=128;const ctT=new THREE.CanvasTexture(ctC);
const ctM=new THREE.Mesh(new THREE.PlaneGeometry(.15,.075),new THREE.MeshBasicMaterial({map:ctT}));ctM.position.set(CXc-.035,BT+.15,.1515);sc.add(ctM);
const knob=new THREE.Group();knob.position.set(CXc-.075,BT+.065,.1515);sc.add(knob);{const k=new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.025,24),dark);k.rotation.x=Math.PI/2;knob.add(k);const m=new THREE.Mesh(new THREE.BoxGeometry(.004,.022,.004),mat(0xffffff,.4));m.position.set(0,.011,.015);knob.add(m)}
const led=new THREE.Mesh(new THREE.SphereGeometry(.008,12,12),new THREE.MeshBasicMaterial({color:0x2e7d32}));led.position.set(CXc+.1,BT+.15,.1515);sc.add(led);
{const cp=new THREE.CatmullRomCurve3([new V3(CXc-.13,BT+.04,.05),new V3(CXc-.3,BT+.015,.12),new V3(TXc-.1,BT+.015,.12),new V3(TXc-.28,BT+.06,.04)]);sc.add(new THREE.Mesh(new THREE.TubeGeometry(cp,30,.004,8,false),mat(0x222a33,.7)))}
let ctLast='';function drawCt(rpm,run,C){const k=rpm.toFixed(1)+run+C.toFixed(4);if(k===ctLast)return;ctLast=k;const g=ctC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=run?'#6dff9c':'#38d27a';g.font='bold 54px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(rpm.toFixed(0)+' rpm',128,46);g.font='bold 26px ui-monospace,Consolas,monospace';g.fillText((run?'SWIRL ':'OFF   ')+'C '+C.toFixed(4),128,100);ctT.needsUpdate=true}
/* stopwatch and collected volume */
const rcC=document.createElement('canvas');rcC.width=256;rcC.height=128;const rcT=new THREE.CanvasTexture(rcC);
box(.2,.1,.1,1.55,BT+.05,.22,dark);const rcM=new THREE.Mesh(new THREE.PlaneGeometry(.17,.07),new THREE.MeshBasicMaterial({map:rcT}));rcM.position.set(1.55,BT+.058,.2705);sc.add(rcM);
let rcLast='';function drawRc(t,V,on){const k=t.toFixed(1)+V.toFixed(3)+on;if(k===rcLast)return;rcLast=k;const g=rcC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=on?'#6dff9c':'#38d27a';g.font='bold 44px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toFixed(1)+' s',128,40);g.fillText(V.toFixed(2)+' L',128,92);rcT.needsUpdate=true}
/* supply hose with the inlet flow control valve */
const SUPPLY=pipe([[-.66,BT+.12,.2],[-.66,YF+.34,.2],[TXc-.12,YF+.34,.2],[TXc-.12,YF+.31,.02]],.011,()=>S&&S.Qi>0,32);
const ivG=new THREE.Group();ivG.position.set(-.2,YF+.34,.2);sc.add(ivG);box(.07,.07,.07,0,0,0,mat(0x2c6e9e,.4,.6),ivG);cyl(.006,.006,.08,0,.07,0,steel,ivG);const ivW=new THREE.Group();ivW.position.set(0,.115,0);ivG.add(ivW);{const tr=new THREE.Mesh(new THREE.TorusGeometry(.04,.006,8,24),red);tr.rotation.x=Math.PI/2;ivW.add(tr);for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.08,.004,.006),red);b.rotation.y=k*Math.PI/4;ivW.add(b)}}
/* outlet line from the central outlet to the collection tank, with the outlet valve */
const COX=2.15;
const DRAIN=pipe([[TXc+.17,BT+.08,0],[TXc+.34,BT+.08,0],[COX-.05,BT+.08,0],[COX-.05,BT+.34,0]],.011,()=>S&&S.Qo>0,26);
box(.17,.04,.04,TXc+.085,BT+.08,0,steel);
const ovG=new THREE.Group();ovG.position.set(TXc+.34,BT+.08,0);sc.add(ovG);box(.05,.05,.05,0,0,0,mat(0x2c6e9e,.4,.6),ovG);cyl(.005,.005,.06,0,.05,0,steel,ovG);const ovH=new THREE.Mesh(new THREE.BoxGeometry(.06,.006,.008),red);ovH.position.y=.08;ovG.add(ovH);
{const g=new THREE.Mesh(new THREE.BoxGeometry(.3,.26,.25),glassM());g.position.set(COX,BT+.13,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e);box(.32,.02,.27,COX,BT+.01,0,dark)}
const colW=ubox(waterM());colW.position.set(COX,BT+.02,0);colW.scale.set(.29,.001,.24);colW.renderOrder=2;sc.add(colW);

/* ---------- labels ---------- */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const on=$('chkLab')?$('chkLab').checked:true;if(!S)return;const R=S.Ro,Rp=S.Rp;
 lab('TRANSPARENT CYLINDRICAL TANK',[TXc+R,YF+.1,0],[TXc+R+.22,YF+.42,.3],.7);lab('PERFORATED INNER CYLINDER',[TXc-Rp*.7,YF+.1,Rp*.7],[TXc-R-.3,YF+.38,.3],.7);lab('FREE SURFACE (VORTEX DEPRESSION)',[TXc+.02,YF+.06,.04],[TXc-.35,YF+.08,.45],.82);
 lab('CENTRAL OUTLET (ORIFICE)',[TXc,YF,0],[TXc+.05,YF-.2,.5],.62);lab('ROTATING BASE PLATE',[TXc,YF-.02,R],[TXc+.3,YF-.12,.55],.58);lab('SIX MEASURING NEEDLES',[TXc+.05,YF+S.Zb+.02,0],[TXc+.2,YF+S.Zb+.3,.12],.62);lab('NEEDLE BAR AND GANTRY',[TXc+R+.06,YF+.2,0],[TXc+R+.34,YF+.34,-.12],.62);lab('GRADUATED SCALE (mm)',[TXc-R-.06,YF+.1,.02],[TXc-R-.3,YF+.52,.12],.58);lab('PITOT TUBE',[probe.position.x,YF+.28,probe.position.z],[probe.position.x+.2,YF+.46,probe.position.z+.1],.3);
 lab('ELECTRIC MOTOR',[TXc-.28,BT+.1,0],[TXc-.5,BT+.34,.2],.4);lab('VARIABLE-SPEED CONTROLLER',[CXc,BT+.22,.05],[CXc+.12,BT+.52,.3],.78);lab('STOPWATCH AND VOLUME',[1.55,BT+.1,.22],[1.62,BT+.4,.42],.7);
 lab('INLET FLOW CONTROL VALVE',[-.2,YF+.34,.2],[-.24,YF+.62,.3],.72);lab('WATER SUPPLY HOSE',[-.5,YF+.34,.2],[-.6,YF+.56,.35],.5);lab('ADJUSTABLE OUTLET VALVE',[TXc+.34,BT+.1,0],[TXc+.5,BT+.34,.25],.7);lab('COLLECTION TANK',[COX,BT+.2,.125],[COX+.12,BT+.5,.35],.5);lab('SUMP TANK',[SX,BT+.4,.25],[SX-.15,BT+.7,.4],.3);lab('PUMP',[-.95,BT+.16,.2],[-1.05,BT+.45,.45],.2);lab('HYDRAULIC BENCH',[.2,BT,.5],[.1,BT-.2,.7],.4);
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);
function tag(w){const c=document.createElement('canvas');c.width=w===2?512:256;c.height=64;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w===2?.4:.13,.0325,1);s.renderOrder=22;sc.add(s);return{c,s,last:''}}
function setTag(t,txt,col,pos){if(t.last!==txt){t.last=txt;const g=t.c.getContext('2d');g.clearRect(0,0,t.c.width,64);g.fillStyle=col;g.fillRect(0,0,t.c.width,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,t.c.width/2,34);t.s.material.map.needsUpdate=true}t.s.position.set(pos[0],pos[1],pos[2])}
const TG=[0,1,2,3,4,5].map(()=>tag(1)),TGP=tag(2);

/* ---------- camera ---------- */
const VIEWS={ov:[[.65,1.85,2.75],[.5,1.0,0]],tank:[[.55,1.34,.7],[.55,1.1,0]],side:[[.55,1.07,1.0],[.55,1.07,0]],needles:[[.55,1.42,.42],[.55,1.2,0]],top:[[.55,2.35,.2],[.55,1.0,0]],outlet:[[.9,.95,.9],[.55,.88,0]],motor:[[-.05,1.0,.8],[.4,.86,0]],ctrl:[[1.45,1.2,.95],[1.45,.88,.1]],bench:[[.2,1.55,2.4],[.15,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,mm='',mt=0,hAcc=0,slKey='',lgKey='';const clock=new THREE.Clock(),QMAX=5e-4;
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const setMsg=t=>{S.msg=t};
const mean=meanOf;
function ramp(t){t=clampN(t,0,1);const st=[[.15,.25,.75],[0,.7,.9],[.2,.8,.3],[1,.88,.1],[.9,.15,.1]],x=t*4,i=Math.min(3,Math.floor(x)),f=x-i;return st[i].map((a,k)=>a+(st[i+1][k]-a)*f)}
const vmaxOf=pf=>{let m=1e-9,im=1;for(let i=1;i<=pf.N;i++)if(pf.v[i]>m){m=pf.v[i];im=i}return{m,im}};
function pitotRead(s,pf){const v=vAt(pf,s.probe.r),h=readM(v*v/(2*P.g),P.hres);return{v,h,vh:Math.sqrt(2*P.g*Math.max(0,h))}}
const THETA=.35;

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,st=state(s,P),pf=st.pf,Ro=s.Ro,Rp=s.Rp,ro=s.ro,g=P.g;BN=st;
 tk.rotation.y=s.th;wallG.scale.set(Ro,s.Ht,Ro);rimM.scale.set(Ro,Ro,Ro);rimM.position.y=s.Ht;plateM.scale.set(Ro+.014,.045,Ro+.014);plateM.position.y=-.045;floorM.scale.set(Ro,1,Ro);holeM.scale.set(ro,1,ro);ringO.scale.set(ro,1,ro);
 perfM.scale.set(Rp,s.Ht*.94,Rp);perfTex.repeat.set(Math.max(3,Math.round(2*PI*Rp/.05)),4);perfTex.needsUpdate=false;
 const ql=clampN(s.Qi/QMAX,0,1);inArr.forEach((a,k)=>{const an=2*PI*k/16;a.visible=s.Qi>0;a.position.set((Rp+.02)*Math.cos(an),.07+.05*((k%3)),-(Rp+.02)*Math.sin(an));a.setDirection(new V3(-Math.cos(an),0,Math.sin(an)));a.setLength(.012+.05*ql,.014,.009)});
 /* free surface mesh with the colours of the chosen field */
 const mode=$('selCol').value,vm=vmaxOf(pf),zmn=zAbs(pf,0),zR=pf.zR,dz=Math.max(1e-6,zR-zmn);
 for(let j=0;j<=NR;j++){const r=Ro*RJ[j],zr=zRaw(pf,r),y=Math.max(0,zr)+.0007,vv=vAt(pf,r),fp=(r>1e-6&&r<Rp&&zr>0)?vv*vv/(g*r):0,ln=Math.sqrt(1+fp*fp),nx=-fp/ln,ny=1/ln;
  let c=[.62,.8,1];if(mode==='velocity')c=ramp(vv/vm.m);else if(mode==='pressure')c=ramp((Math.max(0,zr)-zmn)/dz);
  for(let i=0;i<=NA;i++){const q=(j*(NA+1)+i)*3,co=COS[i],sn=SIN[i];sPos[q]=r*co;sPos[q+1]=y;sPos[q+2]=-r*sn;sNor[q]=nx*co;sNor[q+1]=ny;sNor[q+2]=-nx*sn;sCol[q]=c[0];sCol[q+1]=c[1];sCol[q+2]=c[2]}}
 surfGeo.attributes.position.needsUpdate=true;surfGeo.attributes.normal.needsUpdate=true;surfGeo.attributes.color.needsUpdate=true;wsurf.rotation.y=s.th;
 shell.scale.set(Ro*.998,Math.max(.0008,s.H),Ro*.998);
 airM.visible=pf.air;if(pf.air){const ra=Math.max(.002,Math.min(pf.ra,ro));airM.scale.set(ra,.03,ra)}
 /* tracers follow the inward spiral: v_theta = C (1 - exp(-r²/rc²)) / r and v_r = Q / (2 pi r h) */
 const ta=trG.attributes.position.array,trOn=$('chkTr').checked,RK=KR_[+$('selFlow').value||0];trPts.visible=trOn;
 if(trOn){for(let k=0;k<NTR;k++){let r=trR[k];const h=Math.max(.006,zAbs(pf,r)),vr=s.Qi/(2*PI*Math.max(r,.004)*h),vt=vAt(pf,r);
  trT[k]+=Math.min(.4,vt/Math.max(r,.004)*dt*THETA);r-=vr*RK*dt;if(r<Math.max(.0055,ro*.9)){spawn(k,Rp);r=trR[k]}trR[k]=r;
  const zr=zRaw(pf,r);ta[k*3]=r*Math.cos(trT[k]);ta[k*3+1]=zr<=0?-5:Math.max(.002,zr*trF[k]+(trF[k]===1?.0012:0));ta[k*3+2]=-r*Math.sin(trT[k])}trG.attributes.position.needsUpdate=true}
 /* streamlines, rebuilt when the flow changes */
 const sv=$('chkStr').checked,key=[Math.round(s.C*1e5),Math.round(s.Qi*1e7),Math.round(s.H*1e4),Math.round(pf.rc*1e4),RK,Math.round(Rp*1e3),Math.round(ro*1e4),sv].join('|');
 SLN.forEach(l=>l.visible=sv&&s.Qi>0);
 if(sv&&key!==slKey){slKey=key;const rEnd=Math.max(ro,.006)*1.15,Q=Math.max(s.Qi,1e-9)*RK;SLN.forEach((l,k)=>{const a=l.geometry.attributes.position.array;let th=2*PI*k/NS;for(let i=0;i<NSP;i++){const r=Rp*Math.pow(rEnd/Rp,i/(NSP-1)),h=Math.max(.006,zAbs(pf,r));if(i>0){const rp=Rp*Math.pow(rEnd/Rp,(i-1)/(NSP-1)),vt=vAt(pf,(r+rp)/2);th+=2*PI*Math.max(.006,zAbs(pf,(r+rp)/2))*vt/Q*(rp-r)}
   a[i*3]=r*Math.cos(th);a[i*3+1]=zAbs(pf,r)+.002;a[i*3+2]=-r*Math.sin(th)}l.geometry.attributes.position.needsUpdate=true})}
 /* gantry, needles */
 const wx=Ro+.06,top=YF+s.Zb+.05,y0=BT+.17;postL.position.set(TXc-wx,y0,0);postL.scale.set(.02,top-y0,.02);postR.position.set(TXc+wx,y0,0);postR.scale.set(.02,top-y0,.02);
 barM.position.set(TXc,YF+s.Zb,-.007);barM.scale.set(2*wx,.014,.014);gantry.userData.scale.position.set(TXc-wx,YF+.15,.0125);
 const showN=$('chkNeedle').checked,deps=[];
 for(let i=0;i<6;i++){const r=s.radii[i],zt=zAbs(pf,r),n=needles[i],x=TXc+r;n.rod.visible=n.hd.visible=n.tip.visible=showN;n.rod.position.set(x,YF+zt,0);n.rod.scale.set(.0011,Math.max(.001,s.Zb-zt),.0011);n.hd.position.set(x,YF+s.Zb+.006,0);n.tip.position.set(x,YF+zt,0);
  const air=i===5&&zRaw(pf,0)<=.002,dp=readM(depthAt(s,pf,r),P.res);deps.push(air?null:dp);TG[i].s.visible=showN;setTag(TG[i],(i+1)+'  '+(air?'air core':dp.toFixed(3)+' m'),'rgba(183,28,28,.92)',[x,YF+s.Zb+.04+.031*i,0])}
 s._dep=deps;
 const ra_=radLine.geometry.attributes.position.array;for(let j=0;j<=NR;j++){const r=Ro*RJ[j];ra_[j*3]=r;ra_[j*3+1]=zAbs(pf,r)+.003;ra_[j*3+2]=0}radLine.geometry.attributes.position.needsUpdate=true;radLine.visible=showN;
 const rg=$('chkRings').checked;for(let q=0;q<5;q++){const r=s.radii[q],a=rings[q].geometry.attributes.position.array,y=zAbs(pf,r)+.003;for(let i=0;i<=NA;i++){a[i*3]=r*COS[i];a[i*3+1]=y;a[i*3+2]=-r*SIN[i]}rings[q].geometry.attributes.position.needsUpdate=true;rings[q].visible=rg&&showN}
 const vv=$('chkVec').checked&&s.C>1e-5;
 for(let i=0;i<5;i++){const a=arrows[i],r=s.radii[i],v=vAt(pf,r),len=clampN(v*.25,.012,.25);a.visible=vv&&showN;a.position.set(r,zAbs(pf,r)+.006,0);a.setDirection(new V3(0,0,-1));a.setLength(len,Math.min(.03,len*.45),Math.min(.015,len*.25))}
 /* contours of the displayed field */
 const cn=$('chkCnt').checked&&mode!=='none';
 CNT.forEach((l,q)=>{l.visible=cn;if(!cn)return;const f=(q+1)/9;let rr=null;
  if(mode==='velocity'){const lev=vm.m*f;for(let i=vm.im;i<pf.N;i++)if(pf.v[i]>=lev&&pf.v[i+1]<lev){rr=(i+(pf.v[i]-lev)/(pf.v[i]-pf.v[i+1]))*pf.h;break}}
  else{const lev=zmn+dz*f;for(let i=0;i<pf.N;i++)if(pf.z[i]<lev&&pf.z[i+1]>=lev){rr=(i+(lev-pf.z[i])/(pf.z[i+1]-pf.z[i]))*pf.h;break}}
  if(rr==null||rr<=0){l.visible=false;return}const a=l.geometry.attributes.position.array,y=zAbs(pf,rr)+.004;for(let i=0;i<=NA;i++){a[i*3]=rr*COS[i];a[i*3+1]=y;a[i*3+2]=-rr*SIN[i]}l.geometry.attributes.position.needsUpdate=true});
 /* legend */
 const lk=mode+'|'+vm.m.toFixed(3)+'|'+zmn.toFixed(3)+'|'+zR.toFixed(3);if(lk!==lgKey){lgKey=lk;const lg=$('leg');if(mode==='none')lg.style.display='none';else{lg.style.display='block';const lo=mode==='velocity'?'0':(zmn*1000).toFixed(0)+' mm',hi=mode==='velocity'?vm.m.toFixed(2)+' m/s':(zR*1000).toFixed(0)+' mm';
  lg.innerHTML='<b>'+(mode==='velocity'?'Velocity magnitude |v| at the surface':'Height of the free surface z (pressure on the floor, ρ g z)')+'</b><div style="height:10px;margin:4px 0;background:linear-gradient(90deg,#2640bf,#00b3e6,#33cc4d,#ffe01a,#e62619)"></div><div style="display:flex;justify-content:space-between"><span>'+lo+'</span><span>'+hi+'</span></div>'}}
 /* Pitot probe */
 const al=35*PI/180,rp=clampN(s.probe.r,.005,Rp-.005),px=TXc+rp*Math.cos(al),pz=rp*Math.sin(al),ys=YF+zAbs(pf,rp),yt=Math.max(YF+.004,ys-s.probe.dep),ytop=YF+s.Zb+.06,pt=pitotRead(s,pf);
 probeTube.position.set(px,yt,pz);probeTube.scale.set(.0022,ytop-yt,.0022);probeKnob.position.set(px,ytop+.006,pz);const dir=new V3(-Math.sin(al),0,Math.cos(al));probeTip.position.set(px+dir.x*.009,yt,pz+dir.z*.009);probeTip.quaternion.setFromUnitVectors(new V3(0,1,0),dir);
 probe.position.set(0,0,0);probe.position.x=px;probe.position.z=pz;
 setTag(TGP,'Pitot head '+(pt.h*1000).toFixed(1)+' mm: v = '+pt.vh.toFixed(3)+' m/s','rgba(27,94,32,.95)',[px,ytop+.035,pz]);TGP.s.visible=showN||true;
 /* motor, controller, stopwatch, valves */
 mFan.rotation.x+=s.wt*dt*2;knob.rotation.z=-(s.rpm/60)*4.7;led.material.color.setHex(s.rot?0x2e7d32:0xc62828);drawCt(s.rpm,s.rot,s.C);drawRc(s.cnt.on?s.cnt.t:s.cnt.tEnd,s.cnt.V*1e3,s.cnt.on);
 ivW.rotation.y=-((s.hold?s.Qi:s.Qset)/QMAX)*6;ovH.rotation.y=s.outOpen?0:PI/2;pw+=((s.pump&&s.Qi>0?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 colW.scale.y=clampN(s.coll/COLL_A,.001,.24);
 FLOWS.forEach(f=>{const o=!!f.on();f.o.visible=o;if(!o)return;f.ph=(f.ph+dt*.4)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true})}

/* ---------- tables ---------- */
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,tb,i,f,v){if(!ed)return'<td>'+(v==null?'—':v)+'</td>';const o=(tb==='p'?ORIGP:ORIGN)[i]?(tb==='p'?ORIGP:ORIGN)[i][f]:null;return'<td><input type="number" step="any" data-t="'+tb+'" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
function recStat(rows){const pts=rows.filter(q=>q.r>0&&q.dep!=null).map(q=>({r:q.r,dep:q.dep})).sort((a,b)=>b.r-a.r),f=pts.length>=3?fitDep(pts):null;return{pts,C:f&&f.s>0?Math.sqrt(2*P.g*f.s):null,dinf:f?f.c:null,slope:f?f.s:null}}
function pairC(pts){return pts.slice(1).map((p,i)=>{const a=pts[i],s=(p.dep-a.dep)/(1/(p.r*p.r)-1/(a.r*a.r));return s>0?Math.sqrt(2*P.g*s):null})}
function pitStats(D){const c=pcalc(D),ks=c.map(x=>x.k).filter(x=>x!=null),kr=D.map(r=>r.kR).filter(x=>x!=null);return{c,k:mean(ks),kmin:ks.length?Math.min(...ks):null,kmax:ks.length?Math.max(...ks):null,kr:mean(kr),n:ks.length}}
function dataNotes(){const D=ORIGP,c=pcalc(D),ps=pitStats(D),n=[],dv=D.map((r,i)=>c[i].v-r.vR),dk=D.map((r,i)=>c[i].k-r.kR),
 pts=ORIGN.filter(q=>q.r>0).map(q=>({r:q.r,dep:q.dep})),fa=fitDep(pts),cf=Math.sqrt(2*P.g*fa.s),pc=pairC(pts);
 n.push('<b>Pitot height and velocity.</b> The column “Height (mm)” reproduces the reported velocity as v = √( 2 g h ) in all three points (differences '+dv.map(x=>(x*1000).toFixed(2)).join(', ')+' mm/s). The heights are therefore the Pitot heads v² / 2g of the probe, not surface heights, and the velocities were obtained from them. The radius is the diameter divided by two ('+D.map(r=>(r.d/2000).toFixed(5)).join(', ')+' m, as reported) and k = v r reproduces the reported k within '+Math.max(...dk.map(Math.abs)).toExponential(1)+' m²/s.');
 n.push('<b>The vortex strength is not constant.</b> k = v r is '+c.map(x=>x.k.toFixed(5)).join(', ')+' m²/s for r = '+c.map(x=>x.r.toFixed(5)).join(', ')+' m: the mean is '+ps.k.toFixed(5)+' m²/s and the values differ from it by '+c.map(x=>((x.k/ps.k-1)*100>=0?'+':'')+((x.k/ps.k-1)*100).toFixed(0)+' %').join(', ')+' ('+((ps.kmax-ps.kmin)/ps.k*100).toFixed(0)+' % between the smallest and the largest). The three points lie within r = 11 to 20 mm, a ratio of only 1.8 in radius, and probably inside the viscous core of the vortex, where v r is smaller than the strength C of the outer flow (finite-core model); the 1 / r law cannot be tested with these points.');
 n.push('<b>Reported average 0.063 m²/s.</b> The mean of the three k values is '+ps.k.toFixed(5)+' m²/s, '+(REP_AVG/ps.k).toFixed(1)+' times smaller than the 0.063 m²/s of the conclusion, and no simple combination of the table (for example the sum of the three k, '+(PK[0]+PK[1]+PK[2]).toFixed(5)+', or v × d) gives that value. The needle depths of needles 2 and 3 give C = '+pc[1].toFixed(4)+' m²/s and those of needles 1 to 3 about 0.07 m²/s by the same relation (see below), so the figure may come from the needle data. The two quantities are shown separately and neither is changed.');
 n.push('<b>Needle depths.</b> The depth of the surface below the needle bar increases towards the axis ('+ORIGN.slice(0,5).map(q=>q.dep).join(', ')+' m for r = 0.11 to 0.03 m), as in a free vortex. For a free vortex the depth is linear in 1 / r² (depth = d<sub>∞</sub> + C² / 2g r²); a straight-line fit to the five needles gives C = '+cf.toFixed(4)+' m²/s, and each pair of neighbouring needles gives C = '+pc.map(x=>x.toFixed(4)).join(', ')+' m²/s (outer to inner). The strength falls steadily with the radius: the profile flattens towards the axis (needles 4 and 5 read nearly the same depth) instead of becoming steeper, so these depths do not follow the free-vortex law; they are shown as reported.');
 n.push('<b>Needle 6.</b> The needle on the axis has no depth in the report; at the axis the surface is the lowest point of the vortex (air core), so the cell stays blank.');
 n.push('<b>Conclusion of the report.</b> The report states that v = k / r is followed closely with k reasonably constant. The Pitot table gives a variation of '+((ps.kmax-ps.kmin)/ps.k*100).toFixed(0)+' % in k and covers a small range of radius, so this statement is not supported by the readings as tabulated.');
 n.push('<b>Apparatus dimensions.</b> The report does not give the diameter of the tank and of the perforated cylinder, the depth of the water, the height of the needle bar or the diameter of the central outlet (the procedure names orifices of 8, 16 and 24 mm). The virtual bench uses assumed values (tank 300 mm, perforated cylinder 260 mm, outlet 16 mm, needle bar 0.30 m above the floor); they are listed in the parameter table and can be changed.');
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',c=pcalc(D.pit),ps=pitStats(D.pit),kb=ps.k;$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>Point</th><th>Diameter d (mm)</th><th>r = d / 2 (m)</th><th>r reported (m)</th><th>Pitot height h (mm)</th><th>v = √(2 g h) (m/s)</th><th>v reported (m/s)</th><th>k = v r (m²/s)</th><th>k reported (m²/s)</th><th>k − k reported</th><th>k / mean k</th><th>v from the mean k, k̄ / r (m/s)</th><th>( v − k̄ / r ) / ( k̄ / r ) (%)</th>'+(del?'<th></th>':'')+'</tr>';
 $('tbA').innerHTML=D.pit.length?D.pit.map((r,i)=>{const q=c[i],vi=q.r>0&&kb!=null?kb/q.r:null;return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(r.n||i+1)+'</td>'+inCell(ed,'p',i,'d',r.d)+'<td>'+fx(q.r,5)+'</td><td>'+fx(r.rR,5)+'</td>'+inCell(ed,'p',i,'h',r.h)+'<td><b>'+fx(q.v,4)+'</b></td><td>'+fx(r.vR,3)+'</td><td><b>'+fx(q.k,5)+'</b></td><td>'+fx(r.kR,5)+'</td><td>'+(q.k!=null&&r.kR!=null?(q.k-r.kR>=0?'+':'')+(q.k-r.kR).toExponential(1):'—')+'</td><td>'+(q.k!=null&&kb?fx(q.k/kb,2):'—')+'</td><td>'+fx(vi,4)+'</td><td>'+(q.v!=null&&vi?((q.v/vi-1)*100>=0?'+':'')+((q.v/vi-1)*100).toFixed(1):'—')+'</td>'+(del?'<td><button data-delp="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="14" style="text-align:left;color:var(--mu)">No readings yet. Set the probe radius and press Record Pitot reading.</td></tr>';
 /* needles */
 const recs=[...new Set(D.ndl.map(q=>q.rec))];
 $('thB').innerHTML='<tr><th>Record</th><th>Needle</th><th>Radius r (m)</th><th>Needle depth (m)</th><th>Depth − depth of the outer needle (m)</th><th>Free vortex, C = mean k of the Pitot table (m)</th><th>Free vortex, C fitted to these needles (m)</th><th>C from this needle and the next outer one (m²/s)</th>'+(del?'<th></th>':'')+'</tr>';
 let html='';recs.forEach(rec=>{const rows=D.ndl.filter(q=>q.rec===rec),rs=recStat(rows),outer=rows.filter(q=>q.r>0&&q.dep!=null).sort((a,b)=>b.r-a.r)[0],pcs=pairC(rs.pts);
  rows.forEach(q=>{const i=D.ndl.indexOf(q),dd=outer&&q.dep!=null?q.dep-outer.dep:null,pr=(C)=>outer&&q.r>0&&C?C*C/(2*P.g)*(1/(q.r*q.r)-1/(outer.r*outer.r)):null,ix=rs.pts.findIndex(p=>p.r===q.r),pcv=ix>0?pcs[ix-1]:null;
   html+='<tr><td>'+rec+'</td><td>'+q.n+'</td>'+inCell(ed,'n',i,'r',q.r)+inCell(ed,'n',i,'dep',q.dep)+'<td>'+fx(dd,4)+'</td><td>'+fx(pr(kb),5)+'</td><td>'+fx(pr(rs.C),4)+'</td><td>'+(pcv!=null?pcv.toFixed(4):'—')+'</td>'+(del?'<td>'+(q.n===1?'<button data-deln="'+rec+'">✕</button>':'')+'</td>':'')+'</tr>'})});
 $('tbB').innerHTML=html||'<tr><td colspan="9" style="text-align:left;color:var(--mu)">No needle readings yet. Press Record needle depths.</td></tr>';
 document.querySelectorAll('#tbA tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderAll()});
 document.querySelectorAll('#tbA input,#tbB input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,tb=inp.dataset.t,r=(tb==='p'?D.pit:D.ndl)[+inp.dataset.i];
  if(inp.value===''&&(f==='dep')){r[f]=null;renderAll();return}
  const ok=isFinite(v)&&(f==='d'?(v>0&&v<=400):f==='h'?(v>=0&&v<=5000):f==='r'?(v>=0&&v<=.5):(v>=0&&v<=1));if(!ok){renderAll();return}r[f]=v;renderAll()});
 document.querySelectorAll('button[data-delp]').forEach(b=>b.onclick=()=>{D.pit.splice(+b.dataset.delp,1);sel=Math.max(0,Math.min(sel,D.pit.length-1));renderAll()});
 document.querySelectorAll('button[data-deln]').forEach(b=>b.onclick=()=>{const k=+b.dataset.deln;for(let i=D.ndl.length-1;i>=0;i--)if(D.ndl[i].rec===k)D.ndl.splice(i,1);renderAll()});
 $('toolA').innerHTML=ed?'<button id="aP">Add a Pitot point</button><button id="aN">Add six needle rows</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aP').onclick=()=>{D.pit.push({n:D.pit.length+1,d:null,r:null,h:null,vR:null,kR:null,rR:null});sel=D.pit.length-1;renderAll()};$('aN').onclick=()=>{const k=Math.max(0,...D.ndl.map(q=>q.rec))+1;S.radii.forEach((r,i)=>D.ndl.push({rec:k,n:i+1,r,dep:null}));renderAll()};$('rR').onclick=()=>{DS.work={pit:ORIGP.map(cp),ndl:ORIGN.map(cp)};sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.pit.length=0;D.ndl.length=0;sel=0;renderAll()};
 const kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>',rowsSel=D.ndl.length?D.ndl.filter(q=>q.rec===D.ndl[0].rec):[],rsN=recStat(rowsSel);
 $('stats').innerHTML=kv('Pitot points',ps.n)+kv('Mean k = v r',fx(ps.k,5)+' m²/s')+kv('Mean k reported',fx(ps.kr,5)+' m²/s')+kv('Smallest – largest k',ps.n?ps.kmin.toFixed(5)+' – '+ps.kmax.toFixed(5):'—')+kv('Spread of k about the mean',ps.n?((ps.kmax-ps.kmin)/ps.k*100).toFixed(0)+' %':'—')+kv('Average stated in the report',REP_AVG+' m²/s')+kv('Stated average / mean k',ps.k?(REP_AVG/ps.k).toFixed(1):'—')+kv('C fitted to the needle depths',rsN.C!=null?rsN.C.toFixed(4)+' m²/s':'—')+kv('Level d<sub>∞</sub> of the fit',rsN.dinf!=null?rsN.dinf.toFixed(4)+' m':'—');
 $('valid').innerHTML=ds!=='sess'?'<h3>Data notes</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
function renderAll(){BN=state(S,P);renderTable();renderChart();dash();syncUI();renderSamp();renderDisc();buildLabels()}
function renderSamp(){const g=9.81,c=pcalc(ORIGP),ps=pitStats(ORIGP),blk=i=>{const r=ORIGP[i],q=c[i];return'<p><b>Point '+r.n+' (d = '+r.d+' mm, Pitot height h = '+r.h+' mm)</b></p><span class="eq">r = d / 2 = '+r.d+' / 2000 = '+q.r.toFixed(5)+' m</span><span class="eq">v = √( 2 g h ) = √( 2 × 9.81 × '+(r.h/1000).toFixed(4)+' ) = '+q.v.toFixed(4)+' m/s    (reported '+r.vR+')</span><span class="eq">k = v r = '+q.v.toFixed(4)+' × '+q.r.toFixed(5)+' = '+q.k.toFixed(5)+' m²/s    (reported '+r.kR+')</span>'};
 const C=.03,rc=.0155,pf=profile(C,rc,.13,.12,g);
 $('samp').innerHTML=blk(0)+blk(2)+'<p><b>Mean vortex strength</b></p><span class="eq">k̄ = ( '+c.map(x=>x.k.toFixed(5)).join(' + ')+' ) / 3 = '+ps.k.toFixed(5)+' m²/s    (the report states 0.063 m²/s)</span>'+
 '<p><b>Surface of the free vortex (ideal), C = 0.03 m²/s, level 0.12 m at r<sub>p</sub> = 0.13 m</b></p><span class="eq">z ( r ) = z<sub>p</sub> − ( C² / 2g ) ( 1 / r² − 1 / r<sub>p</sub>² )</span><span class="eq">z ( 0.05 ) = 0.1200 − ( 0.03² / 19.62 ) ( 400 − 59.17 ) = '+zIdeal(C,.13,.12,g,.05).toFixed(4)+' m    (finite-core model: '+zRaw(pf,.05).toFixed(4)+' m)</span>'+
 '<p><b>Needle depth pair (needles 2 and 3)</b></p><span class="eq">C = √( 2g Δdepth / Δ( 1 / r² ) ) = √( 2 × 9.81 × 0.016 / ( 204.08 − 123.46 ) ) = '+Math.sqrt(2*g*.016/(1/.0049-1/.0081)).toFixed(4)+' m²/s</span>'}
function renderDisc(){const ps=pitStats(ORIGP),pc=pairC(ORIGN.filter(q=>q.r>0).map(q=>({r:q.r,dep:q.dep}))),fa=fitDep(ORIGN.filter(q=>q.r>0).map(q=>({r:q.r,dep:q.dep})));
 $('disc').innerHTML='<p>Original readings — three Pitot points at r = 11.3 to 20.3 mm and the needle depths at r = 0.11 to 0.03 m. The Pitot heads of 3.5, 4.0 and 6.0 mm give velocities of 0.262, 0.280 and 0.343 m/s, which increase as the radius decreases from 20.3 to 11.3 mm, the trend of a free vortex (v ∝ 1 / r). The product k = v r is not constant: '+c12(ps)+' The velocity between points 1 and 3 increases by a factor of 1.31 while the radius falls by a factor of 1.8, whereas v ∝ 1 / r would give 1.8.</p><p>The depth of the surface below the needle bar increases from 0.127 m at r = 0.11 m to 0.175 m at r = 0.03 m, a depression of 0.048 m. For a free vortex the depth is proportional to 1 / r² plus a constant; the straight-line fit gives C = '+Math.sqrt(2*9.81*fa.s).toFixed(4)+' m²/s, but C from neighbouring needles falls from '+pc[0].toFixed(3)+' to '+pc[3].toFixed(3)+' m²/s, so the measured profile is flatter near the axis than the free-vortex law.</p><p>Why a free vortex has v ∝ 1 / r: in the absence of a torque the angular momentum of a fluid particle m v r is conserved as it moves inward, so v r = constant; the flow is irrotational (the circulation of every circuit that does not enclose the axis is zero). The pressure gradient dp/dr = ρ v² / r supplies the centripetal force, and since the surface is at atmospheric pressure, dz/dr = v² / g r = C² / g r³, which integrates to z = z<sub>∞</sub> − C² / 2g r². Near the axis the ideal v = C / r would become infinite; a real vortex has a core in which viscosity makes the flow turn almost as a solid body (v → 0 at r = 0), so the central depression is finite, and if it reaches the outlet an air core forms.</p><p>Possible reasons for deviations: viscous core, the radial inflow and the secondary flow at the floor, the finite size of the Pitot tube and its position in a strong gradient, the resolution of the needles and the manometer, and the unsteadiness of the inflow.</p>'}
const c12=ps=>'k = '+ORIGP.map((r,i)=>PK[i].toFixed(5)).join(', ')+' m²/s (mean '+ps.k.toFixed(5)+', spread '+((ps.kmax-ps.kmin)/ps.k*100).toFixed(0)+' %).';

/* ---------- dashboard ---------- */
function dash(){const s=S,b=BN,pf=b.pf,w=b.w,g=P.g,pt=pitotRead(s,pf),rp=s.probe.r,zp=zAbs(pf,rp),zR=pf.zR,ps=pitStats(DS[ds].pit),Hst=steadyH(s,P),Ct=s.rot?s.rpm*2*PI/60*s.Rp*s.Rp:0,vId=s.C>0?s.C/rp:0,deps=s._dep||[];
 const rows=[['Inlet flow rate Q<sub>in</sub> (valve setting / actual)',(s.Qset*1e6).toFixed(1)+' mL/s / '+(s.Qi*1e6).toFixed(1)+' mL/s = '+(s.Qi*6e4).toFixed(2)+' L/min'+(s.hold?'  (level held: inflow = outflow)':!s.pump?'  (supply stopped)':'')],['Outlet orifice: diameter / area / effective area',(2*s.ro*1000).toFixed(1)+' mm / '+sci(PI*s.ro*s.ro,3)+' m² / '+sci(b.Aeff,3)+' m²'+(pf.air?' (air core)':'')],['Outflow Q<sub>out</sub> = C<sub>d</sub> A √( 2 g H )',(s.Qo*1e6).toFixed(1)+' mL/s'+(s.outOpen?'':'  (outlet valve closed)')],
 ['Tank / perforated cylinder diameter, wall height',(2*s.Ro*1000).toFixed(0)+' mm / '+(2*s.Rp*1000).toFixed(0)+' mm, '+(s.Ht*1000).toFixed(0)+' mm'],['Water level at the perforated cylinder H (steady level for this inflow)',(s.H*1000).toFixed(1)+' mm ('+(Hst*1000).toFixed(1)+' mm)'+(s.H>=s.Ht-1e-6?'  — at the overflow':'')],
 ['Surface at the axis z(0) / depression below the level',pf.air?'0 (air core, dry floor for r < '+(pf.ra*1000).toFixed(1)+' mm)':(zRaw(pf,0)*1000).toFixed(1)+' mm / '+((zR-zRaw(pf,0))*1000).toFixed(1)+' mm'],
 ['Vortex strength C = ω<sub>tank</sub> r<sub>p</sub>² (target / actual)',Ct.toFixed(5)+' / '+s.C.toFixed(5)+' m²/s'],['Core radius r<sub>c</sub> (finite-core model)',(b.rc*1000).toFixed(1)+' mm'+(s.rcO>0?' (set by hand)':' (viscous estimate √( 4 ν t ))')],
 ['Water: temperature, ρ, μ, ν',s.T.toFixed(1)+' °C, '+w.rho.toFixed(1)+' kg/m³, '+sci(w.mu,3)+' Pa·s, '+sci(w.nu,3)+' m²/s'],['Reynolds number of the vortex Re<sub>Γ</sub> = C / ν',fx(s.C/w.nu,0)],
 ['Probe radius r / surface height z(r)',(rp*1000).toFixed(1)+' mm / '+(zp*1000).toFixed(1)+' mm'],['Pitot head h = v² / 2g / velocity from the head',(pt.h*1000).toFixed(1)+' mm / '+pt.vh.toFixed(4)+' m/s'],['Tangential velocity: model v / ideal C / r / v r',pt.v.toFixed(4)+' m/s / '+vId.toFixed(4)+' m/s / '+(pt.v*rp).toFixed(5)+' m²/s'],
 ['Pressure on the floor at the probe radius p = ρ g z',(w.rho*g*zp).toFixed(1)+' Pa'],['Pressure difference p(r<sub>p</sub>) − p(r) (perforated cylinder to the probe)',(w.rho*g*(zR-zp)).toFixed(1)+' Pa'],
 ['Needle depths 1 to 6 (m)',[0,1,2,3,4,5].map(i=>deps[i]==null?'—':deps[i].toFixed(3)).join(', ')],['Average vortex strength of the data set shown / stated in the report',fx(ps.k,5)+' m²/s / '+REP_AVG+' m²/s'],
 ['Stopwatch / collected volume / Q = V / t',s.cnt.t.toFixed(1)+' s / '+(s.cnt.V*1e3).toFixed(3)+' L / '+(s.cnt.t>0?(s.cnt.V/s.cnt.t*1e6).toFixed(1)+' mL/s':'—')],['Water spilled over the overflow / collected in the tank',(s.spilled*1e3).toFixed(2)+' L / '+(s.coll*1e3).toFixed(2)+' L']];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hC').textContent=s.C.toFixed(4)+' m²/s';$('hRc').textContent=(b.rc*1000).toFixed(1)+' mm';$('hH').textContent=(s.H*1000).toFixed(0)+' mm';$('hQo').textContent=(s.Qo*6e4).toFixed(2)+' L/min';$('hZ').textContent=pf.air?'air core':((zR-zRaw(pf,0))*1000).toFixed(1)+' mm';$('runtag').textContent='Run time '+s.time.toFixed(1)+' s';
 let m=s.msg;if(!m){if(pf.air&&pf.ra>s.ro)m='The surface reaches the floor: the central part of the floor around the outlet is dry. Reduce the swirl or raise the level.';else if(pf.air)m='An air core has formed down the outlet: the effective outlet area and the outflow are reduced.';else if(s.H>=s.Ht-1e-6&&s.Qi>s.Qo)m='The water reaches the overflow: the inflow is larger than the outflow. Open the outlet or reduce the inflow.';else if(!s.pump&&!s.hold&&s.H<.003)m='The tank is empty. Start the water supply.';else if(!s.outOpen)m='The outlet valve is closed: the level rises.'}
 $('msg').textContent=m;
 $('last').innerHTML='Water enters through the perforated cylinder and flows inwards to the central outlet; with C = <b>'+s.C.toFixed(4)+' m²/s</b> the tangential velocity is v = C / r outside the core (r<sub>c</sub> = '+(b.rc*1000).toFixed(1)+' mm). The surface falls from '+(zR*1000).toFixed(0)+' mm at the perforated cylinder to '+(pf.air?'the floor':(zRaw(pf,0)*1000).toFixed(0)+' mm')+' at the axis, and the outflow is '+(s.Qo*1e6).toFixed(0)+' mL/s.';
 $('swk').innerHTML='<div><span>Stopwatch</span><b>'+s.cnt.t.toFixed(1)+' s'+(s.cnt.on?' ▶':'')+'</b></div><div><span>Volume collected</span><b>'+(s.cnt.V*1e3).toFixed(3)+' L</b></div><div><span>Q = V / t</span><b>'+(s.cnt.t>0?(s.cnt.V/s.cnt.t*1e3).toFixed(4)+' L/s':'—')+'</b></div><div><span>Total in the collection tank</span><b>'+(s.coll*1e3).toFixed(2)+' L</b></div>'}

/* ---------- graphs ---------- */
const TABS=['Velocity vs radius','Velocity vs inverse radius','Vortex strength vs radius','Free-surface height vs radius','Pressure vs radius','Experimental vs theoretical velocity','Measured strength vs reported average'];
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const s=S,b=BN,pf=b.pf,Rp=s.Rp,g=P.g,D=DS[ds],c=pcalc(D.pit),ps=pitStats(D.pit),kb=ps.k,C=s.C,rho=b.w.rho;
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,wd)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:wd||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,borderColor:col,pointStyle:st||'circle'});
 const dn=ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings',rg=[];for(let i=1;i<=120;i++)rg.push(.004+(Rp-.004)*i/120);
 const pr=D.pit.map((r,i)=>({r:c[i].r,v:c[i].v,k:c[i].k,vR:r.vR,kR:r.kR})).filter(x=>x.r!=null);
 const prb=pitotRead(s,pf),rp=s.probe.r;let cfg,nt='';
 if(tab===1){const vmax=Math.max(.5,...pr.map(x=>x.v||0),vAt(pf,rp)*1.6),ds_=[line('Finite-core vortex of the bench, C = '+C.toFixed(4)+' m²/s',rg.map(r=>({x:r,y:vAt(pf,r)})),PAL[0],[],2.4)];
  if(C>0)ds_.push(line('Ideal free vortex, v = C / r',rg.map(r=>({x:r,y:Math.min(vmax*1.2,C/r)})),PAL[0],[4,4],1.3));
  if(kb)ds_.push(line('v = k̄ / r, k̄ = '+kb.toFixed(5)+' m²/s (data set)',rg.map(r=>({x:r,y:Math.min(vmax*1.2,kb/r)})),PAL[2],[6,4],1.6));
  const pc_=pr.filter(x=>x.v!=null).map(x=>({x:x.r,y:x.v}));if(pc_.length)ds_.push(dots('v = √(2 g h), '+dn.toLowerCase(),pc_,PAL[1],7));const pq=pr.filter(x=>x.vR!=null).map(x=>({x:x.r,y:x.vR}));if(pq.length)ds_.push(dots('Velocity reported',pq,PAL[3],6,'rectRot'));
  ds_.push(dots('Pitot probe of the bench',[{x:rp,y:prb.vh}],'#111',9,'star'));const o=base('Radius r (m)','Tangential velocity v (m/s)');o.scales.x.min=0;o.scales.y.min=0;o.scales.y.max=vmax*1.25;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The tangential velocity of a free vortex decreases with the radius (v = C / r); inside the viscous core it falls to zero at the axis, so the finite-core curve has a maximum near r = 1.1 r<sub>c</sub> = '+(1.12*b.rc*1000).toFixed(1)+' mm. The Pitot points of the report lie between 11 and 20 mm.'}
 else if(tab===2){const xs=rg.map(r=>1/r),xm=Math.max(...pr.map(x=>1/x.r),1/rp,70)*1.1,ds_=[line('Finite-core vortex of the bench',rg.map(r=>({x:1/r,y:vAt(pf,r)})),PAL[0],[],2.4)];
  if(C>0)ds_.push(line('Ideal free vortex, slope C = '+C.toFixed(4)+' m²/s',[{x:0,y:0},{x:xm,y:C*xm}],PAL[0],[4,4],1.3));if(kb)ds_.push(line('Line through the origin, slope k̄ = '+kb.toFixed(5)+' m²/s',[{x:0,y:0},{x:xm,y:kb*xm}],PAL[2],[6,4],1.6));
  const pc_=pr.filter(x=>x.v!=null).map(x=>({x:1/x.r,y:x.v}));if(pc_.length)ds_.push(dots('v = √(2 g h), '+dn.toLowerCase(),pc_,PAL[1],7));ds_.push(dots('Pitot probe of the bench',[{x:1/rp,y:prb.vh}],'#111',9,'star'));
  const o=base('Inverse radius 1 / r (1/m)','Tangential velocity v (m/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='For v = C / r the points lie on a straight line through the origin whose slope is the vortex strength. The Pitot points of the report do not lie on one such line through the origin (k = v r varies from '+(ps.kmin||0).toFixed(5)+' to '+(ps.kmax||0).toFixed(5)+' m²/s).'}
 else if(tab===3){const ds_=[line('Finite-core vortex of the bench, v r',rg.map(r=>({x:r,y:vAt(pf,r)*r})),PAL[0],[],2.4)];if(C>0)ds_.push(line('Ideal, C = '+C.toFixed(4)+' m²/s',[{x:0,y:C},{x:Rp,y:C}],PAL[0],[4,4],1.3));
  if(kb)ds_.push(line('Mean k̄ of the data set',[{x:0,y:kb},{x:Rp,y:kb}],PAL[2],[6,4],1.6));ds_.push(line('Average stated in the report, '+REP_AVG+' m²/s',[{x:0,y:REP_AVG},{x:Rp,y:REP_AVG}],PAL[4],[2,3],1.6));
  const pc_=pr.filter(x=>x.k!=null).map(x=>({x:x.r,y:x.k}));if(pc_.length)ds_.push(dots('k = v r, '+dn.toLowerCase(),pc_,PAL[1],7));const pq=pr.filter(x=>x.kR!=null).map(x=>({x:x.r,y:x.kR}));if(pq.length)ds_.push(dots('k reported',pq,PAL[3],6,'rectRot'));ds_.push(dots('Pitot probe of the bench',[{x:rp,y:prb.vh*rp}],'#111',9,'star'));
  const o=base('Radius r (m)','Vortex strength k = v r (m²/s)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='For an ideal free vortex k = v r is the same at every radius. In the core it falls to zero at the axis. The level stated in the report (0.063 m²/s) is far above the three tabulated k values.'}
 else if(tab===4){const ref=.11,zr=r=>(zRaw(pf,r)<0?0:zRaw(pf,r)),zref=zr(ref),ds_=[line('Bench surface, finite-core vortex',rg.map(r=>({x:r,y:(zr(r)-zref)*1000})),PAL[0],[],2.4)];
  if(C>0)ds_.push(line('Ideal free vortex, z = z<sub>p</sub> − C² / 2g r²'.replace(/<[^>]+>/g,''),rg.filter(r=>zIdeal(C,Rp,s.H,g,r)>-.02).map(r=>({x:r,y:(zIdeal(C,Rp,s.H,g,r)-zIdeal(C,Rp,s.H,g,ref))*1000})),PAL[0],[4,4],1.3));
  const rows=D.ndl.filter(q=>q.r>0&&q.dep!=null),rec0=rows.length?rows[0].rec:null,rr=rows.filter(q=>q.rec===rec0),outer=rr.slice().sort((a,c2)=>c2.r-a.r)[0];
  if(outer){ds_.push(dots('Needle depths, '+dn.toLowerCase()+' (relative to the outer needle)',rr.map(q=>({x:q.r,y:-(q.dep-outer.dep)*1000})),PAL[1],7));const rs=recStat(rr);if(rs.C){ds_.push(line('Free vortex fitted to the needles, C = '+rs.C.toFixed(4)+' m²/s',rg.map(r=>({x:r,y:-(rs.C*rs.C/(2*g)*(1/(r*r)-1/(outer.r*outer.r)))*1000})).filter(p=>p.y>-120),PAL[2],[6,4],1.6))}}
  ds_.push(dots('Needles of the bench',s.radii.slice(0,5).map(r=>({x:r,y:(zr(r)-zref)*1000})),'#111',7,'star'));const o=base('Radius r (m)','Height of the surface relative to its height at r = 0.11 m (mm)');o.scales.x.min=0;o.scales.y.min=-120;o.scales.y.max=10;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The surface of a free vortex falls steeply towards the axis (z = z<sub>p</sub> − C² / 2g r²) and flattens inside the core. The needle depths of the report are plotted as a fall below the outermost needle; they lie on a flatter curve than the free-vortex law for any single C.'}
 else if(tab===5){const pp=r=>rho*g*zAbs(pf,r),ds_=[line('Pressure on the floor, p = ρ g z (gauge)',rg.map(r=>({x:r,y:pp(r)})),PAL[0],[],2.4),line('Pressure difference p(r) − p at the perforated cylinder',rg.map(r=>({x:r,y:pp(r)-pp(Rp)})),PAL[1],[],2)];
  if(C>0)ds_.push(line('Ideal free vortex, p − p(r<sub>p</sub>) = − ρ ( C² / 2 ) ( 1 / r² − 1 / r<sub>p</sub>² )'.replace(/<[^>]+>/g,''),rg.map(r=>({x:r,y:-rho*C*C/2*(1/(r*r)-1/(Rp*Rp))})).filter(p=>p.y>-pp(Rp)*1.05),PAL[1],[4,4],1.3));
  ds_.push(dots('Probe radius, floor pressure',[{x:rp,y:pp(rp)}],'#111',9,'star'));const o=base('Radius r (m)','Pressure (Pa)');o.scales.x.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The pressure on the floor is hydrostatic under the surface (ρ g z), so it falls towards the axis by ρ v² / 2 relative to the outer flow, p − p<sub>p</sub> = − ρ ( C² / 2 ) ( 1 / r² − 1 / r<sub>p</sub>² ) for the ideal vortex.'}
 else if(tab===6){const vt=kb?Math.max(...pr.map(x=>(kb/x.r)||0),.4)*1.2:.5,ds_=[line('Agreement line (measured = theory)',[{x:0,y:0},{x:vt,y:vt}],'#8a97a5',[5,4],1.4)];
  const pc_=pr.filter(x=>x.v!=null&&kb).map(x=>({x:kb/x.r,y:x.v}));if(pc_.length)ds_.push(dots('v = √(2 g h) against k̄ / r, '+dn.toLowerCase(),pc_,PAL[1],7));const pq=pr.filter(x=>x.vR!=null&&kb).map(x=>({x:kb/x.r,y:x.vR}));if(pq.length)ds_.push(dots('Velocity reported against k̄ / r',pq,PAL[3],6,'rectRot'));
  const pr2=pr.filter(x=>x.v!=null);if(pr2.length)ds_.push(dots('v = √(2 g h) against the stated average 0.063 / r',pr2.map(x=>({x:REP_AVG/x.r,y:x.v})),PAL[4],6,'triangle'));
  const nb=s.radii.slice(0,5).map(r=>({x:C/r,y:vAt(pf,r)}));if(C>0)ds_.push(dots('Bench needle radii (model against C / r)',nb,'#111',7,'star'));
  const o=base('Theoretical velocity (m/s)','Experimental velocity (m/s)');o.scales.x.min=0;o.scales.y.min=0;o.scales.x.max=vt;o.scales.y.max=vt;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='Points on the grey line agree with theory. The theory here is v = k̄ / r with k̄ the mean of the Pitot table (and, for comparison, the average of 0.063 m²/s stated in the report). The bench points fall below the line where the radius is inside the core.'}
 else{const lab=['Point 1','Point 2','Point 3','Mean of the points','Average stated in the report'],mk=ps.k,ds_=[{label:'k = v r from the readings ('+dn.toLowerCase()+')',data:[c[0]&&c[0].k,c[1]&&c[1].k,c[2]&&c[2].k,mk,null].map(x=>x==null?null:x),backgroundColor:PAL[0]},{label:'k reported',data:[D.pit[0]&&D.pit[0].kR,D.pit[1]&&D.pit[1].kR,D.pit[2]&&D.pit[2].kR,ps.kr,null],backgroundColor:PAL[3]},{label:'Average stated in the report',data:[null,null,null,null,REP_AVG],backgroundColor:PAL[4]}];
  const o=base('','Vortex strength (m²/s)');o.scales.x.type='category';o.scales.y.min=0;cfg={type:'bar',data:{labels:lab,datasets:ds_},options:o};nt='The three measured strengths and their mean are '+(REP_AVG/(mk||1)).toFixed(0)+' times smaller than the average of 0.063 m²/s in the report’s conclusion. The two are kept separate.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
const ST=(a,b,c)=>'<tr><td>'+a+'</td><td>'+b+'</td><td><span class="chip '+c[0]+'">'+c[1]+'</span></td></tr>';
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 ST('Needle radii (m)','0.11, 0.09, 0.07, 0.05, 0.03, 0 (needle 6 on the axis)',['rep','Reported'])+ST('Needle depths (m)','0.127, 0.142, 0.158, 0.171, 0.175, not provided',['rep','Reported'])+ST('Pitot points: diameter (mm) / height (mm)','40.5, 25.0, 22.5 / 3.5, 4.0, 6.0',['rep','Reported'])+ST('Average vortex strength stated in the conclusion (m²/s)','0.063',['rep','Reported'])+
 ST('Diameter of the tank / of the perforated inner cylinder','300 mm / 260 mm',['asm','Assumed'])+ST('Diameter of the central outlet','16 mm (8, 16 and 24 mm are named in the procedure)',['asm','Assumed'])+ST('Wall height / height of the needle bar above the floor','0.22 m / 0.30 m',['asm','Assumed'])+ST('Core model','Lamb–Oseen, r<sub>c</sub> = √( 4 ν t ), t = residence time of the water',['asm','Assumed'])+ST('Inflow range / simulation speed','0 to 500 mL/s / ×1 to ×10',['asm','Assumed'])+ST('Swirl: tank speed 0 to 60 rev/min','C = ω<sub>tank</sub> r<sub>p</sub>²',['asm','Assumed'])+ST('Collection tank (plan area / capacity)','0.0696 m² / 16 L',['asm','Assumed']);
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1].split(' (')[0]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';renderAll()}

/* ---------- actions ---------- */
function geoChanged(){const R=S.Ro;S.Rp=clampN(S.Rp,.08,R-.01);S.ro=clampN(S.ro,.002,.015);S.radii=S.radii.map((r,i)=>i===5?0:clampN(r,.005,S.Rp-.005));S.probe.r=clampN(S.probe.r,.005,S.Rp-.005);renderAll()}
const setRpm=v=>{S.rpm=clampN(v,0,60);syncUI()};
$('rpmSl').oninput=e=>setRpm(+e.target.value);$('iRpm').onchange=e=>{const v=parseFloat(e.target.value);isFinite(v)?setRpm(v):syncUI()};
$('iC').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.rpm=clampN(v/(S.Rp*S.Rp)*30/PI,0,60);S.rot=true;syncUI()}else syncUI()};
function toC(C,txt){S.rpm=clampN(C/(S.Rp*S.Rp)*30/PI,0,60);S.rot=true;S.wt=S.rpm*2*PI/60;S.C=S.wt*S.Rp*S.Rp;setMsg(txt);syncUI();renderAll()}
$('bC1').onclick=()=>toC(pitStats(ORIGP).k,'Swirl set to the mean vortex strength of the Pitot table, C = '+pitStats(ORIGP).k.toFixed(5)+' m²/s.');$('bC2').onclick=()=>toC(REP_AVG,'Swirl set to the average stated in the report, C = 0.063 m²/s.');
$('bRot').onclick=()=>{S.rot=!S.rot;syncUI()};
$('bPump').onclick=()=>{S.pump=!S.pump;syncUI()};$('bPause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('qSl').oninput=e=>{S.Qset=clampN(+e.target.value*1e-6,0,QMAX);syncUI()};$('iQ').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.Qset=clampN(v*1e-6,0,QMAX);syncUI()};
$('chkHold').onchange=e=>{S.hold=e.target.checked;syncUI()};$('bOut').onclick=()=>{S.outOpen=!S.outOpen;syncUI()};$('selSpd').onchange=e=>{S.speed=+e.target.value};
$('bSteady').onclick=()=>{S.H=steadyH(S,P);setMsg('The level is set to the steady value for this inflow and outlet: '+(S.H*1000).toFixed(1)+' mm.');syncUI();renderAll()};
$('iDia').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.Ro=clampN(v,240,400)/2000;geoChanged()}else syncUI()};
$('iPerf').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.Rp=clampN(v,160,2*S.Ro*1000-20)/2000;geoChanged()}else syncUI()};
$('iOut').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.ro=clampN(v,4,30)/2000;geoChanged()}else syncUI()};
[8,16,24].forEach(d=>$('ob'+d).onclick=()=>{S.ro=d/2000;geoChanged()});
$('iLevel').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.H=clampN(v,0,S.Ht*1000)/1000;renderAll()}else syncUI()};
$('iGr').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){P.g=clampN(v,1,25);const f=$('p_g');if(f)f.value=P.g;renderAll()}else syncUI()};
$('iCore').onchange=e=>{const v=parseFloat(e.target.value);S.rcO=isFinite(v)&&v>0?clampN(v,1,40)/1000:null;renderAll()};$('bCoreAuto').onclick=()=>{S.rcO=null;renderAll()};
$('tsl').oninput=e=>{S.T=+e.target.value;renderAll()};
$('iRho').onchange=e=>{const v=parseFloat(e.target.value);S.rhoO=isFinite(v)&&v>0?clampN(v,500,2000):null;renderAll()};$('iMu').onchange=e=>{const v=parseFloat(e.target.value);S.muO=isFinite(v)&&v>0?clampN(v,.1,50)*1e-3:null;renderAll()};
$('bFluid').onclick=()=>{S.rhoO=null;S.muO=null;renderAll()};
$('pSl').oninput=e=>{S.probe.r=clampN(+e.target.value/1000,.005,S.Rp-.005);syncUI()};$('iPr').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.probe.r=clampN(v/1000,.005,S.Rp-.005);syncUI()};$('iPd').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))S.probe.dep=clampN(v/1000,.002,.1);syncUI()};
document.querySelectorAll('#nrad input').forEach(inp=>inp.onchange=()=>{});
$('bCnt').onclick=()=>{const c=S.cnt;if(c.on){c.on=false;c.tEnd=c.t;setMsg('Stopped at '+c.t.toFixed(1)+' s: '+(c.V*1e3).toFixed(3)+' L collected, Q = V / t = '+(c.t>0?(c.V/c.t*1e6).toFixed(1):'—')+' mL/s.')}else{c.on=true;c.t=0;c.V0=S.coll;c.V=0}syncUI()};
$('bCntR').onclick=()=>{S.cnt={on:false,t:0,V0:S.coll,V:0,tEnd:0};syncUI()};$('bEmpty').onclick=()=>{S.coll=0;S.cnt.V0=0;S.cnt.V=0;setMsg('The collection tank is emptied.');syncUI()};
['chkNeedle','chkTr','chkStr','chkCnt','chkVec','chkRings'].forEach(id=>$(id).onchange=()=>{slKey=''});$('selFlow').onchange=()=>{slKey=''};
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
$('bRecP').onclick=()=>{const s=S,pt=pitotRead(s,BN.pf),D=DS.sess.pit;D.push({n:D.length+1,d:+(2*s.probe.r*1000).toFixed(1),r:null,h:+(pt.h*1000).toFixed(1),vR:null,kR:null,rR:null});ds='sess';$('dsSel').value='sess';sel=D.length-1;renderAll();setMsg('Recorded the Pitot reading at r = '+(s.probe.r*1000).toFixed(1)+' mm: h = '+(pt.h*1000).toFixed(1)+' mm, v = '+pt.vh.toFixed(3)+' m/s.')};
$('bRecN').onclick=()=>{const s=S,D=DS.sess.ndl,rec=Math.max(0,...D.map(q=>q.rec))+1,dp=s._dep||[];s.radii.forEach((r,i)=>D.push({rec,n:i+1,r,dep:dp[i]==null?null:+dp[i].toFixed(4)}));ds='sess';$('dsSel').value='sess';renderAll();setMsg('Recorded the six needle depths'+(dp[5]==null?' (needle 6 is in the air core: no reading)':'')+'.')};
$('bReset').onclick=()=>{S=mkRig();S.paused=false;slKey='';$('selSpd').value=String(S.speed);resetUI();renderAll();setMsg('The experiment is reset.');go('tank')};
function resetUI(){['chkNeedle','chkTr','chkLab'].forEach(id=>$(id).checked=true);['chkStr','chkCnt','chkVec','chkRings','chkHold'].forEach(id=>$(id).checked=false);$('selCol').value='velocity';$('selFlow').value='1';syncUI()}
$('bload').onclick=()=>{const r=DS[ds].pit[sel];if(!r)return;const q=pcalc(DS[ds].pit)[sel];if(q.k==null||!(q.r>0)){setMsg('This row needs a diameter and a Pitot height.');return}
 S.probe.r=clampN(q.r,.005,S.Rp-.005);toC(q.k,'Bench set to point '+(r.n||sel+1)+': probe at r = '+(q.r*1000).toFixed(2)+' mm and vortex strength C = k = '+q.k.toFixed(5)+' m²/s.')};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v},w=BN?BN.w:props(s.T);
 $('bPump').textContent=s.pump?'Water supply: running':'Water supply: stopped';$('bPump').classList.toggle('on',s.pump);$('bPause').textContent=s.paused?'Resume':'Pause';$('bPause').classList.toggle('on',!!s.paused);$('bRot').textContent=s.rot?'Tank rotation: on':'Tank rotation: off';$('bRot').classList.toggle('on',s.rot);$('bOut').textContent=s.outOpen?'Outlet valve: open':'Outlet valve: closed';$('bOut').classList.toggle('on',s.outOpen);
 $('chkHold').checked=!!s.hold;$('selSpd').value=String(s.speed);$('bCnt').textContent=s.cnt.on?'Stop the stopwatch':'Start the stopwatch';$('bCnt').classList.toggle('on',s.cnt.on);
 $('qSl').value=s.Qset*1e6;set('iQ',+(s.Qset*1e6).toFixed(1));$('qv').textContent=(s.Qset*1e6).toFixed(0)+' mL/s ('+(s.Qset*6e4).toFixed(1)+' L/min)';
 $('rpmSl').value=s.rpm;set('iRpm',+s.rpm.toFixed(1));set('iC',+(s.rpm*2*PI/60*s.Rp*s.Rp).toFixed(5));$('rv').textContent=s.rpm.toFixed(1)+' rev/min';
 set('iDia',+(2*s.Ro*1000).toFixed(0));set('iPerf',+(2*s.Rp*1000).toFixed(0));set('iOut',+(2*s.ro*1000).toFixed(1));set('iLevel',+(s.H*1000).toFixed(1));set('iGr',+P.g.toFixed(2));set('iCore',s.rcO>0?+(s.rcO*1000).toFixed(1):'');
 $('tsl').value=s.T;$('tv').textContent=s.T.toFixed(1)+' °C';set('iRho',+w.rho.toFixed(2));set('iMu',+(w.mu*1000).toFixed(4));
 $('pSl').max=Math.round((s.Rp-.005)*1000);$('pSl').value=s.probe.r*1000;$('pv').textContent=(s.probe.r*1000).toFixed(1)+' mm';set('iPr',+(s.probe.r*1000).toFixed(1));set('iPd',+(s.probe.dep*1000).toFixed(1));
 s.radii.slice(0,5).forEach((r,i)=>set('nr'+i,+(r*1000).toFixed(1)));
 $('tnote').textContent='Tank diameter '+(2*s.Ro*1000).toFixed(0)+' mm, perforated cylinder '+(2*s.Rp*1000).toFixed(0)+' mm, wall height '+(s.Ht*1000).toFixed(0)+' mm. Needle 6 is on the axis; the needles and the probe stay inside the perforated cylinder.';
 $('rnote').innerHTML='The swirl is given by the rotation of the tank: C = ω r<sub>p</sub>² = '+(s.rpm*2*PI/60*s.Rp*s.Rp).toFixed(4)+' m²/s at '+s.rpm.toFixed(0)+' rev/min (largest 60 rev/min).';
 $('hnote').textContent='Simplified physics-based flow simulation (finite-core free vortex, Bernoulli surface); illustrative, not validated CFD.'}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;if(sd>0)stepRig(S,sd*S.speed,P);BN=state(S,P);
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const k=[Math.round(S.C*1e5),Math.round(S.H*1e4),Math.round(S.Qi*1e7),S.ro,S.Rp,S.Ro,ds,sel,S.radii.join(','),S.probe.r,DS.sess.pit.length,DS.sess.ndl.length,P.g,tab,S.T,S.rcO].join('|');if(k!==loop.k){loop.k=k;renderChart()}}
 rd.render(sc,cam)}
function init(){S=mkRig();S.paused=false;buildPars();BN=state(S,P);
 $('nrad').innerHTML=[0,1,2,3,4].map(i=>'<div><label class="l"><span>Needle '+(i+1)+' (mm)</span></label><input type="number" id="nr'+i+'" data-i="'+i+'" min="5" max="200" step="1"></div>').join('');
 document.querySelectorAll('#nrad input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),i=+inp.dataset.i;if(isFinite(v))S.radii[i]=clampN(v/1000,.005,S.Rp-.005);renderAll()});
 S.C=S.rpm*2*PI/60*S.Rp*S.Rp;S.wt=S.rpm*2*PI/60;S.H=steadyH(S,P);resetUI();renderAll();go('ov');tw.t=1;loop()}
init();
