/*PHYS-START*/
const PI=Math.PI,clampN=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=clampN((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const WT=[[0,999.84,1.7921],[5,999.97,1.5182],[10,999.70,1.3059],[15,999.10,1.1375],[20,998.21,1.0016],[25,997.05,.8900],[30,995.65,.7972],[35,994.03,.7194],[40,992.22,.6527],[45,990.21,.5958],[50,988.04,.5465],[55,985.69,.5040],[60,983.20,.4665]];
function props(T,muOv){T=clampN(T,0,60);let i=Math.min(WT.length-2,Math.floor(T/5));const a=WT[i],b=WT[i+1],f=(T-a[0])/5,rho=a[1]+(b[1]-a[1])*f;let mu=Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*f)*1e-3;if(muOv>0)mu=muOv;return{rho,mu,nu:mu/rho}}
const areaOf=D=>PI*D*D/4,reOf=(Q,D,nu)=>4*Q/(PI*D*nu);
function classify(Re){Re=Math.round(Re*1e4)/1e4;return Re<2300?'laminar':Re<=4000?'transitional':'turbulent'}
/* ---- fittings ---- */
const FIT=['mitre','elbow','short','long','enl','con'];
const FN={mitre:'Mitre bend',elbow:'Elbow bend',short:'Short bend',long:'Long bend',enl:'Sudden enlargement',con:'Sudden contraction'};
/* literature K quoted in the report (min, max); the enlargement follows (1 - A1/A2)^2 */
const LIT={mitre:[1.5,10],elbow:[.8,.9],short:[1.2,1.5],long:[.2,.4],enl:null,con:[.3,.5]};
const D0=.0196,GEO0={ang:90,R:{elbow:.02,short:.05,long:.1},Db:.026,du:.1,dd:.1};
const cloneG=g=>({ang:g.ang,R:Object.assign({},g.R),Db:g.Db,du:g.du,dd:g.dd});
/* report loss factors K (rows: readings 1-5, columns: fittings in the order of FIT) */
const KREP=[[1.93,.80,1.45,.32,.80,.80],[2.45,.57,1.98,.19,1.04,.38],[2.50,.45,2.18,.19,1.09,.51],[2.71,.36,2.24,.21,1.25,.52],[2.32,.59,2.01,.07,1.31,.24]];
const KMEAN={};FIT.forEach((f,j)=>{KMEAN[f]=KREP.reduce((s,r)=>s+r[j],0)/KREP.length});
const kwMitre=a=>{const s=Math.sin(a*PI/360);return .946*s*s+2.05*Math.pow(s,4)};
const kfBend=(R,D)=>.131+.1632*Math.pow(D/R,3.5);
const ccOf=(D,Db)=>.62+.38*Math.pow(D*D/(Db*Db),3);
const kEnl=(D,Db)=>Math.pow(1-D*D/(Db*Db),2),kCon=(D,Db)=>Math.pow(1/ccOf(D,Db)-1,2);
/* theoretical K of the sudden enlargement / contraction (referred to the velocity head in the D pipe); null for bends */
function kTheory(fit,g,D){if(fit==='enl')return kEnl(D,g.Db);if(fit==='con')return kCon(D,g.Db);return null}
/* K of the virtual bench: mean report K of the fitting scaled with the geometry relative to the nominal geometry */
function kScale(fit,g,D){if(fit==='mitre')return kwMitre(g.ang)/kwMitre(90);
 if(fit==='enl')return kEnl(D,g.Db)/kEnl(D0,GEO0.Db);if(fit==='con')return kCon(D,g.Db)/kCon(D0,GEO0.Db);
 return kfBend(g.R[fit],D)/kfBend(GEO0.R[fit],D0)}
const kSim=(fit,g,D)=>KMEAN[fit]*kScale(fit,g,D);
const litRef=fit=>LIT[fit];
/* position against the literature range (bends and contraction): 0 when inside */
function litDiff(fit,K){const r=LIT[fit];if(!r||K==null)return null;if(K<r[0])return(K-r[0])/r[0]*100;if(K>r[1])return(K-r[1])/r[1]*100;return 0}
/* data row -> results. Row: {fit,V,t,h1,h2,D,T,nu} (water of the report: nu = 1.002e-6 m2/s) */
function rowCalc(r,P){const o={Q:null,v:null,vh:null,Re:null,reg:null,nu:null,rho:1000,A:null,dh:null,K:null,uK:null,dp:null,Kth:null,hth:null,dpth:null};if(!(r.D>0))return o;o.A=areaOf(r.D);
 if(r.nu>0){o.nu=r.nu;o.rho=r.rho||1000}else if(r.T!=null&&isFinite(r.T)){const p=props(r.T,r.mu);o.rho=p.rho;o.nu=p.nu}
 if(r.h1!=null&&r.h2!=null)o.dh=r.h1-r.h2;
 if(r.V>0&&r.t>0){o.Q=r.V/r.t;o.v=o.Q/o.A;o.vh=o.v*o.v/(2*P.g);if(o.nu){o.Re=o.v*r.D/o.nu;o.reg=classify(o.Re)}}
 if(o.vh>0&&o.dh!=null){o.K=o.dh/o.vh;o.uK=P.res/o.vh;o.dp=o.rho*P.g*o.dh}
 o.Kth=kTheory(r.fit,GEO0,r.D);if(o.Kth!=null&&o.vh>0){o.hth=o.Kth*o.vh;o.dpth=o.rho*P.g*o.hth}return o}
/* ---- apparatus ---- */
const HT_=.25,AT_=.004,PUMPQ=3.2e-4,QMAX=3e-4,CYLMAX=2e-3;
function mkRig(){return{fit:'mitre',D:D0,g:cloneG(GEO0),T:20,muOv:null,Q:1.05e-4,Qe:0,pump:true,hT:HT_,Hm:.30,run:0,col:{on:false,t:0,V:0,mode:'vol',target:10,tv:1e-3},cyl:0,msg:'',paused:false}}
function stepRig(s,dt,P){s.run+=dt;const q=Math.min(s.Q,QMAX);
 if(s.pump)s.Qe=q;else{const f=Math.sqrt(clampN(s.hT/HT_,0,1));s.Qe=s.hT<.003?0:q*f}
 if(s.pump)s.hT=clampN(s.hT+(PUMPQ-s.Qe)/AT_*dt,0,HT_);else s.hT=Math.max(0,s.hT-s.Qe/AT_*dt);
 if(s.col.on){const c=s.col;let dtu=dt,dv=s.Qe*dt,done=false;
  if(c.mode==='time'&&c.t+dtu>=c.target-1e-12){dtu=c.target-c.t;dv=s.Qe*dtu;done=true}
  if(c.mode==='vol'&&s.Qe>0&&c.V+dv>=c.tv-1e-15){dv=c.tv-c.V;dtu=dv/s.Qe;done=true}
  const room=CYLMAX-s.cyl;if(dv>=room){dv=room;dtu=s.Qe>0?dv/s.Qe:dt;done=true;s.msg='The measuring tank is full.'}
  c.V+=dv;s.cyl+=dv;c.t+=dtu;if(done)c.on=false}}
/* bench state: flow, loss factor and manometer */
function bench(s,P){const w=props(s.T,s.muOv),A=areaOf(s.D),Q=s.Qe,v=Q/A,vh=v*v/(2*P.g),Re=reOf(Q,s.D,w.nu),K=kSim(s.fit,s.g,s.D),hm=K*vh,SC=.5,Kth=kTheory(s.fit,s.g,s.D);
 const m1=s.Hm+hm/2,m2=s.Hm-hm/2;return{w,A,Q,v,vh,Re,reg:classify(Re),K,Kth,hm,m1,m2,off:m1>SC||m2<0,dp:w.rho*P.g*hm,dpth:Kth!=null?w.rho*P.g*Kth*vh:null}}
const readM=(x,res)=>Math.round(x/res)*res;
/* ---- test line geometry (drawn radii = real radii x vx; lengths to scale) ---- */
function mkPath(fit,g,D,vx){const R1=D/2*vx,Lin=g.du+.15,Lout=g.dd+.15,pts=[],rad=[];const add=(u,w,r)=>{pts.push([u,w]);rad.push(r)};
 let i0=1,i1=1,d=[1,0],R2=g.Db/2*vx,Rb=0;
 if(fit==='enl'||fit==='con'){const ra=fit==='enl'?R1:R2,rb=fit==='enl'?R2:R1;add(0,0,ra);add(Lin,0,ra);add(Lin,0,rb);add(Lin+Lout,0,rb)}
 else if(fit==='mitre'){const a=g.ang*PI/180;add(0,0,R1);add(Lin,0,R1);add(Lin+Lout*Math.cos(a),Lout*Math.sin(a),R1);d=[Math.cos(a),Math.sin(a)]}
 else{Rb=Math.max(g.R[fit],1.25*R1);const n=16;add(0,0,R1);i0=1;for(let i=0;i<=n;i++){const p=PI/2*i/n;add(Lin+Rb*Math.sin(p),Rb*(1-Math.cos(p)),R1)}i1=pts.length-1;add(Lin+Rb,Rb+Lout,R1);d=[0,1]}
 const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 return{fit,pts,rad,s,Ltot:s[s.length-1],sF0:s[i0],sF1:s[i1],R1,R2,Rb,Lin,Lout,d,end:pts[pts.length-1],D:D*vx,Cc:ccOf(D,g.Db)}}
function pathAt(pa,s){s=clampN(s,0,pa.Ltot);let i=1;while(i<pa.s.length-1&&(s>pa.s[i]||pa.s[i]-pa.s[i-1]<1e-9))i++;const s0=pa.s[i-1],s1=pa.s[i],L=s1-s0||1,f=clampN((s-s0)/L,0,1),p0=pa.pts[i-1],p1=pa.pts[i],tx=(p1[0]-p0[0])/L,ty=(p1[1]-p0[1])/L;
 return{u:p0[0]+(p1[0]-p0[0])*f,w:p0[1]+(p1[1]-p0[1])*f,tx,ty,r:pa.rad[i-1]+(pa.rad[i]-pa.rad[i-1])*f}}
/* radius of the moving stream (jet) at s: contracts after a sudden contraction and expands after a sudden enlargement */
function streamRad(pa,s){const p=pathAt(pa,s);if(pa.fit==='enl'){const Lr=Math.max(.04,8*(pa.R2-pa.R1));return s<pa.sF0?pa.R1:pa.R1+(pa.R2-pa.R1)*sm(0,Lr,s-pa.sF0)}
 if(pa.fit==='con'){const Rvc=Math.sqrt(pa.Cc)*pa.R1,a1=pa.sF0-pa.R2,a2=pa.sF0+.5*pa.R1,a3=a2+8*pa.R1;return s<a1?pa.R2:s<a2?pa.R2+(Rvc-pa.R2)*sm(a1,a2,s):Rvc+(pa.R1-Rvc)*sm(a2,a3,s)}
 return p.r}
/* swirl (secondary flow) angle of the cross-section in bends */
function swirlAng(pa,s){const f=pa.fit;if(f==='enl'||f==='con')return 0;const T=f==='mitre'?1.15:.9+.7*clampN(pa.D/(2*pa.Rb||pa.D),0,1);
 if(f==='mitre')return T*sm(pa.sF0,pa.sF0+6*pa.D,s);return T*(.6*sm(pa.sF0,pa.sF1,s)+.4*sm(pa.sF1,pa.sF1+6*pa.D,s))}
/* axial speed of a tracer with normalised position q, relative to the mean speed v of the D pipe */
function speedRel(pa,s,qa,qb,Re){const rho=streamRad(pa,s),q2=clampN(qa*qa+qb*qb,0,1),pr=Re<2300?2*(1-q2):1.333*(1-Math.pow(q2,3)),c=(pa.R1/rho);let f=c*c*pr;
 if(pa.Rb>0){const w=sm(pa.sF0-.02,pa.sF0+.02,s)*(1-sm(pa.sF1-.02,pa.sF1+.02,s)),th=swirlAng(pa,s),a=rho*(qa*Math.cos(th)-qb*Math.sin(th));f*=1+w*(1/(1-.5*a/pa.Rb)-1)}
 return Math.max(.05,f)}
/* lateral position (in-plane a, out-of-plane b) of a tracer */
function latPos(pa,s,qa,qb){const rho=streamRad(pa,s),th=swirlAng(pa,s),c=Math.cos(th),n=Math.sin(th);return[rho*(qa*c-qb*n),rho*(qa*n+qb*c)]}
/* separation / recirculation zones: closed loops in the (s, r) plane, strength set by K */
function eddySet(pa,K,rng){const o=[],R1=pa.R1,f=pa.fit,add=(sc,Ls,rc,hr,p0,p1,n)=>{for(let i=0;i<n;i++)o.push({sc,Ls,rc,hr,psi:p0+(p1-p0)*rng(),phi:rng()*6.283})};
 if(f==='enl'){const Lr=Math.max(.04,8*(pa.R2-pa.R1));add(pa.sF0+Lr*.45,Lr*.85,(pa.R1+pa.R2)/2,(pa.R2-pa.R1)*.7,0,6.283,36)}
 else if(f==='con'){add(pa.sF0-.5*(pa.R2-pa.R1),Math.max(.01,(pa.R2-pa.R1)),(pa.R1+pa.R2)/2,(pa.R2-pa.R1)*.6,0,6.283,18);const s1=pa.sF0+R1,rv=streamRad(pa,s1);add(s1,R1*1.6,(rv+R1)/2,Math.max(.002,(R1-rv)*.7),0,6.283,14)}
 else if(K>.12){const L=2*R1*(.4+.55*Math.min(K,3)),h=R1*(.25+.1*Math.min(K,3));add(pa.sF1+L/2+.005,L,R1-h/2-.001,h*.8,-.9,.9,30)}
 return o}
/* piezometric head along the line: a drop of hm across the fitting */
function headAt(pa,s,Hm,hm){return Hm+hm/2-hm*sm(pa.sF0-.03,pa.sF1+.07,s)}
function tapS(pa,g){return[Math.max(0,pa.sF0-g.du),Math.min(pa.Ltot,pa.sF1+g.dd)]}
/*PHYS-END*/

const $=id=>document.getElementById(id),V3=THREE.Vector3;
const fx=(x,d)=>(x==null||!isFinite(x))?'—':(+x).toFixed(d);
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':''};
function sci(x,d){d=d==null?2:d;if(x==null||!isFinite(x)||x===0)return'—';const a=x.toExponential(d).split('e');return a[0]+'×10'+[...String(+a[1])].map(c=>SUP[c]||c).join('')}
const PAL=['#4aa3ff','#ff9f1c','#2fbf7f','#b57bff','#e0457b','#13a8a8'];
const P={g:9.81,res:.001,vx:2};
const NU_REP=1.002e-6;
/* original report data (never modified): volume 0.001 m3 in every run; h1 and h2 are the piezometer levels before and after the fitting (m) */
const RT=[9.49,7.26,5.99,5.40,4.40],RQ=[1.054e-4,1.377e-4,1.669e-4,1.852e-4,2.273e-4],RV=[.3492,.456,.553,.613,.752],RVH=[.0062,.0106,.0156,.0192,.0289];
const RH1=[[.278,.315,.306,.323,.327,.323],[.253,.322,.309,.339,.333,.339],[.221,.324,.308,.350,.342,.353],[.202,.335,.313,.373,.357,.376],[.165,.346,.311,.387,.380,.392]];
const RH2=[[.266,.310,.297,.321,.322,.318],[.227,.316,.288,.337,.322,.335],[.182,.317,.274,.347,.325,.345],[.150,.328,.270,.369,.333,.366],[.098,.329,.253,.385,.342,.385]];
const RDH=[[.012,.005,.009,.002,.005,.005],[.026,.006,.021,.002,.011,.004],[.039,.007,.034,.003,.017,.008],[.052,.007,.043,.004,.024,.010],[.067,.017,.058,.002,.038,.007]];
const ORIG=[];FIT.forEach((f,j)=>{for(let r=0;r<5;r++)ORIG.push({fit:f,rd:r+1,V:1e-3,t:RT[r],h1:RH1[r][j],h2:RH2[r][j],D:.0196,T:null,nu:NU_REP,hr:RDH[r][j],Qr:RQ[r],vr:RV[r],vhr:RVH[r],Kr:KREP[r][j]})});
const cp=r=>Object.assign({},r);
const DS={orig:ORIG,work:ORIG.map(cp),sess:[]};
const DSN={orig:'Original report data (locked). The columns marked reported are the values printed in the report; the other columns are recalculated from the readings.',work:'Student experimental data: an editable copy of the report table for all six fittings. Edited cells are outlined; the reported columns keep the report values.',sess:'Live virtual experiment data: readings recorded from the simulated apparatus (collected volume, time and the manometer levels of the fitting on the bench).'};
let ds='orig',sel=0,S,tab=1,CH=null,BN=null;
const PARS=[['g','Gravitational acceleration','m/s²','rep',9.7,9.9,.01],['res','Resolution of the manometer scale (reading uncertainty of h₁ and of h₂ is taken as one division in the difference)','m','asm',.0005,.005,.0005],['vx','Radial drawing scale of the pipe (lengths are to scale)','–','asm',1,3,.5]];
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
(function(){const c=document.createElement('canvas');c.width=1024;c.height=420;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,420);x.fillStyle='#123';x.font='bold 54px sans-serif';x.fillText('Minor Losses',50,120);x.font='34px sans-serif';x.fillText('h_m = K ( v² / 2g )',50,205);x.fillText('K = h_m / ( v² / 2g )',50,270);x.fillText('bends, enlargement and contraction',50,335);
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
/* ---------- test line: rebuilt for each fitting and for each geometry change ---------- */
const GG=new THREE.Group();sc.add(GG);let GOBJ=[],PA=null,waterMesh=null,STR=[],ARR=[],TR=[],VX=2,TAPW=[[0,0,0],[0,0,0]],HOSEE=[0,0,0];
const XM=.88,Y0=BT+.2,ML=.5,limbX=[XM-.05,XM+.05],LIMBZ=-.22,TRN=170,TRMAX=TRN+120;
const limbW=limbX.map(lx=>{const w=ucyl(new THREE.MeshPhongMaterial({color:0x2f8cff,transparent:true,opacity:.85,shininess:80}),16);w.position.set(lx,Y0,LIMBZ);w.scale.set(.0058,.001,.0058);sc.add(w);return w});
function gadd(o){GG.add(o);GOBJ.push(o);return o}
function tubePath(pts,r,m){const vs=pts.map(a=>new V3(a[0],a[1],a[2])),path=new THREE.CurvePath();for(let i=1;i<vs.length;i++)path.add(new THREE.LineCurve3(vs[i-1],vs[i]));const t=new THREE.Mesh(new THREE.TubeGeometry(path,vs.length*6,r,8,false),m);t.renderOrder=2;return gadd(t)}
const tubeM=new THREE.MeshPhongMaterial({color:0x7fc4ff,transparent:true,opacity:.55,shininess:60,depthWrite:false});
const RAMP=[[.1,.25,.85],[0,.72,.9],[.2,.8,.3],[1,.85,.1],[.9,.15,.1]];
function ramp(t){t=clampN(t,0,1)*(RAMP.length-1);const i=Math.min(RAMP.length-2,Math.floor(t)),f=t-i,a=RAMP[i],b=RAMP[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}
function stations(pa){const out=[];for(let i=0;i<pa.pts.length;i++){const p=pa.pts[i];out.push({u:p[0],w:p[1],r:pa.rad[i],s:pa.s[i]});if(i<pa.pts.length-1){const L=pa.s[i+1]-pa.s[i];if(L>.025){const n=Math.ceil(L/.02),q=pa.pts[i+1];for(let k=1;k<n;k++){const f=k/n;out.push({u:p[0]+(q[0]-p[0])*f,w:p[1]+(q[1]-p[1])*f,r:pa.rad[i]+(pa.rad[i+1]-pa.rad[i])*f,s:pa.s[i]+L*f})}}}}return out}
/* tube of circular sections along the planar centreline; two sections at the same station make the sudden change of diameter */
function ringGeo(pa,off,vcol){const st=stations(pa),M=20,n=st.length,pos=new Float32Array(n*(M+1)*3),idx=[];
 const dir=(a,b)=>{const dx=b.u-a.u,dy=b.w-a.w,L=Math.hypot(dx,dy);return L>1e-9?[dx/L,dy/L]:null};
 for(let j=0;j<n;j++){const ti=j>0?dir(st[j-1],st[j]):null,to=j<n-1?dir(st[j],st[j+1]):null;let T=ti||to||[1,0],sk=1;if(ti&&to){const bx=ti[0]+to[0],by=ti[1]+to[1],bl=Math.hypot(bx,by)||1;T=[bx/bl,by/bl];sk=1/Math.max(.35,T[0]*ti[0]+T[1]*ti[1])}
  const nx=-T[1],ny=T[0],r=st[j].r+off;for(let k=0;k<=M;k++){const a=2*PI*k/M,c=Math.cos(a)*r*sk,z=Math.sin(a)*r,o=(j*(M+1)+k)*3;pos[o]=st[j].u+nx*c;pos[o+1]=YP+st[j].w+ny*c;pos[o+2]=z}}
 for(let j=0;j<n-1;j++)for(let k=0;k<M;k++){const a=j*(M+1)+k,b=a+1,c=a+M+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));if(vcol)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*(M+1)*3),3));g.setIndex(idx);g.computeVertexNormals();return{g,st,M}}
