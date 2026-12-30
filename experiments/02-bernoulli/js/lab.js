/*PHYS-START*/
const GG=9.81;
const TAPS=[{x:0,d:25},{x:60.3,d:13.9},{x:68.7,d:11.8},{x:73.2,d:10.7},{x:81.1,d:10},{x:141.5,d:25}];
const AREA_REP=[490.9e-6,151.7e-6,109.4e-6,89.90e-6,78.50e-6,490.9e-6];
const RUNS=[
{V:.001,t:9.44,Qr:1.05e-4,pit:.252,sh:[.255,.230,.214,.190,.160,.188],v:[.2138,.6921,.9597,1.1679,1.3375,.2138],dh:[.00233,.0244,.0469,.0695,.0911,.00233],th:[.25733,.2544,.2609,.2595,.2511,.19033]},
{V:.001,t:8.94,Qr:1.11e-4,pit:.275,sh:[.280,.248,.218,.186,.140,.180],v:[.2261,.7317,1.0146,1.2347,1.4140,.2261],dh:[.00261,.0273,.0525,.0777,.1019,.00261],th:[.28261,.2753,.2705,.2637,.2419,.18261]},
{V:.001,t:8.72,Qr:1.14e-4,pit:.285,sh:[.284,.250,.215,.180,.135,.175],v:[.2322,.7514,1.0420,1.2680,1.4522,.2322],dh:[.00275,.0288,.0553,.0819,.1075,.00275],th:[.28675,.2788,.2703,.2619,.2425,.17775]},
{V:.001,t:7.52,Qr:1.32e-4,pit:.295,sh:[.295,.255,.220,.177,.125,.180],v:[.2688,.8701,1.2065,1.4683,1.6815,.2688],dh:[.00368,.0386,.0742,.110,.144,.00368],th:[.29868,.2936,.2942,.287,.269,.18368]},
{V:.001,t:7.21,Qr:1.38e-4,pit:.295,sh:[.295,.266,.222,.185,.130,.178],v:[.2810,.9096,1.2613,1.5350,1.7579,.2810],dh:[.00403,.0422,.0811,.120,.157,.00403],th:[.29903,.3082,.3031,.305,.287,.18203]}];
const FLT=[[0,999.8,1.792e-3,.611],[5,1000,1.519e-3,.872],[10,999.7,1.307e-3,1.228],[15,999.1,1.138e-3,1.705],[20,998.2,1.002e-3,2.339],[25,997,.890e-3,3.169],[30,995.7,.797e-3,4.246],[40,992.2,.653e-3,7.384],[50,988,.547e-3,12.35],[60,983.2,.467e-3,19.94],[70,977.8,.404e-3,31.19],[80,971.8,.355e-3,47.41]];
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
function fluidAt(T){T=clampN(+T,0,80);let i=1;while(i<FLT.length-1&&FLT[i][0]<T)i++;const a=FLT[i-1],b=FLT[i],u=(T-a[0])/(b[0]-a[0]),lg=k=>Math.exp(Math.log(a[k])+(Math.log(b[k])-Math.log(a[k]))*u),rho=a[1]+(b[1]-a[1])*u,mu=lg(2);return{rho,mu,nu:mu/rho,Pv:lg(3)}}
/* test-section profile: the taps plus the two break points of the 14 deg cone (converging cone start, throat start) */
function profilePts(P){const X=P.x,D=P.d,n=X.length,pts=X.map((x,i)=>[x,D[i]]),ex=[];
 if(P.cone&&n>=4){const it=D.indexOf(Math.min(...D)),tn=2*Math.tan(P.ang*Math.PI/360);
  if(it>=2&&tn>0){const x1=X[1],d1=D[1],xs=x1-(D[0]-d1)/tn,xa=x1+(d1-D[it])/tn;
   if(xs>X[0]+1e-6&&xs<x1-1e-6)ex.push([xs,D[0]]);
   if(xa>x1+1e-6&&xa<X[it]-1e-6)ex.push([xa,D[it]])}}
 return pts.concat(ex).sort((a,b)=>a[0]-b[0])}
