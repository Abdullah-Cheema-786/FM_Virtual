/*PHYS-START*/
const PI=Math.PI,clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=clampN((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const WT=[[0,999.84,1.7921],[5,999.97,1.5182],[10,999.70,1.3059],[15,999.10,1.1375],[20,998.21,1.0016],[25,997.05,.8900],[30,995.65,.7972],[35,994.03,.7194],[40,992.22,.6527],[45,990.21,.5958],[50,988.04,.5465],[55,985.69,.5040],[60,983.20,.4665]];
function props(T,muOv){T=clampN(T,0,60);let i=Math.min(WT.length-2,Math.floor(T/5));const a=WT[i],b=WT[i+1],f=(T-a[0])/5,rho=a[1]+(b[1]-a[1])*f;let mu=Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*f)*1e-3;if(muOv>0)mu=muOv;return{rho,mu,nu:mu/rho}}
const areaOf=D=>PI*D*D/4,RE_LAM=2300,RE_TUR=4000;
function classify(Re){Re=Math.round(Re*1e4)/1e4;return Re<RE_LAM?'laminar':Re<=RE_TUR?'transitional':'turbulent'}
const reOf=(Q,D,nu)=>4*Q/(PI*D*nu);
/* Darcy friction factor (Darcy-Weisbach, f = 4 x Fanning): hf = f (L/D) v^2 / 2g */
function colebrook(Re,rr){let f=.25/Math.pow(Math.log10(rr/3.7+5.74/Math.pow(Re,.9)),2);for(let i=0;i<30;i++){const s=1/Math.sqrt(f),g=-2*Math.log10(rr/3.7+2.51*s/Re),fn=1/(g*g);if(Math.abs(fn-f)<1e-12){f=fn;break}f=fn}return f}
function haaland(Re,rr){const x=Math.pow(rr/3.7,1.11)+6.9/Re,g=-1.8*Math.log10(x);return 1/(g*g)}
function fTurb(Re,rr,m){return m==='haaland'?haaland(Re,rr):colebrook(Re,rr)}
function fricF(Re,rr,m){if(!(Re>0))return 0;if(Re<RE_LAM)return 64/Re;const ft=fTurb(Math.max(Re,RE_TUR),rr,m);if(Re>=RE_TUR)return ft;return 64/RE_LAM+(ft-64/RE_LAM)*sm(RE_LAM,RE_TUR,Re)}
const hfOf=(f,L,D,v,g)=>f*(L/D)*v*v/(2*g);
const fOfHf=(hf,L,D,v,g)=>v>0?hf*2*g*D/(L*v*v):null;
const hfLam=(mu,rho,L,D,v,g)=>32*mu*L*v/(rho*g*D*D);
function rowCalc(r,P){const o={Q:null,v:null,Re:null,reg:null,nu:null,rho:null,mu:null,A:null,hf:null,fe:null,ft:null,hft:null,hl:null,rr:null};if(!(r.D>0))return o;o.A=areaOf(r.D);
 if(r.nu>0){o.nu=r.nu;o.rho=r.rho||1000;o.mu=o.nu*o.rho}else if(r.T!=null&&isFinite(r.T)){const p=props(r.T,r.mu);o.rho=p.rho;o.mu=p.mu;o.nu=p.nu}
 if(r.h1!=null&&r.h2!=null)o.hf=r.h1-r.h2;
 if(r.V>0&&r.t>0){o.Q=r.V/r.t;o.v=o.Q/o.A;if(o.nu){o.Re=o.v*r.D/o.nu;o.reg=classify(o.Re)}}
 if(o.v>0&&r.L>0&&o.hf!=null&&o.hf>0)o.fe=fOfHf(o.hf,r.L,r.D,o.v,P.g);
 if(o.Re>0&&r.L>0){o.rr=P.eps/r.D;o.ft=fricF(o.Re,o.rr,P.meth);o.hft=hfOf(o.ft,r.L,r.D,o.v,P.g);o.hl=hfLam(o.mu,o.rho,r.L,r.D,o.v,P.g)}return o}
/* maximum flow the supply head can drive through the pipe (valve open): Hs = f (Lp/D) v^2/2g + (1+Kin) v^2/2g */
function qMax(Hs,Lp,D,nu,P){const need=v=>{const Re=v*D/nu,f=fricF(Re,P.eps/D,P.meth);return(f*Lp/D+1+.5)*v*v/(2*P.g)};let a=1e-4,b=30;for(let i=0;i<80;i++){const m=(a+b)/2;if(need(m)<Hs)a=m;else b=m}return a*areaOf(D)}
/* ---- apparatus ---- */
const HT_=.25,AT_=.004,PUMPQ=2e-4,CYLMAX=1e-3;
function mkRig(){return{Q:5e-6,D:.003,Lp:.8,x1:.15,x2:.65,T:20,muOv:null,eps:1.5e-6,pump:true,hT:HT_,Qe:0,run:0,Hm:.33,col:{on:false,t:0,V:0,mode:'time',target:20,tv:1e-4},cyl:0,msg:'',paused:false}}
function limits(s,P){const w=props(s.T,s.muOv),qm=qMax(P.Hs,s.Lp,s.D,w.nu,P);return{w,qm}}
function stepRig(s,dt,P){s.run+=dt;const {qm}=limits(s,P);let q=Math.min(s.Q,qm);
 if(s.pump)s.Qe=q;else{const f=Math.sqrt(clampN(s.hT/HT_,0,1));s.Qe=s.hT<.003?0:q*f}
 if(s.pump)s.hT=clampN(s.hT+(PUMPQ-s.Qe)/AT_*dt,0,HT_);else s.hT=Math.max(0,s.hT-s.Qe/AT_*dt);
 if(s.col.on){const c=s.col;let dv=s.Qe*dt,room=CYLMAX-s.cyl;if(dv>=room){dv=room;c.on=false;s.msg='The measuring cylinder is full.'}c.V+=dv;s.cyl+=dv;c.t+=dt;
  if(c.on&&c.mode==='time'&&c.t>=c.target-1e-9){c.t=c.target;c.on=false}if(c.on&&c.mode==='vol'&&c.V>=c.tv)c.on=false}}
/* bench state at the current flow: friction, taps and manometer */
function bench(s,P){const w=props(s.T,s.muOv),A=areaOf(s.D),Q=s.Qe,v=Q/A,Re=reOf(Q,s.D,w.nu),rr=s.eps/s.D,f=fricF(Re,rr,P.meth),L=Math.abs(s.x2-s.x1),hf=hfOf(f,L,s.D,v,P.g),J=Q>0?hf/L:0;
 const H=x=>J*(s.Lp-x),H1=H(Math.min(s.x1,s.x2)),H2=H(Math.max(s.x1,s.x2)),m1=s.Hm+hf/2,m2=s.Hm-hf/2,SC=.5;
 return{w,A,Q,v,Re,rr,f,L,hf,J,H,H1,H2,p1:w.rho*P.g*H1,p2:w.rho*P.g*H2,m1,m2,off:Math.max(m1,m2)>SC||Math.min(m1,m2)<0,reg:classify(Re),Le:Re<RE_LAM?.06*Re*s.D:4.4*Math.pow(Math.max(Re,1),1/6)*s.D}}
const readM=(x,res)=>Math.round(x/res)*res;
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b'];
const P={g:9.81,eps:1.5e-6,meth:'colebrook',Hs:1,res:.001,nvx:4};
const NU_REP=1.002e-6;
/* original report data (never modified). V in m3, t in s, h1 and h2 in m, D and L in m. nu = 1.002e-6 m2/s reproduces the reported Re */
const ORIG=[[1.03e-4,20.09,.400,.255,.145,5.13e-6,.7266,2175.45,'Turbulent',.0463],[9.8e-5,20.26,.380,.275,.105,4.84e-6,.6856,2052.69,'Turbulent',.0469],[8.3e-5,20.37,.370,.290,.080,4.07e-6,.5765,1726.05,'Laminar',.0371],[7.0e-5,20.00,.363,.300,.063,3.50e-6,.4958,1484.43,'Laminar',.0431],[6.5e-5,20.00,.360,.305,.055,3.25e-6,.4603,1378.14,'Laminar',.0464]].map(a=>({V:a[0],t:a[1],h1:a[2],h2:a[3],hr:a[4],D:.003,L:.5,T:null,nu:NU_REP,Qr:a[5],vr:a[6],Rer:a[7],rem:a[8],fr:a[9]}));
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the calculated columns are recomputed from the readings.',work:'Student experimental data: an editable copy of the report table. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: readings recorded from the simulated apparatus (volume, time and the manometer levels). The reported columns hold the values set on the bench.'};
let ds='orig',sel=0,S,tab=1,CH=null,BN=null,LOGAX=false;
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['Hs','Supply head of the water tank above the pipe','m','asm',.3,5,.1],['res','Resolution of the manometer scale','m','asm',.0005,.005,.0005],['nvx','Radial drawing scale of the pipe','–','asm',1,8,.5]];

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
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Pipe Friction',50,120);x.font='34px sans-serif';x.fillText('h_f = f ( L / D ) ( v² / 2g )',50,205);x.fillText('laminar: f = 64 / Re',50,270);x.fillText('Colebrook-White / Haaland for turbulent flow',50,335);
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
pipe([[-.8,BT+.14,.2],[-.65,BT+.14,.2],[-.65,TBY,.2],[TX-.05,TBY,.2],[TX-.05,TBY+.02,.1]],.014,()=>S&&S.pump,36);
pipe([[TX+TNW/2-.02,YP+.18,-.06],[TX+TNW/2+.05,YP+.18,-.06],[TX+TNW/2+.05,BT+.5,-.4],[SX+.2,BT+.5,-.4],[SX+.2,BT+.3,-.25]],.012,()=>S&&S.pump&&S.hT>=HT_-.002,36);
box(2.7,.012,.1,.0,BT+.006,-.42,dark);box(2.7,.04,.008,.0,BT+.026,-.47,steel);box(2.7,.04,.008,.0,BT+.026,-.37,steel);
pipe([[XV+.1,BT+.03,-.42],[0,BT+.03,-.42],[SX+.1,BT+.03,-.42],[SX+.1,BT+.25,-.3]],.01,()=>S&&(S.Qe>0||(S.pump&&S.hT>=HT_-.002)),34);
/* water supply tank */
{const g=new THREE.Mesh(new THREE.BoxGeometry(TNW,TNH,TND),glassM());g.position.set(TX,TBY+TNH/2,0);g.renderOrder=3;sc.add(g);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g.geometry),new THREE.LineBasicMaterial({color:0x5b6f80}));e.position.copy(g.position);sc.add(e)}
const tankW=ubox(waterM());tankW.position.set(TX,TBY,0);tankW.scale.set(TNW-.01,TNH*.83,TND-.01);tankW.renderOrder=2;sc.add(tankW);
box(.012,.12,TND,TX+TNW/2-.06,TBY+.18,0,steel);
[[TX-TNW/2+.02,.1],[TX+TNW/2-.02,.1],[TX-TNW/2+.02,-.1],[TX+TNW/2-.02,-.1]].forEach(a=>box(.02,TBY-BT,.02,a[0],BT+(TBY-BT)/2,a[1],steel));box(TNW+.06,.012,TND+.06,TX,TBY-.006,0,dark);
/* thermometer on the tank */
{const c=document.createElement('canvas');c.width=64;c.height=512;const x=c.getContext('2d');x.fillStyle='rgba(252,253,255,.95)';x.fillRect(0,0,64,512);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 20px sans-serif';x.textBaseline='middle';
 for(let t=0;t<=60;t+=2){const y=500-t/60*488,mj=t%10===0;x.lineWidth=mj?2.5:1;x.beginPath();x.moveTo(34,y);x.lineTo(mj?14:24,y);x.stroke();if(mj)x.fillText(t,38-0,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.04,.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(TX+TNW/2+.03,TBY+TNH/2,TND/2+.012);sc.add(m)}
const thL=ubox(new THREE.MeshBasicMaterial({color:0xe53935}));thL.position.set(TX+TNW/2+.017,TBY+TNH/2-.15+.006,TND/2+.014);thL.scale.set(.004,.1,.004);sc.add(thL);
const thB=new THREE.Mesh(new THREE.SphereGeometry(.0065,12,12),new THREE.MeshBasicMaterial({color:0xe53935}));thB.position.set(TX+TNW/2+.017,TBY+TNH/2-.152,TND/2+.014);sc.add(thB);
/* geometry that follows the pipe length, tap positions and diameter */
const GG=new THREE.Group();sc.add(GG);let GOBJ=[],VX=4,pipeW=null,hgl=null,hglL=null,dropL=[],limbW=[],valS=[],XM=.45,Y0=BT+.2,ML=.5,limbX=[XM-.05,XM+.05],LIMBZ=-.22;
function gadd(o){GG.add(o);GOBJ.push(o);return o}
function gline(pts,col,depth){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(a=>new V3(a[0],a[1],a[2]))),new THREE.LineBasicMaterial({color:col,depthTest:depth!==false}));return gadd(l)}
function tubePath(pts,r,m){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));const t=new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*6,r,8,false),m);t.renderOrder=2;return gadd(t)}
const tubeM=new THREE.MeshPhongMaterial({color:0x7fc4ff,transparent:true,opacity:.55,shininess:60,depthWrite:false});
function rebuildGeo(){GOBJ.forEach(o=>{GG.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});GOBJ=[];dropL=[];limbW=[];
 const Lp=S.Lp,R=S.D/2,x1=Math.min(S.x1,S.x2),x2=Math.max(S.x1,S.x2);
 /* pipe (drawn with its radius multiplied by the drawing scale) */
 const gl=new THREE.Mesh(new THREE.CylinderGeometry(R*VX+.0015,R*VX+.0015,Lp,28,1,true),glassM());gl.rotation.z=Math.PI/2;gl.position.set(Lp/2,YP,0);gl.renderOrder=4;gadd(gl);
 pipeW=new THREE.Mesh(new THREE.CylinderGeometry(R*VX,R*VX,Lp,28),new THREE.MeshPhongMaterial({color:0x3f9bff,transparent:true,opacity:.42,depthWrite:false}));pipeW.rotation.z=Math.PI/2;pipeW.position.set(Lp/2,YP,0);pipeW.renderOrder=3;gadd(pipeW);
 [[-.012,.015],[Lp+.006,.015]].forEach(a=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(R*VX+.006,R*VX+.006,a[1],24),steel);f.rotation.z=Math.PI/2;f.position.set(a[0],YP,0);gadd(f)});
 const hs=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.16,14),pipeM);hs.rotation.z=Math.PI/2;hs.position.set(-.09,YP,0);gadd(hs);
 const ho=[[Lp+.01,YP,0],[Lp+.05,YP,0],[Lp+.1,YP-.01,0],[XV-.06,YP,0]];tubePath(ho,.007,tubeM);
 /* pressure tappings and connecting tubes */
 [x1,x2].forEach((x,i)=>{const st=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.045,12),brass);st.position.set(x,YP+R*VX+.02,0);gadd(st);const nt=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.012,12),brass);nt.position.set(x,YP+R*VX+.045,0);gadd(nt);
  const yh=YP+.14+i*.04,zz=-.2+i*.02,lb=limbX[i];tubePath([[x,YP+R*VX+.05,0],[x,yh,0],[x,yh,zz],[lb,yh,zz],[lb,Y0-.04,zz],[lb,Y0-.04,LIMBZ],[lb,Y0,LIMBZ]],.0035,tubeM)});
 /* support frame under the pipe */
 [Math.min(.12,Lp*.2),Lp-Math.min(.12,Lp*.2)].forEach(x=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.02,YP-.03-BT,.02),steel);p.position.set(x,BT+(YP-.03-BT)/2,0);gadd(p);const c=new THREE.Mesh(new THREE.BoxGeometry(.05,.012,.05),dark);c.position.set(x,YP-R*VX-.012,0);gadd(c)});
 const rl=new THREE.Mesh(new THREE.BoxGeometry(Lp,.012,.03),dark);rl.position.set(Lp/2,BT+.25,0);gadd(rl);
 /* graduated scale along the pipe */
 {const c=document.createElement('canvas');c.width=2048;c.height=80;const g=c.getContext('2d');g.fillStyle='rgba(250,252,255,.94)';g.fillRect(0,0,2048,80);g.strokeStyle='#234';g.fillStyle='#123';g.font='bold 26px sans-serif';g.textAlign='center';
  for(let mm=0;mm<=Lp*1000;mm+=10){const px=mm/(Lp*1000)*2040+4,mj=mm%100===0;g.lineWidth=mj?3:1.3;g.beginPath();g.moveTo(px,0);g.lineTo(px,mj?38:22);g.stroke();if(mj)g.fillText(mm,px,64)}
  const m=new THREE.Mesh(new THREE.PlaneGeometry(Lp,.026),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(Lp/2,YP-R*VX-.05,.03);gadd(m)}
 /* test length marker */
 {const y=YP-R*VX-.085;gline([[x1,y,.03],[x2,y,.03]],0xd32f2f,false);gline([[x1,y-.012,.03],[x1,y+.012,.03]],0xd32f2f,false);gline([[x2,y-.012,.03],[x2,y+.012,.03]],0xd32f2f,false)}
 /* pressure head line (ribbon above the pipe) */
 {const NS=60,pos=new Float32Array((NS+1)*2*3),idx=[];for(let i=0;i<NS;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
  hgl=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x1e88e5,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));hgl.frustumCulled=false;hgl.renderOrder=6;gadd(hgl);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NS+1)*3),3));hglL=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0x0d47a1}));hglL.frustumCulled=false;hglL.renderOrder=7;gadd(hglL);
  [x1,x2].forEach(x=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(x,YP,0),new V3(x,YP+.1,0)]),new THREE.LineBasicMaterial({color:0x0d47a1}));l.frustumCulled=false;l.renderOrder=7;gadd(l);dropL.push({l,x})})}
 /* manometer water columns follow the levels */
 limbX.forEach((lx,i)=>{const w=ucyl(new THREE.MeshPhongMaterial({color:0x2f8cff,transparent:true,opacity:.85,shininess:80}),16);w.position.set(lx,Y0,LIMBZ);w.scale.set(.0058,.001,.0058);gadd(w);limbW.push(w)});
 buildLabels()}