function flange(s,r,thick,m,sx){const p=pathAt(PA,s),f=new THREE.Mesh(new THREE.CylinderGeometry(r,r,thick||.008,24),m||steel);f.rotation.z=Math.atan2(p.ty,p.tx)-PI/2;f.position.set(p.u,YP+p.w,0);if(sx)f.scale.set(sx,1,1);return gadd(f)}
function dflow(curve,r,on,N){const m=gadd(new THREE.Mesh(new THREE.TubeGeometry(curve,40,r,10,false),pipeM));m.renderOrder=2;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));const o=gadd(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.011})));o.frustumCulled=false;FLOWS.push({path:curve,len:curve.getLength(),o,N,on,ph:Math.random(),dyn:true})}
function rebuildGeo(){GOBJ.forEach(o=>{GG.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});GOBJ=[];for(let i=FLOWS.length-1;i>=0;i--)if(FLOWS[i].dyn)FLOWS.splice(i,1);
 PA=mkPath(S.fit,S.g,S.D,VX);const R1=PA.R1,fit=S.fit;
 /* glass wall and water of the test line */
 const gs=ringGeo(PA,.0015,false),gm=new THREE.Mesh(gs.g,glassM());gm.renderOrder=4;gadd(gm);
 const ws=ringGeo(PA,0,true);waterMesh=new THREE.Mesh(ws.g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}));waterMesh.renderOrder=3;waterMesh.userData={M:ws.M,st:ws.st};gadd(waterMesh);
 /* flanges: inlet, outlet and the joints of the fitting */
 flange(.012,PA.rad[0]+.007);flange(PA.Ltot-.012,PA.rad[PA.rad.length-1]+.007);
 if(fit==='enl'||fit==='con'){flange(PA.sF0-.016,PA.rad[1]+.007,.01);flange(PA.sF0+.016,PA.rad[2]+.007,.01)}
 else if(fit==='mitre'){const a=S.g.ang*PI/180,p=pathAt(PA,PA.sF0),f=new THREE.Mesh(new THREE.CylinderGeometry(R1+.003,R1+.003,.005,24),brass);f.rotation.z=a/2-PI/2;f.position.set(p.u,YP+p.w,0);f.scale.set(1/Math.max(.35,Math.cos(a/2)),1,1);gadd(f)}
 else{flange(PA.sF0,R1+.007,.01);flange(PA.sF1,R1+.007,.01)}
 /* pressure tappings and the connecting tubes to the manometer */
 const tp=tapS(PA,S.g);[0,1].forEach(i=>{const p=pathAt(PA,tp[i]),x=p.u,y=YP+p.w,z0=-p.r;TAPW[i]=[x,y,z0];
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.045,12),brass);st.rotation.x=PI/2;st.position.set(x,y,z0-.0225);gadd(st);
  const nt=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.012,12),brass);nt.rotation.x=PI/2;nt.position.set(x,y,z0-.05);gadd(nt);
  const zz=-.16-i*.04,yh=YP+.46+i*.04,lb=limbX[i],xd=lb+(i===0?-.04:.04);
  tubePath([[x,y,z0-.055],[x,y,zz],[x,yh,zz],[xd,yh,zz],[xd,Y0-.04,zz],[lb,Y0-.04,LIMBZ],[lb,Y0,LIMBZ]],.0035,tubeM)});
 /* support frame under the inlet run */
 [.06,PA.Lin-.05].forEach(x=>{const h=YP-.03-BT,p=new THREE.Mesh(new THREE.BoxGeometry(.02,h,.02),steel);p.position.set(x,BT+h/2,0);gadd(p);const c=new THREE.Mesh(new THREE.BoxGeometry(.05,.012,.05),dark);c.position.set(x,YP-R1-.016,0);gadd(c)});
 {const rl=new THREE.Mesh(new THREE.BoxGeometry(PA.Lin+.1,.012,.03),dark);rl.position.set((PA.Lin+.1)/2-.02,BT+.25,0);gadd(rl)}
 /* outlet hose to the flow control valve */
 {const E=PA.end,ex=E[0],ey=YP+E[1],d=PA.d;let curve;HOSEE=[ex,ey,0];
  if(Math.abs(d[1])<1e-6)curve=new THREE.LineCurve3(new V3(ex,ey,0),new V3(XV-.06,YP,0));
  else{const x1=ex+d[0]*.05,y1=ey+d[1]*.05;curve=new THREE.CatmullRomCurve3([new V3(ex,ey,0),new V3(x1,y1,0),new V3(x1+.1,Math.max(y1,YP)+.06,-.22),new V3(XV-.22,YP+.14,-.36),new V3(XV-.12,YP+.04,-.14),new V3(XV-.06,YP,0)])}
  dflow(curve,.011,()=>S&&S.Qe>0,26)}
 buildStr();buildArr();seedTracers();paintWall();buildLabels()}