function dAtP(pr,x){if(x<=pr[0][0])return pr[0][1];for(let i=1;i<pr.length;i++)if(x<=pr[i][0]){const a=pr[i-1],b=pr[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return pr[pr.length-1][1]}
function solveM(c){
 const F=fluidAt(c.T),rho=F.rho,nu=F.nu,g=c.g,P=c.P,pr=c.prof,Q=c.run?c.Q:0,th=c.tilt*Math.PI/180,Lm=P.x[P.x.length-1];
 const set=new Set(P.x);pr.forEach(p=>set.add(p[0]));for(let i=0;i<=120;i++)set.add(+(Lm*i/120).toFixed(4));
 const xs=[...set].sort((a,b)=>a-b),n=xs.length,d=xs.map(x=>dAtP(pr,x)),A=d.map(v=>Math.PI*v*v/4e6),V=A.map(a=>Q/a),z=xs.map(x=>x/1000*Math.sin(th));
 const H0=c.pin*1000/(rho*g)+V[0]*V[0]/(2*g),hL=[0],hF=[0],hLoc=[0];
 for(let i=1;i<n;i++){const dx=(xs[i]-xs[i-1])/1000,dm=(d[i]+d[i-1])/2000,Vm=(V[i]+V[i-1])/2,Re=Vm*dm/nu,f=Re<1?0:Re<2300?64/Re:.316/Math.pow(Re,.25);
  const dv=V[i-1]*V[i-1]-V[i]*V[i],loc=(dv>0?c.Kd*dv:-c.Kc*dv)/(2*g),fr=f*dx/dm*Vm*Vm/(2*g);
  hF.push(hF[i-1]+fr*c.lm);hLoc.push(hLoc[i-1]+loc*c.lm);hL.push(hL[i-1]+(fr+loc)*c.lm)}
 const hv=V.map(v=>v*v/(2*g)),hid=xs.map((_,i)=>H0-hv[i]-z[i]),hr=xs.map((_,i)=>H0-hL[i]-hv[i]-z[i]);
 const k=rho*g/1000,pk=hr.map(h=>h*k),pik=hid.map(h=>h*k),ti=P.x.map(x=>xs.indexOf(x)),exp=ti.map(t=>Math.round(hr[t]*1000));
 const Re=V.map((v,i)=>v*d[i]/1000/nu),ff=Re.map(r=>r<1?0:r<2300?64/r:.316/Math.pow(r,.25));
 return{rho,mu:F.mu,nu,Pv:F.Pv,g,Q,th,xs,d,A,V,z,H0,hL,hF,hLoc,hv,hid,hr,pk,pik,ti,exp,Re,ff,pmin:Math.min(...pk),pmax:Math.max(...pk),vmax:Math.max(...V),k,cav:Math.min(...pk)+101.325<F.Pv}}
function ipX(R,a,x){const X=R.xs;let lo=0,hi=X.length-1;if(x<=X[0])return a[0];if(x>=X[hi])return a[hi];while(hi-lo>1){const m=(lo+hi)>>1;if(X[m]<=x)lo=m;else hi=m}return a[lo]+(a[hi]-a[lo])*(x-X[lo])/(X[hi]-X[lo])}
const pitotHead=(R,x)=>R.H0-ipX(R,R.hL,x);          /* total head seen by the probe at x (m), bench model */
/* calculation of one set of readings: flow rate from volume and time, velocities from continuity, heads from the readings */
function runCalc(run,dia,g){const A=dia.map(d=>Math.PI*d*d/4e6),Q=run.V/run.t,v=A.map(a=>Q/a),dh=v.map(x=>x*x/(2*g)),sh=run.sh,th=sh.map((s,i)=>s==null?null:s+dh[i]);
 const idl=sh.map((s,i)=>s==null||sh[0]==null?null:sh[0]+dh[0]-dh[i]),err=sh.map((s,i)=>idl[i]?(s-idl[i])/Math.abs(idl[i])*100:null);
 return{Q,A,v,dh,th,idl,err}}
/* bench conditions that reproduce a set of readings: Q = V/t, inlet pressure from the head at tap 1, loss multiplier from the total-head drop */
function fitRun(run,rc,base){const c=Object.assign({},base,{run:true,Q:rc.Q,tilt:0,lm:1}),F=fluidAt(c.T);c.pin=+(F.rho*c.g*run.sh[0]/1000).toFixed(4);
 const R1=solveM(c),L1=R1.hL[R1.hL.length-1],th=run.rep?run.rep.th:rc.th,drop=th[0]-th[th.length-1];
 const lm=L1>0&&isFinite(drop)?clampN(+(drop/L1).toFixed(2),0,10):1;return{Q:rc.Q,pin:c.pin,lm}}
/* timed collection in the measuring tank */
function collStart(C,Vt,target,cap){if(!(target>0))return'Enter a collection volume.';if(Vt+target>cap+1e-12)return'The measuring tank cannot take that volume. Empty it first.';Object.assign(C,{on:true,done:false,t:0,v0:Vt,dv:0,target});return null}
function collStep(C,Q,dt){if(!C.on)return 0;if(Q<=0)return 0;let q;if(C.target>0&&C.dv+Q*dt>=C.target){const st=(C.target-C.dv)/Q;q=C.target-C.dv;C.dv=C.target;C.t+=st;C.on=false;C.done=true}else{q=Q*dt;C.dv+=q;C.t+=dt}return q}
function collRead(C,res,vres){const t=Math.round(C.t/res)*res,V=Math.round(C.dv/vres)*vres;return{t,V,Q:t>0?V/t:0}}
const fmtE=(v,d)=>v==null||!isFinite(v)?'—':v.toExponential(d==null?3:d);
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3,clamp=clampN,PI=Math.PI;
const K={g:9.81,Kc:.03,Kd:.3,tres:.01,vres:1e-5,cap:.005};
const NM='123456';
let P={x:TAPS.map(t=>t.x),d:TAPS.map(t=>t.d),ang:14,cone:true},PR=profilePts(P);
const SD={run:true,Q:RUNS[0].V/RUNS[0].t,pin:2.5,tilt:0,lm:1,T:20,mode:'n',tubes:true,ideal:true,vec:true,str:true,lab:true,px:73.2,spd:1,synced:true};
let S=Object.assign({},SD),R_=null,tab='p',dsK='orig',selR=0,tw=null;
const Ccol={on:false,done:false,t:0,v0:0,dv:0,target:.001,last:null};let Vt=0,dumping=false;
const dAt=x=>dAtP(PR,x),ip=(a,x)=>ipX(R_,a,x);
const cond=()=>({P,prof:PR,T:S.T,g:K.g,Kc:K.Kc,Kd:K.Kd,run:S.run,Q:S.Q,pin:S.pin,tilt:S.tilt,lm:S.lm});
const cm=[[0,[30,60,230]],[.33,[30,190,90]],[.66,[245,220,40]],[1,[225,40,30]]];
function cmap(t){t=Math.max(0,Math.min(1,t||0));for(let i=1;i<4;i++)if(t<=cm[i][0]){const a=cm[i-1],b=cm[i],u=(t-a[0])/(b[0]-a[0]);return a[1].map((c,k)=>c+(b[1][k]-c)*u)}return cm[3][1]}
const prof=(rn,Re)=>Re<2300?2*(1-rn*rn):1.2245*Math.pow(Math.max(1-rn,0),1/7);
/* ---------- scene ---------- */
const vw=$('vw'),cv=$('c3'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.shadowMap.enabled=true;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));
const sc=new THREE.Scene();sc.background=new THREE.Color(0xcfd8e0);
const cam=new THREE.PerspectiveCamera(45,1.5,.05,60),ct=new THREE.OrbitControls(cam,cv);ct.enableDamping=true;ct.minDistance=.3;ct.maxDistance=12;
const mat=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const LABS=[];
function box(w,h,d,x,y,z,m,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(p||sc).add(o);return o}
function cyl(rt,rb,h,x,y,z,m,p,rx,rz){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m);o.position.set(x,y,z);o.rotation.x=rx||0;o.rotation.z=rz||0;o.castShadow=o.receiveShadow=true;(p||sc).add(o);return o}
function lab(t,w,col){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='rgba(15,25,40,.85)';x.fillRect(0,0,256,64);x.fillStyle=col||'#fff';x.font='bold 26px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,34);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w/4,1);s.renderOrder=20;LABS.push(s);return s}
sc.add(new THREE.HemisphereLight(0xffffff,0x778899,.75));
const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,5,3);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:16});sc.add(dl);
const pl=new THREE.PointLight(0xfff2dd,.5,10);pl.position.set(0,3.8,-1);sc.add(pl);
const steel=mat(0x9aa5b1,.35,.8),wall=mat(0xe9edf1,.9),bench=mat(0x4d5a68,.6,.3);
box(10,.1,8,0,-.05,-.5,mat(0x8f99a3,.8),null);box(10,4.4,.1,0,2.2,-3.05,wall);box(.1,4.4,8,-5,2.2,-.5,wall);box(.1,4.4,8,5,2.2,-.5,wall);
/* laboratory bench with its frame */
box(4.9,.06,1.1,0,.9,-2.3,bench);[[-2.35,-1.8],[2.35,-1.8],[-2.35,-2.8],[2.35,-2.8]].forEach(p=>box(.07,.87,.07,p[0],.435,p[1],steel));box(4.7,.04,.95,0,.25,-2.3,steel);box(4.7,.05,.05,0,.6,-1.78,steel);box(4.7,.05,.05,0,.6,-2.82,steel);box(1.2,.62,.95,-1.5,.56,-2.3,mat(0x6b7785,.6));
(function(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,512);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Bernoulli’s Equation',60,90);x.font='46px sans-serif';x.fillText('p/ρg + v²/2g + z = H',60,190);x.fillText('Q = V/t = A₁v₁ = A₂v₂',60,280);x.font='34px sans-serif';x.fillText('Fluid Mechanics Laboratory: tapered duct',60,380);const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(3.3,2.6,-2.98);sc.add(m)})();
cyl(.04,.04,.5,-4.2,.25,-2.6,mat(0xc62828,.5),null);cyl(.18,.18,.04,-3.2,.5,-1.0,mat(0x333c46),null);cyl(.02,.02,.5,-3.2,.25,-1.0,steel,null);
/* electrical control panel on the wall */
(function(){box(.7,.9,.12,-4.4,1.7,-2.95,mat(0xdfe6ec,.6,.1),null);const c=document.createElement('canvas');c.width=256;c.height=320;const x=c.getContext('2d');x.fillStyle='#223';x.fillRect(0,0,256,320);x.fillStyle='#fff';x.font='bold 26px sans-serif';x.textAlign='center';x.fillText('HYDRAULIC BENCH',128,40);x.fillStyle='#3ecf8e';x.beginPath();x.arc(70,120,22,0,6.3);x.fill();x.fillStyle='#e45';x.beginPath();x.arc(186,120,22,0,6.3);x.fill();x.fillStyle='#fff';x.font='20px sans-serif';x.fillText('RUN',70,170);x.fillText('STOP',186,170);x.fillText('PUMP SUPPLY 230 V',128,260);const m=new THREE.Mesh(new THREE.PlaneGeometry(.62,.78),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(-4.4,1.7,-2.88);sc.add(m);const l=lab('CONTROL PANEL',.5);l.position.set(-4.4,2.4,-2.85);sc.add(l)})();
/* ---------- the Venturi apparatus ---------- */
const AG=new THREE.Group();AG.position.set(0,.93,-2.3);AG.scale.setScalar(2.2);sc.add(AG);const vg=new THREE.Group();AG.add(vg);
box(.5,.012,.22,0,.006,0,steel,AG);cyl(.008,.008,.12,0,.06,0,steel,AG);box(.56,.02,.22,0,.002,-.01,mat(0x3d4955,.6),AG);
(function(){const c=document.createElement('canvas');c.width=500;c.height=1100;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,500,1100);x.font='bold 22px sans-serif';x.textBaseline='middle';for(let k=0;k<=9;k++){const y=1100-(120+100*k);x.strokeStyle='#345';x.lineWidth=2;x.beginPath();x.moveTo(0,y);x.lineTo(500,y);x.stroke();x.fillStyle='#123';x.fillText(k*100,6,y-12);x.fillText(k*100,440,y-12)}x.strokeStyle='#bcc8d4';x.lineWidth=1;for(let y=1100-120;y>0;y-=20){x.beginPath();x.moveTo(0,y);x.lineTo(40,y);x.moveTo(460,y);x.lineTo(500,y);x.stroke()}x.fillStyle='#456';x.font='18px sans-serif';x.fillText('mm of water above the inlet axis',130,1085);const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,1.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(0,.55,-.03);AG.add(m)})();
const wmat=new THREE.MeshPhongMaterial({color:0x4fb3ff,transparent:true,opacity:.62,shininess:80,side:THREE.DoubleSide}),glass=new THREE.MeshPhongMaterial({color:0xcfe8ff,transparent:true,opacity:.2,shininess:120,specular:0xffffff,depthWrite:false,side:THREE.DoubleSide});
const tglass=new THREE.MeshPhongMaterial({color:0xdff0ff,transparent:true,opacity:.28,depthWrite:false}),twater=new THREE.MeshPhongMaterial({color:0x2d86ff,transparent:true,opacity:.85}),pwater=new THREE.MeshPhongMaterial({color:0x2d86ff,transparent:true,opacity:.85}),mkm=new THREE.MeshBasicMaterial({color:0xe53935}),mke=new THREE.MeshBasicMaterial({color:0xffb300});
let VG=[],arrows=[],strl=[],wm=null,lastMode='',hs=[];const tubes=[];
const reg=(o,p)=>{p.add(o);VG.push(o);return o};
const NP=450,pP=new Float32Array(NP*3),pX=[],pR=[],pT=[];for(let i=0;i<NP;i++){pX.push(Math.random()*210);pR.push(Math.sqrt(Math.random())*.92);pT.push(Math.random()*6.283)}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pP,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffffff,size:.0055}));pts.frustumCulled=false;vg.add(pts);
const NSEG=120,TX=[-.1,-.06,-.02,.02,.06,.1,.17],TBASE=.2,TTOP=1.08;
/* the manometer bank: six static tubes and the total-head tube of the probe */
for(let i=0;i<7;i++){const g=new THREE.Group(),gl=new THREE.Mesh(new THREE.CylinderGeometry(.0045,.0045,1,12),tglass),w=new THREE.Mesh(new THREE.CylinderGeometry(.0036,.0036,1,12),i===6?pwater:twater),m=new THREE.Mesh(new THREE.BoxGeometry(.018,.0025,.018),mkm),e=new THREE.Mesh(new THREE.BoxGeometry(.018,.0025,.018),mke),l=lab(i<6?NM[i]:'P',.07);gl.renderOrder=3;g.add(gl,w,m,e,l);g.position.set(TX[i],TBASE,0);AG.add(g);tubes.push({g,gl,w,m,e,l})}
box(.3,.01,.02,-.02,TBASE-.012,-.005,steel,AG);box(.06,.01,.02,.17,TBASE-.012,-.005,steel,AG);
function buildV(){
 VG.forEach(o=>{o.parent.remove(o);o.geometry&&o.geometry.dispose()});VG=[];arrows=[];strl=[];
 const Lmm=P.x[P.x.length-1],Lm=Lmm/1000,n=NSEG;vg.position.set(-Lm/2,.12,0);
 const a=[],b=[];for(let k=0;k<=n;k++){const x=k/n*Lm,r=dAt(x*1000)/2000;a.push(new THREE.Vector2(r,x));b.push(new THREE.Vector2(r+.0035,x))}
 const gw=new THREE.LatheGeometry(a,32);gw.setAttribute('color',new THREE.BufferAttribute(new Float32Array(gw.attributes.position.count*3),3));
 wm=reg(new THREE.Mesh(gw,wmat),vg);wm.rotation.z=-PI/2;const gm=reg(new THREE.Mesh(new THREE.LatheGeometry(b,32),glass),vg);gm.rotation.z=-PI/2;gm.renderOrder=2;
 [0,Lm].forEach(x=>{reg(cyl(.0195,.0195,.012,x,0,0,steel,null,0,PI/2),vg)});
 P.x.forEach((xm,i)=>{const R=P.d[i]/2000;reg(cyl(.0035,.0035,.03,xm/1000,R+.015,0,steel,null),vg)});
 /* total-head probe: a thin tube along the axis, entering through the outlet end */
 const pb=reg(new THREE.Mesh(new THREE.CylinderGeometry(.0009,.0009,1,8),mat(0xb0b8c0,.3,.9)),vg);pb.name='probe';
 const pt=reg(new THREE.Mesh(new THREE.SphereGeometry(.0016,10,10),mat(0xd32f2f,.4,.5)),vg);pt.name='probetip';
 for(let x=5;x<Lmm;x+=10)[-.6,0,.6].forEach(f=>{const ar=new THREE.ArrowHelper(new V3(1,0,0),new V3(),.02,0xffffff,.01,.005);reg(ar,vg);arrows.push({a:ar,x,f})});
 [.3,.7].forEach(f=>[0,1.5708,3.1416,4.7124].forEach(ph=>{const gp=new Float32Array((n+1)*3);for(let k=0;k<=n;k++){const x=k/n*Lm,r=dAt(x*1000)/2000*Math.sqrt(f);gp.set([x,r*Math.cos(ph),r*Math.sin(ph)],k*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(gp,3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array((n+1)*3),3));
  const l=reg(new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true})),vg);strl.push({l,f})}));
 for(let i=0;i<NP;i++)pX[i]=Math.random()*Lmm;
}
function hoses(){hs.forEach(o=>{AG.remove(o);o.geometry.dispose()});hs=[];const Lm=P.x[P.x.length-1]/1000,x0=-Lm/2,th=S.tilt*PI/180,y0=.12;
 const e1=new V3(x0,y0,0),e2=new V3(x0+Lm*Math.cos(th),y0+Lm*Math.sin(th),0),p1=new V3(-.2,.12,0),p2=new V3(.2,.12,0),hm=mat(0x222a33,.8),add=(c,r,m)=>{const o=new THREE.Mesh(new THREE.TubeGeometry(c,16,r,10),m||hm);o.castShadow=true;AG.add(o);hs.push(o)};
 [[p1,e1],[e2,p2]].forEach(([a,b])=>add(new THREE.QuadraticBezierCurve3(a,a.clone().add(b).multiplyScalar(.5),b),.0125));
 /* connecting hoses from every tapping to its tube */
 P.x.forEach((xm,i)=>{const x=xm/1000,R=P.d[i]/2000,tx=x0+x*Math.cos(th)-(R+.007)*Math.sin(th),ty=y0+x*Math.sin(th)+(R+.007)*Math.cos(th),a=new V3(tx,ty,0.004),b=new V3(TX[i],TBASE-.012,0.004),m1=new V3(tx,TBASE+.06+.006*i,.004+.003*i),m2=new V3(TX[i],TBASE+.03,.004);
  add(new THREE.CubicBezierCurve3(a,m1,m2,b),.0017,mat(0x45525f,.7))});
 /* total-head hose from the probe stem to its tube */
 const sx=x0+Lm*Math.cos(th)+.045,a=new V3(sx,y0+Lm*Math.sin(th),.004),b=new V3(TX[6],TBASE-.012,.004);add(new THREE.CubicBezierCurve3(a,new V3(sx+.03,y0+.06,.01),new V3(TX[6],TBASE+.08,.006),b),.0017,mat(0xb26a00,.7))}