/* differential manometer: board, limbs, air manifold, air valve and hand pump */
box(.34,.64,.012,XM,Y0+.22,LIMBZ-.016,mat(0xf4f6f8,.8));box(.36,.02,.06,XM,Y0-.095,LIMBZ-.02,dark);[XM-.15,XM+.15].forEach(x=>box(.02,Y0-.095-BT,.02,x,BT+(Y0-.095-BT)/2,LIMBZ-.02,steel));
limbX.forEach(lx=>{const g=new THREE.Mesh(new THREE.CylinderGeometry(.0078,.0078,ML+.03,20,1,true),glassM());g.position.set(lx,Y0+(ML+.03)/2-.015,LIMBZ);g.renderOrder=4;sc.add(g)});
{const c=document.createElement('canvas');c.width=110;c.height=1000;const x=c.getContext('2d');x.fillStyle='rgba(250,252,255,.0)';x.fillRect(0,0,110,1000);x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 26px sans-serif';x.textBaseline='middle';
 for(let mm=0;mm<=500;mm+=5){const y=1000-mm*2,mj=mm%50===0,mn=mm%10===0;x.lineWidth=mj?3:1.2;x.beginPath();x.moveTo(60,y);x.lineTo(mj?10:mn?30:44,y);x.stroke();if(mj)x.fillText(mm,66,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.075,ML),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(XM,Y0+ML/2,LIMBZ-.008);sc.add(m)}
box(.1+.02,.01,.01,XM,Y0+ML+.025,LIMBZ,glassM2());function glassM2(){return new THREE.MeshPhongMaterial({color:0xcfe6f7,transparent:true,opacity:.35,depthWrite:false})}
const airV=new THREE.Group();airV.position.set(XM+.095,Y0+ML+.025,LIMBZ);sc.add(airV);cyl(.01,.01,.03,0,0,0,red,airV);box(.04,.006,.01,0,.02,0,dark,airV);
const bulb=new THREE.Mesh(new THREE.SphereGeometry(.022,14,14),mat(0x8d6e63,.8));bulb.position.set(XM-.1,Y0+ML+.045,LIMBZ);bulb.scale.set(1,1.3,1);sc.add(bulb);
/* flow control valve, discharge, measuring cylinder, collection tank and stopwatch */
const vG=new THREE.Group();vG.position.set(XV,YP,0);sc.add(vG);cyl(.011,.011,.12,0,0,0,steel,vG,0,Math.PI/2);box(.07,.07,.07,0,0,0,mat(0x2c6e9e,.4,.6),vG);cyl(.006,.006,.08,0,.07,0,steel,vG);const wheel=new THREE.Group();wheel.position.set(0,.115,0);vG.add(wheel);{const tr=new THREE.Mesh(new THREE.TorusGeometry(.04,.006,8,24),red);tr.rotation.x=Math.PI/2;wheel.add(tr);for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.08,.004,.006),red);b.rotation.y=k*Math.PI/4;wheel.add(b)}}
pipe([[XV+.06,YP,0],[XV+.14,YP,0],[XV+.14,BT+.52,0]],.011,()=>S&&S.Qe>0,26);
const CX=XV+.14,CH_=.36;
box(.46,.03,.34,CX,BT+.015,0,dark);box(.46,.06,.012,CX,BT+.06,.17,steel);box(.46,.06,.012,CX,BT+.06,-.17,steel);box(.012,.06,.34,CX-.23,BT+.06,0,steel);box(.012,.06,.34,CX+.23,BT+.06,0,steel);
{const g=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,CH_,32,1,true),glassM());g.position.set(CX,BT+.03+CH_/2,0);g.renderOrder=4;sc.add(g);const base=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.012,24),dark);base.position.set(CX,BT+.036,0);sc.add(base)}
const cylW=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,1,32),waterM());cylW.position.set(CX,BT+.04,0);cylW.scale.set(1,.001,1);cylW.renderOrder=2;sc.add(cylW);
{const c=document.createElement('canvas');c.width=128;c.height=1024;const x=c.getContext('2d');x.strokeStyle='#123';x.fillStyle='#123';x.font='bold 30px sans-serif';x.textBaseline='middle';
 for(let ml=0;ml<=1000;ml+=50){const y=1010-ml*1.0,mj=ml%100===0;x.lineWidth=mj?3:1.4;x.beginPath();x.moveTo(6,y);x.lineTo(mj?60:38,y);x.stroke();if(mj&&ml>0)x.fillText(ml,64,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.06,CH_*.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(CX,BT+.04+CH_*.49,.047);sc.add(m)}
const swC=document.createElement('canvas');swC.width=256;swC.height=128;const swT=new THREE.CanvasTexture(swC);
box(.2,.1,.1,CX+.38,BT+.05,.1,dark);const swM=new THREE.Mesh(new THREE.PlaneGeometry(.17,.07),new THREE.MeshBasicMaterial({map:swT}));swM.position.set(CX+.38,BT+.058,.1505);sc.add(swM);
let swLast='';function drawSw(t,on){const k=t.toFixed(2)+(on?'1':'0');if(k===swLast)return;swLast=k;const g=swC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=on?'#6dff9c':'#38d27a';g.font='bold 64px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toFixed(2)+' s',128,66);swT.needsUpdate=true}
/* in-pipe flow dots */
const NDOT=80,dpos=new Float32Array(NDOT*3),dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));const dpts=new THREE.Points(dgeo,new THREE.PointsMaterial({color:0xffffff,size:.007}));dpts.frustumCulled=false;dpts.renderOrder=8;sc.add(dpts);let dph=0;
/* ---------- labels ---------- */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const on=$('chkLab')?$('chkLab').checked:true;if(!S)return;
 const Lp=S.Lp,x1=Math.min(S.x1,S.x2),x2=Math.max(S.x1,S.x2);
 lab('WATER SUPPLY TANK',[TX,TBY+TNH,0],[TX-.2,YP+.5,.35],.6);lab('THERMOMETER',[TX+TNW/2+.03,TBY+TNH*.6,TND/2+.012],[TX+.3,YP+.45,.4],.4);
 lab('TEST PIPE (D = '+(S.D*1000).toFixed(1)+' mm)',[Lp*.5,YP+.015,0],[Lp*.5,YP+.62,.32],.8);lab('PRESSURE TAP 1',[x1,YP+.06,0],[x1-.12,YP+.34,.3],.44);lab('PRESSURE TAP 2',[x2,YP+.06,0],[x2+.12,YP+.28,.3],.44);
 lab('TEST LENGTH L = '+Math.abs(S.x2-S.x1).toFixed(3)+' m',[(x1+x2)/2,YP-.1,.03],[(x1+x2)/2,YP-.3,.35],.78);lab('PRESSURE CONNECTING TUBES',[x2,YP+.18,-.1],[(x1+x2)/2+.3,YP+.5,-.05],.8);
 lab('DIFFERENTIAL MANOMETER',[XM,Y0+ML*.8,LIMBZ],[XM,Y0+ML+.2,-.1],.74);lab('AIR VALVE',[XM+.095,Y0+ML+.03,LIMBZ],[XM+.3,Y0+ML+.14,-.05],.3);lab('HAND PUMP',[XM-.1,Y0+ML+.05,LIMBZ],[XM-.32,Y0+ML+.14,-.05],.3);lab('PRESSURE HEAD LINE',[Lp*.5,YP+.05,0],[Lp*.5+.3,YP+.85,.1],.62);
 lab('PIPE SUPPORT FRAME',[Lp-.12,BT+.12,0],[Lp-.1,BT+.5,.4],.52);lab('FLOW CONTROL VALVE',[XV,YP+.1,0],[XV-.05,YP+.38,.3],.54);lab('MEASURING CYLINDER',[CX,BT+.34,.04],[CX+.28,BT+.62,.3],.5);lab('COLLECTION TANK',[CX+.2,BT+.05,.15],[CX+.4,BT+.3,.4],.44);lab('STOPWATCH',[CX+.38,BT+.1,.1],[CX+.62,BT+.35,.3],.3);
 lab('HYDRAULIC BENCH',[.2,BT,.5],[.1,BT-.2,.7],.4);lab('PUMP',[-.95,BT+.16,.2],[-1.05,BT+.45,.45],.2);lab('SUMP TANK',[SX,BT+.4,.25],[SX-.15,BT+.7,.4],.3);lab('RETURN CHANNEL',[-.3,BT+.02,-.42],[-.4,BT+.3,-.6],.46);
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);
/* value tags on the manometer */
function tag(){const c=document.createElement('canvas');c.width=256;c.height=64;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(.2,.05,1);s.renderOrder=22;sc.add(s);return{c,s,last:''}}
function setTag(t,txt,col,pos){if(t.last!==txt){t.last=txt;const g=t.c.getContext('2d');g.clearRect(0,0,256,64);g.fillStyle=col;g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,34);t.s.material.map.needsUpdate=true}t.s.position.set(pos[0],pos[1],pos[2])}
const tg1=tag(),tg2=tag(),tgD=tag();