function buildStr(){STR=[];const a=.55,qs=[[0,0],[a,0],[a*.5,a*.866],[-a*.5,a*.866],[-a,0],[-a*.5,-a*.866],[a*.5,-a*.866],[.9,0],[-.9,0]];
 qs.forEach(q=>{const pts=[];for(let s=0;s<=PA.Ltot+1e-9;s+=.01){const p=pathAt(PA,s),l=latPos(PA,s,q[0],q[1]);pts.push(new V3(p.u-p.ty*l[0],YP+p.w+p.tx*l[0],l[1]))}
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffe9a0,transparent:true,opacity:.8}));ln.renderOrder=9;ln.frustumCulled=false;gadd(ln);STR.push(ln)})}
function buildArr(){ARR=[];const n=10;for(let k=1;k<=n;k++){const s=PA.Ltot*k/(n+1);[-.6,0,.6].forEach(f=>{const a=new THREE.ArrowHelper(new V3(1,0,0),new V3(0,0,0),.05,0xff8f00,.018,.01);a.userData={s,f};a.renderOrder=10;gadd(a);ARR.push(a)})}}
function updArr(){const b=BN,on=$('chkVec').checked&&b.Q>0;ARR.forEach(a=>{a.visible=on;if(!on)return;const s=a.userData.s,f=a.userData.f,p=pathAt(PA,s),rho=streamRad(PA,s),aa=rho*f,sp=speedRel(PA,s,f,0,b.Re),len=clampN(.07*sp,.008,.2);
 a.position.set(p.u-p.ty*aa,YP+p.w+p.tx*aa,0);a.setDirection(new V3(p.tx,p.ty,0));a.setLength(len,Math.min(.02,len*.4),Math.min(.012,len*.25))})}
/* tracers: main stream (illustrative advection) and recirculation zones */
const tgeo=new THREE.BufferGeometry();tgeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TRMAX*3),3));tgeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(TRMAX*3),3));
const tpts=new THREE.Points(tgeo,new THREE.PointsMaterial({size:.0085,vertexColors:true,depthTest:false}));tpts.frustumCulled=false;tpts.renderOrder=11;sc.add(tpts);
function newMain(init){const r=Math.sqrt(Math.random())*.95,a=Math.random()*6.283;return{k:0,s:init?Math.random()*PA.Ltot:0,qa:r*Math.cos(a),qb:r*Math.sin(a)}}
function seedTracers(){const ed=eddySet(PA,kSim(S.fit,S.g,S.D),Math.random).slice(0,TRMAX-TRN);TR=[];for(let i=0;i<TRN;i++)TR.push(newMain(true));ed.forEach(e=>TR.push(Object.assign({k:1},e)));tgeo.setDrawRange(0,TR.length)}
function stepTr(dt){const b=BN,v=b.v,pos=tgeo.attributes.position.array,col=tgeo.attributes.color.array,mode=$('selCol').value,span=Math.max(.01,1.4*b.hm);
 TR.forEach((t,i)=>{let s,a,bb,sp;
  if(t.k===0){sp=v*speedRel(PA,t.s,t.qa,t.qb,b.Re);t.s+=sp*dt;if(t.s>=PA.Ltot)Object.assign(t,newMain(false));s=t.s;const l=latPos(PA,s,t.qa,t.qb);a=l[0];bb=l[1]}
  else{const Om=Math.min(8,.35*v/Math.max(t.Ls/2,1e-4));t.phi+=Om*dt;s=t.sc+(t.Ls/2)*Math.sin(t.phi);const r=t.rc+(t.hr/2)*Math.cos(t.phi);a=r*Math.cos(t.psi);bb=r*Math.sin(t.psi);sp=.35*v}
  const p=pathAt(PA,s);pos[3*i]=p.u-p.ty*a;pos[3*i+1]=YP+p.w+p.tx*a;pos[3*i+2]=bb;
  let c=[1,1,1];if(mode==='velocity')c=ramp(sp/(2.2*Math.max(v,1e-9)));else if(mode==='pressure')c=ramp((headAt(PA,s,S.Hm,b.hm)-(S.Hm-span/2))/span);
  col[3*i]=c[0];col[3*i+1]=c[1];col[3*i+2]=c[2]});
 tgeo.attributes.position.needsUpdate=true;tgeo.attributes.color.needsUpdate=true}
/* colour of the water in the pipe: piezometric head or mean velocity */
function paintWall(){if(!waterMesh||!BN)return;const a=waterMesh.geometry.attributes.color,M=waterMesh.userData.M,st=waterMesh.userData.st,b=BN,mode=$('selCol').value,span=Math.max(.01,1.4*b.hm),Hm=S.Hm;
 for(let j=0;j<st.length;j++){let c=[.25,.61,1];if(mode==='pressure')c=ramp((headAt(PA,st[j].s,Hm,b.hm)-(Hm-span/2))/span);else if(mode==='velocity'){const q=PA.R1/st[j].r;c=ramp(q*q/2.2)}
  for(let k=0;k<=M;k++){const o=(j*(M+1)+k)*3;a.array[o]=c[0];a.array[o+1]=c[1];a.array[o+2]=c[2]}}
 a.needsUpdate=true;
 const lg=$('leg');if(lg){lg.style.display=mode==='off'?'none':'block';const bar='<i style="display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,#1a40d9,#00b8e6,#33cc4d,#ffd91a,#e62619)"></i>';
  lg.innerHTML=mode==='pressure'?'Piezometric head<br>'+bar+'<span style="float:left">'+(Hm-span/2).toFixed(3)+' m</span><span style="float:right">'+(Hm+span/2).toFixed(3)+' m</span>':mode==='velocity'?'Mean velocity (wall colour), tracer speed<br>'+bar+'<span style="float:left">0</span><span style="float:right">'+(2.2*b.v).toFixed(2)+' m/s</span>':''}}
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
 for(let ml=0;ml<=2000;ml+=50){const y=1010-ml*.5,mj=ml%250===0;x.lineWidth=mj?3:1.4;x.beginPath();x.moveTo(6,y);x.lineTo(mj?60:38,y);x.stroke();if(mj&&ml>0)x.fillText(ml,64,y)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.06,CH_*.98),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.position.set(CX,BT+.04+CH_*.49,.047);sc.add(m)}
const swC=document.createElement('canvas');swC.width=256;swC.height=128;const swT=new THREE.CanvasTexture(swC);
box(.2,.1,.1,CX+.38,BT+.05,.1,dark);const swM=new THREE.Mesh(new THREE.PlaneGeometry(.17,.07),new THREE.MeshBasicMaterial({map:swT}));swM.position.set(CX+.38,BT+.058,.1505);sc.add(swM);
let swLast='';function drawSw(t,on){const k=t.toFixed(2)+(on?'1':'0');if(k===swLast)return;swLast=k;const g=swC.getContext('2d');g.fillStyle='#0c1d12';g.fillRect(0,0,256,128);g.fillStyle=on?'#6dff9c':'#38d27a';g.font='bold 64px ui-monospace,Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toFixed(2)+' s',128,66);swT.needsUpdate=true}
/* ---------- labels ---------- */
const LABS=[];
function lab(t,a,p,w){w=w||.46;const c=document.createElement('canvas');c.width=360;c.height=70;const g=c.getContext('2d');g.fillStyle='rgba(15,28,44,.88)';g.fillRect(0,0,360,70);g.strokeStyle='rgba(255,255,255,.3)';g.strokeRect(.5,.5,359,69);let fs=30;g.font='bold '+fs+'px sans-serif';while(g.measureText(t).width>336&&fs>12){fs--;g.font='bold '+fs+'px sans-serif'}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,180,36);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(w,w*70/360,1);s.position.set(p[0],p[1],p[2]);s.renderOrder=20;sc.add(s);
 const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(a[0],a[1],a[2]),new V3(p[0],p[1],p[2])]),new THREE.LineBasicMaterial({color:0x1b2a3a,depthTest:false}));ln.renderOrder=19;ln.frustumCulled=false;sc.add(ln);LABS.push(s,ln)}