/* ---------- bench plumbing ---------- */
const pipeM=new THREE.MeshPhongMaterial({color:0xbfe0f5,transparent:true,opacity:.38,shininess:100,depthWrite:false}),pipes=[];
function pipe(p){const path=new THREE.CurvePath(),vs=p.map(a=>new V3(...a));for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));
 const m=new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*8,.028,12),pipeM);m.renderOrder=2;sc.add(m);for(let i=1;i<vs.length-1;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.028,12,12),pipeM);s.position.copy(vs[i]);sc.add(s)}
 const N=26,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=new THREE.Points(g,new THREE.PointsMaterial({color:0x1565c0,size:.03}));o.frustumCulled=false;sc.add(o);pipes.push({path,len:path.getLength(),o,N,ph:Math.random()})}
const gmat=new THREE.MeshPhongMaterial({color:0xcfe8ff,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
function tankBox(x,w,lbl){const t=box(w,.6,.6,x,1.23,-2.3,gmat);t.renderOrder=2;const l=lab(lbl,.5);l.position.set(x,1.68,-2.3);sc.add(l);return t}
tankBox(-1.55,.8,'SUPPLY TANK (SUMP)');box(.76,.5,.56,-1.55,1.18,-2.3,new THREE.MeshPhongMaterial({color:0x3f8fe0,transparent:true,opacity:.6})).castShadow=false;
/* measuring (volumetric) tank: water level follows the collected volume */
const CT_X=1.55,CT_W=.8,CT_Y0=.95,CT_H=.54;tankBox(CT_X,CT_W,'MEASURING TANK');
const cwater=new THREE.Mesh(new THREE.BoxGeometry(CT_W-.04,1,.56),new THREE.MeshPhongMaterial({color:0x3f8fe0,transparent:true,opacity:.62}));cwater.position.set(CT_X,CT_Y0,-2.3);sc.add(cwater);
(function(){const bf=box(.03,.3,.5,CT_X-.1,CT_Y0+.3,-2.3,mat(0x90a4b4,.5,.4));bf.name='baffle';const l=lab('STILLING BAFFLE',.4);l.position.set(CT_X-.1,CT_Y0+.62,-2.5);sc.add(l)})();
/* sight tube with a graduated scale (0 to the capacity of the tank) */
const SG_X=CT_X+.55,SG_Z=-2.0;cyl(.022,.022,CT_H+.02,SG_X,CT_Y0+CT_H/2,SG_Z,new THREE.MeshPhongMaterial({color:0xdff0ff,transparent:true,opacity:.3,depthWrite:false}),null);
const swater=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1,12),new THREE.MeshPhongMaterial({color:0x2d86ff,transparent:true,opacity:.9}));swater.position.set(SG_X,CT_Y0,SG_Z);sc.add(swater);
const sgScale=(function(){const c=document.createElement('canvas');c.width=160;c.height=540;const x=c.getContext('2d');x.fillStyle='#fafcff';x.fillRect(0,0,160,540);x.strokeStyle='#345';x.fillStyle='#123';x.font='bold 22px sans-serif';x.textBaseline='middle';const cap=K.cap*1000,nL=Math.round(cap);for(let k=0;k<=nL*10;k++){const y=540-k/(nL*10)*540,major=k%10===0,mid=k%5===0;x.lineWidth=major?2:1;x.beginPath();x.moveTo(0,y);x.lineTo(major?44:mid?30:18,y);x.stroke();if(major)x.fillText(k/10+' L',50,Math.min(Math.max(y,14),526))}const m=new THREE.Mesh(new THREE.PlaneGeometry(.16,CT_H),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(SG_X+.1,CT_Y0+CT_H/2,SG_Z);sc.add(m);return m})();
{const l=lab('SIGHT TUBE AND SCALE',.5);l.position.set(SG_X+.05,CT_Y0+CT_H+.18,SG_Z);sc.add(l)}
/* stopwatch display */
const swC=document.createElement('canvas');swC.width=512;swC.height=256;const swX=swC.getContext('2d'),swT=new THREE.CanvasTexture(swC);let swKey='';
const swM=new THREE.Mesh(new THREE.PlaneGeometry(.9,.45),new THREE.MeshBasicMaterial({map:swT}));swM.position.set(CT_X,2.18,-2.3);sc.add(swM);box(.94,.49,.03,CT_X,2.18,-2.33,mat(0x2a3440,.6,.2),null);
{const l=lab('STOPWATCH',.4);l.position.set(CT_X,2.52,-2.3);sc.add(l)}
function drawSW(){const k=[Ccol.t.toFixed(2),(Vt*1000).toFixed(3),(Ccol.dv*1000).toFixed(3),Ccol.on,Ccol.done,S.Q.toExponential(3)].join('|');if(k===swKey)return;swKey=k;const c=swX;c.fillStyle='#10202e';c.fillRect(0,0,512,256);c.fillStyle='#7dd3fc';c.font='bold 26px sans-serif';c.textAlign='left';c.fillText('STOPWATCH',20,36);c.fillStyle=Ccol.on?'#3ecf8e':Ccol.done?'#ffd166':'#e6edf5';c.font='bold 96px ui-monospace,Consolas,monospace';c.textAlign='center';c.fillText(Ccol.t.toFixed(2)+' s',256,130);c.fillStyle='#e6edf5';c.font='28px sans-serif';c.textAlign='left';c.fillText('Tank level '+(Vt*1000).toFixed(3)+' L',20,190);c.fillText('Collected '+(Ccol.dv*1000).toFixed(3)+' L',20,230);c.textAlign='right';c.fillStyle=Ccol.on?'#3ecf8e':'#9fb3c8';c.fillText(Ccol.on?'RUNNING':Ccol.done?'STOPPED':'READY',492,36);swT.needsUpdate=true}
/* pipes: supply tank to flow meter, flow meter to the test section, outlet to the measuring tank, return channel */
pipe([[-1.15,1,-2.3],[-1,1,-2.3]]);pipe([[-1,1.72,-2.3],[-.62,1.72,-2.3],[-.62,1.194,-2.3],[-.44,1.194,-2.3]]);pipe([[.44,1.194,-2.3],[1.15,1.194,-2.3]]);
pipe([[1.9,1,-2.3],[2.35,1,-2.3],[2.35,.3,-2.3],[2.35,.3,-1.26]]);pipe([[2.2,.3,-1.2],[-2.4,.3,-1.2],[-2.4,1.4,-1.2],[-2.4,1.4,-2.3],[-1.95,1.4,-2.3]]);
{const l=lab('RETURN CHANNEL',.45);l.position.set(-1.2,.45,-1.2);sc.add(l)}
const rota=new THREE.Mesh(new THREE.CylinderGeometry(.042,.026,.72,20),new THREE.MeshPhongMaterial({color:0xdff0ff,transparent:true,opacity:.35,depthWrite:false}));rota.position.set(-1,1.36,-2.3);rota.renderOrder=3;sc.add(rota);
const flt=new THREE.Mesh(new THREE.SphereGeometry(.02,16,16),mat(0xd32f2f,.3,.4));sc.add(flt);for(let k=0;k<=5;k++){const r=new THREE.Mesh(new THREE.TorusGeometry(.046,.002,6,20),mat(0x222));r.rotation.x=PI/2;r.position.set(-1,1.06+k*.11,-2.3);sc.add(r)}
cyl(.05,.05,.07,-1,1.0,-2.3,steel,null);cyl(.05,.05,.07,-1,1.72,-2.3,steel,null);{const l=lab('FLOW METER',.34);l.position.set(-1,1.95,-2.3);sc.add(l)}
const valve=new THREE.Mesh(new THREE.SphereGeometry(.06,20,20),mat(0x37474f,.4,.6));valve.position.set(.85,1.194,-2.3);valve.castShadow=true;sc.add(valve);cyl(.012,.012,.1,.85,1.27,-2.3,steel,null);
const wheel=new THREE.Group();wheel.position.set(.85,1.33,-2.3);const tor=new THREE.Mesh(new THREE.TorusGeometry(.065,.01,8,24),mat(0xd32f2f,.5));tor.rotation.x=PI/2;wheel.add(tor,new THREE.Mesh(new THREE.BoxGeometry(.13,.01,.012),mat(0xd32f2f)));sc.add(wheel);{const l=lab('FLOW CONTROL VALVE',.5);l.position.set(.85,1.55,-2.3);sc.add(l)}
const pump=new THREE.Group();pump.position.set(2.35,.3,-1.2);sc.add(pump);cyl(.15,.15,.12,0,0,0,mat(0x1e5fa8,.4,.4),pump,PI/2);cyl(.11,.11,.4,0,0,.26,mat(0x2e7dd1,.5,.3),pump,PI/2);box(.4,.04,.7,0,-.17,.1,steel,pump);const fan=box(.2,.01,.02,0,0,.47,mat(0x222),pump),lamp=new THREE.Mesh(new THREE.SphereGeometry(.025,12,12),new THREE.MeshBasicMaterial({color:0xff3333}));lamp.position.set(0,.14,.3);pump.add(lamp);{const l=lab('CENTRIFUGAL PUMP AND MOTOR',.7);l.position.set(2.35,.75,-1.2);sc.add(l)}
{const l=lab('TEST SECTION (VENTURI)',.6);l.position.set(0,.93+.12*2.2-.4,-1.55);sc.add(l)}
{const l=lab('MANOMETER BANK (h1 to h6) AND TOTAL-HEAD TUBE (P)',1.1);l.position.set(0,.93+1.12*2.2,-2.3);sc.add(l)}
{const l=lab('TOTAL-HEAD (PITOT) PROBE',.55);l.position.set(.32,.93+.2*2.2,-1.9);sc.add(l)}
{const l=lab('FLOW DIRECTION',.4);l.position.set(-.3,.93+.30*2.2,-1.9);sc.add(l);const ar=new THREE.ArrowHelper(new V3(1,0,0),new V3(-.5,.93+.24*2.2,-1.9),.5,0x0b6bcb,.1,.06);sc.add(ar)}

/* ---------- 3D update ---------- */
function update3D(){
 const r=R_,Lm=P.x[P.x.length-1],th=r.th,mode=S.mode,n=NSEG,hh=TTOP-TBASE;vg.rotation.z=th;
 if(mode!==lastMode){wmat.vertexColors=mode!=='n';wmat.color.set(mode==='n'?0x4fb3ff:0xffffff);wmat.needsUpdate=true;lastMode=mode}
 const col=wm.geometry.attributes.color;
 for(let j=0;j<=n;j++){const x=j/n*Lm;const t=mode==='p'?(ip(r.pk,x)-r.pmin)/((r.pmax-r.pmin)||1):mode==='v'?ip(r.V,x)/(r.vmax||1):0,c=cmap(t);for(let i=0;i<=32;i++){const k=(i*(n+1)+j)*3;col.array[k]=c[0]/255;col.array[k+1]=c[1]/255;col.array[k+2]=c[2]/255}}
 col.needsUpdate=true;
 const run=curRunObj(),meas=run?run.run:null;
 tubes.forEach((tb,i)=>{tb.g.visible=S.tubes;if(i<6){const t=r.ti[i],yA=.12+P.x[i]/1000*Math.sin(th),top=yA+r.hr[t],h=clamp(top-TBASE,0,hh);
   tb.gl.scale.y=hh;tb.gl.position.y=hh/2;tb.w.scale.y=Math.max(h,1e-4);tb.w.position.y=h/2;tb.m.position.y=clamp(yA+r.hid[t]-TBASE,0,hh);tb.m.visible=S.ideal;
   const sh=meas&&meas.sh[i]!=null?meas.sh[i]:null;tb.e.visible=sh!=null;if(sh!=null)tb.e.position.y=clamp(.12+sh-TBASE,0,hh);tb.l.position.y=hh+.04}
  else{const H=pitotHead(r,S.px),h=clamp(.12+H-TBASE,0,hh);tb.gl.scale.y=hh;tb.gl.position.y=hh/2;tb.w.scale.y=Math.max(h,1e-4);tb.w.position.y=h/2;tb.m.position.y=clamp(.12+r.H0-TBASE,0,hh);tb.m.visible=S.ideal;
   const pv=meas&&meas.pit!=null?meas.pit:null;tb.e.visible=pv!=null;if(pv!=null)tb.e.position.y=clamp(.12+pv-TBASE,0,hh);tb.l.position.y=hh+.04}});
 const pb=vg.children.find(o=>o.name==='probe'),pt=vg.children.find(o=>o.name==='probetip');
 if(pb&&pt){const xp=S.px/1000,len=Lm+.045-xp;pb.rotation.z=-PI/2;pb.scale.y=Math.max(len,1e-3);pb.position.set(xp+len/2,0,0);pt.position.set(xp,0,0)}
 const um=r.vmax*1.2245||1;
 arrows.forEach(o=>{const d=dAt(o.x),v=ip(r.V,o.x),u=v*prof(Math.abs(o.f),v*d/1000/r.nu);o.a.visible=S.vec&&r.Q>0;o.a.position.set(o.x/1000,o.f*d/2000,0);if(r.Q>0){o.a.setLength(.006+.045*u/um,.012,.006);const c=cmap(u/um);o.a.setColor(new THREE.Color(c[0]/255,c[1]/255,c[2]/255))}});
 strl.forEach(s=>{s.l.visible=S.str&&r.Q>0;const ca=s.l.geometry.attributes.color;for(let k=0;k<=n;k++){const x=k/n*Lm,v=ip(r.V,x),c=cmap(v*prof(Math.sqrt(s.f),v*dAt(x)/1000/r.nu)/um);ca.array.set([c[0]/255,c[1]/255,c[2]/255],k*3)}ca.needsUpdate=true});
 updTank()}
function updTank(){const h=clamp(Vt/K.cap,0,1)*CT_H;cwater.scale.y=Math.max(h,1e-4);cwater.position.y=CT_Y0+h/2;swater.scale.y=Math.max(h,1e-4);swater.position.y=CT_Y0+h/2}
/* ---------- CFD-style panel ---------- */
const CW=900,CHH=268,DH=226,cx=$('cfd').getContext('2d'),off=document.createElement('canvas');off.width=CW;off.height=DH;const octx=off.getContext('2d');let cs=1,yk=1,CF={},cp=[];
for(let i=0;i<140;i++)cp.push({x:Math.random()*210,f:Math.random()*1.9-.95});
function buildCFD(){const r=R_,Lm=P.x[P.x.length-1];cs=CW/Lm;yk=.46*DH/(Math.max(...P.d)/2*cs);const im=octx.createImageData(CW,DH),a=im.data,um=r.vmax*1.2245||1,isP=S.mode==='p';
 for(let px=0;px<CW;px++){const x=(px+.5)/cs,d=dAt(x),R=d/2,v=ip(r.V,x),p=ip(r.pk,x),Re=v*d/1000/r.nu;for(let py=0;py<DH;py++){const rr=Math.abs(py+.5-DH/2)/(cs*yk);if(rr>R)continue;const c=cmap(isP?(p-r.pmin)/((r.pmax-r.pmin)||1):v*prof(rr/R,Re)/um),k=(py*CW+px)*4;a[k]=c[0];a[k+1]=c[1];a[k+2]=c[2];a[k+3]=255}}
 octx.putImageData(im,0,0);CF={isP,lo:isP?r.pmin:0,hi:isP?r.pmax:um}}
function drawCFD(dt){const c=cx,r=R_,Lm=P.x[P.x.length-1],cy=DH/2,um=r.vmax*1.2245||1;c.fillStyle='#17212d';c.fillRect(0,0,CW,CHH);c.drawImage(off,0,0);c.lineWidth=1;
 if(S.str&&r.Q>0){c.strokeStyle='rgba(255,255,255,.7)';[.08,.25,.45,.65,.85].forEach(f=>[-1,1].forEach(sg=>{c.beginPath();for(let px=0;px<=CW;px+=6){const y=cy+sg*Math.sqrt(f)*dAt(px/cs)/2*cs*yk;px?c.lineTo(px,y):c.moveTo(px,y)}c.stroke()}))}
 c.strokeStyle='#fff';c.lineWidth=2;[-1,1].forEach(sg=>{c.beginPath();for(let px=0;px<=CW;px+=4){const y=cy+sg*dAt(px/cs)/2*cs*yk;px?c.lineTo(px,y):c.moveTo(px,y)}c.stroke()});
 if(S.vec&&r.Q>0){c.strokeStyle='#000';c.fillStyle='#000';c.lineWidth=1.2;for(let px=28;px<CW;px+=44){const x=px/cs,d=dAt(x),v=ip(r.V,x);[-.8,-.4,0,.4,.8].forEach(f=>{const u=v*prof(Math.abs(f),v*d/1000/r.nu),L=2+36*u/um,y=cy+f*d/2*cs*yk;c.beginPath();c.moveTo(px,y);c.lineTo(px+L,y);c.stroke();c.beginPath();c.moveTo(px+L+5,y);c.lineTo(px+L-1,y-3);c.lineTo(px+L-1,y+3);c.fill()})}}
 if(r.Q>0){c.fillStyle='#fff';cp.forEach(o=>{const d=dAt(o.x),v=ip(r.V,o.x);o.x+=v*prof(Math.abs(o.f),v*d/1000/r.nu)*dt*.06*1000;if(o.x>Lm){o.x=0;o.f=Math.random()*1.9-.95}c.beginPath();c.arc(o.x*cs,cy+o.f*d/2*cs*yk,2,0,6.283);c.fill()})}
 /* probe tip */
 {const px=S.px*cs;c.strokeStyle='#ffb300';c.lineWidth=2;c.beginPath();c.moveTo(px,cy-8);c.lineTo(px,cy+8);c.stroke()}
 c.font='12px sans-serif';c.textAlign='center';P.x.forEach((x,i)=>{const px=x*cs,vv=r.V[r.ti[i]];c.strokeStyle='rgba(255,255,255,.35)';c.setLineDash([3,4]);c.lineWidth=1;c.beginPath();c.moveTo(px,18);c.lineTo(px,DH);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.fillText(NM[i],clamp(px,12,CW-12),12);c.fillText(CF.isP?r.pk[r.ti[i]].toFixed(1)+' kPa':vv.toFixed(2)+' m/s',clamp(px,24,CW-24),DH-4)});
 for(let i=0;i<300;i++){const q=cmap(i/299);c.fillStyle='rgb('+(q[0]|0)+','+(q[1]|0)+','+(q[2]|0)+')';c.fillRect(20+i,DH+12,1,14)}
 c.fillStyle='#e6edf5';c.textAlign='left';const u=CF.isP?' kPa (gauge)':' m/s';c.fillText(CF.lo.toFixed(2),20,DH+40);c.textAlign='right';c.fillText(CF.hi.toFixed(2)+u,320,DH+40);c.textAlign='left';c.fillText((CF.isP?'Static pressure':'Velocity')+': blue low, green medium, yellow higher, red highest   |   simplified CFD-style view, not validated CFD',340,DH+24)}

/* ---------- data sets ---------- */
const ORIGR=RUNS.map(r=>({V:r.V,t:r.t,pit:r.pit,sh:r.sh.slice(),rep:{Qr:r.Qr,v:r.v,dh:r.dh,th:r.th}}));
const DS={orig:ORIGR,work:ORIGR.map(r=>({V:r.V,t:r.t,pit:r.pit,sh:r.sh.slice()})),sess:[]};
const DSN={orig:'Original report data: locked, exactly as printed in the report (volume collected, time, static heads, velocities, heads and the Pitot reading), with the recalculated values beside them.',work:'Student experimental data: editable copy of the report readings. Change the volume, the time, the static heads and the Pitot reading; Q = V / t, the velocities, the heads and the errors are calculated from them.',sess:'Live virtual experiment data: readings recorded from the virtual bench (Record these readings).'};
const dia=()=>dsK==='orig'?TAPS.map(t=>t.d):P.d,xt=()=>dsK==='orig'?TAPS.map(t=>t.x):P.x;
function curRunObj(){const a=DS[dsK];if(!a||!a.length)return null;const i=clamp(selR,0,a.length-1),run=a[i];return{run,rc:runCalc(run,dia(),K.g),i}}
const fx=(v,d)=>v==null||!isFinite(v)?'—':v.toFixed(d);
let msgT=0;function msg(t){$('msg').textContent=t;msgT=6}
function loadRun(){const o=curRunObj();if(!o)return;const f=fitRun(o.run,o.rc,cond());S.run=true;S.Q=f.Q;if(o.run.sh[0]!=null)S.pin=clamp(f.pin,.5,9);S.tilt=0;S.lm=f.lm;S.synced=true;$('fV').value=+(o.run.V*1000).toFixed(4);$('fT').value=+o.run.t.toFixed(3)}
/* ---------- validation notes about the report ---------- */
function dataNotes(){const g=9.81,A=TAPS.map(t=>Math.PI*t.d*t.d/4e6),n=[],R=RUNS;
 const Q=R.map(r=>r.V/r.t),dq=R.map((r,i)=>(r.Qr-Q[i])/Q[i]*100);
 n.push('<b>Flow rate.</b> The report collects V = 0.001 m³ in '+R.map(r=>r.t).join(', ')+' s, which gives Q = V / t = '+Q.map(q=>(q*1e4).toFixed(4)).join(', ')+' ×10⁻⁴ m³/s. The flow rates printed in the report ('+R.map(r=>(r.Qr*1e4).toFixed(2)).join(', ')+' ×10⁻⁴) are '+dq.map(x=>Math.abs(x).toFixed(2)).join(', ')+' % lower: they are the values cut to three figures, not rounded. The velocity columns were calculated from these printed values (the recalculation with them reproduces every reported velocity within 0.05 %), so with the exact V / t the velocities are 0.5 to 0.9 % higher than printed. Both are shown side by side in the table.');
 const dhm=Math.max(...R.map(r=>Math.max(...r.v.map((v,i)=>Math.abs(v*v/(2*g)-r.dh[i]))))),thm=Math.max(...R.map(r=>Math.max(...r.sh.map((s,i)=>Math.abs(s+r.dh[i]-r.th[i])))));
 n.push('<b>Areas, dynamic and total heads.</b> The areas π D² / 4 reproduce the printed areas (490.9, 151.7, 109.4, 89.90, 78.50 and 490.9 mm²). The dynamic heads agree with v² / 2g to within '+(dhm*1000).toFixed(2)+' mm and the total heads are static head plus dynamic head to within '+(thm*1000).toFixed(2)+' mm.');
 const l=R.map(r=>r.th[0]-r.th[5]),ds=R.map(r=>r.sh[0]-r.sh[5]);
 n.push('<b>Sixth tap.</b> Tap 6 has the same diameter as tap 1 and so the same velocity and dynamic head (e.g. 0.2138 m/s and 0.00233 m in run 1), but its static head is lower: '+ds.map(x=>(x*1000).toFixed(0)).join(', ')+' mm lower than tap 1 in runs 1 to 5. This is the head lost between the two taps, '+l.map(x=>(x*1000).toFixed(0)).join(', ')+' mm of total head ('+R.map((r,i)=>(l[i]/r.th[0]*100).toFixed(0)).join(', ')+' % of the inlet total head). The values are kept as printed. The loss is more than the loss of a sudden expansion would give: it is '+R.map((r,i)=>(l[i]/((r.v[4]-r.v[5])**2/(2*g))).toFixed(2)).join(', ')+' times (v₅ − v₆)² / 2g, so part of the lost head is probably in the manometer readings of the last tap or in the diffuser’s flow separation.');
 const sp=R.map(r=>(Math.max(...r.th.slice(0,5))-Math.min(...r.th.slice(0,5)))*1000);
 n.push('<b>Total head is not constant.</b> Between taps 1 and 5 the total head varies by '+sp.map(x=>x.toFixed(0)).join(', ')+' mm in runs 1 to 5. In runs 2 and 3 it falls by about 40 mm along the converging part, which is a large loss for a short smooth contraction. In run 5 it rises above the inlet value by up to '+(Math.max(...R[4].th.slice(1,5).map(x=>x-R[4].th[0]))*1000).toFixed(0)+' mm, which an energy-conserving flow cannot do; a rise of this size is a reading error of the manometers (±1 to 2 mm in each static head) and of the flow rate. The conclusion of the report (“the total head remains constant”) holds for run 1 to within 10 mm and does not hold as stated for the other runs.');
 n.push('<b>Pitot probe.</b> One total-head reading is printed for each run, beside tap 4: '+R.map(r=>r.pit).join(', ')+' m. The report does not state where the probe was. It differs from the total head at tap 4 by '+R.map(r=>((r.pit-r.th[3])*1000>=0?'+':'')+((r.pit-r.th[3])*1000).toFixed(1)).join(', ')+' mm. Runs 4 and 5 have the same Pitot reading and the same static head at tap 1 (0.295 m) although their flow rates differ by about 4 %; the manometer scale limit is not stated.');
 const a1=2*Math.atan((13.9-10.7)/12.9/2)*180/Math.PI,a2=2*Math.atan(15/60.4/2)*180/Math.PI;
 n.push('<b>Taper angle.</b> The tap diameters from tap 2 to tap 4 lie on a straight cone of '+a1.toFixed(1)+'° included angle, and the diverging part from the throat (tap 5, 10 mm) to tap 6 (25 mm) has '+a2.toFixed(1)+'°, so the 14° of the report is the included angle of both cones. The 3D model and the flow field use these cones (with the 25 mm bore up to about x = 15 mm and the 10 mm throat from about x = 76 mm to the tap 5) instead of straight lines between the taps.');
 n.push('<b>Not stated in the report.</b> The temperature of the water, the position of the Pitot probe and the readings of the 10 mm total-head traverse are not given; the temperature is assumed to be 20 °C and the probe is placed beside tap 4. The report states the volume collected as 0.001 m³ in every run, so the flow rate differs from run to run only through the time.');
 return n}
function stats(rows,dia_){const out=rows.map(r=>runCalc(r,dia_,K.g));return out}
/* ---------- tables ---------- */
function inp(ed,i,f,v,step){return ed?'<td><input type="number" step="'+(step||'any')+'" data-i="'+i+'" data-f="'+f+'" value="'+(v==null?'':v)+'"></td>':'<td>'+(v==null||v===''?'—':v)+'</td>'}
function renderA(){const o=curRunObj(),ed=dsK==='work',iso=dsK==='orig';
 if(!o){$('thA').innerHTML='';$('tbA').innerHTML='<tr><td style="text-align:left;color:var(--mu)">No readings yet. Collect a volume and press Record these readings.</td></tr>';return}
 const run=o.run,rc=o.rc,rep=run.rep,X=xt(),D=dia();
 $('thA').innerHTML='<tr><th>Tap</th><th>x (mm)</th><th>D (mm)</th><th>A (mm²)</th><th>Static head h (mm)</th>'+(iso?'<th>v reported (m/s)</th>':'')+'<th>v = Q / A (m/s)</th>'+(iso?'<th>v − v reported (%)</th><th>v² / 2g reported (mm)</th>':'')+'<th>v² / 2g (mm)</th>'+(iso?'<th>H reported (mm)</th>':'')+'<th>H = h + v² / 2g (mm)</th><th>Ideal Bernoulli h (mm)</th><th>Error of h (%)</th></tr>';
 $('tbA').innerHTML=D.map((d,i)=>'<tr><td>'+NM[i]+'</td><td>'+X[i]+'</td><td>'+d+'</td><td>'+(rc.A[i]*1e6).toFixed(1)+'</td>'+(ed?inp(true,o.i,'sh'+i,run.sh[i]==null?'':+(run.sh[i]*1000).toFixed(1),'0.5'):'<td>'+fx(run.sh[i]*1000,1)+'</td>')+(iso?'<td>'+rep.v[i]+'</td>':'')+'<td><b>'+rc.v[i].toFixed(4)+'</b></td>'+(iso?'<td>'+((rep.v[i]-rc.v[i])/rc.v[i]*100).toFixed(2)+'</td><td>'+(rep.dh[i]*1000).toFixed(2)+'</td>':'')+'<td>'+(rc.dh[i]*1000).toFixed(2)+'</td>'+(iso?'<td>'+(rep.th[i]*1000).toFixed(1)+'</td>':'')+'<td><b>'+fx(rc.th[i]==null?null:rc.th[i]*1000,1)+'</b></td><td>'+fx(rc.idl[i]==null?null:rc.idl[i]*1000,1)+'</td><td>'+fx(rc.err[i],2)+'</td></tr>').join('')+
 '<tr><td colspan="4">Total head from the Pitot probe (mm)</td>'+(ed?inp(true,o.i,'pit',run.pit==null?'':+(run.pit*1000).toFixed(1),'0.5'):'<td>'+fx(run.pit==null?null:run.pit*1000,1)+'</td>')+'<td colspan="9" style="text-align:left;color:var(--mu)">'+(run.pit!=null&&rc.th[3]!=null?'Pitot − H at tap 4 = '+((run.pit-rc.th[3])*1000).toFixed(1)+' mm':'')+'</td></tr>';
 document.querySelectorAll('#tbA input').forEach(el=>el.onchange=()=>editRun(el))}
function editRun(el){const r=DS.work[+el.dataset.i],f=el.dataset.f,v=parseFloat(el.value);
 if(f==='V'){if(!(v>=.01&&v<=5)){renderAll();return}r.V=v/1000}else if(f==='t'){if(!(v>=.5&&v<=600)){renderAll();return}r.t=v}
 else if(f==='pit'){r.pit=el.value===''?null:v/1000}else if(f[0]==='s'){if(el.value===''||!(v>=-200&&v<=1200)){renderAll();return}r.sh[+f.slice(2)]=v/1000}
 if(+el.dataset.i===selR&&dsK==='work')loadRun();renderAll()}
function renderB(){const D=DS[dsK],ed=dsK==='work',iso=dsK==='orig',dd=dia();
 $('thB').innerHTML='<tr><th>Run</th><th>Volume V (L)</th><th>V (m³)</th><th>Time t (s)</th><th>Q = V / t (m³/s)</th>'+(iso?'<th>Q reported (m³/s)</th><th>Q reported − Q (%)</th>':'')+'<th>Q (L/s)</th><th>Q (L/min)</th><th>v at tap 1 (m/s)</th><th>v at the throat (m/s)</th><th>Re at tap 1</th><th>Re at the throat</th><th>Head loss H₁ − H₆ (mm)</th>'+(ed||dsK==='sess'?'<th></th>':'')+'</tr>';
 const nu=fluidAt(S.T).nu;
 $('tbB').innerHTML=D.length?D.map((r,i)=>{const c=runCalc(r,dd,K.g),it=dd.indexOf(Math.min(...dd)),rl=r.rep?r.rep.th:c.th,loss=rl[0]!=null&&rl[5]!=null?(rl[0]-rl[5])*1000:null;
  return'<tr data-r="'+i+'"'+(i===selR?' class="sel"':'')+'><td>'+(i+1)+'</td>'+(ed?inp(true,i,'V',+(r.V*1000).toFixed(4),'0.01'):'<td>'+(r.V*1000).toFixed(3)+'</td>')+'<td>'+r.V.toFixed(6)+'</td>'+(ed?inp(true,i,'t',r.t,'0.01'):'<td>'+r.t+'</td>')+'<td><b>'+c.Q.toExponential(4)+'</b></td>'+(iso?'<td>'+r.rep.Qr.toExponential(2)+'</td><td>'+((r.rep.Qr-c.Q)/c.Q*100).toFixed(2)+'</td>':'')+'<td>'+(c.Q*1000).toFixed(4)+'</td><td>'+(c.Q*60000).toFixed(3)+'</td><td>'+c.v[0].toFixed(4)+'</td><td>'+c.v[it].toFixed(4)+'</td><td>'+Math.round(c.v[0]*dd[0]/1000/nu)+'</td><td>'+Math.round(c.v[it]*dd[it]/1000/nu)+'</td><td>'+fx(loss,1)+'</td>'+(ed||dsK==='sess'?'<td>'+(D.length>1?'<button data-del="'+i+'">✕</button>':'')+'</td>':'')+'</tr>'}).join(''):'<tr><td colspan="14" style="text-align:left;color:var(--mu)">No readings yet.</td></tr>';
 document.querySelectorAll('#tbB tr[data-r]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;selR=+tr.dataset.r;loadRun();renderAll()});
 document.querySelectorAll('#tbB input').forEach(el=>el.onchange=()=>editRun(el));
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);selR=clamp(selR,0,Math.max(0,D.length-1));if(D.length)loadRun();renderAll()});
 $('toolB').innerHTML=ed?'<button id="aR">Add a run (copy of the selected run)</button><button id="rR">Restore the report readings</button>':dsK==='sess'?'<button id="xR">Clear the live readings</button>':'';
 if(ed){$('aR').onclick=()=>{const s=D[selR]||D[0];D.push({V:s.V,t:s.t,pit:s.pit,sh:s.sh.slice()});selR=D.length-1;loadRun();renderAll()};$('rR').onclick=()=>{DS.work=ORIGR.map(r=>({V:r.V,t:r.t,pit:r.pit,sh:r.sh.slice()}));selR=0;loadRun();renderAll()}}
 if(dsK==='sess')$('xR').onclick=()=>{D.length=0;selR=0;renderAll()};
 const cs=D.map(r=>runCalc(r,dd,K.g)),qs=cs.map(c=>c.Q),m=qs.length?qs.reduce((a,b)=>a+b,0)/qs.length:null,kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 const mr=iso?RUNS.reduce((a,r)=>a+r.Qr,0)/RUNS.length:null;
 $('stats').innerHTML=kv('Runs',D.length)+kv('Mean Q = V / t',m==null?'—':m.toExponential(5)+' m³/s')+(iso?kv('Mean of the printed Q values',mr.toExponential(5)+' m³/s')+kv('Printed mean / mean V / t',(mr/m*100).toFixed(2)+' %'):'')+kv('Smallest to largest Q',qs.length?Math.min(...qs).toExponential(3)+' to '+Math.max(...qs).toExponential(3):'—')+kv('Variation between runs',qs.length?((Math.max(...qs)-Math.min(...qs))/m*100).toFixed(1)+' %':'—')+kv('Mean Q (L/s | L/min)',m==null?'—':(m*1000).toFixed(4)+' | '+(m*60000).toFixed(3));
 $('valid').innerHTML=dsK==='orig'?'<h3>Data notes on the report readings</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