/* ---------- camera ---------- */
const VIEWS={ov:[[.45,1.7,2.7],[.3,1.0,0]],pipe:[[.45,1.3,.75],[.4,1.05,0]],mano:[[.5,1.4,.5],[.45,1.2,-.22]],tank:[[-.35,1.4,.8],[-.3,1.05,0]],outlet:[[1.35,1.25,.9],[1.25,.95,0]],bench:[[-.9,1.45,1.9],[-1.0,.95,0]],top:[[.3,3.4,.5],[.3,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,mm='',mt=0,vxLast=-1;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const setMsg=t=>{S.msg=t};
function syncP(){P.eps=S.eps}
const lim=()=>limits(S,P);
const NOFF=Array.from({length:NDOT},()=>{const a=Math.random()*6.283,r=Math.sqrt(Math.random())*.8;return[Math.cos(a)*r,Math.sin(a)*r]});

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,b=BN,R=s.D/2,vx=VX,m1=clampN(b.m1,0,ML),m2=clampN(b.m2,0,ML);
 limbW[0].scale.y=Math.max(.001,m1);limbW[1].scale.y=Math.max(.001,m2);
 const r1=readM(b.m1,P.res),r2=readM(b.m2,P.res);
 setTag(tg1,'h₁ '+r1.toFixed(3)+' m','rgba(21,101,192,.92)',[limbX[0]-.105,Y0+m1,LIMBZ+.03]);setTag(tg2,'h₂ '+r2.toFixed(3)+' m','rgba(21,101,192,.92)',[limbX[1]+.105,Y0+m2,LIMBZ+.03]);
 setTag(tgD,'h_f '+(r1-r2).toFixed(3)+' m','rgba(198,40,40,.92)',[XM,Y0+ML+.075,LIMBZ+.03]);
 const on=$('chkHG').checked,NS=60,pa=hgl.geometry.attributes.position,la=hglL.geometry.attributes.position,y0=YP+R*vx;
 hgl.visible=hglL.visible=on;dropL.forEach(d=>d.l.visible=on);
 if(on){for(let i=0;i<=NS;i++){const x=s.Lp*i/NS,H=clampN(b.H(x),0,.55);pa.setXYZ(2*i,x,y0,0);pa.setXYZ(2*i+1,x,y0+H,0);la.setXYZ(i,x,y0+H,0)}pa.needsUpdate=true;la.needsUpdate=true;
  dropL.forEach(d=>{const H=clampN(b.H(d.x),0,.55),g=d.l.geometry.attributes.position;g.setXYZ(0,d.x,y0,0);g.setXYZ(1,d.x,y0+H+.0001,0);g.needsUpdate=true})}
 /* water in the pipe */
 const ev=Math.min(b.v,2)*.28;dph=(dph+ev*dt/Math.max(s.Lp,.3))%1;const fl=$('chkFl').checked&&b.Q>0;dpts.visible=fl;
 if(fl)for(let k=0;k<NDOT;k++){const x=((dph+k/NDOT)%1)*s.Lp;dpos[3*k]=x;dpos[3*k+1]=YP+NOFF[k][0]*R*vx;dpos[3*k+2]=NOFF[k][1]*R*vx}dgeo.attributes.position.needsUpdate=true;
 tankW.scale.y=Math.max(.001,TNH*.83*s.hT/HT_);cylW.scale.y=Math.max(.001,CH_*.96*s.cyl/CYLMAX);
 const q=lim().qm;wheel.rotation.y=-(s.Q/Math.max(q,1e-9))*7;thL.scale.y=Math.max(.004,.28*s.T/60+.004);thB.material.color.set(0xe53935);
 drawSw(s.col.t,s.col.on);pw+=((s.pump?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 const ff=$('chkFl').checked;FLOWS.forEach(f=>{const o=!!f.on()&&ff;f.o.visible=o;if(!o)return;f.ph=(f.ph+dt*.4)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true})}

/* ---------- tables ---------- */
const SCL={V:1e-6,D:1e-3};const DSP={V:1e6,D:1e3};
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,t,i,f,v){const dv=v==null?null:(DSP[f]?+(v*DSP[f]).toPrecision(6):v);if(!ed)return'<td>'+(dv==null?'—':dv)+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-t="'+t+'" data-i="'+i+'" data-f="'+f+'" value="'+(dv==null?'':dv)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function lsq(xs,ys){const n=xs.length,mx=mean(xs),my=mean(ys);let sxx=0,sxy=0;for(let i=0;i<n;i++){sxx+=(xs[i]-mx)*(xs[i]-mx);sxy+=(xs[i]-mx)*(ys[i]-my)}return sxx>0?sxy/sxx:null}
function dataNotes(){const rc=ORIG.map(r=>rowCalc(r,P)),n=[];
 const dv=rc.map((c,i)=>(ORIG[i].vr-c.v)/c.v*100);
 n.push('<b>Velocity and flow rate against D = 3 mm.</b> With A = π D² / 4 = '+sci(areaOf(.003),4)+' m² and Q = V / t, the velocities are '+rc.map(c=>c.v.toFixed(4)).join(', ')+' m/s. The reported velocities ('+ORIG.map(r=>r.vr).join(', ')+') are higher by '+dv.map(x=>x.toFixed(2)).join(', ')+' %; the reported flow rates agree with V / t to three figures (row 3: V / t = '+sci(rc[2].Q,4)+' against '+sci(ORIG[2].Qr,2)+', truncated). The Reynolds numbers of the report follow from the reported velocities with ν = 1.002×10⁻⁶ m²/s; the recalculated ones are lower by up to '+Math.max(...rc.map((c,i)=>(ORIG[i].Rer-c.Re)/ORIG[i].Rer*100)).toFixed(2)+' %.');
 const bl=ORIG.map(r=>.316/Math.pow(r.Rer,.25)),l64=ORIG.map(r=>64/r.Rer);
 n.push('<b>Friction factor.</b> The friction factors printed in the report are not the values given by the measured head losses. They equal the theoretical values: 64 / Re for rows 3 to 5 ('+l64.slice(2).map(x=>x.toFixed(4)).join(', ')+' against '+ORIG.slice(2).map(r=>r.fr).join(', ')+') and the Blasius turbulent formula 0.316 / Re<sup>0.25</sup> for rows 1 and 2 ('+bl.slice(0,2).map(x=>x.toFixed(4)).join(', ')+' against '+ORIG.slice(0,2).map(r=>r.fr).join(', ')+'). The friction factors calculated from the measured head losses by f = 2 g D h<sub>f</sub> / ( L v² ) are '+rc.map(c=>c.fe.toFixed(4)).join(', ')+'. Both sets are shown in the table, side by side.');
 n.push('<b>Flow regime.</b> Rows 1 and 2 are marked turbulent in the report, but their Reynolds numbers ('+ORIG[0].Rer+' and '+ORIG[1].Rer+') are below the guideline limit of 2300, so by the guideline they are laminar (close to the transitional range). The remarks are kept as reported.');
 n.push('<b>Head loss against the laminar law.</b> For laminar flow the Hagen-Poiseuille law gives h<sub>f</sub> = '+rc.map(c=>c.hl.toFixed(3)).join(', ')+' m. The measured losses (0.145, 0.105, 0.080, 0.063, 0.055 m) are '+rc.map((c,i)=>((c.hf/c.hl-1)*100).toFixed(0)+' %').join(', ')+' relative to it; the readings fall more slowly with the flow than the law, so the difference grows at low flow. Possible causes are the manometer zero and resolution, the actual length between the taps, air in the tubes and the inlet length.');
 const sl=lsq(rc.map(c=>Math.log(c.v)),rc.map(c=>Math.log(c.hf)));
 n.push('<b>Exponent of the velocity.</b> The slope of ln h<sub>f</sub> against ln v for the five readings is '+sl.toFixed(2)+'; it is 1 for fully developed laminar flow and about 1.75 to 2 for turbulent flow.');
 n.push('<b>Number of readings.</b> The procedure asks for at least eight flow rates, the first with a head loss of about 30 mm; the report has five flow rates and its smallest head loss is '+Math.min(...rc.map(c=>c.hf*1000)).toFixed(0)+' mm.');
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',rc=D.map(r=>rowCalc(r,P));$('dsName').textContent=DSN[ds];
 $('thA').innerHTML='<tr><th>#</th><th>Volume V (mL)</th><th>Time t (s)</th><th>h₁ (m)</th><th>h₂ (m)</th><th>Head loss h₁ − h₂ (m)</th><th>Head loss reported (m)</th><th>Q = V / t (m³/s)</th><th>Q reported (m³/s)</th><th>v = Q / A (m/s)</th><th>v reported (m/s)</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>#</th><th>D (mm)</th><th>L (m)</th><th>Water (°C)</th><th>ν (m²/s)</th><th>Re calculated</th><th>Re reported</th><th>Regime (guideline)</th><th>Remark reported</th><th>f from h<sub>f</sub></th><th>f reported</th><th>f theory (64/Re or turbulent)</th><th>h<sub>f</sub> theory (m)</th><th>h<sub>f</sub> measured ÷ theory</th></tr>';
 $('tbA').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+inCell(ed,'A',i,'V',r.V)+inCell(ed,'A',i,'t',r.t)+inCell(ed,'A',i,'h1',r.h1)+inCell(ed,'A',i,'h2',r.h2)+'<td><b>'+fx(c.hf,3)+'</b></td><td>'+fx(r.hr,3)+'</td><td>'+sci(c.Q,3)+'</td><td>'+sci(r.Qr,3)+'</td><td>'+fx(c.v,4)+'</td><td>'+fx(r.vr,4)+'</td>'+(del?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="12" style="text-align:left;color:var(--mu)">No readings yet. Start a collection, then press Record reading.</td></tr>';
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(i+1)+'</td>'+inCell(ed,'B',i,'D',r.D)+inCell(ed,'B',i,'L',r.L)+(ed?inCell(ed,'B',i,'T',r.T):'<td>'+(r.T==null?'not recorded':r.T)+'</td>')+'<td>'+sci(c.nu,4)+'</td><td><b>'+fx(c.Re,1)+'</b></td><td>'+fx(r.Rer,1)+'</td><td>'+(c.reg?cap(c.reg):'—')+'</td><td>'+(r.rem||'—')+'</td><td><b>'+fx(c.fe,4)+'</b></td><td>'+fx(r.fr,4)+'</td><td>'+fx(c.ft,4)+'</td><td>'+fx(c.hft,3)+'</td><td>'+(c.fe!=null&&c.hft>0?(c.hf/c.hft).toFixed(2):'—')+'</td></tr>'}).join(''):'<tr><td colspan="14" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbA input,#tbB input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,r=D[+inp.dataset.i],ok=isFinite(v)&&(f==='h1'||f==='h2'?v>=0:v>0)&&(f!=='T'||(v>=0&&v<=60))&&(f!=='D'||(v>=.5&&v<=60));
  if(!ok&&!(f==='T'&&inp.value==='')){renderAll();return}
  if(f==='T'){r.T=inp.value===''?null:v;r.nu=r.T==null?NU_REP:null}else r[f]=ok?v*(SCL[f]||1):null;renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);if(sel>=D.length)sel=Math.max(0,D.length-1);renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add row</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{D.push({V:null,t:20,h1:null,h2:null,hr:null,D:.003,L:.5,T:20,nu:null,Qr:null,vr:null,Rer:null,rem:null,fr:null});sel=D.length-1;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 const re=rc.map(c=>c.Re).filter(x=>x!=null),kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>',pr=rc.map((c,i)=>(c.fe!=null&&c.ft>0)?c.fe/c.ft:null).filter(x=>x!=null),vs=rc.filter(c=>c.hf>0&&c.v>0);
 const dr=D.map((r,i)=>(r.Rer!=null&&rc[i].Re!=null)?Math.abs(rc[i].Re-r.Rer)/r.Rer*100:null).filter(x=>x!=null);
 $('stats').innerHTML=(re.length?kv('Readings',re.length)+kv('Smallest and largest Re',Math.min(...re).toFixed(0)+' and '+Math.max(...re).toFixed(0)):'')+(vs.length>=3?kv('Slope of ln h_f against ln v',lsq(vs.map(c=>Math.log(c.v)),vs.map(c=>Math.log(c.hf))).toFixed(2)):'')+(pr.length?kv('Mean f from h_f ÷ f theoretical',mean(pr).toFixed(2)):'')+(dr.length?kv('Largest difference in Re (calculated and reported)',Math.max(...dr).toFixed(2)+' %'):'');
 $('valid').innerHTML=ds!=='sess'?'<h3>Data notes</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
function renderAll(){syncP();BN=bench(S,P);renderTable();renderChart();dash();syncUI();renderSamp();renderDisc();renderWP()}
function renderWP(){const T=[0,10,20,30,40,50,60],w=S?props(S.T,S.muOv):props(20);
 $('wth').innerHTML='<tr><th>T (°C)</th><th>ρ (kg/m³)</th><th>μ (Pa·s)</th><th>ν (m²/s)</th></tr>';
 $('wtb').innerHTML=T.map(t=>{const p=props(t);return'<tr><td>'+t+'</td><td>'+p.rho.toFixed(2)+'</td><td>'+sci(p.mu,4)+'</td><td>'+sci(p.nu,4)+'</td></tr>'}).join('')+'<tr class="sel"><td>'+(S?S.T:20).toFixed(1)+' (bench)</td><td>'+w.rho.toFixed(2)+'</td><td>'+sci(w.mu,4)+'</td><td>'+sci(w.nu,4)+'</td></tr>'}
function renderSamp(){const blk=(r,k)=>{const c=rowCalc(r,P);return'<p><b>Reading '+k+' (V = '+sci(r.V,2)+' m³, t = '+r.t+' s, h₁ = '+r.h1+' m, h₂ = '+r.h2+' m)</b></p><span class="eq">Q = V / t = '+sci(r.V,2)+' / '+r.t+' = '+sci(c.Q,3)+' m³/s    (reported '+sci(r.Qr,2)+')</span><span class="eq">v = Q / A = '+sci(c.Q,3)+' / '+sci(c.A,4)+' = '+c.v.toFixed(4)+' m/s    (reported '+r.vr+')</span><span class="eq">Re = v D / ν = '+c.v.toFixed(4)+' × '+r.D+' / '+sci(r.nu,3)+' = '+c.Re.toFixed(1)+'    (reported '+r.Rer+')  →  '+c.reg+'</span><span class="eq">h<sub>f</sub> = h₁ − h₂ = '+c.hf.toFixed(3)+' m    f = 2 g D h<sub>f</sub> / ( L v² ) = '+c.fe.toFixed(4)+'    (reported '+r.fr+')</span><span class="eq">f theory = 64 / Re = '+(64/c.Re).toFixed(4)+'    h<sub>f</sub> = f ( L / D ) v² / 2g = '+c.hft.toFixed(3)+' m    (Hagen-Poiseuille '+c.hl.toFixed(3)+' m)</span>'};
 $('samp').innerHTML='<p><b>Pipe area</b></p><span class="eq">A = π D² / 4 = π × 0.003² / 4 = '+sci(areaOf(.003),4)+' m²</span>'+blk(ORIG[0],1)+blk(ORIG[4],5)}
function renderDisc(){const rc=ORIG.map(r=>rowCalc(r,P));$('disc').innerHTML='<p>Original readings — the five flow rates are 5.13, 4.84, 4.07, 3.50 and 3.25 mL/s, the velocities 0.73 to 0.46 m/s and the Reynolds numbers '+rc.map(c=>c.Re.toFixed(0)).join(', ')+', all below 2300, so the flow in the 3 mm pipe is laminar by the guideline. The head loss between the taps falls from 0.145 m to 0.055 m as the flow falls.</p><p>The friction factors from the measured head losses are '+rc.map(c=>c.fe.toFixed(3)).join(', ')+', against the laminar value 64 / Re of '+rc.map(c=>(64/c.Re).toFixed(3)).join(', ')+'. The measured head loss is '+(rc[0].hf/rc[0].hl*100-100).toFixed(0)+' % above the Hagen-Poiseuille value at the highest flow and '+(100-rc[4].hf/rc[4].hl*100).toFixed(0)+' % below it at the lowest, so the readings do not follow the proportionality to v of the laminar law; the slope of ln h<sub>f</sub> against ln v is about 1.7. The friction factors printed in the report are the theoretical ones (64 / Re, and the Blasius formula for the two rows marked turbulent); they are not computed from the readings.</p><p>The pressure head falls linearly along the pipe by h<sub>f</sub> / L (about '+(.145/.5).toFixed(2)+' m per metre at the largest flow). Turbulent flow is not reached in the 3 mm pipe with the supply head of the bench; larger diameters or a larger supply head give Re &gt; 4000 and show the effect of roughness on f.</p>'}

/* ---------- dashboard ---------- */
function dash(){const s=S,b=BN,w=b.w,c=s.col,Qc=c.t>0?c.V/c.t:null,Rc=Qc!=null?reOf(Qc,s.D,w.nu):null,r1=readM(b.m1,P.res),r2=readM(b.m2,P.res),hfe=r1-r2,fe=hfe>0?fOfHf(hfe,b.L,s.D,b.v,P.g):null,xa=Math.min(s.x1,s.x2),qm=lim().qm;
 const hlam=hfLam(w.mu,w.rho,b.L,s.D,b.v,P.g);
 const rows=[['Flow rate Q',sci(b.Q,3)+' m³/s = '+(b.Q*1e6).toFixed(3)+' mL/s = '+(b.Q*6e4).toFixed(3)+' L/min'],['Pipe diameter D',(s.D*1000).toFixed(2)+' mm'],['Pipe length (total) / test length L',(s.Lp*1000).toFixed(0)+' mm / '+(b.L*1000).toFixed(0)+' mm (taps at '+(Math.min(s.x1,s.x2)*1000).toFixed(0)+' and '+(Math.max(s.x1,s.x2)*1000).toFixed(0)+' mm)'],['Area A = π D² / 4',sci(b.A,4)+' m²'],['Mean velocity v = Q / A',b.v.toFixed(4)+' m/s'],
 ['Water temperature',s.T.toFixed(1)+' °C'],['Density ρ / dynamic viscosity μ',w.rho.toFixed(2)+' kg/m³ / '+sci(w.mu,4)+' Pa·s'+(s.muOv?' (set by hand)':'')],['Kinematic viscosity ν',sci(w.nu,4)+' m²/s'],['Reynolds number Re',b.Re.toFixed(1)],['Flow classification (guideline)',cap(b.reg)+(b.reg==='transitional'?' — theoretical f interpolated, indicative':'')],
 ['Relative roughness ε / D',sci(b.rr,3)+'  (ε = '+(s.eps*1000).toFixed(4)+' mm)'],['Darcy friction factor, theoretical',fx(b.f,5)+(b.reg==='laminar'?'  (64 / Re)':b.reg==='turbulent'?'  ('+(P.meth==='haaland'?'Haaland':'Colebrook-White')+')':'  (interpolated)')],['Friction factor from the manometer reading',fe!=null?fe.toFixed(5):'—'],
 ['Pressure head at tap 1 / tap 2 (gauge, above the outlet)',b.H1.toFixed(4)+' m / '+b.H2.toFixed(4)+' m'],['Pressure at tap 1 / tap 2 (gauge)',b.p1.toFixed(0)+' Pa / '+b.p2.toFixed(0)+' Pa'],['Head loss, theoretical h_f',b.hf.toFixed(4)+' m   (pressure drop '+(w.rho*P.g*b.hf).toFixed(0)+' Pa)'],['Head loss, experimental (manometer h₁ − h₂)',hfe.toFixed(4)+' m'+(b.off?'  — a column is off the scale':'')],['Difference, experimental − theoretical',b.hf>0?((hfe-b.hf)/b.hf*100).toFixed(1)+' %  (manometer resolution '+(P.res*1000).toFixed(1)+' mm)':'—'],
 ['Manometer levels h₁ / h₂',r1.toFixed(3)+' m / '+r2.toFixed(3)+' m'],['Hagen-Poiseuille head loss (laminar law)',hlam.toFixed(4)+' m'],['Entrance length (fully developed flow)',(b.Le*1000).toFixed(0)+' mm'+(b.Le>xa?' — tap 1 is at '+(xa*1000).toFixed(0)+' mm, inside it':'')],['Largest flow the supply head can drive',(qm*1e6).toFixed(3)+' mL/s  (valve open, head '+P.Hs.toFixed(1)+' m)'],
 ['Collected volume V / time t',(c.V*1e6).toFixed(1)+' mL / '+c.t.toFixed(2)+' s'+(c.on?'  (running)':'')],['Q from the collection V / t',Qc!=null?sci(Qc,3)+' m³/s':'—'],['Re from the collection',Rc!=null?Rc.toFixed(1):'—'],['Supply tank level',(s.hT/HT_*100).toFixed(0)+' % of the overflow level'+(s.pump?' (constant head)':'')]];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hQ').textContent=(b.Q*1e6).toFixed(2)+' mL/s';$('hV').textContent=b.v.toFixed(3)+' m/s';$('hRe').textContent=b.Re.toFixed(0);$('hF').textContent=fx(b.f,4);$('hH').textContent=hfe.toFixed(3)+' m';$('runtag').textContent='Run time '+s.run.toFixed(2)+' s';
 let m=s.msg;if(!m){if(!s.pump&&s.hT<.003)m='The supply tank is empty: there is no flow. Start the pump to fill it.';else if(!s.pump)m='The pump is stopped: the head falls as the supply tank empties and the flow decreases.';else if(b.Q>0&&b.hf<.03)m='The head loss is below about 30 mm: the manometer reading is uncertain. Open the valve further.';else if(b.off)m='A manometer column is off its scale (0 to 0.5 m): lower the flow rate or move the mean level.';else if(b.Q>0&&b.reg==='transitional')m='Transitional range: the flow is unstable and the theoretical friction factor is only an interpolation.'}
 $('msg').textContent=m;
 $('last').innerHTML=b.Q>0?'<b>'+cap(b.reg)+'</b> flow, Re = '+b.Re.toFixed(0)+'. The head loss over the '+(b.L*1000).toFixed(0)+' mm between the taps is '+b.hf.toFixed(3)+' m ('+(b.hf/b.L).toFixed(3)+' m per metre), so the pressure head falls from '+b.H1.toFixed(3)+' m at tap 1 to '+b.H2.toFixed(3)+' m at tap 2. The manometer difference reads '+hfe.toFixed(3)+' m.':'No flow: the flow control valve is closed or the supply tank is empty; the pressure head is the same all along the pipe.';
 $('swk').innerHTML='<div><span>Stopwatch</span><b>'+c.t.toFixed(2)+' s'+(c.on?' ▶':'')+'</b></div><div><span>Volume in the cylinder</span><b>'+(s.cyl*1e6).toFixed(0)+' mL</b></div><div><span>V / t</span><b>'+(Qc!=null?(Qc*1e6).toFixed(3)+' mL/s':'—')+'</b></div><div><span>Re from V / t</span><b>'+(Rc!=null?Rc.toFixed(0):'—')+'</b></div>'}

/* ---------- graphs ---------- */
const TABS=['Head loss vs flow rate','Head loss vs velocity','Friction factor vs Reynolds number','Pressure head vs pipe length','Experimental vs theoretical head loss'];
function geom(a,b,n,lg){const o=[];for(let i=0;i<=n;i++){const t=i/n;o.push(lg?a*Math.pow(b/a,t):a+(b-a)*t)}return o}
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],rc=D.map(r=>rowCalc(r,P)),b=BN,w=b.w,Lt=b.L;
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,wd)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:wd||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,pointStyle:st||'circle'});
 const rows=D.map((r,i)=>({r,c:rc[i]})).filter(o=>o.c.hf>0&&o.c.v>0);const dn=ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings';
 const rowsT=rows.filter(o=>o.r.L>0);
 let cfg,nt='';const nuI=w.nu,rI=w.rho,muI=w.mu;
 const theory=(Q,Dm)=>{const A=areaOf(Dm),v=Q/A,Re=reOf(Q,Dm,nuI),f=fricF(Re,P.eps/Dm,P.meth);return{v,Re,f,hf:hfOf(f,Lt,Dm,v,P.g),hl:hfLam(muI,rI,Lt,Dm,v,P.g)}};
 if(tab===1||tab===2){const useQ=tab===1;const qd=rows.map(o=>o.c.Q),qa=Math.max(...qd,b.Q,2e-6)*1.3,qlo=Math.max(.05e-6,Math.min(...qd,b.Q>0?b.Q:1e-5)*.4),qs=LOGAX?geom(qlo,qa,80,true):geom(0,qa,80,false);
  const T=qs.map(q=>theory(q,S.D)),X=T.map((t,i)=>useQ?qs[i]*1e6:t.v),ds_=[];
  ds_.push(line('Theory: Darcy-Weisbach with f from Re',T.map((t,i)=>({x:X[i],y:t.hf})),PAL[0],[],2.4));
  ds_.push(line('Laminar law: h_f = 32 μ L v / ( ρ g D² )',T.map((t,i)=>({x:X[i],y:t.hl})).filter(p=>p.x>0||!LOGAX),'#8a97a5',[6,4],1.5));
  if(rowsT.length)ds_.push(dots(dn+(ds==='sess'?' (h₁ − h₂)':': h₁ − h₂'),rowsT.map(o=>({x:useQ?o.c.Q*1e6:o.c.v,y:o.c.hf})),PAL[4],6));
  if(b.Q>0)ds_.push(dots('Bench now (manometer)',[{x:useQ?b.Q*1e6:b.v,y:readM(b.m1,P.res)-readM(b.m2,P.res)}],'#111',8,'star'));
  const o=base(useQ?'Flow rate Q (mL/s)':'Mean velocity v (m/s)','Head loss h_f (m)');if(LOGAX){o.scales.x.type='logarithmic';o.scales.y.type='logarithmic';o.scales.y.min=1e-4}else{o.scales.x.min=0;o.scales.y.min=0}cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt=(useQ?'The head loss rises with the flow rate; the theoretical curve is that of a pipe with D = '+(S.D*1000).toFixed(1)+' mm and L = '+(Lt*1000).toFixed(0)+' mm at '+S.T.toFixed(0)+' °C. ':'')+'In the laminar range h_f is proportional to v (slope 1 on log axes), in turbulent flow it rises faster (slope 1.75 to 2). The readings of the report lie below the laminar line at low flow; they are not adjusted.'}
 else if(tab===3){const ds_=[];const lamX=geom(200,2300,30,true),turX=geom(4000,1e5,50,true),trX=geom(2300,4000,20,false);
  ds_.push(line('Laminar: f = 64 / Re',lamX.map(x=>({x,y:64/x})),PAL[0],[],2.4));ds_.push(line('Turbulent, ε / D = '+sci(P.eps/S.D,2)+' ('+(P.meth==='haaland'?'Haaland':'Colebrook-White')+')',turX.map(x=>({x,y:fTurb(x,P.eps/S.D,P.meth)})),PAL[1],[],2.4));
  ds_.push(line('Turbulent, smooth pipe (Colebrook-White)',turX.map(x=>({x,y:colebrook(x,0)})),'#8a97a5',[6,4],1.4));ds_.push(line('Transitional (interpolated, indicative)',trX.map(x=>({x,y:fricF(x,P.eps/S.D,P.meth)})),PAL[2],[3,3],1.6));
  const pf=D.map((r,i)=>({r,c:rc[i]}));const ex=pf.filter(o=>o.c.fe>0&&o.c.Re>0),rp=pf.filter(o=>o.r.fr>0&&(o.r.Rer>0||o.c.Re>0));
  if(ex.length)ds_.push(dots(dn+': f from the measured h_f',ex.map(o=>({x:o.c.Re,y:o.c.fe})),PAL[4],6));if(rp.length)ds_.push(dots('f printed in the report',rp.map(o=>({x:o.r.Rer||o.c.Re,y:o.r.fr})),PAL[3],6,'rectRot'));
  if(b.Q>0){const hfe=readM(b.m1,P.res)-readM(b.m2,P.res);if(hfe>0)ds_.push(dots('Bench now (manometer)',[{x:b.Re,y:fOfHf(hfe,Lt,S.D,b.v,P.g)}],'#111',8,'star'))}
  const o=base('Reynolds number Re','Darcy friction factor f');o.scales.x.type='logarithmic';o.scales.y.type='logarithmic';o.scales.x.min=200;o.scales.x.max=1e5;o.scales.y.min=.008;o.scales.y.max=.4;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='f is the Darcy friction factor (four times the Fanning factor). The laminar line does not depend on the roughness; above Re = 4000 the curve depends on ε / D. The values printed in the report coincide with the theoretical lines, the values from the measured head loss do not.'}
 else if(tab===4){const NS=60,xs=geom(0,S.Lp,NS,false),ds_=[];const Hh=xs.map(x=>({x,y:b.H(x)}));
  ds_.push(line('Pressure head along the pipe (theory, gauge, above the outlet)',Hh,PAL[0],[],2.4));ds_.push(dots('Pressure taps 1 and 2',[{x:Math.min(S.x1,S.x2),y:b.H1},{x:Math.max(S.x1,S.x2),y:b.H2}],PAL[1],8));
  const r=D[sel];const cr=r?rc[sel]:null;if(cr&&cr.hf>0&&r.L>0){ds_.push(line('Selected row '+(sel+1)+': measured head loss over L, aligned at tap 2',[{x:Math.min(S.x1,S.x2),y:b.H2+cr.hf},{x:Math.max(S.x1,S.x2),y:b.H2}],PAL[4],[],2.2))}
  const hfe=readM(b.m1,P.res)-readM(b.m2,P.res);if(b.Q>0&&hfe>0)ds_.push(dots('Manometer now: tap 2 level + h₁ − h₂ at tap 1',[{x:Math.min(S.x1,S.x2),y:b.H2+hfe}],'#111',7,'star'));
  const o=base('Distance from the pipe inlet x (m)','Pressure head above the outlet (m of water)');o.scales.x.min=0;o.scales.x.max=S.Lp;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The pressure head falls linearly along a uniform pipe in fully developed flow, by h_f / L = '+(b.hf/b.L).toFixed(3)+' m per metre at the present flow; the manometer measures only the difference between the two taps.'}
 else{const ds_=[],tm=Math.max(.05,...rowsT.map(o=>o.c.hft||0),...rowsT.map(o=>o.c.hf),b.hf)*1.15;
  ds_.push(line('Experimental = theoretical',[{x:0,y:0},{x:tm,y:tm}],'#8a97a5',[6,4],1.4));ds_.push(line('+ 10 %',[{x:0,y:0},{x:tm,y:tm*1.1}],'#b8c2cc',[2,3],1));ds_.push(line('− 10 %',[{x:0,y:0},{x:tm,y:tm*.9}],'#b8c2cc',[2,3],1));
  const pr=rowsT.filter(o=>o.c.hft>0);if(pr.length)ds_.push(dots(dn,pr.map(o=>({x:o.c.hft,y:o.c.hf})),PAL[4],7));
  if(b.Q>0&&b.hf>0)ds_.push(dots('Bench now (manometer)',[{x:b.hf,y:readM(b.m1,P.res)-readM(b.m2,P.res)}],'#111',8,'star'));
  const o=base('Theoretical head loss (m)','Experimental head loss h₁ − h₂ (m)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt=pr.length?'The theoretical value uses f = 64 / Re for laminar flow (Colebrook-White or Haaland above Re = 4000) with the tap spacing, diameter and viscosity of each reading. The ratio of measured to theoretical head loss ranges from '+Math.min(...pr.map(o=>o.c.hf/o.c.hft)).toFixed(2)+' to '+Math.max(...pr.map(o=>o.c.hf/o.c.hft)).toFixed(2)+'. The readings are not adjusted.':'No readings in this data set. The star is the bench.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});
$('chkLog').onchange=e=>{LOGAX=e.target.checked;renderChart()};

/* ---------- parameters ---------- */
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 '<tr><td>Test pipe diameter D (m)</td><td>0.003</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Length between the taps L (m)</td><td>0.5</td><td><span class="chip rep">Reported</span></td></tr><tr><td>Kinematic viscosity of the report ν (m²/s)</td><td>1.002×10⁻⁶</td><td><span class="chip asm">Implied by the report</span></td></tr><tr><td>Water temperature of the report</td><td>not recorded</td><td><span class="chip asm">Not given</span></td></tr><tr><td>Total length of the pipe (m)</td><td>0.8</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Positions of the taps (m from the inlet)</td><td>0.15 and 0.65</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Wall roughness ε (mm)</td><td>0.0015 (drawn tube)</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Laminar / turbulent limits of Re</td><td>2300 / 4000</td><td><span class="chip asm">Guideline</span></td></tr><tr><td>Pump delivery (mL/s)</td><td>200</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Plan area of the supply tank (cm²)</td><td>40</td><td><span class="chip asm">Assumed</span></td></tr><tr><td>Capacity of the measuring cylinder (mL)</td><td>1000</td><td><span class="chip asm">Assumed</span></td></tr>';
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';applyVX();clipQ();renderAll()}

/* ---------- actions ---------- */
function applyVX(){const v=$('chkVX').checked?P.nvx:1;if(v!==vxLast){vxLast=v;VX=v;rebuildGeo()}}
function clipQ(note){const q=lim().qm;if(S.Q>q){S.Q=q;if(note)setMsg('With a supply head of '+P.Hs.toFixed(1)+' m the valve fully open passes at most '+(q*1e6).toFixed(3)+' mL/s in this pipe: the flow is set to that value. Raise the supply head or use a larger pipe for higher flows.')}}
function setQ(q,note){S.Q=Math.max(0,q);clipQ(note);syncUI()}
function setRe(Re){setQ(Re*PI*S.D*BN.w.nu/4,true)}
function geoChanged(){const L=Math.abs(S.x2-S.x1);S.Lp=clampN(S.Lp,.4,1);S.x1=clampN(S.x1,0,S.Lp);S.x2=clampN(S.x2,0,S.Lp);if(S.x1>S.x2){const t=S.x1;S.x1=S.x2;S.x2=t}if(S.x2-S.x1<.05){if(S.x1+.05<=S.Lp)S.x2=S.x1+.05;else S.x1=S.x2-.05}rebuildGeo();clipQ(true);renderAll()}
$('qsl').oninput=e=>setQ(+e.target.value*1e-6,true);$('iQ').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setQ(v*1e-6,true);syncUI()};
$('iRe').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>=0)setRe(v);syncUI()};
$('bLam').onclick=()=>setRe(1500);$('bTra').onclick=()=>setRe(3150);$('bTur').onclick=()=>setRe(6000);
$('iD').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.D=clampN(v/1000,.002,.012);geoChanged()}else syncUI()};
$('iLp').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.Lp=v;geoChanged()}else syncUI()};
$('ix1').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.x1=v;geoChanged()}else syncUI()};$('ix2').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.x2=v;geoChanged()}else syncUI()};
$('ieps').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.eps=clampN(v,0,3)/1000;syncP();clipQ(true);renderAll()}else syncUI()};
$('imeth').onchange=e=>{P.meth=e.target.value;clipQ(true);renderAll()};
$('tsl').oninput=e=>{S.T=+e.target.value;clipQ(true);renderAll()};
$('imu').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>0){S.muOv=clampN(v,.2,5)*1e-3;clipQ(true);renderAll()}else syncUI()};
$('bmuT').onclick=()=>{S.muOv=null;clipQ(true);renderAll()};
$('msl').oninput=e=>{S.Hm=+e.target.value;syncUI()};
$('bpump').onclick=()=>{S.pump=!S.pump;syncUI()};$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('chkVX').onchange=()=>{applyVX();renderAll()};
$('bcol').onclick=()=>{const c=S.col;if(c.on){c.on=false;setMsg('Collection stopped at '+c.t.toFixed(2)+' s with '+(c.V*1e6).toFixed(1)+' mL.');return}
 c.mode=$('cmode').value;c.target=clampN(parseFloat($('ctime').value)||20,1,300);c.tv=clampN((parseFloat($('cvol').value)||100)*1e-6,1e-5,CYLMAX);S.cyl=0;c.t=0;c.V=0;c.on=true;if(S.Qe<=0)setMsg('There is no flow to collect.')};