function buildLabels(){LABS.forEach(o=>{sc.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()});LABS.length=0;const on=$('chkLab')?$('chkLab').checked:true;if(!S||!PA)return;
 const t1=TAPW[0],t2=TAPW[1],m=pathAt(PA,(PA.sF0+PA.sF1)/2),mx=m.u,my=YP+m.w,inl=pathAt(PA,.1),out=pathAt(PA,PA.Ltot-.08),ox=out.u,oy=YP+out.w;
 lab('WATER SUPPLY TANK',[TX,TBY+TNH,0],[TX-.2,YP+.5,.35],.6);lab('THERMOMETER',[TX+TNW/2+.03,TBY+TNH*.6,TND/2+.012],[TX+.3,YP+.45,.4],.4);
 lab(FN[S.fit].toUpperCase()+' (TEST FITTING)',[mx,my,0],[mx-.1,my+(S.fit==='enl'||S.fit==='con'?.42:.62),.42],.92);
 lab('INLET PIPE, D = '+(S.D*1000).toFixed(1)+' mm',[inl.u,YP+.02,0],[inl.u-.02,YP-.2,.38],.78);lab('OUTLET PIPE',[ox,oy,0],[ox+.2,oy+(PA.d[1]>.5?.05:.28),.36],.36);
 lab('PRESSURE TAP 1 (UPSTREAM)',[t1[0],t1[1]+.02,t1[2]],[t1[0]-.12,t1[1]+.3,.35],.68);lab('PRESSURE TAP 2 (DOWNSTREAM)',[t2[0],t2[1]+.02,t2[2]],[t2[0]+.2,t2[1]+.2,.35],.74);
 lab('PRESSURE CONNECTING TUBES',[t1[0],YP+.46,-.16],[t1[0]-.2,YP+.72,-.05],.8);lab('DIFFERENTIAL MANOMETER',[XM,Y0+ML*.8,LIMBZ],[XM,Y0+ML+.28,-.1],.74);lab('AIR VALVE',[XM+.095,Y0+ML+.03,LIMBZ],[XM+.3,Y0+ML+.14,-.05],.3);lab('HAND PUMP',[XM-.1,Y0+ML+.05,LIMBZ],[XM-.32,Y0+ML+.14,-.05],.3);
 lab('PIPE SUPPORT FRAME',[PA.Lin-.05,BT+.12,0],[PA.Lin-.05,BT+.45,.4],.52);lab('FLOW CONTROL VALVE',[XV,YP+.1,0],[XV-.05,YP+.38,.3],.54);lab('MEASURING TANK',[CX,BT+.34,.04],[CX+.28,BT+.62,.3],.5);lab('COLLECTION TANK',[CX+.2,BT+.05,.15],[CX+.4,BT+.3,.4],.44);lab('STOPWATCH',[CX+.38,BT+.1,.1],[CX+.62,BT+.35,.3],.3);
 lab('HYDRAULIC BENCH',[.2,BT,.5],[.1,BT-.2,.7],.4);lab('PUMP',[-.95,BT+.16,.2],[-1.05,BT+.45,.45],.2);lab('SUMP TANK',[SX,BT+.4,.25],[SX-.15,BT+.7,.4],.3);lab('RETURN CHANNEL',[-.3,BT+.02,-.42],[-.4,BT+.3,-.6],.46);
 const e=TR.find(t=>t.k===1);if(e){const p=pathAt(PA,e.sc),a=e.rc*Math.cos(e.psi);lab('RECIRCULATION ZONE (ILLUSTRATIVE)',[p.u-p.ty*a,YP+p.w+p.tx*a,0],[p.u+.05,YP+p.w-.3,.42],.9)}
 LABS.forEach(o=>o.visible=on)}
$('chkLab').onchange=e=>LABS.forEach(o=>o.visible=e.target.checked);
/* value tags on the manometer */
function tag(){const c=document.createElement('canvas');c.width=256;c.height=64;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(.2,.05,1);s.renderOrder=22;sc.add(s);return{c,s,last:''}}
function setTag(t,txt,col,pos){if(t.last!==txt){t.last=txt;const g=t.c.getContext('2d');g.clearRect(0,0,256,64);g.fillStyle=col;g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,34);t.s.material.map.needsUpdate=true}t.s.position.set(pos[0],pos[1],pos[2])}
const tg1=tag(),tg2=tag(),tgD=tag();

/* ---------- camera ---------- */
const VIEWS={ov:[[.35,1.75,2.8],[.3,1.0,0]],fit:[[.4,1.38,.75],[.35,1.18,0]],mano:[[.9,1.4,.6],[.88,1.2,-.22]],tank:[[-.35,1.4,.8],[-.3,1.05,0]],outlet:[[1.35,1.25,.9],[1.25,.95,0]],bench:[[-.9,1.45,1.9],[-1.0,.95,0]],top:[[.4,3.4,.5],[.4,.9,0]]};
let tw=null,lw=0,lh=0,acc=0,pw=0,mm='',mt=0,vizAcc=0;const clock=new THREE.Clock();
let _vA=0,_vK=null;function fitP(p,t){const m=Math.max(1,Math.min(2.6,1.45/Math.max(cam.aspect,.3)));return t.clone().add(p.clone().sub(t).multiplyScalar(m))}
function go(k){_vK=k;const v=VIEWS[k];tw={p0:cam.position.clone(),t0:ct.target.clone(),p1:fitP(new V3(v[0][0],v[0][1],v[0][2]),new V3(v[1][0],v[1][1],v[1][2])),t1:new V3(v[1][0],v[1][1],v[1][2]),t:0}}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const setMsg=t=>{S.msg=t};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const FNS=f=>FN[f];

/* ---------- 3D update ---------- */
function update3D(dt){const s=S,b=BN,m1=clampN(b.m1,0,ML),m2=clampN(b.m2,0,ML);
 limbW[0].scale.y=Math.max(.001,m1);limbW[1].scale.y=Math.max(.001,m2);
 const r1=readM(b.m1,P.res),r2=readM(b.m2,P.res);
 setTag(tg1,'h₁ '+r1.toFixed(3)+' m','rgba(21,101,192,.92)',[limbX[0]-.105,Y0+m1,LIMBZ+.03]);setTag(tg2,'h₂ '+r2.toFixed(3)+' m','rgba(21,101,192,.92)',[limbX[1]+.105,Y0+m2,LIMBZ+.03]);
 setTag(tgD,'Δh '+(r1-r2).toFixed(3)+' m','rgba(198,40,40,.92)',[XM,Y0+ML+.075,LIMBZ+.03]);
 tankW.scale.y=Math.max(.001,TNH*.83*s.hT/HT_);cylW.scale.y=Math.max(.001,CH_*.96*s.cyl/CYLMAX);
 wheel.rotation.y=-(s.Q/QMAX)*7;thL.scale.y=Math.max(.004,.28*s.T/60+.004);
 drawSw(s.col.t,s.col.on);pw+=((s.pump?30:0)-pw)*Math.min(1,dt*2);fan.rotation.x+=pw*dt;
 const ff=$('chkFl').checked;FLOWS.forEach(f=>{const o=!!f.on()&&ff;f.o.visible=o;if(!o)return;f.ph=(f.ph+dt*.4)%1;const a=f.o.geometry.attributes.position;for(let k=0;k<f.N;k++){const p=f.path.getPoint((f.ph+k/f.N)%1);a.array[k*3]=p.x;a.array[k*3+1]=p.y;a.array[k*3+2]=p.z}a.needsUpdate=true});
 const fl=ff&&b.Q>0;tpts.visible=fl;if(fl&&dt>0)stepTr(dt*(parseFloat($('selAnim').value)||1));
 const sv=$('chkStr').checked;STR.forEach(l=>l.visible=sv);
 vizAcc+=dt;if(vizAcc>.25||dt===0&&vizAcc>.05){vizAcc=0;paintWall();updArr()}}

/* ---------- tables ---------- */
const SCL={V:1e-6,D:1e-3},DSP={V:1e6,D:1e3};
const chg=(a,b)=>(a==null?null:a)!==(b==null?null:b);
function inCell(ed,i,f,v){const dv=v==null?null:(DSP[f]?+(v*DSP[f]).toPrecision(6):v);if(!ed)return'<td>'+(dv==null?'—':dv)+'</td>';const o=ORIG[i]?ORIG[i][f]:null;return'<td><input type="number" step="any" data-i="'+i+'" data-f="'+f+'" value="'+(dv==null?'':dv)+'"'+(chg(v,o)?' class="ed"':'')+'></td>'}
function refOf(fit,K,c){const r=LIT[fit],kt=kTheory(fit,GEO0,D0),pos=litDiff(fit,K);let txt=[],ps='—';
 if(kt!=null)txt.push(kt.toFixed(3)+' (formula, D₂ = '+(GEO0.Db*1000).toFixed(0)+' mm assumed)');if(r)txt.push(r[0]+' – '+r[1]+' (report)');
 if(fit==='enl'){ps=K!=null?(K/kt).toFixed(1)+' × the formula value':'—'}else if(pos!=null)ps=pos===0?'within the range':(pos>0?'above the range by ':'below the range by ')+Math.abs(pos).toFixed(0)+' %';
 let dp='—';if(c&&c.vh>0){if(kt!=null&&fit==='enl')dp=(c.rho*P.g*kt*c.vh).toFixed(1);else if(r)dp=(c.rho*P.g*r[0]*c.vh).toFixed(1)+' – '+(c.rho*P.g*r[1]*c.vh).toFixed(1)}
 return{txt:txt.join('; ')||'—',ps,dp}}