/* ---------- dashboard ---------- */
function dash(){const r=R_,t=r.ti,it=P.d.indexOf(Math.min(...P.d)),ie=t.length-1,f=(v,d)=>v.toFixed(d),k=r.k,hl=r.hL[r.hL.length-1],Q=r.Q,o=curRunObj();
 const rows=[['Flow rate Q',Q.toExponential(3)+' m³/s | '+f(Q*1000,4)+' L/s | '+f(Q*60000,3)+' L/min'],['Run time (stopwatch)',f(Ccol.t,2)+' s'+(Ccol.on?' (running)':Ccol.done?' (stopped)':'')],['Collected volume (this run | level of the tank)',f(Ccol.dv*1000,3)+' L | '+f(Vt*1000,3)+' L'],['Flow rate from the last reading, V / t',Ccol.last?Ccol.last.Q.toExponential(4)+' m³/s ('+f(Ccol.last.V*1000,3)+' L in '+f(Ccol.last.t,2)+' s)':'— (press Collect)'],
 ['Velocity at taps 1 to 6',r.V[t[0]].toFixed(3)+' | '+t.slice(1).map(j=>r.V[j].toFixed(3)).join(' | ')+' m/s'],['Static pressure at taps 1 to 6',t.map(j=>r.pk[j].toFixed(3)).join(' | ')+' kPa'],['Pressure head p / ρg',t.map(j=>(r.hr[j]*1000).toFixed(0)).join(' | ')+' mm'],['Dynamic head v² / 2g',t.map(j=>(r.hv[j]*1000).toFixed(1)).join(' | ')+' mm'],['Total head (real)',t.map(j=>((r.H0-r.hL[j])*1000).toFixed(0)).join(' | ')+' mm (ideal '+f(r.H0*1000,0)+')'],
 ['Reynolds number, tap 1 | throat',Math.round(r.Re[t[0]])+' | '+Math.round(r.Re[t[it]])],['Friction factor f, tap 1 | throat',f(r.ff[t[0]],4)+' | '+f(r.ff[t[it]],4)],['Head loss, tap 1 to tap 6 (friction + local)',f(hl*1000,2)+' mm ('+f(hl*k,3)+' kPa); friction part '+f(r.hF[r.hF.length-1]*1000,2)+' mm'],['Total head at the probe, x = '+S.px+' mm',f(pitotHead(r,S.px)*1000,1)+' mm'],['Water',f(S.T,1)+' °C, ρ = '+f(r.rho,1)+' kg/m³, ν = '+(r.nu*1e6).toFixed(4)+' mm²/s'],['Minimum absolute pressure',f(r.pmin+101.325,2)+' kPa (vapour pressure '+r.Pv.toFixed(2)+' kPa)']];
 if(o&&o.run.sh[0]!=null)rows.push(['Run '+(o.i+1)+' ('+DSN[dsK].split(':')[0]+'): Q = V / t',o.rc.Q.toExponential(4)+' m³/s']);
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 const neg=r.hr.findIndex((h,i)=>t.includes(i)&&h<0),w=$('warn');
 if(r.cav){w.className='bad';w.textContent='Absolute pressure below the vapour pressure: cavitation would occur; the model is not valid.'}
 else if(neg>=0){w.className='bad';w.textContent='Negative gauge head at tap '+NM[t.indexOf(neg)]+': the tube would draw in air. Raise the inlet pressure or lower the flow.'}else{w.className='';w.textContent='All tap pressures are above atmospheric; the model is within range.'}
 $('hQ').textContent=f(Q*1000,4)+' L/s';$('hV1').textContent=f(r.V[t[0]],3)+' m/s';$('hVt').textContent=f(r.V[t[it]],3)+' m/s';$('hHt').textContent=f(r.hr[t[it]]*1000,0)+' mm';$('hL').textContent=f(hl*1000,1)+' mm';
 $('runtag').textContent='Run time '+Ccol.t.toFixed(2)+' s';
 $('hnote').textContent=S.synced&&o?'Bench set to run '+(o.i+1)+' of the selected data set':'Bench settings changed by hand';
 $('fkv').innerHTML=[['Q (m³/s)',Q.toExponential(4)],['Q (L/s)',(Q*1000).toFixed(4)],['Q (L/min)',(Q*60000).toFixed(3)],['v at tap 1 (m/s)',r.V[t[0]].toFixed(4)],['v at the throat (m/s)',r.V[t[it]].toFixed(4)]].map(a=>'<div><span>'+a[0]+'</span><b>'+a[1]+'</b></div>').join('');
 const L=Ccol.last;$('ckv').innerHTML=[['Stopwatch (s)',Ccol.t.toFixed(2)],['Level at the start (L)',(Ccol.v0*1000).toFixed(3)],['Level now (L)',(Vt*1000).toFixed(3)],['Collected (L)',(Ccol.dv*1000).toFixed(3)],['Q = V / t from the last reading',L?L.Q.toExponential(4)+' m³/s':'—']].map(a=>'<div><span>'+a[0]+'</span><b>'+a[1]+'</b></div>').join('')}