$('bcemp').onclick=()=>{S.col.on=false;S.col.t=0;S.col.V=0;S.cyl=0;setMsg('The measuring cylinder is emptied and the stopwatch is reset.')};
$('bcrec').onclick=()=>{const c=S.col;if(c.on){setMsg('Stop the collection (or wait for it to end) before recording.');return}if(!(c.V>0&&c.t>0)){setMsg('Make a collection first: start it, wait for the stopwatch to stop and then record.');return}
 const b=BN,A=b.A;DS.sess.push({V:c.V,t:+c.t.toFixed(2),h1:+readM(b.m1,P.res).toFixed(4),h2:+readM(b.m2,P.res).toFixed(4),hr:null,D:S.D,L:+b.L.toFixed(4),T:S.T,mu:S.muOv,nu:null,Qr:S.Q,vr:S.Q/A,Rer:reOf(S.Q,S.D,b.w.nu),rem:cap(classify(reOf(c.V/c.t,S.D,b.w.nu))),fr:null});ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1;renderAll()};
$('breset').onclick=()=>{S=mkRig();S.paused=false;P.eps=S.eps;P.meth='colebrook';$('imeth').value='colebrook';$('chkLog').checked=false;LOGAX=false;setDefaults();vxLast=-1;applyVX();syncUI();renderAll();setMsg('The experiment is reset.')};
function setDefaults(){$('ctime').value=20;$('cvol').value=100;$('cmode').value='time'}
$('dsSel').onchange=e=>{ds=e.target.value;sel=0;renderAll()};
function setBenchRow(r){if(r.D>0)S.D=clampN(r.D,.002,.012);const L=r.L>0?r.L:.5;S.x1=.15;S.x2=.15+L;if(S.x2>S.Lp)S.Lp=Math.min(1,S.x2+.15);if(S.x2>S.Lp){S.x2=S.Lp;S.x1=Math.max(0,S.Lp-L)}S.T=r.T!=null?clampN(r.T,0,60):20;S.muOv=r.mu>0?r.mu:null;S.Q=r.V>0&&r.t>0?r.V/r.t:S.Q;rebuildGeo();S.Qe=S.Q;clipQ(true);renderAll()}
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r)return;setBenchRow(r);if(!S.msg)setMsg('Bench set to row '+(sel+1)+': D = '+(S.D*1000).toFixed(1)+' mm, L = '+(Math.abs(S.x2-S.x1)*1000).toFixed(0)+' mm, Q = V / t'+(r.T==null?', water at 20 °C (the report does not give the temperature).':'.'))};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v};const q=lim();
 $('bpump').textContent=s.pump?'Pump: running':'Pump: stopped';$('bpump').classList.toggle('on',s.pump);$('bpause').textContent=s.paused?'Resume':'Pause';$('bpause').classList.toggle('on',!!s.paused);$('bcol').textContent=s.col.on?'Stop collection':'Start collection';$('bcol').classList.toggle('on',s.col.on);
 const qmax=+(q.qm*1e6).toFixed(3);$('qsl').max=qmax;$('qsl').step=+(qmax/1000).toPrecision(2);$('qsl').value=s.Q*1e6;$('qv').textContent=(s.Q*1e6).toFixed(3)+' mL/s';set('iQ',+(s.Q*1e6).toFixed(3));$('iQ').max=Math.max(1,qmax);set('iRe',+reOf(s.Q,s.D,q.w.nu).toFixed(0));
 set('iD',+(s.D*1000).toFixed(2));set('iLp',+s.Lp.toFixed(3));set('ix1',+s.x1.toFixed(3));set('ix2',+s.x2.toFixed(3));set('ieps',+(s.eps*1000).toFixed(4));$('imeth').value=P.meth;
 $('tv').textContent=s.T.toFixed(1)+' °C';$('tsl').value=s.T;set('imu',+(q.w.mu*1000).toFixed(4));$('mv').textContent=s.Hm.toFixed(3)+' m';$('msl').value=s.Hm;
 $('lnote').textContent='Test length between the taps L = '+(Math.abs(s.x2-s.x1)*1000).toFixed(0)+' mm; tap 1 is '+(s.x1*1000).toFixed(0)+' mm from the inlet. The report uses L = 500 mm.';
 $('qnote').textContent='Maximum flow with the valve open and the supply head of '+P.Hs.toFixed(1)+' m: '+qmax+' mL/s ('+reOf(q.qm,s.D,q.w.nu).toFixed(0)+' = Re). Re = 2300 needs '+(2300*PI*s.D*q.w.nu/4*1e6).toFixed(2)+' mL/s and Re = 4000 needs '+(4000*PI*s.D*q.w.nu/4*1e6).toFixed(2)+' mL/s.';
 $('wnote').textContent='ρ = '+q.w.rho.toFixed(1)+' kg/m³, μ = '+sci(q.w.mu,3)+' Pa·s, ν = '+sci(q.w.nu,3)+' m²/s'+(s.muOv?' (viscosity set by hand)':' at '+s.T.toFixed(1)+' °C')+'.';
 $('mnote').textContent='The two columns move equally in opposite directions about this level because the air above them is trapped; h₁ − h₂ is the head loss. Scale 0 to 0.5 m.';
 document.querySelectorAll('#trb button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.q-s.Q)<1e-12))}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;syncP();if(sd>0)stepRig(S,sd,P);BN=bench(S,P);
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const k=[Math.round(BN.Re/20),S.D,S.T,ds,S.Lp,S.x1,S.x2].join('|');if(k!==loop.k){loop.k=k;renderChart()}}
 rd.render(sc,cam)}
function init(){S=mkRig();S.paused=false;P.eps=S.eps;vxLast=P.nvx;VX=P.nvx;buildPars();BN=bench(S,P);rebuildGeo();
 $('trb').innerHTML=ORIG.map((r,i)=>'<button data-q="'+(r.V/r.t)+'">Run '+(i+1)+' · '+(r.V*1e6).toFixed(0)+' mL</button>').join('');
 document.querySelectorAll('#trb button').forEach(b=>b.onclick=()=>{S.D=.003;S.Lp=.8;S.x1=.15;S.x2=.65;S.T=20;S.muOv=null;rebuildGeo();S.Qe=+b.dataset.q;setQ(+b.dataset.q);setMsg('Bench set to the report run: Q = V / t, D = 3 mm, L = 0.5 m, water at 20 °C.');renderAll()});
 S.Q=5.127e-6;S.Qe=S.Q;syncUI();renderAll();go('pipe');tw.t=1;loop()}
init();