function lsq0(xs,ys){let a=0,b=0;for(let i=0;i<xs.length;i++){a+=xs[i]*ys[i];b+=xs[i]*xs[i]}return b>0?a/b:null}
function dataNotes(){const rc=ORIG.map(r=>rowCalc(r,P)),n=[],ix=j=>ORIG.map((r,i)=>i).filter(i=>ORIG[i].fit===FIT[j]);
 const Ac=areaOf(D0),dvs=[0,1,2,3,4].map(r=>(RV[r]-rc[r].v)/rc[r].v*100);
 const dK=ORIG.map((r,i)=>rc[i].K-r.Kr),dKm=Math.max(...dK.map(Math.abs)),ndh=ORIG.filter((r,i)=>Math.abs((r.h1-r.h2)-r.hr)<1e-9).length;
 n.push('<b>Area, velocity and loss factor.</b> The reported area 3.02×10⁻⁴ m² differs from π D² / 4 = '+sci(Ac,4)+' m² for D = 0.0196 m by '+((3.02e-4-Ac)/Ac*100).toFixed(2)+' %. The reported velocities follow the area from the diameter (V / t over π D² / 4 gives '+[0,1,2,3,4].map(r=>rc[r].v.toFixed(4)).join(', ')+' m/s against '+RV.join(', ')+'; the largest difference is '+Math.max(...dvs.map(Math.abs)).toFixed(2)+' % at reading 5). The head loss Δh = h₁ − h₂ agrees with the reported Δh in '+ndh+' of 30 entries, and K = Δh / ( v² / 2g ) recalculated from V, t, h₁ and h₂ agrees with the reported K within '+dKm.toFixed(3)+'.');
 n.push('<b>Sudden enlargement and sudden contraction.</b> The report calculates K for every fitting as Δh / ( v² / 2g ) with the velocity head of the 19.6 mm pipe. For a change of section the piezometer difference also contains the change of velocity head between the two pipes, which cannot be separated without the second diameter (not given in the report). With an assumed second diameter of '+(GEO0.Db*1000).toFixed(0)+' mm the formulas give K = '+kEnl(D0,GEO0.Db).toFixed(3)+' (enlargement, referred to the velocity head of the 19.6 mm pipe) and K = '+kCon(D0,GEO0.Db).toFixed(3)+' (contraction, Cc = '+ccOf(D0,GEO0.Db).toFixed(3)+'). The reported enlargement values (mean '+KMEAN.enl.toFixed(2)+') are several times larger and, from reading 3 on ('+KREP[2][4]+', '+KREP[3][4]+', '+KREP[4][4]+'), above 1, which is the largest value a sudden enlargement can give (discharge into a large volume). The pressure normally rises behind an enlargement, whereas the report has h₁ greater than h₂. The reported contraction values (mean '+KMEAN.con.toFixed(2)+') lie inside the quoted range 0.3 – 0.5.');
 const uk=ORIG.filter(r=>r.fit==='long').map((r,i)=>(P.res/rc[ix(3)[i]].vh).toFixed(2));
 n.push('<b>Reading resolution.</b> Δh is read to 1 mm. The uncertainty of K is therefore ± 0.001 / ( v² / 2g ): '+[0,1,2,3,4].map(r=>'±'+(P.res/rc[r].vh).toFixed(2)).join(', ')+' for readings 1 to 5. For the long bend (Δh = 0.002 to 0.004 m) and the elbow bend (0.005 to 0.017 m) this is of the size of K itself, so the fall of the long-bend K from 0.32 to 0.07 and the scatter of the elbow K (0.80, 0.57, 0.45, 0.36, 0.59) are not significant.');
 const Re=rc.slice(0,5).map(c=>c.Re),f4=Re.map(x=>.316/Math.pow(x,.25)),L=.2,hf=[0,1,2,3,4].map(r=>f4[r]*(L/D0)*rc[r].vh);
 n.push('<b>Pipe friction between the taps.</b> The report does not subtract the friction of the straight pipe between the two pressure taps. For an assumed spacing of 0.2 m the Blasius friction factor ( 0.316 / Re<sup>0.25</sup> ) gives '+hf.map(x=>(x*1000).toFixed(1)).join(', ')+' mm for readings 1 to 5, the same order as the whole Δh of the long bend (2 to 4 mm) and of the elbow bend. The loss factors of the bends are therefore upper values.');
 const lt=FIT.map((f,j)=>{const K=KMEAN[f],d=litDiff(f,K);return FN[f]+' '+K.toFixed(2)+(LIT[f]?(d===0?' (inside '+LIT[f][0]+' – '+LIT[f][1]+')':d<0?' (below '+LIT[f][0]+' – '+LIT[f][1]+' by '+Math.abs(d).toFixed(0)+' %)':' (above '+LIT[f][0]+' – '+LIT[f][1]+' by '+d.toFixed(0)+' %)'):' (formula (1 − A₁/A₂)²)')});
 n.push('<b>Comparison with the literature values of the report.</b> Mean K of the five readings: '+lt.join('; ')+'.');
 n.push('<b>Dependence on the flow.</b> K is not constant for any fitting; the mitre bend rises from '+KREP[0][0]+' to '+KREP[3][0]+' and then falls to '+KREP[4][0]+', the short bend from '+KREP[0][2]+' to '+KREP[3][2]+' and then '+KREP[4][2]+'. Changes smaller than the uncertainty above should not be interpreted. The Reynolds numbers of the report (about 6800 to 14700 with ν = 1.002×10⁻⁶ m²/s) are in the turbulent range, where K depends only weakly on Re.');
 n.push('<b>Report text.</b> The apparatus list of the report names the F1-18 pipe friction apparatus and the area is labelled L; the data used here are those of the fittings test with D = 19.6 mm. The conclusion mentions gate valves, which were not tested.');
 return n}
function renderTable(){const D=DS[ds],ed=ds==='work',del=ed||ds==='sess',rc=D.map(r=>rowCalc(r,P)),ix=D.map((r,i)=>i).filter(i=>D[i].fit===S.fit);$('dsName').textContent=DSN[ds]+' Fitting shown: '+FN[S.fit]+'.';
 $('thA').innerHTML='<tr><th>#</th><th>Volume V (mL)</th><th>Time t (s)</th><th>h₁ (m)</th><th>h₂ (m)</th><th>Δh = h₁ − h₂ (m)</th><th>Δh reported (m)</th><th>Q = V / t (m³/s)</th><th>Q reported (m³/s)</th><th>v = Q / A (m/s)</th><th>v reported (m/s)</th><th>v² / 2g (m)</th><th>v² / 2g reported (m)</th>'+(del?'<th></th>':'')+'</tr>';
 $('thB').innerHTML='<tr><th>#</th><th>D (mm)</th><th>Water (°C)</th><th>ν (m²/s)</th><th>Re</th><th>Regime (guideline)</th><th>K = Δh / ( v² / 2g )</th><th>K reported</th><th>K − K reported</th><th>± K (reading resolution)</th><th>Reference K</th><th>Position against the reference</th><th>Pressure drop ρ g Δh (Pa)</th><th>Pressure drop at the reference K (Pa)</th></tr>';
 $('tbA').innerHTML=ix.length?ix.map((i,k)=>{const r=D[i],c=rc[i];return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(r.rd||k+1)+'</td>'+inCell(ed,i,'V',r.V)+inCell(ed,i,'t',r.t)+inCell(ed,i,'h1',r.h1)+inCell(ed,i,'h2',r.h2)+'<td><b>'+fx(c.dh,3)+'</b></td><td>'+fx(r.hr,3)+'</td><td>'+sci(c.Q,4)+'</td><td>'+sci(r.Qr,4)+'</td><td>'+fx(c.v,4)+'</td><td>'+fx(r.vr,4)+'</td><td>'+fx(c.vh,5)+'</td><td>'+fx(r.vhr,4)+'</td>'+(del?'<td><button data-del="'+i+'">✕</button></td>':'')+'</tr>'}).join(''):'<tr><td colspan="14" style="text-align:left;color:var(--mu)">No readings for this fitting yet. Start a collection, then press Record reading.</td></tr>';
 $('tbB').innerHTML=ix.length?ix.map((i,k)=>{const r=D[i],c=rc[i],rf=refOf(r.fit,c.K,c);return'<tr data-i="'+i+'"'+(i===sel?' class="sel"':'')+'><td>'+(r.rd||k+1)+'</td>'+inCell(ed,i,'D',r.D)+(ed?inCell(ed,i,'T',r.T):'<td>'+(r.T==null?'not recorded':r.T)+'</td>')+'<td>'+sci(c.nu,4)+'</td><td>'+fx(c.Re,0)+'</td><td>'+(c.reg?cap(c.reg):'—')+'</td><td><b>'+fx(c.K,2)+'</b></td><td>'+fx(r.Kr,2)+'</td><td>'+(c.K!=null&&r.Kr!=null?(c.K-r.Kr>=0?'+':'')+(c.K-r.Kr).toFixed(3):'—')+'</td><td>'+(c.uK!=null?'±'+c.uK.toFixed(2):'—')+'</td><td>'+rf.txt+'</td><td>'+rf.ps+'</td><td>'+fx(c.dp,1)+'</td><td>'+rf.dp+'</td></tr>'}).join(''):'<tr><td colspan="14" style="text-align:left;color:var(--mu)">—</td></tr>';
 document.querySelectorAll('#tbA tr[data-i],#tbB tr[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON')return;sel=+tr.dataset.i;renderTable()});
 document.querySelectorAll('#tbA input,#tbB input').forEach(inp=>inp.onchange=()=>{const v=parseFloat(inp.value),f=inp.dataset.f,r=D[+inp.dataset.i],ok=isFinite(v)&&(f==='h1'||f==='h2'?(v>=0&&v<=1):v>0)&&(f!=='T'||(v>=0&&v<=60))&&(f!=='D'||(v>=1&&v<=80));
  if(!ok&&!(f==='T'&&inp.value==='')){renderAll();return}
  if(f==='T'){r.T=inp.value===''?null:v;r.nu=r.T==null?NU_REP:null}else r[f]=v*(SCL[f]||1);renderAll()});
 document.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>{D.splice(+b.dataset.del,1);sel=Math.max(0,Math.min(sel,D.length-1));renderAll()});
 $('toolA').innerHTML=ed?'<button id="aR">Add a row for this fitting</button><button id="rR">Restore report readings</button>':ds==='sess'?'<button id="xR">Clear live readings</button>':'';
 if(ed){$('aR').onclick=()=>{const k=D.filter(r=>r.fit===S.fit).length+1;D.push({fit:S.fit,rd:k,V:1e-3,t:null,h1:null,h2:null,D:D0,T:20,nu:null,hr:null,Qr:null,vr:null,vhr:null,Kr:null});sel=D.length-1;renderAll()};$('rR').onclick=()=>{DS.work=ORIG.map(cp);sel=0;renderAll()}}
 if(ds==='sess')$('xR').onclick=()=>{D.length=0;sel=0;renderAll()};
 /* summary of the six fittings for the data set shown */
 $('thS').innerHTML='<tr><th>Fitting</th><th>Readings</th><th>Mean K</th><th>Smallest – largest K</th><th>Mean K reported</th><th>K from the slope of Δh against v² / 2g</th><th>Reference K</th><th>Position of the mean against the reference</th></tr>';
 $('tbS').innerHTML=FIT.map(f=>{const o=D.map((r,i)=>({r,c:rc[i]})).filter(x=>x.r.fit===f&&x.c.K!=null),Ks=o.map(x=>x.c.K),Kr=o.map(x=>x.r.Kr).filter(x=>x!=null),m=mean(Ks),rf=refOf(f,m,null),sl=o.length>=2?lsq0(o.map(x=>x.c.vh),o.map(x=>x.c.dh)):null;
  return'<tr'+(f===S.fit?' class="sel"':'')+'><td>'+FN[f]+'</td><td>'+o.length+'</td><td><b>'+fx(m,2)+'</b></td><td>'+(Ks.length?Math.min(...Ks).toFixed(2)+' – '+Math.max(...Ks).toFixed(2):'—')+'</td><td>'+fx(mean(Kr),2)+'</td><td>'+fx(sl,2)+'</td><td>'+rf.txt+'</td><td>'+rf.ps+'</td></tr>'}).join('');
 const o=ix.map(i=>({r:D[i],c:rc[i]})).filter(x=>x.c.K!=null),kv=(a,b)=>'<div><span>'+a+'</span><b>'+b+'</b></div>';
 $('stats').innerHTML=o.length?kv('Readings of this fitting',o.length)+kv('Mean K',mean(o.map(x=>x.c.K)).toFixed(2))+kv('Mean K reported',fx(mean(o.map(x=>x.r.Kr).filter(x=>x!=null)),2))+kv('Largest | K − K reported |',(()=>{const d=o.filter(x=>x.r.Kr!=null).map(x=>Math.abs(x.c.K-x.r.Kr));return d.length?Math.max(...d).toFixed(3):'—'})())+kv('Re, smallest and largest',Math.min(...o.map(x=>x.c.Re)).toFixed(0)+' and '+Math.max(...o.map(x=>x.c.Re)).toFixed(0)):'';
 $('valid').innerHTML=ds!=='sess'?'<h3>Data notes</h3>'+dataNotes().map(t=>'<div class="note">'+t+'</div>').join(''):''}