/* live station table */
function stationTable(){const r=R_,k=r.k;$('thS').innerHTML='<tr>'+['Tap','x mm','D mm','A mm²','v m/s','v² / 2g mm','p ideal kPa','p real kPa','h ideal mm','h real mm','z mm','H ideal mm','H real mm','Bench reading mm','Deviation from ideal %'].map(h=>'<th>'+h+'</th>').join('')+'</tr>';
 $('tbS').innerHTML=r.ti.map((t,i)=>{const hi=r.hid[t]*1000,e=r.exp[i],dv=hi?(e-hi)/Math.abs(hi)*100:0,v=[NM[i],P.x[i],P.d[i],(r.A[t]*1e6).toFixed(1),r.V[t].toFixed(3),(r.hv[t]*1000).toFixed(1),r.pik[t].toFixed(3),r.pk[t].toFixed(3),hi.toFixed(1),(r.hr[t]*1000).toFixed(1),(r.z[t]*1000).toFixed(1),(r.H0*1000).toFixed(1),((r.H0-r.hL[t])*1000).toFixed(1),e,dv.toFixed(2)];return'<tr>'+v.map(a=>'<td>'+a+'</td>').join('')+'</tr>'}).join('')}
/* ---------- charts ---------- */
const TN={p:'Pressure vs distance',v:'Velocity vs distance',hs:'Static head vs distance',hd:'Dynamic head vs distance',ht:'Total head vs distance',cmp:'Ideal vs experimental head',q:'Flow rate by run',vt:'Volume vs time'};
$('tabs').innerHTML=Object.keys(TN).map(k=>'<button data-t="'+k+'" class="'+(k==='p'?'on':'')+'">'+TN[k]+'</button>').join('');
Chart.defaults.color='#7f8fa0';Chart.defaults.borderColor='rgba(128,140,155,.3)';
const CH=new Chart($('ch'),{type:'scatter',data:{datasets:[]},options:{animation:false,maintainAspectRatio:false,parsing:false,scales:{x:{type:'linear',title:{display:true,text:'Distance along the test section x (mm)'}},y:{title:{display:true,text:''}}},plugins:{legend:{position:'bottom'}}}});
function chart(){const r=R_,k=r.k,xs=r.xs,L=a=>xs.map((x,i)=>({x,y:a[i]})),o=curRunObj(),run=o?o.run:null,rc=o?o.rc:null,rep=run?run.rep:null,X=xt(),T=tab,ds=[];
 const tp=f=>X.map((x,i)=>({x,y:f(i)})).filter(p=>p.y!=null&&isFinite(p.y)),hm=a=>a.map(v=>v*1000),nm=o?'Measured, run '+(o.i+1)+' ('+(dsK==='orig'?'report':dsK==='work'?'student':'live bench')+')':'Measured';
 const st={ideal:{borderColor:'#4aa3ff',borderDash:[6,4],pointRadius:0,borderWidth:2},real:{borderColor:'#2fbf7f',pointRadius:0,borderWidth:2},exp:{showLine:false,backgroundColor:'#ff9f1c',pointRadius:5},exp2:{showLine:false,backgroundColor:'#b57bff',pointStyle:'triangle',pointRadius:5}};
 const add=(l,d,s,ex)=>ds.push(Object.assign({label:l,data:d},st[s],ex||{}));let yl,xl='Distance along the test section x (mm)',nt='';
 if(T==='p'){yl='Pressure (kPa, gauge)';add('Ideal Bernoulli',L(r.pik),'ideal');add('Real (with losses)',L(r.pk),'real');if(run)add(nm,tp(i=>run.sh[i]==null?null:run.sh[i]*r.rho*K.g/1000),'exp')}
 else if(T==='v'){yl='Velocity (m/s)';add('Continuity v = Q / A',L(r.V),'real');if(run){if(rep)add('Reported',tp(i=>rep.v[i]),'exp2');add(rep?'Recalculated from V / t':nm,tp(i=>rc.v[i]),'exp')}}
 else if(T==='hs'){yl='Static head (mm of water)';add('Ideal Bernoulli',L(hm(r.hid)),'ideal');add('Real (with losses)',L(hm(r.hr)),'real');if(run)add(nm,tp(i=>run.sh[i]==null?null:run.sh[i]*1000),'exp')}
 else if(T==='hd'){yl='Dynamic head v² / 2g (mm of water)';add('v² / 2g of the model',L(hm(r.hv)),'real');if(run){if(rep)add('Reported',tp(i=>rep.dh[i]*1000),'exp2');add(rep?'Recalculated from V / t':nm,tp(i=>rc.dh[i]*1000),'exp')}}
 else if(T==='ht'){yl='Total head (mm of water)';add('Ideal (constant)',L(xs.map(()=>r.H0*1000)),'ideal');add('Real (falls with the losses)',L(hm(r.hL.map(h=>r.H0-h))),'real');if(run){if(rep)add('Reported total head',tp(i=>rep.th[i]*1000),'exp2');add(rep?'Recalculated total head':nm,tp(i=>rc.th[i]==null?null:rc.th[i]*1000),'exp');if(run.pit!=null)add('Pitot reading (printed beside tap 4)',[{x:X[3],y:run.pit*1000}],'exp',{backgroundColor:'#d32f2f',pointStyle:'rectRot',pointRadius:7})}add('Probe of the bench',[{x:S.px,y:pitotHead(r,S.px)*1000}],'exp',{backgroundColor:'#00897b',pointStyle:'star',pointRadius:8})}
 else if(T==='cmp'){yl='Static head (mm of water)';if(run){add('Ideal Bernoulli from tap 1',tp(i=>rc.idl[i]==null?null:rc.idl[i]*1000),'ideal',{showLine:true,pointRadius:4});add(nm,tp(i=>run.sh[i]==null?null:run.sh[i]*1000),'exp')}else add('Ideal Bernoulli (bench)',L(hm(r.hid)),'ideal')}
 else if(T==='q'){xl='Run';yl='Flow rate (×10⁻⁴ m³/s)';const D=DS[dsK],dd=dia();add('Q = V / t',D.map((r_,i)=>({x:i+1,y:runCalc(r_,dd,K.g).Q*1e4})),'real',{showLine:true,pointRadius:5});if(dsK==='orig')add('Q printed in the report',D.map((r_,i)=>({x:i+1,y:r_.rep.Qr*1e4})),'exp2');nt='The printed flow rates are the values of V / t cut to three figures.'}
 else{xl='Time (s)';yl='Volume collected (L)';const D=DS[dsK];D.forEach((r_,i)=>add('Run '+(i+1)+': Q = '+(r_.V/r_.t*1000).toFixed(4)+' L/s',[{x:0,y:0},{x:r_.t,y:r_.V*1000}],'real',{showLine:true,pointRadius:4,borderColor:['#4aa3ff','#2fbf7f','#ff9f1c','#b57bff','#e0457b','#00897b','#8d6e63','#607d8b'][i%8],backgroundColor:['#4aa3ff','#2fbf7f','#ff9f1c','#b57bff','#e0457b','#00897b','#8d6e63','#607d8b'][i%8]}));if(Ccol.t>0)add('Present collection on the bench',[{x:0,y:0},{x:Ccol.t,y:Ccol.dv*1000}],'ideal',{showLine:true,pointRadius:3,borderColor:'#d32f2f'});nt='The slope of each line is the flow rate Q = V / t.'}
 CH.data.datasets=ds;CH.options.scales.y.title.text=yl;CH.options.scales.x.title.text=xl;CH.options.scales.x.min=T==='q'?.5:0;CH.options.scales.x.max=T==='q'?Math.max(DS[dsK].length,1)+.5:undefined;CH.update('none');
 $('chnote').textContent=(T==='q'||T==='vt'?'':'Curves: model of the bench at the present settings. Points: '+(run?nm:'no readings in this data set')+'. ')+nt;
 $('cmpTxt').innerHTML=T==='cmp'&&run?'<table><tr><th>Tap</th><th>Ideal mm</th><th>Real model mm</th><th>Measured mm</th><th>Measured − ideal mm</th><th>Error %</th></tr>'+X.map((x,i)=>{const hi=rc.idl[i],hr=r.hr[r.ti[i]]*1000;return'<tr><td>'+NM[i]+'</td><td>'+fx(hi==null?null:hi*1000,1)+'</td><td>'+hr.toFixed(1)+'</td><td>'+fx(run.sh[i]==null?null:run.sh[i]*1000,1)+'</td><td>'+(hi==null||run.sh[i]==null?'—':((run.sh[i]-hi)*1000).toFixed(1))+'</td><td>'+fx(rc.err[i],2)+'</td></tr>'}).join('')+'</table>':''}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;tab=t;[...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.t===t));chart()};
/* sample calculations and discussion */
function renderSamp(){const g=9.81,r=RUNS[0],d=TAPS.map(t=>t.d),A=d.map(x=>Math.PI*x*x/4e6),Q=r.V/r.t,v=A.map(a=>Q/a);
 $('samp').innerHTML='<p><b>Flow rate (run 1)</b></p><span class="eq">Q = V / t = 0.001 / 9.44 = '+Q.toExponential(4)+' m³/s = '+(Q*1000).toFixed(4)+' L/s = '+(Q*60000).toFixed(3)+' L/min    (printed: 1.05×10⁻⁴)</span>'+
 '<p><b>Tap 1 (D = 25 mm)</b></p><span class="eq">A = π D² / 4 = π × 0.025² / 4 = '+(A[0]*1e6).toFixed(1)+' mm²</span><span class="eq">v = Q / A = '+Q.toExponential(4)+' / '+A[0].toExponential(4)+' = '+v[0].toFixed(4)+' m/s    (printed 0.2138, from Q = 1.05×10⁻⁴)</span><span class="eq">v² / 2g = '+v[0].toFixed(4)+'² / ( 2 × 9.81 ) = '+(v[0]*v[0]/(2*g)*1000).toFixed(2)+' mm    H = h + v² / 2g = 255 + '+(v[0]*v[0]/(2*g)*1000).toFixed(2)+' = '+(255+v[0]*v[0]/(2*g)*1000).toFixed(1)+' mm</span>'+
 '<p><b>Tap 5, the throat (D = 10 mm)</b></p><span class="eq">v = Q / A = '+Q.toExponential(4)+' / '+A[4].toExponential(4)+' = '+v[4].toFixed(4)+' m/s    v² / 2g = '+(v[4]*v[4]/(2*g)*1000).toFixed(1)+' mm</span><span class="eq">ideal h<sub>5</sub> = h<sub>1</sub> + v<sub>1</sub>² / 2g − v<sub>5</sub>² / 2g = '+(255+v[0]*v[0]/(2*g)*1000-v[4]*v[4]/(2*g)*1000).toFixed(1)+' mm    measured 160 mm</span>'+
 '<p><b>Head loss, tap 1 to tap 6 (run 1, printed values)</b></p><span class="eq">h<sub>L</sub> = H<sub>1</sub> − H<sub>6</sub> = 257.33 − 190.33 = 67.0 mm</span><p><b>Reynolds number at the throat (20 °C, ν = 1.004×10⁻⁶ m²/s)</b></p><span class="eq">Re = v D / ν = '+v[4].toFixed(3)+' × 0.010 / 1.004×10⁻⁶ = '+Math.round(v[4]*.01/1.0038e-6)+'    (turbulent)</span>'}