function renderAll(){BN=bench(S,P);renderTable();renderChart();dash();syncUI();renderSamp();renderDisc();renderWP();paintWall()}
function renderWP(){const T=[0,10,20,30,40,50,60],w=S?props(S.T,S.muOv):props(20);
 $('wth').innerHTML='<tr><th>T (°C)</th><th>ρ (kg/m³)</th><th>μ (Pa·s)</th><th>ν (m²/s)</th></tr>';
 $('wtb').innerHTML=T.map(t=>{const p=props(t);return'<tr><td>'+t+'</td><td>'+p.rho.toFixed(2)+'</td><td>'+sci(p.mu,4)+'</td><td>'+sci(p.nu,4)+'</td></tr>'}).join('')+'<tr class="sel"><td>'+(S?S.T:20).toFixed(1)+' (bench)</td><td>'+w.rho.toFixed(2)+'</td><td>'+sci(w.mu,4)+'</td><td>'+sci(w.nu,4)+'</td></tr>'}
function renderSamp(){const blk=(i,k)=>{const r=ORIG[i],c=rowCalc(r,P);return'<p><b>'+FN[r.fit]+', reading '+r.rd+' (V = 0.001 m³, t = '+r.t+' s, h₁ = '+r.h1+' m, h₂ = '+r.h2+' m)</b></p><span class="eq">Q = V / t = 0.001 / '+r.t+' = '+sci(c.Q,4)+' m³/s    (reported '+sci(r.Qr,3)+')</span><span class="eq">v = Q / A = '+sci(c.Q,4)+' / '+sci(c.A,4)+' = '+c.v.toFixed(4)+' m/s    (reported '+r.vr+')</span><span class="eq">v² / 2g = '+c.v.toFixed(4)+'² / ( 2 × 9.81 ) = '+c.vh.toFixed(5)+' m    (reported '+r.vhr+')</span><span class="eq">Δh = h₁ − h₂ = '+c.dh.toFixed(3)+' m    K = Δh / ( v² / 2g ) = '+c.K.toFixed(2)+'    (reported '+r.Kr+')</span><span class="eq">Re = v D / ν = '+c.v.toFixed(4)+' × 0.0196 / '+sci(r.nu,3)+' = '+c.Re.toFixed(0)+'   uncertainty of K from the reading resolution: ± '+c.uK.toFixed(2)+'</span>'};
 const kt=kEnl(D0,GEO0.Db);$('samp').innerHTML='<p><b>Pipe area</b></p><span class="eq">A = π D² / 4 = π × 0.0196² / 4 = '+sci(areaOf(D0),4)+' m²    (reported 3.02×10⁻⁴ m²)</span>'+blk(0)+blk(24)+'<p><b>Sudden enlargement, theory</b> (D₂ = '+(GEO0.Db*1000).toFixed(0)+' mm assumed)</p><span class="eq">K = ( 1 − A₁ / A₂ )² = ( 1 − '+(D0*D0/(GEO0.Db*GEO0.Db)).toFixed(3)+' )² = '+kt.toFixed(3)+'    h<sub>L</sub> = ( v₁ − v₂ )² / 2g = K v₁² / 2g</span><p><b>Sudden contraction, theory</b></p><span class="eq">C<sub>c</sub> = 0.62 + 0.38 ( A₂ / A₁ )³ = '+ccOf(D0,GEO0.Db).toFixed(3)+'    K = ( 1 / C<sub>c</sub> − 1 )² = '+kCon(D0,GEO0.Db).toFixed(3)+'  (referred to v₂² / 2g of the 19.6 mm pipe)</span>'}
function renderDisc(){const mk=f=>mean(ORIG.filter(r=>r.fit===f).map(r=>rowCalc(r,P).K));$('disc').innerHTML='<p>Original readings — five flow rates from 1.05×10⁻⁴ to 2.27×10⁻⁴ m³/s (6.3 to 13.6 L/min) in the 19.6 mm pipe give velocities of 0.35 to 0.75 m/s and Reynolds numbers of about 6800 to 14600, so the flow is turbulent by the guideline in every reading.</p><p>The head loss Δh rises with the flow in every fitting, and the loss factors K = Δh / ( v² / 2g ) average '+FIT.map(f=>FN[f].toLowerCase()+' '+mk(f).toFixed(2)).join(', ')+'. The order of the fittings is the expected one: the long (large radius) bend and the elbow bend lose least, the short bend and the mitre bend most. The mitre and short bends lose several times more than the elbow and long bends because the flow separates at the inner wall behind the sharp corner and forms a recirculation zone.</p><p>Comparison with the literature values of the report: the mitre bend and the contraction are inside the quoted ranges, the short bend is above its range, the elbow and the long bend are below theirs (the long bend by a small margin and with a reading uncertainty of the size of the value itself). The enlargement values are well above the formula value for an assumed 26 mm second pipe. Details and the limits of the method are listed in the data notes.</p>'}

/* ---------- dashboard ---------- */
const fric=(b,L)=>{const f=b.Re<2300?64/Math.max(b.Re,1):.316/Math.pow(Math.max(b.Re,1),.25);return f*(L/S.D)*b.vh};
function dash(){const s=S,b=BN,w=b.w,c=s.col,Qc=c.t>0?c.V/c.t:null,Rc=Qc!=null?reOf(Qc,s.D,w.nu):null,r1=readM(b.m1,P.res),r2=readM(b.m2,P.res),hme=r1-r2,Kb=b.vh>0?hme/b.vh:null,kt=b.Kth,lit=LIT[s.fit],tp=tapS(PA,s.g),Lt=tp[1]-tp[0];
 let thD='—',df='—';if(kt!=null){thD=(b.dpth).toFixed(1)+' Pa  (K = '+kt.toFixed(3)+', formula'+(lit?'; report range '+lit[0]+' – '+lit[1]:'')+')';df=b.Q>0&&b.vh>0&&kt>0?((hme-kt*b.vh)/(kt*b.vh)*100).toFixed(0)+' % of the formula value':'—'}
 else if(lit){thD=(w.rho*P.g*lit[0]*b.vh).toFixed(1)+' – '+(w.rho*P.g*lit[1]*b.vh).toFixed(1)+' Pa  (K = '+lit[0]+' – '+lit[1]+', report range)';const d=Kb!=null?litDiff(s.fit,Kb):null;df=d==null?'—':d===0?'inside the range':(d>0?'above':'below')+' the range by '+Math.abs(d).toFixed(0)+' %'}
 const rows=[['Fitting on the bench',FN[s.fit]],['Flow rate Q',sci(b.Q,3)+' m³/s = '+(b.Q*1e3).toFixed(4)+' L/s = '+(b.Q*6e4).toFixed(2)+' L/min'],['Pipe diameter D / area A = π D² / 4',(s.D*1000).toFixed(2)+' mm / '+sci(b.A,4)+' m²'],['Mean velocity v = Q / A',b.v.toFixed(4)+' m/s'],['Velocity head v² / 2g',b.vh.toFixed(5)+' m'],
 ['Water temperature',s.T.toFixed(1)+' °C'],['Density ρ / dynamic viscosity μ',w.rho.toFixed(2)+' kg/m³ / '+sci(w.mu,4)+' Pa·s'+(s.muOv?' (set by hand)':'')],['Reynolds number Re = v D / ν',b.Re.toFixed(0)+'  ('+cap(b.reg)+', guideline)'],
 ['Piezometric head before / after the fitting, h₁ / h₂',r1.toFixed(3)+' m / '+r2.toFixed(3)+' m'],['Pressure before / after the fitting (gauge, ρ g h)',(w.rho*P.g*r1).toFixed(0)+' Pa / '+(w.rho*P.g*r2).toFixed(0)+' Pa'],['Differential head Δh = h₁ − h₂',hme.toFixed(4)+' m'+(b.off?'  — a column is off the scale':'')],
 ['Loss factor K = Δh / ( v² / 2g ) from the manometer',Kb!=null?Kb.toFixed(2):'—'],['Loss factor of the bench model (report mean, scaled with the geometry)',b.K.toFixed(3)],['Pressure drop, experimental ρ g Δh',(w.rho*P.g*hme).toFixed(1)+' Pa'],['Pressure drop, theoretical or reference',thD],['Experimental against theoretical',df],
 ['Pipe friction between the taps (estimate, Blasius; not subtracted)',(fric(b,Lt)*1000).toFixed(2)+' mm over '+(Lt*1000).toFixed(0)+' mm'],
 ['Collected volume V / time t',(c.V*1e6).toFixed(1)+' mL / '+c.t.toFixed(2)+' s'+(c.on?'  (running)':'')],['Q from the collection, V / t',Qc!=null?sci(Qc,4)+' m³/s':'—'],['Supply tank level',(s.hT/HT_*100).toFixed(0)+' % of the overflow level'+(s.pump?' (constant head)':'')]];
 $('dash').innerHTML=rows.map(a=>'<tr><td>'+a[0]+'</td><td>'+a[1]+'</td></tr>').join('');
 $('hQ').textContent=(b.Q*6e4).toFixed(2)+' L/min';$('hV').textContent=b.v.toFixed(3)+' m/s';$('hRe').textContent=b.Re.toFixed(0);$('hK').textContent=Kb!=null?Kb.toFixed(2):'—';$('hH').textContent=hme.toFixed(3)+' m';$('runtag').textContent='Run time '+s.run.toFixed(2)+' s';
 let m=s.msg;if(!m){if(!s.pump&&s.hT<.003)m='The supply tank is empty: there is no flow. Start the pump to fill it.';else if(!s.pump)m='The pump is stopped: the head falls as the supply tank empties and the flow decreases.';else if(b.Q>0&&b.hm<.005)m='The head loss is below 5 mm: with a manometer resolution of '+(P.res*1000).toFixed(1)+' mm the loss factor is uncertain. Increase the flow rate.';else if(b.off)m='A manometer column is off its scale (0 to 0.5 m): lower the flow rate or move the mean level.'}
 $('msg').textContent=m;
 $('last').innerHTML=b.Q>0?'<b>'+FN[s.fit]+'</b>: Q = '+(b.Q*6e4).toFixed(2)+' L/min, v = '+b.v.toFixed(3)+' m/s, Re = '+b.Re.toFixed(0)+' ('+b.reg+'). The manometer shows h₁ = '+r1.toFixed(3)+' m and h₂ = '+r2.toFixed(3)+' m, a head loss of '+hme.toFixed(3)+' m, so K = '+(Kb!=null?Kb.toFixed(2):'—')+'.':'No flow: the flow control valve is closed or the supply tank is empty; both manometer columns stand at the same level.';
 $('swk').innerHTML='<div><span>Stopwatch</span><b>'+c.t.toFixed(2)+' s'+(c.on?' ▶':'')+'</b></div><div><span>Volume in the measuring tank</span><b>'+(s.cyl*1e6).toFixed(0)+' mL</b></div><div><span>V / t</span><b>'+(Qc!=null?(Qc*1e3).toFixed(4)+' L/s':'—')+'</b></div><div><span>Q from V / t</span><b>'+(Qc!=null?(Qc*6e4).toFixed(2)+' L/min':'—')+'</b></div>'}