function renderDisc(){const g=9.81,Q=RUNS.map(r=>r.V/r.t);
 $('disc').innerHTML='<p>The flow rates from the timed collection of 1 L are '+Q.map(q=>(q*1e4).toFixed(3)).join(', ')+' ×10⁻⁴ m³/s for the five runs. As the flow rate rises the velocity at every tap rises in proportion (continuity), the static head at the throat falls further below the inlet value and the dynamic head at the throat reaches '+(RUNS[4].dh[4]*1000).toFixed(0)+' mm in run 5. The static head falls from tap 1 to tap 5 and recovers in the diverging part, but it does not recover to its inlet value at tap 6: it is lower by '+RUNS.map(r=>((r.sh[0]-r.sh[5])*1000).toFixed(0)).join(', ')+' mm. Because the velocity at tap 6 equals that at tap 1, this is the loss of total head that the flow suffers between the two taps, caused by friction and by the separation of the flow in the diverging part.</p><p>For the converging part, where the flow is accelerated and the boundary layer is thin, the measured static heads follow the ideal Bernoulli values to within a few millimetres in runs 1 and 5, but the total head differs by up to 44 mm between taps 1 and 5 in runs 2 and 3. The curves of total head against distance are therefore not straight lines: the curves fall in the direction of flow, as friction and turbulence remove energy, and the readings carry the uncertainty of the manometers and of the flow rate. See the data notes under the observations for the numbers.</p>';
 $('concl').innerHTML='<p>The readings show that where the velocity is high the static pressure is low and that the static pressure recovers where the duct widens: the static head falls from 255 mm at tap 1 to 160 mm at the throat in run 1, while the dynamic head rises from 2 mm to 91 mm. The total head (static head + dynamic head) is nearly constant through the converging section in run 1 and the Bernoulli equation describes the flow there well, but the total head falls through the diffuser, by 67 to 117 mm between taps 1 and 6, so for real water Bernoulli’s equation holds only approximately: the head loss must be added. The report values are kept as printed; the recalculation with V / t is shown beside them.</p>'}

/* ---------- parameters ---------- */
const chip=(t)=>'<span class="chip '+(t==='Reported'?'rep':'asm')+'">'+t+'</span>';
function buildPars(){const pr=PR,ex=pr.filter(p=>!P.x.includes(p[0])),conv=ex.find(p=>p[0]<P.x[1]),thr=ex.find(p=>p[0]>P.x[1]),Lm=P.x[P.x.length-1],it=P.d.indexOf(Math.min(...P.d)),dang=2*Math.atan((P.d[P.d.length-1]-P.d[it])/2/(Lm-P.x[it]))*180/PI,row=(a,b,c)=>'<tr><td>'+a+'</td><td>'+b+'</td><td>'+c+'</td></tr>';
 const ni=(k,i,v,st)=>'<input type="number" step="'+(st||'any')+'" data-k="'+k+'"'+(i==null?'':' data-i="'+i+'"')+' value="'+v+'">';
 $('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Source</th></tr>'+P.x.map((x,i)=>row('Tap '+(i+1)+': distance x (mm) and diameter D (mm)',ni('x',i,x,'0.1')+' '+ni('d',i,P.d[i],'0.1'),chip('Reported'))).join('')+
 row('Taper angle (included angle of the cones)',ni('ang',null,P.ang,'0.1')+' °',chip('Reported'))+row('Profile between the taps','<select data-k="cone"><option value="1"'+(P.cone?' selected':'')+'>Cones of the taper angle</option><option value="0"'+(P.cone?'':' selected')+'>Straight lines between the taps</option></select>',chip('Assumed'))+
 row('Start of the converging cone (x, D)',conv?conv[0].toFixed(1)+' mm, '+conv[1].toFixed(1)+' mm':'—','derived')+row('Start of the throat (x, D)',thr?thr[0].toFixed(1)+' mm, '+thr[1].toFixed(1)+' mm':'—','derived')+row('Included angle of the diffuser',dang.toFixed(1)+' °','derived')+
 row('Number of pressure taps | total-head interval','6 | 10 mm',chip('Reported'))+row('Volume collected in the report runs','1 L = 0.001 m³',chip('Reported'))+row('Collection times of the report runs','9.44, 8.94, 8.72, 7.52, 7.21 s',chip('Reported'))+
 row('Gravity g (m/s²)',ni('g',null,K.g,'0.01'),chip('Assumed'))+row('Loss coefficient of the diffuser K<sub>d</sub> (fraction of the lost kinetic energy)',ni('Kd',null,K.Kd,'0.01'),chip('Assumed'))+row('Loss coefficient of the converging part K<sub>c</sub>',ni('Kc',null,K.Kc,'0.01'),chip('Assumed'))+
 row('Resolution of the stopwatch (s)',ni('tres',null,K.tres,'0.01'),chip('Assumed'))+row('Division of the volume scale (L)',ni('vres',null,+(K.vres*1000).toFixed(4),'0.001'),chip('Assumed'))+row('Capacity of the measuring tank','5 L (scale 0 to 5 L)',chip('Assumed'))+row('Water temperature | resolution of the manometers','20 °C (slider) | 1 mm',chip('Assumed'))+row('Apparatus board, wall thickness of the test section','500 × 1100 mm | 3.5 mm',chip('Assumed'));
 document.querySelectorAll('#par input,#par select').forEach(el=>el.onchange=()=>applyPar(el))}
function applyPar(el){const k=el.dataset.k,i=+el.dataset.i,v=parseFloat(el.value),bad=t=>{$('pmsg').textContent=t;buildPars()};$('pmsg').textContent='';
 if(k==='x'||k==='d'){const x=P.x.slice(),d=P.d.slice();(k==='x'?x:d)[i]=v;let ok=isFinite(v)&&x[0]===0&&x[5]<=300&&d.every(q=>q>=4&&q<=40);for(let j=1;j<6;j++)if(!(x[j]>x[j-1]))ok=false;if(!ok)return bad('Invalid: x must start at 0, increase and end at 300 mm or less; D must be between 4 and 40 mm.');P.x=x;P.d=d}
 else if(k==='ang'){if(!(v>=5&&v<=40))return bad('The taper angle must be between 5° and 40°.');P.ang=v}else if(k==='cone')P.cone=el.value==='1';
 else if(k==='g'){if(!(v>=1&&v<=25))return bad('g must be between 1 and 25 m/s².');K.g=v}else if(k==='Kd'){if(!(v>=0&&v<=2))return bad('K must be between 0 and 2.');K.Kd=v}else if(k==='Kc'){if(!(v>=0&&v<=1))return bad('K must be between 0 and 1.');K.Kc=v}
 else if(k==='tres'){if(!(v>=.001&&v<=1))return bad('Resolution between 0.001 and 1 s.');K.tres=v}else if(k==='vres'){if(!(v>=.001&&v<=.1))return bad('Division between 0.001 and 0.1 L.');K.vres=v/1000}
 PR=profilePts(P);buildV();hoses();if(S.synced)loadRun();renderAll();buildPars()}
/* ---------- camera ---------- */
const VIEWS={ov:[[0,2.5,3.6],[0,1.4,-2.3]],ap:[[0,1.9,-.6],[0,1.7,-2.3]],th:[[.15,1.35,-1.5],[0,1.25,-2.3]],mn:[[0,2.2,-.4],[0,2.1,-2.3]],tp:[[0,6,-2.2],[0,1,-2.3]],pp:[[3.4,1.4,.4],[1.6,.8,-2]],ct:[[2.1,1.9,-.3],[1.7,1.3,-2.3]]};
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
$('views').onclick=e=>{if(e.target.dataset.v)go(e.target.dataset.v)};
/* ---------- UI ---------- */
function renderRuns(){const D=DS[dsK];$('runs').innerHTML=D.length?D.map((r,i)=>'<button data-r="'+i+'" class="'+(i===selR?'on':'')+'">Run '+(i+1)+'</button>').join(''):'<span class="sub">No readings yet.</span>';
 document.querySelectorAll('#runs button').forEach(b=>b.onclick=()=>{selR=+b.dataset.r;loadRun();renderAll()});
 const o=curRunObj();$('runnote').textContent=o?'Run '+(o.i+1)+': V = '+(o.run.V*1000).toFixed(3)+' L collected in '+o.run.t+' s, Q = V / t = '+o.rc.Q.toExponential(4)+' m³/s. Selecting a run sets the bench to its flow rate, to its static head at tap 1 and to a loss multiplier that matches its drop of total head.':''}
function syncUI(){const F=fluidAt(S.T);$('q').value=S.Q*1000;$('qv').textContent=(S.Q*1000).toFixed(4)+' L/s';$('iQ').value=+(S.Q*1000).toFixed(4);$('pin').value=S.pin;$('pinv').textContent=S.pin.toFixed(2)+' kPa';$('iH1').value=Math.round(S.pin*1000/(F.rho*K.g)*1000);$('tilt').value=S.tilt;$('tiltv').textContent=S.tilt+'°';$('lm').value=S.lm;$('lmv').textContent='×'+S.lm.toFixed(2);$('tsl').value=S.T;$('tv').textContent=S.T.toFixed(1)+' °C';$('px').value=S.px;$('pxv').textContent=S.px.toFixed(1)+' mm';
 $('bstart').classList.toggle('on',S.run);$('bstop').classList.toggle('on',!S.run);$('mode').value=S.mode;$('selSpd').value=S.spd;$('dsSel').value=dsK;$('cTarget').value=+(Ccol.target*1000).toFixed(3);$('bCollStop').disabled=!Ccol.on;$('bColl').disabled=Ccol.on}
function renderAll(){R_=solveM(cond());update3D();buildCFD();dash();stationTable();renderA();renderB();renderRuns();chart();syncUI()}
const hand=()=>{S.synced=false};
function setQ(q){S.Q=clamp(q,0,3e-4);if(S.Q>0)S.run=true;hand();renderAll()}
$('bstart').onclick=()=>{S.run=true;if(S.Q<1e-6)S.Q=RUNS[0].V/RUNS[0].t;renderAll()};$('bstop').onclick=()=>{S.run=false;renderAll()};
$('q').oninput=e=>setQ(+e.target.value/1000);$('iQ').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setQ(v/1000);else syncUI()};
$('pin').oninput=e=>{S.pin=+e.target.value;hand();renderAll()};$('iH1').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.pin=clamp(fluidAt(S.T).rho*K.g*v/1e6,.5,9);hand();renderAll()}else syncUI()};
$('lm').oninput=e=>{S.lm=+e.target.value;hand();renderAll()};$('tilt').oninput=e=>{S.tilt=+e.target.value;hand();hoses();renderAll()};$('tsl').oninput=e=>{S.T=+e.target.value;hand();renderAll()};
$('px').oninput=e=>{S.px=+e.target.value;renderAll()};$('pxA').onclick=()=>{S.px=73.2;renderAll()};$('pxB').onclick=()=>{S.px=S.px>=141.4?0:Math.min(141.5,Math.floor(S.px/10+1e-9)*10+10);renderAll()};
$('mode').onchange=e=>{S.mode=e.target.value;renderAll()};$('selSpd').onchange=e=>{S.spd=+e.target.value};
[['ctubes','tubes'],['cideal','ideal'],['cvec','vec'],['cstr','str']].forEach(([id,k])=>$(id).onchange=e=>{S[k]=e.target.checked;update3D()});$('clab').onchange=e=>{S.lab=e.target.checked;LABS.forEach(o=>o.visible=S.lab)};
$('dsSel').onchange=e=>{dsK=e.target.value;selR=0;if(DS[dsK].length)loadRun();renderAll()};$('bcal').onclick=()=>{if(curRunObj()){loadRun();renderAll();msg('Bench set to the selected run.')}};
$('bFn').onclick=()=>{const V=parseFloat($('fV').value),t=parseFloat($('fT').value);if(!(V>0)||!(t>0)){msg('Enter a volume and a time greater than zero.');return}let Q=V/1000/t;if(Q>3e-4){Q=3e-4;msg('The flow of the bench is limited to 0.3 L/s; the flow rate was set to the limit.')}else msg('Flow rate Q = V / t = '+(V/1000).toFixed(4)+' / '+t+' = '+Q.toExponential(4)+' m³/s.');S.run=true;S.Q=Q;hand();renderAll()};
$('cTarget').onchange=e=>{const v=parseFloat(e.target.value);if(v>=.05&&v<=4)Ccol.target=v/1000;syncUI()};
$('bColl').onclick=()=>{if(!S.run||S.Q<=0){msg('Start the pump and set a flow rate first.');return}const e=collStart(Ccol,Vt,Ccol.target,K.cap);if(e){msg(e);return}msg('Collecting '+(Ccol.target*1000).toFixed(2)+' L; the stopwatch is running.');syncUI()};
function finishColl(){Ccol.last=collRead(Ccol,K.tres,K.vres);msg('Collected '+(Ccol.last.V*1000).toFixed(3)+' L in '+Ccol.last.t.toFixed(2)+' s: Q = V / t = '+Ccol.last.Q.toExponential(4)+' m³/s.');syncUI();dash()}
$('bCollStop').onclick=()=>{if(!Ccol.on)return;Ccol.on=false;Ccol.done=true;if(Ccol.dv>0)finishColl();else syncUI()};
$('bDump').onclick=()=>{dumping=true;Ccol.on=false;msg('Emptying the measuring tank through the dump valve.')};
$('bRec').onclick=()=>{if(!Ccol.last||!(Ccol.last.t>0)){msg('Collect a volume first, then record the readings.');return}const L=Ccol.last;DS.sess.push({V:L.V,t:L.t,pit:Math.round(pitotHead(R_,S.px)*1000)/1000,sh:R_.exp.map(e=>e/1000)});dsK='sess';selR=DS.sess.length-1;loadRun();renderAll();msg('Readings recorded as run '+DS.sess.length+' of the live data set.')};
$('breset').onclick=()=>{S=Object.assign({},SD);P={x:TAPS.map(t=>t.x),d:TAPS.map(t=>t.d),ang:14,cone:true};PR=profilePts(P);Object.assign(K,{g:9.81,Kc:.03,Kd:.3,tres:.01,vres:1e-5});Object.assign(Ccol,{on:false,done:false,t:0,v0:0,dv:0,target:.001,last:null});Vt=0;dumping=false;DS.sess.length=0;dsK='orig';selR=0;
 ['ctubes','cideal','cvec','cstr','clab'].forEach(i=>$(i).checked=true);LABS.forEach(o=>o.visible=true);buildV();hoses();loadRun();buildPars();renderAll();renderSamp();go('ov');msg('Experiment reset.')};
/* ---------- animation ---------- */
const clock=new THREE.Clock();let lw=0,lh=0,spin=0,acc=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const r=R_,Q=r.Q,Lm=P.x[P.x.length-1];
 if(Ccol.on){const q=collStep(Ccol,Q,dt*S.spd);Vt+=q;if(Vt>=K.cap-1e-9){Vt=K.cap;Ccol.on=false;Ccol.done=true;msg('The measuring tank is full.');finishColl()}else if(Ccol.done)finishColl();updTank()}
 if(dumping){Vt=Math.max(0,Vt-6e-4*dt*S.spd);if(Vt<=0)dumping=false;updTank()}
 if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').textContent=''}
 pts.visible=Q>0;if(Q>0){const k=.06*1000;for(let i=0;i<NP;i++){const d=dAt(pX[i]),v=ip(r.V,pX[i]);pX[i]+=v*prof(pR[i],v*d/1000/r.nu)*dt*k;if(pX[i]>Lm){pX[i]=0;pR[i]=Math.sqrt(Math.random())*.92}const rr=pR[i]*dAt(pX[i])/2000;pP[i*3]=pX[i]/1000;pP[i*3+1]=rr*Math.cos(pT[i]);pP[i*3+2]=rr*Math.sin(pT[i])}pg.attributes.position.needsUpdate=true}
 pipes.forEach(p=>{p.o.visible=Q>0;if(Q>0){p.ph=(p.ph+dt*(.25+Q*1500)/p.len)%1;const a=p.o.geometry.attributes.position;for(let k=0;k<p.N;k++){const v=p.path.getPoint((p.ph+k/p.N)%1);a.array.set([v.x,v.y,v.z],k*3)}a.needsUpdate=true}});
 spin+=Q>0?dt*20:0;fan.rotation.z=spin;lamp.material.color.set(Q>0?0x33ff66:0xff3333);wheel.rotation.y=-(Q/3e-4)*6;flt.position.set(-1,1.08+Math.min(1,Q/3e-4)*.58,-2.3);
 drawSW();acc+=dt;if(acc>.25){acc=0;dash();if(Ccol.on)$('runtag').textContent='Run time '+Ccol.t.toFixed(2)+' s'}
 rd.render(sc,cam);drawCFD(dt)}
function init(){buildPars();buildV();hoses();loadRun();syncUI();renderAll();renderSamp();renderDisc();go('ov');tw.t=1;loop()}
init();