/* ---------- graphs ---------- */
const TABS=['K vs flow rate','Head loss vs flow rate','K vs Reynolds number','Pressure drop of each fitting','Six-fitting comparison','Experimental vs theoretical loss'];
function renderChart(){if(CH){CH.destroy();CH=null}const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mu').trim()||'#586879';Chart.defaults.borderColor='rgba(128,140,155,.3)';
 const D=DS[ds],rc=D.map(r=>rowCalc(r,P)),b=BN,A=b.A,byFit={};FIT.forEach(f=>byFit[f]=[]);D.forEach((r,i)=>{const c=rc[i];if(byFit[r.fit]&&c.K!=null&&c.Q>0)byFit[r.fit].push({r,c})});
 const base=(xt,yt)=>({animation:false,maintainAspectRatio:false,scales:{x:{title:{display:true,text:xt}},y:{title:{display:true,text:yt}}},plugins:{legend:{position:'bottom'}}});
 const line=(label,data,col,dash,wd)=>({label,data,showLine:true,pointRadius:0,borderColor:col,borderWidth:wd||2,borderDash:dash||[]});
 const dots=(label,data,col,r,st)=>({label,data,showLine:false,pointRadius:r||5,backgroundColor:col,borderColor:col,pointStyle:st||'circle'});
 const hme=readM(b.m1,P.res)-readM(b.m2,P.res),Kb=b.vh>0?hme/b.vh:null,fi=FIT.indexOf(S.fit),lit=LIT[S.fit],kt=b.Kth;
 const series=(fxx,fyy)=>FIT.filter(f=>byFit[f].length).map(f=>{const k=FIT.indexOf(f),sel_=f===S.fit,col=PAL[k];return{label:FN[f],data:byFit[f].slice().sort((a,c)=>a.c.Q-c.c.Q).map(o=>({x:fxx(o),y:fyy(o)})),showLine:true,borderColor:col,backgroundColor:col,pointRadius:sel_?6:3.5,borderWidth:sel_?2.4:1.2,borderDash:sel_?[]:[4,3]}});
 const dn=ds==='sess'?'Live readings':ds==='work'?'Student readings':'Report readings';
 let cfg,nt='';const qa=geom0(0,QMAX,40);
 if(tab===1){const ds_=series(o=>o.c.Q*1e3,o=>o.c.K);ds_.push(line('Bench model, '+FN[S.fit],[{x:0,y:b.K},{x:QMAX*1e3,y:b.K}],PAL[fi],[2,2],1.6));if(b.Q>0&&Kb!=null)ds_.push(dots('Bench now (manometer)',[{x:b.Q*1e3,y:Kb}],'#111',9,'star'));
  const o=base('Flow rate Q (L/s)','Loss factor K = Δh / ( v² / 2g )');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='K is almost independent of the flow rate for the bends, as expected in turbulent flow; the scatter of the elbow and long bends is of the size of the reading uncertainty (±0.001 m in Δh). The data set shown is: '+dn.toLowerCase()+'.'}
 else if(tab===2){const ds_=series(o=>o.c.Q*1e3,o=>o.c.dh);ds_.push(line('Bench model, '+FN[S.fit]+' (h = K v² / 2g)',qa.map(q=>{const v=q/A;return{x:q*1e3,y:b.K*v*v/(2*P.g)}}),PAL[fi],[2,2],1.6));if(b.Q>0)ds_.push(dots('Bench now (manometer)',[{x:b.Q*1e3,y:hme}],'#111',9,'star'));
  const o=base('Flow rate Q (L/s)','Head loss Δh = h₁ − h₂ (m)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};nt='The head loss rises with the square of the flow rate (h<sub>m</sub> = K v² / 2g with K constant), and the order of the fittings is the order of their K.'}
 else if(tab===3){const ds_=series(o=>o.c.Re,o=>o.c.K),res=Object.values(byFit).flat().map(o=>o.c.Re),rmin=Math.min(...res,b.Re>0?b.Re:1e9,5000),rmax=Math.max(...res,b.Re,15000);
  if(kt!=null)ds_.push(line('Formula value, '+FN[S.fit],[{x:rmin,y:kt},{x:rmax,y:kt}],'#555',[6,4],1.5));if(lit){ds_.push(line('Report range, minimum',[{x:rmin,y:lit[0]},{x:rmax,y:lit[0]}],'#8a97a5',[3,3],1.3));ds_.push(line('Report range, maximum',[{x:rmin,y:lit[1]},{x:rmax,y:lit[1]}],'#8a97a5',[3,3],1.3))}
  if(b.Q>0&&Kb!=null)ds_.push(dots('Bench now (manometer)',[{x:b.Re,y:Kb}],'#111',9,'star'));const o=base('Reynolds number Re','Loss factor K');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='In the turbulent range K depends only weakly on the Reynolds number. The dashed grey lines are the literature range of the report (or the formula value) for the fitting on the bench.'}
 else if(tab===4){const rds=[...new Set(D.map(r=>r.rd))].filter(x=>x!=null).sort((a,c)=>a-c).slice(0,8),ds_=rds.map((rd,k)=>({label:'Reading '+rd,data:FIT.map(f=>{const i=D.findIndex(r=>r.fit===f&&r.rd===rd);return i>=0&&rc[i].dp!=null?rc[i].dp:null}),backgroundColor:PAL[k%6]}));
  const bn=FIT.map(f=>f===S.fit&&b.Q>0?b.w.rho*P.g*hme:null);ds_.push({label:'Bench now, '+FN[S.fit],data:bn,backgroundColor:'#111'});const o=base('Fitting','Pressure drop ρ g Δh (Pa)');o.scales.x.type='category';o.scales.y.min=0;cfg={type:'bar',data:{labels:FIT.map(f=>FN[f]),datasets:ds_},options:o};
  nt='Pressure drop ρ g Δh across each fitting for every reading. The readings differ in flow rate (reading 1 is the smallest and reading 5 the largest), so the bars of one fitting rise with the reading number.'}
 else if(tab===5){const means=FIT.map(f=>byFit[f].length?mean(byFit[f].map(o=>o.c.K)):null),rng=FIT.map(f=>LIT[f]?[LIT[f][0],LIT[f][1]]:null),th=FIT.map(f=>f==='enl'||f==='con'?kTheory(f,GEO0,D0):null),bk=FIT.map(f=>kSim(f,S.g,S.D));
  const ds_=[{label:'Mean K of the data set shown ('+dn.toLowerCase()+')',data:means,backgroundColor:PAL[0]},{label:'Literature range of the report',data:rng,backgroundColor:'rgba(138,151,165,.55)'},{label:'Formula (enlargement: (1 − A₁/A₂)²; contraction: Cc model), D₂ = '+(GEO0.Db*1000).toFixed(0)+' mm assumed',data:th,backgroundColor:PAL[1]},{label:'Virtual bench (present geometry)',data:bk,backgroundColor:PAL[2]}];
  const o=base('Fitting','Loss factor K');o.scales.y.min=0;cfg={type:'bar',data:{labels:FIT.map(f=>FN[f]),datasets:ds_},options:o};nt='Mean loss factor of each fitting compared with the literature range of the report and the formula values. The mitre bend range (1.5 – 10) is drawn up to its upper limit.';
  o.scales.y.max=Math.max(4,...means.filter(x=>x!=null),...bk)*1.15}
 else{const o_=byFit[S.fit],xs=o_.map(o=>o.c.vh),ys=o_.map(o=>o.c.dh),Kf=lsq0(xs,ys),xm=Math.max(.03,...xs,b.vh)*1.15,ds_=[];
  if(o_.length)ds_.push(dots(dn+', '+FN[S.fit],o_.map(o=>({x:o.c.vh,y:o.c.dh})),PAL[fi],7));
  if(Kf!=null)ds_.push(line('Fit through the origin: K = '+Kf.toFixed(2),[{x:0,y:0},{x:xm,y:Kf*xm}],PAL[fi],[],2));
  if(kt!=null)ds_.push(line('Formula, K = '+kt.toFixed(3),[{x:0,y:0},{x:xm,y:kt*xm}],'#555',[6,4],1.5));if(lit){ds_.push(line('Report range, K = '+lit[0],[{x:0,y:0},{x:xm,y:lit[0]*xm}],'#8a97a5',[3,3],1.3));ds_.push(line('Report range, K = '+lit[1],[{x:0,y:0},{x:xm,y:lit[1]*xm}],'#8a97a5',[3,3],1.3))}
  if(b.Q>0)ds_.push(dots('Bench now (manometer)',[{x:b.vh,y:hme}],'#111',9,'star'));const o=base('Velocity head v² / 2g (m)','Head loss Δh (m)');o.scales.x.min=0;o.scales.y.min=0;cfg={type:'scatter',data:{datasets:ds_},options:o};
  nt='The slope of the head loss against the velocity head is the loss factor K'+(Kf!=null?' ('+Kf.toFixed(2)+' for the points shown)':'')+'. The dashed lines are the theoretical or literature values for this fitting.'}
 $('cmpTxt').innerHTML=nt?'<div class="sub">'+nt+'</div>':'';CH=new Chart($('ch'),cfg)}
function geom0(a,b,n){const o=[];for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);return o}
$('tabs').innerHTML=TABS.map((t,i)=>'<button data-t="'+(i+1)+'"'+(i===0?' class="on"':'')+'>'+(i+1)+'. '+t+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=+b.dataset.t;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));renderChart()});

/* ---------- parameters ---------- */
const ST=(a,b,c)=>'<tr><td>'+a+'</td><td>'+b+'</td><td><span class="chip '+c[0]+'">'+c[1]+'</span></td></tr>';
function buildPars(){$('par').innerHTML='<tr><th>Parameter</th><th>Value</th><th>Status</th></tr>'+PARS.map(a=>'<tr><td>'+a[1]+' ('+a[2]+')</td><td><input type="number" id="p_'+a[0]+'" min="'+a[4]+'" max="'+a[5]+'" step="'+a[6]+'" value="'+P[a[0]]+'"></td><td><span class="chip '+a[3]+'">'+(a[3]==='asm'?'Assumed':'Reported')+'</span></td></tr>').join('')+
 ST('Pipe diameter D (m)','0.0196',['rep','Reported'])+ST('Area of the pipe (m²)','3.02×10⁻⁴ (π D² / 4 = 3.017×10⁻⁴)',['rep','Reported'])+ST('Collected volume (m³)','0.001',['rep','Reported'])+ST('Number of readings / fittings','5 / 6',['rep','Reported'])+ST('Water temperature of the report','not recorded; 20 °C and ν = 1.002×10⁻⁶ m²/s used',['asm','Assumed'])+
 ST('Second pipe diameter of the enlargement and the contraction (mm)','26',['asm','Assumed'])+ST('Centreline radius of the elbow / short / long bend (mm)','20 / 50 / 100',['asm','Assumed'])+ST('Deflection angle of the mitre bend','90°',['asm','Assumed'])+ST('Pressure taps from the fitting, upstream / downstream (mm)','100 / 100',['asm','Assumed'])+
 ST('Loss factor of the virtual bench','report mean K of the fitting, scaled with the geometry',['asm','Assumed'])+ST('Pump delivery / largest flow set by the valve (mL/s)','320 / 300',['asm','Assumed'])+ST('Plan area of the supply tank (cm²) / capacity of the measuring tank (mL)','40 / 2000',['asm','Assumed'])+ST('Reynolds number limits of the flow regimes','2300 / 4000',['asm','Guideline']);
 PARS.forEach(a=>$('p_'+a[0]).onchange=applyPars)}
function applyPars(){const bad=[];PARS.forEach(a=>{const e=$('p_'+a[0]),v=parseFloat(e.value);if(!isFinite(v)||v<a[4]||v>a[5]){bad.push(a[1].split(' (')[0]);e.value=P[a[0]]}else P[a[0]]=v});$('pmsg').textContent=bad.length?'A value outside the allowed range was ignored: '+bad.join('; ')+'.':'';applyVX();renderAll()}

/* ---------- actions ---------- */
function applyVX(){const v=$('chkVX').checked?P.vx:1;if(v!==VX){VX=v;rebuildGeo()}}
function setQ(q){S.Q=clampN(q,0,QMAX);syncUI()}
function geoChanged(){const g=S.g;S.D=clampN(S.D,.01,.04);g.ang=clampN(g.ang,30,90);g.R.elbow=clampN(g.R.elbow,.015,.05);g.R.short=clampN(g.R.short,.03,.08);g.R.long=clampN(g.R.long,.06,.15);g.Db=clampN(g.Db,Math.max(S.D*1.1,.015),.06);g.du=clampN(g.du,.08,.25);g.dd=clampN(g.dd,.08,.25);rebuildGeo();renderAll()}
function firstOf(f){const i=DS[ds].findIndex(r=>r.fit===f);return i<0?0:i}
function setFit(f){S.fit=f;sel=firstOf(f);rebuildGeo();renderAll();go('fit')}
document.querySelectorAll('#fitb button').forEach(b=>b.onclick=()=>setFit(b.dataset.f));
$('qsl').oninput=e=>setQ(+e.target.value*1e-6);$('iQ').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v))setQ(v*1e-6);syncUI()};
$('iD').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.D=v/1000;geoChanged()}else syncUI()};
$('iAng').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.g.ang=v;geoChanged()}else syncUI()};
$('iRb').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.g.R[S.fit]=v/1000;geoChanged()}else syncUI()};
$('iDb').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.g.Db=v/1000;geoChanged()}else syncUI()};
$('idu').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.g.du=v/1000;geoChanged()}else syncUI()};$('idd').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){S.g.dd=v/1000;geoChanged()}else syncUI()};
$('tsl').oninput=e=>{S.T=+e.target.value;renderAll()};
$('imu').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)&&v>0){S.muOv=clampN(v,.2,5)*1e-3;renderAll()}else syncUI()};
$('bmuT').onclick=()=>{S.muOv=null;renderAll()};
$('msl').oninput=e=>{S.Hm=+e.target.value;syncUI()};
$('bpump').onclick=()=>{S.pump=!S.pump;syncUI()};$('bpause').onclick=()=>{S.paused=!S.paused;syncUI()};
$('chkVX').onchange=()=>{applyVX();renderAll()};$('selCol').onchange=()=>{paintWall()};$('chkVec').onchange=()=>updArr();
$('bcol').onclick=()=>{const c=S.col;if(c.on){c.on=false;setMsg('Collection stopped at '+c.t.toFixed(2)+' s with '+(c.V*1e6).toFixed(1)+' mL.');return}
 c.mode=$('cmode').value;c.target=clampN(parseFloat($('ctime').value)||10,1,300);c.tv=clampN((parseFloat($('cvol').value)||1000)*1e-6,5e-5,CYLMAX);S.cyl=0;c.t=0;c.V=0;c.on=true;if(S.Qe<=0)setMsg('There is no flow to collect.')};
$('bcemp').onclick=()=>{S.col.on=false;S.col.t=0;S.col.V=0;S.cyl=0;setMsg('The measuring tank is emptied and the stopwatch is reset.')};
$('bcrec').onclick=()=>{const c=S.col;if(c.on){setMsg('Stop the collection (or wait for it to end) before recording.');return}if(!(c.V>0&&c.t>0)){setMsg('Make a collection first: start it, wait for the stopwatch to stop and then record.');return}
 const b=BN,k=DS.sess.filter(r=>r.fit===S.fit).length+1;DS.sess.push({fit:S.fit,rd:k,V:c.V,t:+c.t.toFixed(2),h1:+readM(b.m1,P.res).toFixed(4),h2:+readM(b.m2,P.res).toFixed(4),D:S.D,T:S.T,mu:S.muOv,nu:null,hr:null,Qr:null,vr:null,vhr:null,Kr:null});ds='sess';$('dsSel').value='sess';sel=DS.sess.length-1;renderAll()};
$('breset').onclick=()=>{S=mkRig();S.paused=false;S.Q=RQ[0];S.Qe=S.Q;setDefaults();VX=P.vx;$('chkVX').checked=true;rebuildGeo();syncUI();renderAll();setMsg('The experiment is reset.');go('fit')};
function setDefaults(){$('ctime').value=10;$('cvol').value=1000;$('cmode').value='vol';$('selCol').value='off'}
$('dsSel').onchange=e=>{ds=e.target.value;sel=firstOf(S.fit);renderAll()};
function setBenchRow(r){S.fit=r.fit;S.D=clampN(r.D>0?r.D:D0,.01,.04);S.T=r.T!=null?clampN(r.T,0,60):20;S.muOv=r.mu>0?r.mu:null;if(r.V>0&&r.t>0)S.Q=Math.min(QMAX,r.V/r.t);S.g.Db=clampN(S.g.Db,S.D*1.1,.06);rebuildGeo();S.Qe=S.Q;renderAll()}
$('bload').onclick=()=>{const r=DS[ds][sel];if(!r)return;setBenchRow(r);const c=rowCalc(r,P);setMsg('Bench set to '+FN[r.fit].toLowerCase()+', reading '+(r.rd||'')+': Q = V / t = '+(S.Q*6e4).toFixed(2)+' L/min. The manometer of the virtual bench shows Δh = '+(BN.hm*1000).toFixed(1)+' mm; the row has '+(c.dh!=null?(c.dh*1000).toFixed(1)+' mm':'no Δh')+'.')};
function syncUI(){const s=S,act=document.activeElement,set=(id,v)=>{if(act!==$(id))$(id).value=v};const w=props(s.T,s.muOv),g=s.g,f=s.fit,tp=tapS(PA,g);
 $('bpump').textContent=s.pump?'Pump: running':'Pump: stopped';$('bpump').classList.toggle('on',s.pump);$('bpause').textContent=s.paused?'Resume':'Pause';$('bpause').classList.toggle('on',!!s.paused);$('bcol').textContent=s.col.on?'Stop collection':'Start collection';$('bcol').classList.toggle('on',s.col.on);
 $('qsl').max=QMAX*1e6;$('qsl').step=.5;$('qsl').value=s.Q*1e6;$('qv').textContent=(s.Q*1e6).toFixed(1)+' mL/s ('+(s.Q*6e4).toFixed(2)+' L/min)';set('iQ',+(s.Q*1e6).toFixed(2));
 set('iD',+(s.D*1000).toFixed(2));set('iAng',+g.ang.toFixed(0));set('iRb',+((g.R[f]||0)*1000).toFixed(1));set('iDb',+(g.Db*1000).toFixed(1));set('idu',+(g.du*1000).toFixed(0));set('idd',+(g.dd*1000).toFixed(0));
 $('gAng').style.display=f==='mitre'?'':'none';$('gRb').style.display=(f==='elbow'||f==='short'||f==='long')?'':'none';$('gDb').style.display=(f==='enl'||f==='con')?'':'none';
 document.querySelectorAll('#fitb button').forEach(b=>b.classList.toggle('on',b.dataset.f===f));
 $('tv').textContent=s.T.toFixed(1)+' °C';$('tsl').value=s.T;set('imu',+(w.mu*1000).toFixed(4));$('mv').textContent=s.Hm.toFixed(3)+' m';$('msl').value=s.Hm;
 $('fnote').textContent=FN[f]+': the taps are '+(g.du*1000).toFixed(0)+' mm before and '+(g.dd*1000).toFixed(0)+' mm after the fitting (tap spacing along the pipe '+((tp[1]-tp[0])*1000).toFixed(0)+' mm). Loss factor of the bench for this geometry: K = '+kSim(f,g,s.D).toFixed(3)+(kTheory(f,g,s.D)!=null?'; formula value '+kTheory(f,g,s.D).toFixed(3):'')+'.';
 $('qnote').textContent='Flow rates of the report: 6.3 to 13.6 L/min (velocity 0.35 to 0.75 m/s in the 19.6 mm pipe). Largest flow of the bench: '+(QMAX*6e4).toFixed(0)+' L/min.';
 $('wnote').textContent='ρ = '+w.rho.toFixed(1)+' kg/m³, μ = '+sci(w.mu,3)+' Pa·s, ν = '+sci(w.nu,3)+' m²/s'+(s.muOv?' (viscosity set by hand)':' at '+s.T.toFixed(1)+' °C')+'.';
 $('mnote').textContent='The two columns move equally in opposite directions about this level because the air above them is trapped; h₁ − h₂ is the head loss of the fitting. Scale 0 to 0.5 m.';
 $('hnote').textContent='Simplified physics-based flow visualisation (illustrative, not CFD). Pipe radius drawn ×'+VX.toFixed(1)+'; lengths to scale.';
 document.querySelectorAll('#trb button').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.q-s.Q)<1e-12))}

/* ---------- main loop ---------- */
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),w=vw.clientWidth,h=vw.clientHeight;
 if(w!==lw||h!==lh){rd.setSize(w,h,false);cam.aspect=w/h;if(Math.abs(cam.aspect-_vA)>.03){const _fr=_vA===0;_vA=cam.aspect;if(_vK){go(_vK);if(_fr&&tw)tw.t=1}}cam.updateProjectionMatrix();lw=w;lh=h}
 if(tw){tw.t=Math.min(1,tw.t+dt/.9);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);ct.target.lerpVectors(tw.t0,tw.t1,e);if(tw.t>=1)tw=null}
 ct.update();const sd=S.paused?0:dt;if(sd>0)stepRig(S,sd,P);BN=bench(S,P);
 if(S.msg!==mm){mm=S.msg;mt=6}if(S.msg){mt-=dt;if(mt<=0){S.msg='';mm=''}}
 update3D(sd);acc+=dt;
 if(acc>.25){acc=0;dash();const k=[Math.round(BN.Q*1e7),S.fit,S.D,S.T,ds,S.g.ang,S.g.Db,S.g.du,S.g.dd,S.g.R.elbow,S.g.R.short,S.g.R.long,DS.sess.length].join('|');if(k!==loop.k){loop.k=k;renderChart()}}
 rd.render(sc,cam)}
function init(){S=mkRig();S.paused=false;VX=P.vx;buildPars();BN=bench(S,P);S.Q=RQ[0];S.Qe=S.Q;BN=bench(S,P);rebuildGeo();
 $('trb').innerHTML=RT.map((t,i)=>'<button data-q="'+(1e-3/t)+'">Run '+(i+1)+' · '+t+' s</button>').join('');
 document.querySelectorAll('#trb button').forEach(b=>b.onclick=()=>{S.D=D0;S.T=20;S.muOv=null;S.g.Db=clampN(S.g.Db,S.D*1.1,.06);rebuildGeo();S.Q=+b.dataset.q;S.Qe=S.Q;setMsg('Bench set to the report run: V = 0.001 m³ in '+(1e-3/+b.dataset.q).toFixed(2)+' s, D = 19.6 mm, water at 20 °C.');renderAll()});
 setDefaults();syncUI();renderAll();go('fit');tw.t=1;loop()}
init();
