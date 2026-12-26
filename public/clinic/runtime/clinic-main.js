import * as T from 'three';
import { createCinematicClinic } from './clinic-cinematic.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
try {
const CLINIC_ASSET_BASE=new URL('assets/',document.baseURI).href;
const PHOTO=new URL('roro_avatar_cutout.png',CLINIC_ASSET_BASE).href;
const clinicModelState={loaded:0,failed:[],total:6};
function updateClinicModelStatus(){
 const status=document.getElementById('sceneStatus');if(!status)return;
 if(window.__clinicDoctorLookError){status.textContent='تعذر تطبيق مظهر د. رورو: '+window.__clinicDoctorLookError;status.classList.add('scene-status-error');status.hidden=false;return;}
 if(clinicModelState.failed.length){
  status.textContent='تم تحميل '+clinicModelState.loaded+' من 6 شخصيات ثلاثية الأبعاد. تعذر تحميل: '+clinicModelState.failed.join('، ');
  status.classList.add('scene-status-error');status.hidden=false;return;
 }
 if(clinicModelState.loaded<clinicModelState.total){
  status.textContent='الغرفة ثلاثية الأبعاد جاهزة — جاري تحميل الشخصيات '+clinicModelState.loaded+'/6';status.hidden=false;return;
 }
 status.textContent='اكتمل تحميل الغرفة والشخصيات ثلاثية الأبعاد';
 status.classList.remove('scene-status-error');status.hidden=false;
 setTimeout(()=>{if(!clinicModelState.failed.length)status.hidden=true},1600);
}
function markClinicModelFailed(name,error){
 const detail=String(error?.message||error||'خطأ غير معروف').slice(0,150);clinicModelState.failed.push(name+': '+detail);console.error('Clinic character model failed:',name,error);updateClinicModelStatus();
}
const mobileGraphics=matchMedia('(max-width: 600px)').matches;
if(matchMedia('(max-width: 430px)').matches){const birthdayLink=document.querySelector('header .birthday-return');if(birthdayLink)birthdayLink.textContent='الهدية 🎁'}
const v=document.getElementById('v'),R=new T.WebGLRenderer({
 antialias:true,alpha:false,powerPreference:'default',
 failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:false
});
document.body.dataset.clinicRenderMode='webgl';
R.domElement.setAttribute('aria-label','مشهد العيادة ثلاثي الأبعاد');
R.setPixelRatio(Math.min(devicePixelRatio,mobileGraphics?2:1.65));R.shadowMap.enabled=!mobileGraphics;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.18;R.outputColorSpace=T.SRGBColorSpace;v.append(R.domElement);
const S=new T.Scene();let cinematicClinic=null;S.background=new T.Color('#d9d4c8');S.fog=new T.Fog('#d9d4c8',34,68);const C=new T.PerspectiveCamera(40,1,.1,60);
const resizeClinicScene=()=>{
 const w=Math.max(1,v.clientWidth),h=Math.max(1,v.clientHeight);
 R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();
};
resizeClinicScene();
new ResizeObserver(resizeClinicScene).observe(v);
R.domElement.addEventListener('webglcontextlost',event=>{
 event.preventDefault();window.__clinicShow3DError(new Error('فقد المتصفح اتصال WebGL. أعيدي تحميل الصفحة لاستعادة المشهد.'));
});
R.domElement.addEventListener('webglcontextrestored',()=>location.reload());
S.add(new T.HemisphereLight('#fff4e5','#665545',1.42));
const L=new T.DirectionalLight('#fff0d9',2.08);L.position.set(-2.5,4.7,5.5);L.castShadow=!mobileGraphics;L.shadow.mapSize.set(2048,2048);L.shadow.camera.left=-7;L.shadow.camera.right=7;L.shadow.camera.top=7;L.shadow.camera.bottom=-7;L.shadow.bias=-.00018;L.shadow.normalBias=.025;L.shadow.radius=4;S.add(L);
const fillLight=new T.DirectionalLight('#d8e1f0',.95);fillLight.position.set(4.2,3.4,-1.8);S.add(fillLight);
const rimLight=new T.DirectionalLight('#b4c8e8',.48);rimLight.position.set(0,3.8,-4.5);S.add(rimLight);
const windowLight=new T.PointLight('#e2edff',1.65,12,1.6);windowLight.position.set(2.5,3,-2.5);S.add(windowLight);
const warmLight=new T.PointLight('#ffe0b5',1.15,14,1.6);warmLight.position.set(-.3,3.5,.2);S.add(warmLight);
const faceFill=new T.DirectionalLight('#fff2e6',.65);faceFill.position.set(-.4,1.8,3.6);S.add(faceFill);
try{
 const pmrem=new T.PMREMGenerator(R),envScene=new T.Scene();
 envScene.background=new T.Color('#aeb6c4');
 envScene.add(new T.HemisphereLight('#fff6eb','#2f384a',1.4));
 S.environment=pmrem.fromScene(envScene,.04).texture;
 S.environmentIntensity=.55;
 pmrem.dispose();
}catch(_){}
const ball=new T.SphereGeometry(1,40,28),box=new T.BoxGeometry(1,1,1);
const matCache=new Map();
function mat(color,rough=.78,metal=0){const key=color+'|'+rough+'|'+metal;if(!matCache.has(key))matCache.set(key,new T.MeshStandardMaterial({color,roughness:rough,metalness:metal}));return matCache.get(key)}
function add(p,g,c,x,y,z,sx,sy,sz,material=null){const m=new T.Mesh(g,material||mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
const limb=(p,c,x,y,z,r,l,rx=0,rz=0)=>{const m=add(p,new T.CapsuleGeometry(r,l,8,16),c,x,y,z,1,1,1);m.rotation.set(rx,0,rz);return m};
function rounded(p,w,d,h,c,x,y,z,r=.08,material=null){
 const s=new T.Shape(),a=Math.min(r,w*.22,d*.22);
 s.moveTo(-w/2+a,-d/2);s.lineTo(w/2-a,-d/2);s.absarc(w/2-a,-d/2+a,a,-Math.PI/2,0,false);s.lineTo(w/2,d/2-a);s.absarc(w/2-a,d/2-a,a,0,Math.PI/2,false);s.lineTo(-w/2+a,d/2);s.absarc(-w/2+a,d/2-a,a,Math.PI/2,Math.PI,false);s.lineTo(-w/2,-d/2+a);s.absarc(-w/2+a,-d/2+a,a,Math.PI,Math.PI*1.5,false);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:h,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:Math.min(.025,a*.35),bevelThickness:Math.min(.025,h*.18),curveSegments:5});geo.computeVertexNormals();
 const m=new T.Mesh(geo,material||mat(c,.76));m.rotation.x=-Math.PI/2;m.position.set(x,y-h/2,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;
}
function roundedPanel(p,w,h,depth,c,x,y,z,r=.07,material=null){
 const sh=new T.Shape(),a=Math.min(r,w*.22,h*.22);
 sh.moveTo(-w/2+a,-h/2);sh.lineTo(w/2-a,-h/2);sh.absarc(w/2-a,-h/2+a,a,-Math.PI/2,0,false);sh.lineTo(w/2,h/2-a);sh.absarc(w/2-a,h/2-a,a,0,Math.PI/2,false);sh.lineTo(-w/2+a,h/2);sh.absarc(-w/2+a,h/2-a,a,Math.PI/2,Math.PI,false);sh.lineTo(-w/2,-h/2+a);sh.absarc(-w/2+a,-h/2+a,a,Math.PI,Math.PI*1.5,false);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:Math.min(.025,a*.35),bevelThickness:Math.min(.025,depth*.2),curveSegments:5});g.computeVertexNormals();
 const m=new T.Mesh(g,material||mat(c,.76));m.position.set(x,y,z-depth/2);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;
}
function texCanvas(kind){
 const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
 if(kind==='wood'){
  g.fillStyle='#b99a73';g.fillRect(0,0,512,512);
  for(let i=0;i<150;i++){const y=(i*47)%512;g.strokeStyle=i%4===0?'rgba(74,51,35,.12)':'rgba(255,248,228,.18)';g.lineWidth=i%5===0?2:1;g.beginPath();g.moveTo(0,y);for(let x=0;x<=512;x+=32)g.lineTo(x,y+Math.sin((x+i*13)*.025)*2.4);g.stroke()}
  for(let i=0;i<14;i++){g.strokeStyle='rgba(74,51,35,.10)';g.beginPath();g.ellipse((i*71)%512,(i*97)%512,18+(i%4)*8,3,0,0,Math.PI*2);g.stroke()}
 }else if(kind==='fabric'){
  g.fillStyle='#c4c3c5';g.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=4){g.fillStyle='rgba(255,255,255,.075)';g.fillRect(0,y,512,1)}
  for(let x=0;x<512;x+=4){g.fillStyle='rgba(35,40,54,.055)';g.fillRect(x,0,1,512)}
 }else{
  // Warm limewash with gentle tonal movement and fine mineral grain.
  g.fillStyle='#eee6d9';g.fillRect(0,0,512,512);
  for(let i=0;i<44;i++){
   const x=(i*97)%512,y=(i*163)%512,w=42+(i*17)%110,h=22+(i*29)%78;
   const patch=g.createRadialGradient(x,y,2,x,y,Math.max(w,h));
   patch.addColorStop(0,i%2?'rgba(255,252,243,.13)':'rgba(163,139,111,.045)');patch.addColorStop(1,'rgba(255,255,255,0)');
   g.fillStyle=patch;g.fillRect(x-w,y-h,w*2,h*2);
  }
  for(let i=0;i<3200;i++){
   const x=(i*73)%512,y=(i*139)%512,a=.018+(i%6)*.007;
   g.fillStyle='rgba(91,72,53,'+a+')';g.fillRect(x,y,1+(i%3),1+(i%2));
  }
  for(let y=0;y<512;y+=8){
   g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=1;
   g.beginPath();g.moveTo(0,y);g.lineTo(512,y+Math.sin(y*.04)*1.8);g.stroke();
  }
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t;
}
const woodTex=texCanvas('wood'),fabricTex=texCanvas('fabric'),plasterTex=texCanvas('plaster');
const wood=new T.MeshStandardMaterial({color:'#a98863',map:woodTex,bumpMap:woodTex,bumpScale:.018,roughness:.58,metalness:.025});
const floorBase=new T.MeshStandardMaterial({color:'#ad8b65',map:woodTex,bumpMap:woodTex,bumpScale:.014,roughness:.62,metalness:.015});
const wallMat=new T.MeshStandardMaterial({color:'#f1eadf',map:plasterTex,bumpMap:plasterTex,bumpScale:.025,roughness:.94});
const featureWallMat=new T.MeshStandardMaterial({color:'#dfcfb8',map:plasterTex,bumpMap:plasterTex,bumpScale:.032,roughness:.94});
const panelMat=new T.MeshStandardMaterial({color:'#526b59',map:woodTex,bumpMap:woodTex,bumpScale:.012,roughness:.72});
const fabric=new T.MeshStandardMaterial({color:'#e0d7c8',map:fabricTex,bumpMap:fabricTex,bumpScale:.016,roughness:.96});
const upholstery=new T.MeshStandardMaterial({color:'#718875',map:fabricTex,bumpMap:fabricTex,bumpScale:.022,roughness:.92});
const accentUpholstery=new T.MeshStandardMaterial({color:'#c48f70',map:fabricTex,bumpMap:fabricTex,bumpScale:.02,roughness:.92});
const darkWood=mat('#654936',.54,.04),brass=mat('#c09a65',.38,.52),metal=mat('#343a35',.35,.68);
const carpet=new T.MeshStandardMaterial({color:'#c5cdbb',map:fabricTex,bumpMap:fabricTex,bumpScale:.028,roughness:.98}),glass=new T.MeshPhysicalMaterial({color:'#d5dfeb',roughness:.14,metalness:.05,transparent:true,opacity:.30,transmission:.22,thickness:.05});
const backZ=-3.47;
function wall(x,y,z,w,h,d,material=wallMat){return add(S,box,'#a6a8ad',x,y,z,w,h,d,material)}
// Concrete-textured slate rear wall + cool light-grey side walls + soft mist ceiling.
wall(-1.525,2.55,backZ,5.95,5.1,.18,featureWallMat);wall(4.025,2.55,backZ,.95,5.1,.18,featureWallMat);
wall(2.5,4.475,backZ,2.1,1.25,.18,featureWallMat);wall(2.5,.775,backZ,2.1,1.55,.18,featureWallMat);
// The consultation wing is enclosed on the street side, with a broad glazed daylight band.
wall(-2.82,2.55,3.52,3.25,5.1,.16,wallMat);
wall(2.82,2.55,3.52,3.25,5.1,.16,wallMat);
wall(0,4.38,3.52,2.38,1.34,.16,wallMat);
wall(0,.54,3.52,2.38,1.08,.16,wallMat);
const psychFrontGlass=new T.MeshPhysicalMaterial({color:'#e6eee5',roughness:.17,metalness:.02,transparent:true,opacity:.28,transmission:.34,thickness:.04});
add(S,box,'#c09a65',0,3.79,3.43,2.5,.09,.22,brass);
add(S,box,'#c09a65',0,1.08,3.43,2.5,.08,.22,brass);
for(const wx of[-1.2,0,1.2])add(S,box,'#c09a65',wx,2.42,3.43,.045,2.65,.20,brass);
add(S,box,'#e6eee5',0,2.42,3.50,2.28,2.56,.035,psychFrontGlass);
// Open archways connecting Lobby (x=-9.2) <-> Psych Room (x=0) <-> Office (x=+9.2)
wall(-4.42,2.55,-1.9,.16,5.1,3.2,wallMat);wall(-4.42,4.35,1.6,.16,1.5,3.8,wallMat);
wall(4.42,2.55,-1.9,.16,5.1,3.2,wallMat);wall(4.42,4.35,1.6,.16,1.5,3.8,wallMat);
// Continuous corridor floor & subtle brass threshold strips
add(S,box,'#37291f',-4.42,-.125,1.6,.18,.22,3.8,darkWood);
add(S,box,'#37291f',4.42,-.125,1.6,.18,.22,3.8,darkWood);
add(S,box,'#e5c287',-4.42,.005,1.6,.08,.012,3.6,brass);
add(S,box,'#e5c287',4.42,.005,1.6,.08,.012,3.6,brass);
const roomCeiling=add(S,box,'#c3c2cd',0,5.12,0,9,.18,7.05,mat('#d2d4dc',.9));roomCeiling.castShadow=false;
// Subtle architectural concrete tie-holes (without blocking wall certificates or photo).
for(const hx of[-2.8,-1.8,-.8,.2,1.1])for(const hy of[1.65,2.15]){add(S,new T.CylinderGeometry(.016,.016,.02,10),'#6a707a',hx,hy,-3.37,1,1,1,mat('#6a707a',.9)).rotation.x=Math.PI/2}
// Warm dark walnut hardwood floor with realistic plank variation and satin sheen.
add(S,box,'#ad8b65',0,-.13,0,9,.22,7.05,floorBase);
const plankGeo=new T.BoxGeometry(2.98,.035,.292),plankGeoShort=new T.BoxGeometry(1.48,.035,.292),plankMats=['#b18a61','#a78058','#be976d','#9f774f','#b58e65'].map(c=>new T.MeshStandardMaterial({color:c,map:woodTex,bumpMap:woodTex,bumpScale:.016,roughness:.58,metalness:.015}));
for(let row=0;row<23;row++){const z=-3.35+row*.305,segments=row%2===0?[[-3,plankGeo],[0,plankGeo],[3,plankGeo]]:[[-3.75,plankGeoShort],[-1.5,plankGeo],[1.5,plankGeo],[3.75,plankGeoShort]];for(let j=0;j<segments.length;j++){const m=new T.Mesh(segments[j][1],plankMats[(row+j*2)%plankMats.length]);m.position.set(segments[j][0],-.012,z);m.castShadow=false;m.receiveShadow=true;S.add(m)}}
for(let z=-3.28;z<=3.3;z+=.305)add(S,box,'#75563f',0,.006,z,8.98,.008,.012,mat('#53484b',.96));
// Skirting, framed lower wall panels and restrained architectural moulding.
add(S,box,'#433a3c',0,.13,-3.31,8.9,.2,.16,darkWood);add(S,box,'#b7a48e',0,.255,-3.29,8.9,.035,.18,brass);
/* Removed detached lower-wall brown ornaments; the plaster wall remains clean. */
// Window view: a soft daylight sky, distant trees, deep timber reveals, glass and linen curtains.
const sky=document.createElement('canvas');sky.width=512;sky.height=512;const sg=sky.getContext('2d');const grad=sg.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#b9c6d6');grad.addColorStop(.58,'#e3e1dc');grad.addColorStop(1,'#92939c');sg.fillStyle=grad;sg.fillRect(0,0,512,512);sg.fillStyle='#747d8e';sg.beginPath();sg.moveTo(0,350);for(let x=0;x<=512;x+=32)sg.lineTo(x,315+Math.sin(x*.028)*24+Math.cos(x*.013)*18);sg.lineTo(512,512);sg.lineTo(0,512);sg.closePath();sg.fill();for(let i=0;i<22;i++){const x=(i*83)%512,y=280+(i*41)%115;sg.fillStyle=i%2?'#626e84':'#9298a4';sg.beginPath();sg.arc(x,y,20+(i%4)*6,0,Math.PI*2);sg.fill()}
const skyTex=new T.CanvasTexture(sky);skyTex.colorSpace=T.SRGBColorSpace;add(S,new T.PlaneGeometry(2.08,2.26),'#fff',2.5,2.7,-3.59,1,1,1,new T.MeshBasicMaterial({map:skyTex}));
const winFrame=mat('#29344f',.5);for(const x of[1.38,3.62])add(S,box,'#29344f',x,2.7,-3.31,.095,2.42,.22,winFrame);for(const y of[1.49,3.91])add(S,box,'#29344f',2.5,y,-3.31,2.32,.105,.22,winFrame);
add(S,box,'#c7a783',2.5,2.68,-3.17,.055,2.18,.08,brass);add(S,box,'#29344f',2.5,2.7,-3.25,.055,2.28,.12,winFrame);add(S,box,'#29344f',2.5,2.7,-3.245,2.18,.055,.12,winFrame);
add(S,new T.PlaneGeometry(1.04,2.19),'#fff',1.97,2.7,-3.34,1,1,1,glass);add(S,new T.PlaneGeometry(1.04,2.19),'#fff',3.03,2.7,-3.34,1,1,1,glass);
rounded(S,2.52,.34,.13,'#c5a27b',2.5,1.48,-3.19,.04,mat('#c5a27b',.56));
add(S,new T.CylinderGeometry(.035,.035,2.55,16),'#9f7e5b',2.5,4.07,-3.23,1,1,1,darkWood);
function curtain(x,side){const verts=[],idx=[],uN=12,vN=16;for(let j=0;j<=vN;j++){const v0=j/vN;for(let i=0;i<=uN;i++){const u=i/uN,fold=Math.sin(u*9*Math.PI)*.035;verts.push(x+side*u*.56+fold,3.98-v0*2.25,-3.18+Math.sin(u*9*Math.PI)*.035+v0*.045)}}for(let j=0;j<vN;j++)for(let i=0;i<uN;i++){const a=j*(uN+1)+i,b=a+uN+1;idx.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#ded5c8',map:fabricTex,bumpMap:fabricTex,bumpScale:.012,roughness:.98,side:T.DoubleSide}));m.castShadow=true;m.receiveShadow=true;S.add(m)}
curtain(1.34,-1);curtain(3.66,1);
for(const x of[1.43,3.57]){add(S,new T.CylinderGeometry(.055,.055,.14,16),'#b28a4d',x,2.9,-3.12,1,1,1,brass)}
// Lounge sofa in deep navy with steel-blue & mist-grey cushions + tripod side table.
function sofa(x,z,scale=1){
 rounded(S,1.88*scale,.88*scale,.24,'#161e31',x,.49,z,.14,mat('#161e31',.92));
 rounded(S,1.88*scale,.25*scale,.84,'#1e2f4d',x,.91,z-.34*scale,.12,upholstery);
 for(const side of[-1,1]){rounded(S,.25*scale,.78*scale,.57,'#1e2f4d',x+side*.82*scale,.68,z+.015,.09,upholstery);add(S,new T.CylinderGeometry(.045,.052,.28,12),'#181c24',x+side*.82*scale,.16,z+(side*.1),1,1,1,metal)}
 for(const side of[-1,1]){const p=add(S,ball,side<0?'#c3c2cd':'#3b4e6f',x+side*.48*scale,.78,z-.18,.24*scale,.19*scale,.12*scale,side<0?fabric:accentUpholstery);p.rotation.z=side*.12}
}
sofa(-3.25,1.7,1);
// Matte charcoal tripod side table beside the sofa (inspired by reference interior).
add(S,new T.CylinderGeometry(.30,.30,.035,28),'#181c24',-3.68,.58,.62,1,1,1,metal);
for(let leg=0;leg<3;leg++){const a=leg*Math.PI*2/3+.3;const tLeg=add(S,new T.CylinderGeometry(.014,.016,.62,10),'#181c24',-3.68+Math.cos(a)*.11,.29,.62+Math.sin(a)*.11,1,1,1,metal);tLeg.rotation.z=Math.cos(a)*.22;tLeg.rotation.x=-Math.sin(a)*.22}
add(S,new T.CylinderGeometry(.065,.085,.20,18),'#868a90',-3.64,.70,.58,1,1,1,mat('#868a90',.72));
add(S,new T.CylinderGeometry(.05,.065,.14,16),'#c3c2cd',-3.75,.67,.67,1,1,1,mat('#c3c2cd',.65));
rounded(S,1.22,.72,.10,'#3b2c22',-3.12,.42,.47,.1,darkWood);
for(const x of[-3.58,-2.66])for(const z of[.20,.74])add(S,new T.CylinderGeometry(.03,.04,.37,12),'#181c24',x,.19,z,1,1,1,metal);
rounded(S,.95,.54,.04,'#c3c2cd',-3.12,.485,.47,.07,fabric);
add(S,new T.CylinderGeometry(.06,.08,.34,18),'#181c24',-3.7,1.1,.1,1,1,1,metal);add(S,new T.CylinderGeometry(.25,.34,.36,32,1,true),'#c3c2cd',-3.7,1.42,.1,1,1,1,fabric);
rounded(S,1.5,.55,.84,'#1e2f4d',-3.18,.57,-.72,.11,panelMat);rounded(S,1.62,.65,.1,'#868a90',-3.18,1.02,-.72,.09,mat('#868a90',.56));
const receptionScreen=rounded(S,.48,.08,.32,'#161e31',-3.18,1.31,-.82,.035,mat('#161e31',.28,.25));receptionScreen.rotation.x=-.16;rounded(S,.13,.1,.07,'#868a90',-3.18,1.09,-.79,.025,metal);
// Divider with a deep navy base, dark walnut posts and subtle brass accents.
rounded(S,.16,2.25,1.05,'#1e2f4d',-2.18,.56,-.45,.04,panelMat);
for(let i=0;i<9;i++){const z=-1.48+i*.255;add(S,box,'#3b2c22',-2.18,1.62,z,.075,2.1,.075,darkWood);add(S,box,'#868a90',-2.13,1.62,z-.03,.025,2.05,.018,metal)}
add(S,box,'#161e31',-2.18,2.72,-.45,.15,.08,2.4,metal);
// Woven steel-navy rug with midnight-navy border.
rounded(S,4.08,2.34,.032,'#161e31',.05,.024,1.02,.24,mat('#161e31',.98));
rounded(S,3.84,2.12,.042,'#3b4e6f',.05,.035,1.02,.2,carpet);
const toys=[];
function registerToy(group,index){group.userData.toolIndex=index;group.traverse(o=>{if(o.isMesh)o.userData.toolIndex=index});toys.push(group)}
const blockToy=new T.Group();blockToy.position.set(2.28,.07,.12);S.add(blockToy);
rounded(blockToy,.29,.24,.28,'#d66d65',-.12,.14,0,.035,mat('#d66d65',.7));rounded(blockToy,.29,.24,.28,'#e3b65e',.15,.14,0,.035,mat('#e3b65e',.7));add(blockToy,new T.CylinderGeometry(.13,.13,.25,6),'#6e9e8c',0,.39,0,1,1,1,mat('#6e9e8c',.72));
registerToy(blockToy,0);
const drawingToy=new T.Group();drawingToy.position.set(2.28,.07,.68);S.add(drawingToy);
rounded(drawingToy,.5,.07,.48,'#f0e6d3',0,.24,0,.035,mat('#f0e6d3',.8));rounded(drawingToy,.55,.09,.055,'#bd8a54',0,.0,-.015,.025,darkWood);
const pencil=add(drawingToy,new T.CylinderGeometry(.018,.018,.42,10),'#cc6559',.28,.18,.07,1,1,1,mat('#cc6559',.7));pencil.rotation.z=-.42;registerToy(drawingToy,1);
const rabbitToy=new T.Group();rabbitToy.position.set(2.28,.07,1.24);S.add(rabbitToy);
add(rabbitToy,ball,'#e7e0d3',0,.2,0,.2,.24,.16,fabric);add(rabbitToy,ball,'#eee8dc',0,.48,.02,.19,.18,.16,fabric);
for(const x of[-1,1]){const ear=add(rabbitToy,new T.CapsuleGeometry(.045,.18,8,14),'#e7e0d3',x*.09,.68,.025,1,1,1,fabric);ear.rotation.z=x<0?-.13:.13;add(rabbitToy,ball,'#b96c68',x*.09,.49,.17,.018,.025,.012,mat('#b96c68'))}
add(rabbitToy,ball,'#b96c68',0,.43,.17,.028,.022,.02,mat('#b96c68'));registerToy(rabbitToy,2);
const emotionToy=new T.Group();emotionToy.position.set(2.28,.08,1.8);S.add(emotionToy);
['#e6ba66','#7ea99a','#9b89a9'].forEach((color,k)=>{const card=rounded(emotionToy,.17,.04,.32,color,(k-1)*.18,.2,0,.025,mat(color,.68));card.rotation.z=(k-1)*-.08});registerToy(emotionToy,3);
// A child-friendly consultation corner with two rounded lounge chairs and a shared side table.
function createSeatAnchor(x,z,color,kind='adult'){
 const child=kind==='child',parts=[];
 const width=child?.78:.94,depth=child?.72:.88;
 const seatThickness=child?.18:.20,seatCenterY=child?.30:.38;
 const seat=rounded(S,width,depth,seatThickness,color,x,seatCenterY,z,child?.11:.13,upholstery);
 parts.push(seat);
 const backHeight=child?.66:.77,backCenterY=child?.70:.84,backDepth=child?.20:.23;
 const back=rounded(S,width,backDepth,backHeight,color,x,backCenterY,z-depth*.36,child?.09:.12,upholstery);
 parts.push(back);
 for(const side of[-1,1]){
  parts.push(rounded(S,child?.16:.20,depth*.88,child?.39:.48,color,x+side*width*.42,child?.49:.61,z,child?.07:.08,upholstery));
 }
 const legHeight=child?.28:.34;
 for(const side of[-1,1])for(const front of[-1,1]){
  parts.push(add(S,new T.CylinderGeometry(.032,.042,legHeight,12),'#624a3a',x+side*width*.34,legHeight/2,z+front*depth*.34,1,1,1,darkWood));
 }
 let appliedOffset=0;
 return {
  kind,seat,back,parts,offset:0,
  setOffset(next){
   const value=Number.isFinite(next)?next:0,delta=value-appliedOffset;
   if(Math.abs(delta)<.0001)return;
   parts.forEach(part=>{part.position.y+=delta;});
   appliedOffset=value;this.offset=value;
  }
 };
}
const childChair=createSeatAnchor(-1.55,-.48,'#29344f','child');
const caregiverChair=createSeatAnchor(-.35,-.42,'#38445f','adult');
// Doctor's adjustable chair sits behind the desk, facing the patient.
function createDoctorChair(x,z){
 const parts=[];
 const seat=rounded(S,.78,.68,.16,'#29344f',x,.39,z,.12,upholstery);parts.push(seat);
 const back=rounded(S,.78,.20,.78,'#29344f',x,.84,z-.25,.11,upholstery);parts.push(back);
 for(const side of[-1,1])parts.push(rounded(S,.12,.56,.13,'#29344f',x+side*.39,.57,z-.01,.05,upholstery));
 parts.push(add(S,new T.CylinderGeometry(.075,.09,.34,18),'#697477',x,.27,z,1,1,1,metal));
 for(let k=0;k<5;k++){
  const a=k*Math.PI*2/5;
  const leg=add(S,box,'#697477',x+Math.cos(a)*.23,.075,z+Math.sin(a)*.23,.34,.055,.065,metal);
  leg.rotation.y=a;parts.push(leg);
  parts.push(add(S,new T.SphereGeometry(.045,12,10),'#3e484a',x+Math.cos(a)*.39,.045,z+Math.sin(a)*.39,1,1,1,metal));
 }
 let appliedOffset=0;
 return {
  kind:'doctor',seat,back,parts,offset:0,
  setOffset(next){
   const value=Number.isFinite(next)?next:0,delta=value-appliedOffset;
   if(Math.abs(delta)<.0001)return;
   parts.forEach(part=>{part.position.y+=delta;});
   appliedOffset=value;this.offset=value;
  }
 };
}
// The round table and green ball that blocked the caregiver's space have been removed.
const doctorChair=createDoctorChair(.92,-1.22);

// Build the speech wing root and shared materials before creating its desk and seated characters.
const speechGroup=new T.Group();speechGroup.position.set(18.4,0,0);S.add(speechGroup);
const speechWood=new T.MeshStandardMaterial({color:'#8b674c',map:woodTex,bumpMap:woodTex,bumpScale:.02,roughness:.54,metalness:.025});
const speechWall=new T.MeshStandardMaterial({color:'#eee7db',map:plasterTex,bumpMap:plasterTex,bumpScale:.028,roughness:.92});
const acousticFelt=new T.MeshStandardMaterial({color:'#6c8778',map:fabricTex,bumpMap:fabricTex,bumpScale:.03,roughness:.98});
const acousticRose=new T.MeshStandardMaterial({color:'#c58e72',map:fabricTex,bumpMap:fabricTex,bumpScale:.028,roughness:.98});
const speechGlass=new T.MeshPhysicalMaterial({color:'#e8f0e8',roughness:.12,metalness:.025,transparent:true,opacity:.26,transmission:.48,thickness:.06,clearcoat:.45});

const speechChildChair=createSeatAnchor(18.4-1.55,-.48,'#718875','child');
const speechCaregiverChair=createSeatAnchor(18.4-.35,-.42,'#c58e72','adult');
const speechDoctorChair=createDoctorChair(18.4+.92,-1.22);
const speechDeskTop=rounded(speechGroup,2.12,1.04,.12,'#76563f',.92,.95,-.35,.12,speechWood);
speechDeskTop.updateWorldMatrix(true,true);
const speechDeskBounds=new T.Box3().setFromObject(speechDeskTop);
rounded(speechGroup,1.96,.78,.72,'#526b59',.92,.51,-.40,.08,panelMat);
rounded(speechGroup,.54,.06,.34,'#263c34',1.32,1.27,-.52,.025,mat('#263c34',.24,.3));
add(speechGroup,new T.CylinderGeometry(.035,.045,.19,12),'#c09a65',1.32,1.10,-.52,1,1,1,brass);
rounded(speechGroup,.42,.15,.026,'#e0d7c8',.92,1.02,-.20,.015,fabric);
rounded(speechGroup,.42,.30,.04,'#c58e72',.14,1.02,-.28,.02,acousticRose);
const chairAnchors={selim:childChair,mariam:childChair,youssef:childChair,parent:caregiverChair,father:caregiverChair,roro:doctorChair};
// Doctor's desk: rounded timber top, drawer pedestal, brass pulls and discreet equipment.
const doctorDeskTop=rounded(S,1.95,1.05,.14,'#75594e',.92,.99,-.28,.11,wood);
doctorDeskTop.updateWorldMatrix(true,false);
const doctorDeskBounds=new T.Box3().setFromObject(doctorDeskTop);
rounded(S,.72,.9,.79,'#4f4549',1.55,.54,-.34,.075,panelMat);
rounded(S,.82,.86,.1,'#ae825d',.1,.56,-.28,.06,panelMat);
for(let i=0;i<3;i++){rounded(S,.58,.04,.18,'#b48a60',1.55,.72+i*.22,.12,.025,mat('#b48a60',.52));add(S,box,'#d2b27e',1.55,.72+i*.22,.17,.12,.025,.025,brass)}
for(const x of[.15,1.7])for(const z of[-.66,.12])add(S,new T.CylinderGeometry(.038,.05,.88,12),'#654b38',x,.51,z,1,1,1,darkWood);
rounded(S,.54,.43,.035,'#263a44',.58,1.11,-.32,.025,mat('#263a44',.35,.18));rounded(S,.08,.08,.24,'#788b91',.58,.97,-.32,.02,metal);
rounded(S,.42,.29,.035,'#eee8dc',1.22,1.08,-.32,.025,mat('#eee8dc',.94));add(S,new T.CylinderGeometry(.025,.025,.2,12),'#b28a4d',1.2,1.22,-.31,1,1,1,brass);

// Bookcase, framed certificates and small room details.
rounded(S,.88,.42,2.2,'#70503b',-4.02,1.17,-3.12,.055,panelMat);
for(const x of[-4.42,-3.62])add(S,box,'#624735',x,1.2,-3.08,.08,2.3,.48,darkWood);
for(const y of[.34,.92,1.5,2.08])rounded(S,.88,.48,.075,'#a9825d',-4.02,y,-3.0,.035,panelMat);
const bookColors=['#a75e52','#718b7b','#d2b36d','#627b90','#967f9f','#d1c0a4'];
for(let shelf=0;shelf<3;shelf++)for(let i=0;i<5;i++){const b=add(S,box,bookColors[(shelf*3+i)%bookColors.length],-4.34+i*.15,.55+shelf*.58,-2.94,.1,.34+(i%3)*.04,.18,mat(bookColors[(shelf*3+i)%bookColors.length],.83));b.rotation.z=(i%2?-.08:.05)}
const honoraryCertificates=[['شهادة تقدير','د. رورو','أحسن دكتورة أطفال'],['شهادة حب','د. رورو','أطيب قلب'],['دبلومة الصبر','د. رورو','من عيادة الهدية'],['شهادة شرف','د. رورو','أحسن أبلة']];
function plate(w,h,x,y,z,lines){
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#b8903f';g.lineWidth=18;g.strokeRect(12,12,c.width-24,c.height-24);
 g.fillStyle='#4a2f3a';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';lines.forEach((l,k)=>{g.font='bold '+(k===1?58:34)+'px system-ui';g.fillText(l,256,c.height*(k+1)/(lines.length+1),460)});
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;roundedPanel(S,w+.1,h+.1,.04,'#b8903f',x,y,z-.045,.035,brass);const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));m.position.set(x,y,z+.012);S.add(m);
}
honoraryCertificates.forEach((lines,k)=>plate(.78,.54,[-2.72,-1.86,-1.0,-.14][k],2.88,-3.37,lines));
plate(2.15,.18,-1.42,2.43,-3.37,['شهادات فخرية داخل اللعبة — ليست اعتمادًا مهنيًا']);
// Birthday portrait is mounted as a real framed wall photograph.
const photoStatus=document.createElement('small');photoStatus.id='photoStatus';photoStatus.className='asset-status';photoStatus.textContent='جاري تحميل الصورة الأصلية…';document.getElementById('ui').prepend(photoStatus);
new T.TextureLoader().load(PHOTO,tx=>{
 tx.colorSpace=T.SRGBColorSpace;const h=1.08,w=h*tx.image.width/tx.image.height;
 roundedPanel(S,w+.13,h+.13,.045,'#b8903f',.72,2.82,-3.42,.04,brass);
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));m.name='RoroOriginalPhoto';m.position.set(.72,2.82,-3.35);S.add(m);
 document.body.dataset.photoLoaded='true';photoStatus.textContent='صورة رورو في إطارها ❤️';photoStatus.classList.add('asset-loaded');
},undefined,error=>{document.body.dataset.photoLoaded='error';photoStatus.hidden=true;console.warn('Clinic portrait asset failed:',error)});
// Side-wall door, brass hardware, floor plant and warm ceiling pendants complete the architecture.
add(S,box,'#6f513c',-4.31,1.16,-1.1,.09,2.22,1.12,darkWood);add(S,box,'#a77e59',-4.255,1.16,-1.1,.035,2.08,1.0,panelMat);add(S,new T.SphereGeometry(.055,16,12),'#c79b56',-4.20,1.12,-.72,1,1,1,brass);
const clinicLeafAnimations=[];
function plant(x,z,scale=1){
 add(S,new T.CylinderGeometry(.2*scale,.26*scale,.34*scale,28),'#a96f51',x,.18*scale,z,1,1,1,mat('#a96f51',.85));
 add(S,new T.CylinderGeometry(.055*scale,.075*scale,.68*scale,12),'#6e523e',x,.62*scale,z,1,1,1,mat('#6e523e'));
 for(let i=0;i<9;i++){
  const a=i*2.399,r=.17+((i*7)%4)*.045;
  const leaf=add(S,ball,i%2?'#6f9276':'#83a184',x+Math.cos(a)*r*scale,.82*scale+(i%4)*.18*scale,z+Math.sin(a)*r*scale,.09*scale,.24*scale,.11*scale,mat(i%2?'#6f9276':'#83a184',.92));
  leaf.rotation.z=Math.cos(a)*.42;leaf.rotation.x=Math.sin(a)*.3;
  clinicLeafAnimations.push({leaf,baseX:leaf.rotation.x,baseZ:leaf.rotation.z,phase:i*.71+x*.23+z*.17});
 }
}
plant(3.92,1.65,1.15);plant(3.92,-1.65,.86);plant(-4.0,2.55,.9);
// Circular Moon Wall Art on the concrete wall (inspired by the reference photo).
const moonCanvas=document.createElement('canvas');moonCanvas.width=512;moonCanvas.height=512;const mg=moonCanvas.getContext('2d');
mg.fillStyle='#a6a8ad';mg.fillRect(0,0,512,512);
const moonGrad=mg.createRadialGradient(195,210,40,256,256,256);moonGrad.addColorStop(0,'#d4d5df');moonGrad.addColorStop(.52,'#93969e');moonGrad.addColorStop(.82,'#3b4252');moonGrad.addColorStop(1,'#161e31');
mg.fillStyle=moonGrad;mg.fillRect(0,0,512,512);
for(let i=0;i<90;i++){const mx=(i*97)%440+36,my=(i*151)%440+36,mr=6+(i*13)%26;mg.fillStyle=i%3===0?'rgba(22,30,49,0.22)':i%2===0?'rgba(195,194,205,0.18)':'rgba(134,138,144,0.24)';mg.beginPath();mg.arc(mx,my,mr,0,Math.PI*2);mg.fill()}
const moonTex=new T.CanvasTexture(moonCanvas);moonTex.colorSpace=T.SRGBColorSpace;
const moonFrame=add(S,new T.CylinderGeometry(.52,.52,.04,48),'#161e31',-2.35,3.42,-3.36,1,1,1,metal);moonFrame.rotation.x=Math.PI/2;
const moonArt=new T.Mesh(new T.CircleGeometry(.48,48),new T.MeshStandardMaterial({map:moonTex,roughness:.62,metalness:.06}));moonArt.position.set(-2.35,3.42,-3.335);S.add(moonArt);

// Cluster of 3 staggered caged pendant lamps with warm Edison glow (matching the reference photo).
const bulbMat=new T.MeshStandardMaterial({color:'#ffe4b8',emissive:'#ffcb82',emissiveIntensity:2.0,roughness:.2});
const pendantSpecs=[[-.52,3.15,-.32,.13],[.0,2.92,-.12,.15],[.48,3.25,-.28,.12]];
pendantSpecs.forEach(([px,py,pz,pr])=>{
 add(S,new T.CylinderGeometry(.06,.06,.04,16),'#161e31',px,5.02,pz,1,1,1,metal);
 const cordLen=5.02-py;
 add(S,new T.CylinderGeometry(.012,.012,cordLen,10),'#161e31',px,py+cordLen/2,pz,1,1,1,metal);
 add(S,new T.CylinderGeometry(pr*.45,pr*.45,.11,16),'#161e31',px,py+.05,pz,1,1,1,metal);
 add(S,new T.SphereGeometry(pr*.36,14,12),'#ffe4b8',px,py-.05,pz,1,1.25,1,bulbMat);
 const cage=new T.Mesh(new T.CylinderGeometry(pr*.65,pr,pr*1.55,10,1,true),new T.MeshStandardMaterial({color:'#161e31',wireframe:true,roughness:.45,metalness:.65}));
 cage.position.set(px,py-.08,pz);S.add(cage);
});
const pendantGlow=new T.PointLight('#ffd69e',1.35,10,1.6);pendantGlow.position.set(0,2.85,-.22);S.add(pendantGlow);

// Subtle atmospheric dust motes drifting in the window light beam (paused under reduced motion).
const moteCount=90,motePos=new Float32Array(moteCount*3);
for(let i=0;i<moteCount;i++){motePos[i*3]=-2.5+((i*73)%500)/100;motePos[i*3+1]=.4+((i*137)%340)/100;motePos[i*3+2]=-2.8+((i*89)%420)/100}
const moteGeo=new T.BufferGeometry();moteGeo.setAttribute('position',new T.BufferAttribute(motePos,3));
const dustMotes=new T.Points(moteGeo,new T.PointsMaterial({color:'#e5e2ec',size:.028,transparent:true,opacity:.32,depthWrite:false}));
S.add(dustMotes);

// ================= FULL 3D CLINIC BUILDING: RECEPTION LOBBY (x=-9.2) & DR. RORO OFFICE (x=+9.2) =================
const portalDoors=[];
function registerPortalDoor(group,roomKey){
 group.userData.portalRoom=roomKey;
 group.traverse(o=>{if(o.isMesh)o.userData.portalRoom=roomKey});
 portalDoors.push(group);
}
function makeSignPlate(w,h,bg,fg,border,lines,fontSizes){
 const cv=document.createElement('canvas');cv.width=512;cv.height=Math.round(512*h/w);const g=cv.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);
 g.strokeStyle=border;g.lineWidth=14;g.strokeRect(10,10,cv.width-20,cv.height-20);
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';
 lines.forEach((ln,idx)=>{g.font='bold '+(fontSizes[idx]||32)+'px Tajawal,system-ui,sans-serif';g.fillText(ln,256,cv.height*(idx+1)/(lines.length+1),460)});
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;return tx;
}

// --- WING 1: RECEPTION LOBBY (x = -9.2) ---
const lobbyGroup=new T.Group();lobbyGroup.position.set(-9.2,0,0);S.add(lobbyGroup);
add(lobbyGroup,box,'#9ea3ad',0,2.55,-3.47,9.6,5.1,.18,featureWallMat);
add(lobbyGroup,box,'#b8bcc4',-4.38,2.55,0,.16,5.1,7.02,wallMat);
const lobbyOak=new T.MeshStandardMaterial({color:'#b08a61',map:woodTex,bumpMap:woodTex,bumpScale:.016,roughness:.62});
for(const x of[-4.27]){
 add(lobbyGroup,box,'#b08a61',x,.64,0,.055,1.08,6.78,lobbyOak);
 add(lobbyGroup,box,'#e1c69d',x,.18,0,.075,.07,6.82,mat('#e1c69d',.7));
 add(lobbyGroup,box,'#e1c69d',x,1.16,0,.075,.07,6.82,mat('#e1c69d',.7));
}
// Street-facing reception facade with a real double-glass main entrance.
add(lobbyGroup,box,'#b8bcc4',-3.0,2.55,3.52,3.55,5.1,.18,wallMat);
add(lobbyGroup,box,'#b8bcc4',3.0,2.55,3.52,3.55,5.1,.18,wallMat);
add(lobbyGroup,box,'#b8bcc4',0,4.43,3.52,2.55,1.34,.18,wallMat);
const entranceFrameMat=mat('#72543d',.48,.12);
for(const ex of[-1.34,1.34])add(lobbyGroup,box,'#72543d',ex,1.52,3.42,.12,3.02,.24,entranceFrameMat);
add(lobbyGroup,box,'#c09a65',0,3.02,3.42,2.78,.12,.24,brass);
add(lobbyGroup,box,'#c09a65',0,.055,3.42,2.78,.10,.24,brass);
const entranceGlass=new T.MeshPhysicalMaterial({color:'#edf2e8',roughness:.16,metalness:.03,transparent:true,opacity:.30,transmission:.42,thickness:.05});
const entryLeft=new T.Group();entryLeft.position.set(-1.27,0,3.39);entryLeft.rotation.y=.62;lobbyGroup.add(entryLeft);
const entryRight=new T.Group();entryRight.position.set(1.27,0,3.39);entryRight.rotation.y=-.62;lobbyGroup.add(entryRight);
roundedPanel(entryLeft,1.22,2.82,.055,'#d7e4d8',.61,1.43,0,.025,entranceGlass);
roundedPanel(entryRight,1.22,2.82,.055,'#d7e4d8',-.61,1.43,0,.025,entranceGlass);
for(const [gx,group] of [[1.10,entryLeft],[-1.10,entryRight]]){
 const handle=add(group,new T.CylinderGeometry(.022,.022,.34,12),'#c09a65',gx,1.37,.07,1,1,1,brass);
 handle.rotation.z=Math.PI/2;
 add(group,new T.SphereGeometry(.035,12,10),'#c09a65',gx,1.55,.07,1,1,1,brass);
}
const walkFloorA=add(lobbyGroup,box,'#ad8b65',0,-.13,0,9.6,.22,7.05,floorBase);
walkFloorA.userData.walkFloor=true;
const lobbyCeiling=add(lobbyGroup,box,'#f1ecdf',0,5.12,0,9.6,.18,7.05,mat('#f1ecdf',.92));lobbyCeiling.castShadow=false;
add(lobbyGroup,box,'#3b2c22',0,.13,-3.31,9.4,.2,.14,darkWood);
const lobbyLight=new T.PointLight('#ffe8c8',1.55,13,1.4);lobbyLight.position.set(0,3.9,.2);lobbyGroup.add(lobbyLight);
// Center Sign
const signTx=makeSignPlate(3.6,.96,'#161E31','#f2f4f8','#6de0c5',['مركز رورو الصغير','مساحة للكلام والمشاعر'],[44,24]);
roundedPanel(lobbyGroup,3.72,1.08,.06,'#b89d76',0,3.75,-3.36,.04,brass);
const signMesh=new T.Mesh(new T.PlaneGeometry(3.6,.96),new T.MeshBasicMaterial({map:signTx}));signMesh.position.set(0,3.75,-3.31);lobbyGroup.add(signMesh);
// A restrained oak-slat feature wall gives reception a tactile, real-clinic focal point.
for(const side of[-1,1])for(let slat=0;slat<9;slat++){
 const x=side*(2.05+slat*.23);
 add(lobbyGroup,box,'#a98863',x,2.55,-3.345,.065,3.96,.055,lobbyOak);
}
for(const x of[-2.18,2.18]){const wallWash=new T.PointLight('#ffe2bd',.28,3.1,1.8);wallWash.position.set(x,3.0,-2.95);lobbyGroup.add(wallWash)}
// Reception Desk + Monitor + Files + Lamp
rounded(lobbyGroup,2.6,.72,.92,'#1e2f4d',-.9,.48,1.25,.1,panelMat);
const receptionDeskTop=rounded(lobbyGroup,2.72,.82,.09,'#b89d76',-.9,.97,1.25,.08,brass);
receptionDeskTop.updateWorldMatrix(true,false);
const receptionDeskBounds=new T.Box3().setFromObject(receptionDeskTop);
rounded(lobbyGroup,.52,.07,.34,'#161e31',-.9,1.24,1.18,.03,mat('#161e31',.25,.3));
add(lobbyGroup,new T.CylinderGeometry(.04,.04,.16,12),'#868a90',-.9,1.08,1.18,1,1,1,metal);
rounded(lobbyGroup,.42,.28,.04,'#f2f4f8',.05,1.04,1.28,.02,mat('#f2f4f8',.9));
// Waiting Lounge Area (right side of lobby)
rounded(lobbyGroup,2.6,2.1,.04,'#3b4e6f',2.1,.025,1.15,.18,carpet);
rounded(lobbyGroup,1.65,.82,.22,'#1e2f4d',2.25,.42,2.0,.12,upholstery);
rounded(lobbyGroup,1.65,.22,.78,'#1e2f4d',2.25,.82,2.32,.1,upholstery);
rounded(lobbyGroup,.95,.58,.08,'#5b4434',2.25,.38,.92,.08,wood);
for(const lx of[1.88,2.62])for(const lz of[.70,1.14])add(lobbyGroup,new T.CylinderGeometry(.025,.032,.34,10),'#161e31',lx,.18,lz,1,1,1,metal);
 // Two proper visitor chairs for a child and an optional companion.
 const waitingChildChair=createSeatAnchor(-5.35,.78,'#29344f','child');
 const waitingCaregiverChair=createSeatAnchor(-8.65,.78,'#38445f','adult');

// Lobby Floor Plant
add(lobbyGroup,new T.CylinderGeometry(.22,.27,.36,24),'#a96f51',-3.65,.18,-2.55,1,1,1,mat('#a96f51',.85));
add(lobbyGroup,new T.CylinderGeometry(.055,.075,.72,12),'#5b4434',-3.65,.62,-2.55,1,1,1,darkWood);
for(let lf=0;lf<8;lf++){const a=lf*2.4;const leaf=add(lobbyGroup,ball,lf%2?'#5b7e63':'#709477',-3.65+Math.cos(a)*.2,.9+(lf%3)*.18,-2.55+Math.sin(a)*.2,.1,.25,.12,mat(lf%2?'#5b7e63':'#709477',.9));leaf.rotation.z=Math.cos(a)*.4;}
// 3 Interactive Clinic Doors in Reception
// Reception wayfinding wall: rooms are reached through the connected internal corridor.
const lobbyWayfinding=makeSignPlate(3.65,.82,'#526b59','#fff8eb','#c09a65',
 ['الممر الداخلي المتصل','العلاج النفسي  ←   التخاطب والنطق  →   مكتب د. رورو'],[38,26]);
roundedPanel(lobbyGroup,3.82,.98,.06,'#c09a65',0,3.62,-3.35,.05,brass);
const lobbyWayfindingMesh=new T.Mesh(new T.PlaneGeometry(3.65,.82),new T.MeshBasicMaterial({map:lobbyWayfinding}));
lobbyWayfindingMesh.position.set(0,3.62,-3.30);lobbyGroup.add(lobbyWayfindingMesh);

// Main entrance forecourt: stone paving, shallow steps and planted edges.
add(S,box,'#c9c4b7',-9.2,-.20,6.15,10.4,.18,6.4,mat('#c9c4b7',.96));
for(let step=0;step<3;step++){
 const z=3.95+step*.48, y=-.04-step*.08;
 add(S,box,'#b4a995',-9.2,y,z,3.5,.18,.48,mat(step%2?'#b9ad99':'#c5b9a5',.92));
}
rounded(S,3.8,.88,.12,'#71523b',-9.2,3.35,4.13,.045,darkWood);
for(const sx of[-10.75,-7.65])add(S,box,'#71523b',sx,1.72,4.27,.13,3.44,.13,darkWood);
roundedPanel(S,3.1,.72,.09,'#526b59',-9.2,3.84,4.28,.06,brass);
const exteriorSignCanvas=document.createElement('canvas');exteriorSignCanvas.width=900;exteriorSignCanvas.height=220;
const exteriorSignCtx=exteriorSignCanvas.getContext('2d');
exteriorSignCtx.fillStyle='#526b59';exteriorSignCtx.fillRect(0,0,900,220);
exteriorSignCtx.strokeStyle='#c09a65';exteriorSignCtx.lineWidth=8;exteriorSignCtx.strokeRect(10,10,880,200);
exteriorSignCtx.fillStyle='#fff8eb';exteriorSignCtx.textAlign='center';exteriorSignCtx.textBaseline='middle';exteriorSignCtx.direction='rtl';
exteriorSignCtx.font='bold 58px Tajawal,system-ui';exteriorSignCtx.fillText('مركز رورو الصغير',450,78);
exteriorSignCtx.font='32px Tajawal,system-ui';exteriorSignCtx.fillText('مساحة للكلام والمشاعر',450,154);
const exteriorSignTexture=new T.CanvasTexture(exteriorSignCanvas);exteriorSignTexture.colorSpace=T.SRGBColorSpace;
const exteriorSign=new T.Mesh(new T.PlaneGeometry(2.82,.69),new T.MeshBasicMaterial({map:exteriorSignTexture}));
exteriorSign.position.set(-9.2,3.84,4.345);S.add(exteriorSign);
plant(-13.2,5.5,1.2);plant(-5.2,5.5,1.2);

// --- WING 3: DR. RORO'S EXECUTIVE CLINICAL OFFICE (x = +9.2) ---
const officeGroup=new T.Group();officeGroup.position.set(9.2,0,0);S.add(officeGroup);
add(officeGroup,box,'#9ea3ad',0,2.55,-3.47,9.6,5.1,.18,featureWallMat);
// East wall opens into the new speech-therapy passage; the lintel preserves the room enclosure.
add(officeGroup,box,'#b8bcc4',4.38,2.55,-1.9,.16,5.1,3.2,wallMat);
add(officeGroup,box,'#b8bcc4',4.38,4.35,1.6,.16,1.5,3.8,wallMat);
add(officeGroup,box,'#b8bcc4',0,2.55,3.52,9.6,5.1,.16,wallMat);
const walkFloorB=add(officeGroup,box,'#ad8b65',0,-.13,0,9.6,.22,7.05,floorBase);
walkFloorB.userData.walkFloor=true;
const officeCeiling=add(officeGroup,box,'#f1ecdf',0,5.12,0,9.6,.18,7.05,mat('#f1ecdf',.92));officeCeiling.castShadow=false;
add(officeGroup,box,'#3b2c22',0,.13,-3.31,9.4,.2,.14,darkWood);
const officeLight=new T.PointLight('#ffe8c8',1.65,13,1.4);officeLight.position.set(0,3.8,.4);officeGroup.add(officeLight);
// Office Rug & Executive Walnut Desk
rounded(officeGroup,4.1,2.6,.04,'#1e2f4d',0,.03,.45,.2,upholstery);
const officeDeskTop=rounded(officeGroup,2.45,1.1,.12,'#5b4434',.1,.95,-.35,.1,wood);officeDeskTop.updateWorldMatrix(true,true);const officeDeskBounds=new T.Box3().setFromObject(officeDeskTop);
rounded(officeGroup,2.25,.85,.82,'#1e2f4d',.1,.52,-.40,.08,panelMat);
// Executive Chair behind desk + 2 Visitor Chairs in front
rounded(officeGroup,.78,.68,.16,'#161e31',.1,.44,-1.25,.12,upholstery);
rounded(officeGroup,.78,.20,.88,'#161e31',.1,.94,-1.52,.11,upholstery);
add(officeGroup,new T.CylinderGeometry(.07,.09,.36,16),'#868a90',.1,.25,-1.25,1,1,1,metal);
[-.65,.85].forEach(vx=>{
 rounded(officeGroup,.76,.70,.16,'#3b4e6f',vx,.38,.78,.1,accentUpholstery);
 rounded(officeGroup,.76,.18,.68,'#3b4e6f',vx,.76,1.06,.09,accentUpholstery);
 for(const lx of[-.28,.28])for(const lz of[-.24,.24])add(officeGroup,new T.CylinderGeometry(.028,.036,.32,10),'#3b2c22',vx+lx,.16,.78+lz,1,1,1,darkWood);
});
// Desk Equipment: iMac Monitor, Keyboard, Desk Lamp, Clinical Folders
rounded(officeGroup,.54,.06,.34,'#161e31',.68,1.28,-.52,.025,mat('#161e31',.25,.35));
add(officeGroup,new T.CylinderGeometry(.035,.045,.19,12),'#868a90',.68,1.10,-.52,1,1,1,metal);
rounded(officeGroup,.42,.16,.025,'#c3c2cd',.1,1.02,-.20,.015,mat('#c3c2cd',.4));
rounded(officeGroup,.44,.32,.04,'#f2f4f8',-.68,1.03,-.28,.02,mat('#f2f4f8',.9));
rounded(officeGroup,.36,.28,.03,'#6de0c5',.82,1.03,-.24,.02,mat('#6de0c5',.75));
add(officeGroup,new T.CylinderGeometry(.07,.09,.04,16),'#b89d76',-.88,1.03,-.58,1,1,1,brass);
add(officeGroup,new T.CylinderGeometry(.02,.02,.36,10),'#b89d76',-.88,1.21,-.58,1,1,1,brass);
add(officeGroup,new T.CylinderGeometry(.12,.18,.14,20),'#f2f4f8',-.88,1.42,-.58,1,1,1,fabric);
// Executive Bookcase & Floor Plant
rounded(officeGroup,.9,.44,2.25,'#3b2c22',3.75,1.18,-3.08,.05,darkWood);
for(const sy of[.42,1.0,1.58,2.14])rounded(officeGroup,.86,.44,.06,'#5b4434',3.75,sy,-3.04,.03,wood);
for(let sh=0;sh<3;sh++)for(let bi=0;bi<5;bi++)add(officeGroup,box,['#1e2f4d','#6de0c5','#868a90','#b89d76','#3b4e6f'][(sh+bi)%5],3.42+bi*.15,.62+sh*.58,-2.95,.1,.32,.18,mat(['#1e2f4d','#6de0c5','#868a90','#b89d76','#3b4e6f'][(sh+bi)%5],.8));
add(officeGroup,new T.CylinderGeometry(.22,.27,.36,24),'#a96f51',2.85,.18,-2.65,1,1,1,mat('#a96f51',.85));
add(officeGroup,new T.CylinderGeometry(.055,.075,.72,12),'#5b4434',2.85,.62,-2.65,1,1,1,darkWood);
for(let lf=0;lf<8;lf++){const a=lf*2.4;const leaf=add(officeGroup,ball,lf%2?'#5b7e63':'#709477',2.85+Math.cos(a)*.2,.9+(lf%3)*.18,-2.65+Math.sin(a)*.2,.1,.25,.12,mat(lf%2?'#5b7e63':'#709477',.9));leaf.rotation.z=Math.cos(a)*.4;}
// Wall Plaque (Clinical Center Credentials)
const gratitudeTx=makeSignPlate(3.1,1.45,'#161E31','#f2f4f8','#b89d76',['مكتب د. رورو — الإدارة والتشخيص','استشاري الصحة النفسية للأطفال وتنمية المهارات','ملفات الحالات · التقارير الإكلينيكية · المتابعة'],[40,28,24]);
roundedPanel(officeGroup,3.24,1.58,.06,'#b89d76',.1,2.78,-3.36,.04,brass);
const gratitudeMesh=new T.Mesh(new T.PlaneGeometry(3.1,1.45),new T.MeshBasicMaterial({map:gratitudeTx}));gratitudeMesh.position.set(.1,2.78,-3.31);officeGroup.add(gratitudeMesh);
// Office wall plaque points back to the same internal corridor; no teleport door.
const officeCorridorTx=makeSignPlate(1.65,.55,'#526b59','#fff8eb','#c09a65',['الممر الداخلي','الاستقبال ←'],[34,26]);
roundedPanel(officeGroup,1.78,.68,.055,'#c09a65',-2.9,2.62,-3.36,.04,brass);
const officeCorridorPlate=new T.Mesh(new T.PlaneGeometry(1.65,.55),new T.MeshBasicMaterial({map:officeCorridorTx}));
officeCorridorPlate.position.set(-2.9,2.62,-3.32);officeGroup.add(officeCorridorPlate);

// --- WING 4: INTEGRATED SPEECH & LANGUAGE THERAPY (x = +18.4) ---
add(speechGroup,box,'#9ea3ad',0,2.55,-3.47,9.6,5.1,.18,featureWallMat);
add(speechGroup,box,'#b8bcc4',4.38,2.55,0,.16,5.1,7.05,speechWall);
// Broad west-side arch is the only passage from the internal corridor into this room.
add(speechGroup,box,'#b8bcc4',-4.42,2.55,-1.9,.16,5.1,3.2,speechWall);
add(speechGroup,box,'#b8bcc4',-4.42,4.35,1.6,.16,1.5,3.8,speechWall);
add(speechGroup,box,'#b8bcc4',0,2.55,3.52,9.6,5.1,.16,speechWall);
const speechFloor=add(speechGroup,box,'#ad8b65',0,-.13,0,9.6,.22,7.05,floorBase);speechFloor.userData.walkFloor=true;
const speechCeiling=add(speechGroup,box,'#e1ddd3',0,5.12,0,9.6,.18,7.05,mat('#e1ddd3',.92));speechCeiling.castShadow=false;
add(speechGroup,box,'#654936',0,.13,-3.31,9.4,.2,.14,darkWood);
add(speechGroup,box,'#c09a65',0,.245,-3.27,9.35,.035,.16,brass);
// Staggered oak planks with a low-gloss finish.
const speechPlankGeo=new T.BoxGeometry(2.96,.032,.29);
const speechPlankMats=['#b18a61','#a78058','#be976d','#9f774f','#b58e65'].map(c=>new T.MeshStandardMaterial({color:c,map:woodTex,bumpMap:woodTex,bumpScale:.018,roughness:.58,metalness:.015}));
for(let row=0;row<23;row++){
 const z=-3.34+row*.305,offset=row%2?1.47:0;
 for(let seg=0;seg<4;seg++){
  const plank=new T.Mesh(speechPlankGeo,speechPlankMats[(row+seg)%speechPlankMats.length]);
  plank.position.set(-4.42+offset+seg*2.96,-.012,z);plank.castShadow=false;plank.receiveShadow=true;speechGroup.add(plank);
 }
}
// Timber-backed felt acoustic panels add a recognisable sound-treatment finish.
for(let panel=0;panel<5;panel++){
 const x=-3.45+panel*1.42;
 roundedPanel(speechGroup,.92,1.42,.08,'#6c8778',x,2.38,-3.34,.08,acousticFelt);
 for(let slat=0;slat<5;slat++)add(speechGroup,box,'#76563f',x-.32+slat*.16,2.38,-3.285,.035,1.20,.045,speechWood);
}
for(let row=0;row<3;row++)for(let col=0;col<4;col++){
 const panel=roundedPanel(speechGroup,.70,.52,.055,row%2?'#c58e72':'#6c8778',-4.30,1.35+row*.95,-2.45+col*.84,.06,row%2?acousticRose:acousticFelt);
 panel.rotation.y=Math.PI/2;
}
// Large daylight window, timber reveals, divided glazing and linen curtains.
add(speechGroup,box,'#76563f',2.72,2.73,-3.37,2.95,2.78,.16,speechWood);
add(speechGroup,box,'#e8f0e8',2.72,2.73,-3.275,2.68,2.53,.035,speechGlass);
for(const x of[1.42,2.72,4.02])add(speechGroup,box,'#c09a65',x,2.73,-3.24,.055,2.55,.12,brass);
for(const y of[1.47,3.99])add(speechGroup,box,'#c09a65',2.72,y,-3.24,2.72,.055,.12,brass);
function speechCurtain(x,side){
 const verts=[],indices=[],uN=12,vN=18;
 for(let j=0;j<=vN;j++)for(let i=0;i<=uN;i++){
  const u=i/uN,v0=j/vN;
  verts.push(x+side*u*.62+Math.sin(u*8*Math.PI)*.035,4.02-v0*2.60,-3.12+Math.sin(u*8*Math.PI)*.03+v0*.08);
 }
 for(let j=0;j<vN;j++)for(let i=0;i<uN;i++){const a=j*(uN+1)+i,b=a+uN+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#eee7db',map:fabricTex,bumpMap:fabricTex,bumpScale:.014,roughness:.98,side:T.DoubleSide}));
 mesh.castShadow=true;mesh.receiveShadow=true;speechGroup.add(mesh);
}
speechCurtain(1.32,-1);speechCurtain(4.12,1);
// Wall mirror and labelled phoneme-observation surface.
roundedPanel(speechGroup,1.98,2.32,.09,'#76563f',-4.31,2.05,-.75,.08,speechWood).rotation.y=Math.PI/2;
const speechMirror=new T.Mesh(new T.PlaneGeometry(1.78,2.10),new T.MeshPhysicalMaterial({color:'#dce9e8',metalness:.18,roughness:.18,clearcoat:.9,reflectivity:.6}));
speechMirror.position.set(-4.245,2.05,-.75);speechMirror.rotation.y=Math.PI/2;speechGroup.add(speechMirror);
const mirrorCaption=makeSignPlate(1.82,.30,'#526b59','#fff8eb','#c09a65',['مرآة ملاحظة مخارج الحروف'],[28]);
const mirrorCaptionMesh=new T.Mesh(new T.PlaneGeometry(1.82,.30),new T.MeshBasicMaterial({map:mirrorCaption}));
mirrorCaptionMesh.position.set(-4.235,3.34,-.75);mirrorCaptionMesh.rotation.y=Math.PI/2;speechGroup.add(mirrorCaptionMesh);
const speechSign=makeSignPlate(3.6,.82,'#526b59','#fff8eb','#c09a65',['عيادة التخاطب والنطق','تنمية اللغة · مخارج الحروف · الطلاقة'],[38,26]);
roundedPanel(speechGroup,3.76,.98,.06,'#c09a65',0,3.78,-3.34,.05,brass);
const speechSignMesh=new T.Mesh(new T.PlaneGeometry(3.6,.82),new T.MeshBasicMaterial({map:speechSign}));
speechSignMesh.position.set(0,3.78,-3.295);speechGroup.add(speechSignMesh);
// Soft, layered light rather than a single hard point source.
const speechLight=new T.PointLight('#ffe8c8',1.35,14,1.5);speechLight.position.set(0,3.75,.25);speechGroup.add(speechLight);
const speechFill=new T.PointLight('#e7f0e7',.78,10,1.6);speechFill.position.set(2.9,3.1,-2.25);speechGroup.add(speechFill);
for(const x of[-2.7,0,2.7]){
 add(speechGroup,new T.CylinderGeometry(.18,.18,.035,28),'#fff4dc',x,5.005,.25,1,1,1,mat('#fff4dc',.3,.05));
 const glow=new T.PointLight('#ffe2bf',.38,3.8,1.8);glow.position.set(x,4.67,.25);speechGroup.add(glow);
}
// Child-height activity table, rounded corners and softened oak legs.
rounded(speechGroup,1.72,1.08,.12,'#76563f',-.85,.62,.72,.14,speechWood);
rounded(speechGroup,1.60,.96,.035,'#e0d7c8',-.85,.70,.72,.12,fabric);
for(const x of[-1.52,-.18])for(const z of[.36,1.08])add(speechGroup,new T.CylinderGeometry(.035,.05,.55,12),'#624a3a',x,.29,z,1,1,1,darkWood);
// Built-in storage, books, labelled drawers and a leafy plant.
rounded(speechGroup,1.16,.72,1.72,'#76563f',3.60,.91,-2.40,.08,speechWood);
for(const y of[.42,.86,1.30])rounded(speechGroup,1.03,.045,.025,'#c09a65',3.60,y,-2.02,.015,brass);
for(let shelf=0;shelf<4;shelf++){
 rounded(speechGroup,1.12,.42,.055,'#76563f',3.58,.48+shelf*.52,-3.02,.035,speechWood);
 for(let book=0;book<5;book++){
  const color=['#6c8778','#c58e72','#c09a65','#e0d7c8','#8296ae'][(shelf+book)%5];
  const bookMesh=rounded(speechGroup,.13,.20,.32+((book+shelf)%2)*.06,color,3.18+book*.20,.66+shelf*.52,-2.88,.018,mat(color,.78));
  bookMesh.rotation.z=(book%2?-.04:.04);
 }
}
add(speechGroup,new T.CylinderGeometry(.22,.27,.34,24),'#a96f51',3.65,.17,-1.15,1,1,1,mat('#a96f51',.84));
for(let leaf=0;leaf<9;leaf++){
 const a=leaf*Math.PI*2/9;
 const foliage=add(speechGroup,ball,leaf%2?'#6f9174':'#89a787',3.65+Math.cos(a)*.19,.88+(leaf%3)*.14,-1.15+Math.sin(a)*.19,.09,.24,.10,mat(leaf%2?'#6f9174':'#89a787',.92));
 foliage.rotation.z=Math.cos(a)*.35;
}
// Soft woven rug, phoneme cards and four selectable 3D tools.
rounded(speechGroup,4.10,2.48,.035,'#526b59',-.20,.025,.70,.20,upholstery);
rounded(speechGroup,3.88,2.26,.040,'#d9c8ad',-.20,.042,.70,.18,fabric);
const speechTools=[];
function registerSpeechTool(group,index){
 group.userData.speechToolIndex=index;
 group.traverse(node=>{if(node.isMesh)node.userData.speechToolIndex=index});
 speechTools.push(group);
}
const speechVocab=new T.Group();speechVocab.position.set(2.38,.10,.18);speechGroup.add(speechVocab);
['#c58e72','#6c8778','#c09a65','#8296ae'].forEach((color,k)=>{
 rounded(speechVocab,.24,.34,.055,color,(k-1.5)*.25,.13,0,.025,mat(color,.7));
 add(speechVocab,ball,'#fff8eb',(k-1.5)*.25,.17,.045,.045,.045,.025,mat('#fff8eb',.88));
});
registerSpeechTool(speechVocab,0);
const speechPhonemes=new T.Group();speechPhonemes.position.set(2.38,.10,.92);speechGroup.add(speechPhonemes);
rounded(speechPhonemes,.62,.48,.07,'#76563f',0,.12,0,.05,speechWood);
rounded(speechPhonemes,.48,.32,.045,'#e0d7c8',0,.19,.04,.04,fabric);
for(let k=0;k<4;k++)add(speechPhonemes,new T.SphereGeometry(.055,16,12),['#c58e72','#6c8778','#c09a65','#8296ae'][k],-.17+k*.115,.235,.085,1,1,1,mat(['#c58e72','#6c8778','#c09a65','#8296ae'][k],.5));
registerSpeechTool(speechPhonemes,1);
const speechStory=new T.Group();speechStory.position.set(2.38,.10,1.68);speechGroup.add(speechStory);
for(let k=0;k<3;k++){
 const card=rounded(speechStory,.46,.34,.055,['#6c8778','#c58e72','#c09a65'][k],(k-1)*.10,.12,k*.03,.025,mat(['#6c8778','#c58e72','#c09a65'][k],.74));
 card.rotation.z=(k-1)*-.09;
}
registerSpeechTool(speechStory,2);
const speechBreath=new T.Group();speechBreath.position.set(2.38,.10,2.43);speechGroup.add(speechBreath);
add(speechBreath,ball,'#c58e72',0,.19,0,.15,.15,.15,mat('#c58e72',.38));
for(let blade=0;blade<4;blade++){
 const petal=rounded(speechBreath,.055,.24,.025,'#6c8778',0,.22,0,.02,acousticFelt);petal.rotation.z=blade*Math.PI/2;
}
registerSpeechTool(speechBreath,3);
// Speech-therapy arch opens directly from the shared corridor. The clear plane handles a doorway click.
const speechEntryArch=new T.Group();speechEntryArch.position.set(13.98,0,0);S.add(speechEntryArch);
for(const z of[-.18,3.16]){
 add(speechEntryArch,box,'#76563f',0,1.72,z,.20,3.44,.20,entranceFrameMat);
 add(speechEntryArch,box,'#c09a65',.12,1.72,z,.025,3.30,.025,brass);
}
add(speechEntryArch,box,'#76563f',0,3.48,1.49,.24,.20,3.62,entranceFrameMat);
const speechArchSign=makeSignPlate(2.72,.46,'#526b59','#fff8eb','#c09a65',['عيادة التخاطب والنطق','ادخلي من الممر الداخلي'],[34,24]);
const speechArchPlate=new T.Mesh(new T.PlaneGeometry(2.72,.46),new T.MeshBasicMaterial({map:speechArchSign}));
speechArchPlate.position.set(.13,3.02,1.49);speechArchPlate.rotation.y=Math.PI/2;speechEntryArch.add(speechArchPlate);
const speechDoorHit=new T.Mesh(new T.PlaneGeometry(2.82,3.0),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
speechDoorHit.position.set(.14,1.55,1.49);speechDoorHit.rotation.y=Math.PI/2;speechEntryArch.add(speechDoorHit);
registerPortalDoor(speechEntryArch,'speech');
// The corridor continues beyond the executive office to the speech wing.
rounded(S,11.95,.52,.028,'#c09a65',18.45,.018,2.78,.08,brass);
rounded(S,11.72,.34,.034,'#718875',18.45,.032,2.78,.065,upholstery);
for(const side of[-1,1])add(S,box,'#c09a65',18.45,.018,2.47,11.85,.018,.018,brass);
for(let lx=13.7;lx<=22.8;lx+=3.0){
 add(S,new T.CylinderGeometry(.17,.17,.035,24),'#fff0d2',lx,5.015,2.78,1,1,1,mat('#fff0d2',.28,.12));
 const glow=new T.PointLight('#ffe1b8',.42,4.2,1.8);glow.position.set(lx,4.72,2.72);S.add(glow);
}
for(const lx of[13.9,16.9,19.9,22.9])add(S,new T.CylinderGeometry(.045,.045,.012,16),'#c09a65',lx,.028,2.78,1,1,1,brass);

// One continuous circulation spine links all three wings without scene swaps.
const corridorRunnerMat=new T.MeshStandardMaterial({color:'#b9c7b1',map:fabricTex,bumpMap:fabricTex,bumpScale:.018,roughness:.98});
rounded(S,25.15,.52,.028,'#c09a65',0,.018,2.78,.08,brass);
rounded(S,24.94,.34,.034,'#718875',0,.032,2.78,.065,corridorRunnerMat);
for(const side of[-1,1]){
 add(S,box,'#c09a65',0,.018,2.47,25.0,.018,.018,brass);
 add(S,box,'#c09a65',0,.018,3.09,25.0,.018,.018,brass);
}
// Framed, generous openings between reception, consultation and administration wings.
for(const boundary of[-4.42,4.42]){
 for(const z of[-.17,3.28]){
  add(S,box,'#72543d',boundary,1.72,z,.22,3.44,.22,entranceFrameMat);
  add(S,box,'#c09a65',boundary+.12,1.72,z,.025,3.34,.025,brass);
 }
 add(S,box,'#72543d',boundary,3.48,1.555,.24,.20,3.62,entranceFrameMat);
 add(S,box,'#c09a65',boundary+.13,3.48,1.555,.025,.08,3.48,brass);
}
// Warm ceiling downlights run continuously through the corridor.
for(let lx=-11.8;lx<=11.81;lx+=2.95){
 add(S,new T.CylinderGeometry(.17,.17,.035,24),'#fff0d2',lx,5.015,2.78,1,1,1,mat('#fff0d2',.28,.12));
 const glow=new T.PointLight('#ffe1b8',.42,4.2,1.8);glow.position.set(lx,4.72,2.72);S.add(glow);
}
// Repeated brass inlays visually guide the path through the shared building.
for(const lx of[-10.9,-7.9,-4.9,-1.9,1.1,4.1,7.1,10.1]){
 add(S,new T.CylinderGeometry(.045,.045,.012,16),'#c09a65',lx,.028,2.78,1,1,1,brass);
}
// Consultation-room fallback figures remain available if a licensed character model cannot load.
const kid=new T.Group(),body=new T.Group(),head=new T.Group();S.add(kid);kid.add(body);
const skin='#d9a27c',hair='#2e1c14',shirt='#d1aa66',jeans='#526c82';
limb(body,shirt,0,1.05,-.4,.27,.3);head.position.set(0,1.72,-.36);body.add(head);add(head,ball,skin,0,0,0,.33,.37,.32);add(head,ball,hair,0,.12,-.05,.36,.32,.35);
for(const x of[-.18,0,.18])add(head,ball,hair,x,.28,.2,.15,.1,.13);
const eyes=[-.115,.115].map(x=>{add(head,ball,'#fff',x,.01,.29,.065,.047,.035);const e=add(head,ball,'#3a2317',x,.005,.32,.032,.035,.015);limb(head,hair,x,.09,.31,.012,.08,0,1.57);return e});
for(const x of[-.33,.33])add(head,ball,skin,x,-.02,0,.05,.09,.06);add(head,ball,skin,0,-.07,.32,.04,.045,.04);const mouth=add(head,ball,'#8c3b3b',0,-.17,.29,.075,.014,.02);
for(const s of[-1,1]){limb(body,shirt,s*.34,1.08,-.32,.085,.22,-.3,s*.3);limb(body,skin,s*.3,.8,-.13,.065,.25,-1.1,-s*.4);add(body,ball,skin,s*.17,.74,.03,.08,.06,.09);limb(kid,jeans,s*.16,.72,-.13,.12,.4,1.57);limb(kid,jeans,s*.16,.45,.2,.1,.36);add(kid,ball,'#b65a50',s*.16,.17,.28,.13,.09,.2)}
kid.position.x=-.8;
// A polished stand-in doctor's figure, removed when the Rocketbox clinician loads successfully.
const doc=new T.Group();doc.position.set(.85,0,-.65);S.add(doc);doc.visible=false;
limb(doc,'#6e1f2e',0,1.1,0,.27,.35);add(doc,ball,'#6f7178',0,1.79,-.02,.31,.36,.29);add(doc,ball,'#e0ab86',0,1.78,.14,.23,.27,.19);
add(doc,ball,'#49352d',0,1.98,.08,.27,.15,.25);for(const x of[-.08,.08]){add(doc,ball,'#2a1810',x,1.82,.325,.025,.03,.012);add(doc,ball,'#fff',x-.025,1.83,.32,.012,.014,.01)}
rounded(doc,.48,.08,.78,'#fff',0,1.45,.02,.035,mat('#fff',.88));for(const s of[-1,1]){limb(doc,'#fff',s*.3,1.1,.16,.08,.3,-.9);add(doc,ball,'#e0ab86',s*.3,.97,.4,.07,.05,.08)}
// Caregiver fallback seat and figure are intentionally behind the real model layer.
const caregiver=new T.Group();caregiver.position.set(-1.72,0,-.72);caregiver.scale.setScalar(.82);S.add(caregiver);
rounded(caregiver,.9,.78,.16,'#b8a58e',0,.42,0,.09,fabric);rounded(caregiver,.9,.18,.94,'#9d8b76',0,.91,-.28,.08,upholstery);
limb(caregiver,'#718d86',0,1.12,.04,.28,.42);
limb(caregiver,'#3f5960',-.17,.39,.28,.13,.43,1.45,-.08);limb(caregiver,'#3f5960',.17,.39,.28,.13,.43,1.45,.08);
const caregiverHead=new T.Group();caregiverHead.position.set(0,1.73,.1);caregiver.add(caregiverHead);
add(caregiverHead,ball,'#c98f70',0,0,0,.29,.34,.27);add(caregiverHead,ball,'#49352d',0,.14,-.055,.31,.27,.28);
add(caregiverHead,ball,'#49352d',-.23,-.05,-.005,.09,.22,.16);add(caregiverHead,ball,'#49352d',.23,-.05,-.005,.09,.22,.16);
for(const x of[-.1,.1]){add(caregiverHead,ball,'#fff',x,.015,.235,.045,.035,.025);add(caregiverHead,ball,'#39281e',x,.01,.257,.02,.025,.012)}
add(caregiverHead,ball,'#9d5b50',0,-.13,.244,.055,.012,.012);
limb(caregiver,'#718d86',-.31,1.05,.17,.075,.3,-1.05,-.25);limb(caregiver,'#718d86',.31,1.05,.17,.075,.3,-1.05,.25);
for(const x of[-.31,.31])add(caregiver,ball,'#c98f70',x,.83,.38,.07,.055,.07);
// optional realistic model: put child.glb beside this file
let mixer;
// session: [question/option, feedback]; option 0 is the best one

function clinicOption(text,reply,coach,score=0,trust=0){return {text,reply,coach,score,trust}}
function clinicScene(title,domain,from,intro,prompt,reflect,options,repair,followup){return {title,domain,from,intro,prompt,reflect,options,repair,followup}}
function clinicFollowup(prompt,cue,options){return {prompt,cue,options}}
const CASES=[
 {n:'سليم',age:'٥ سنين',why:'متوتر من الحضانة',c:'#b98b4e',story:'سليم داخل ماسك في إيد ماما. من أول ما عرف إنهم جايين العيادة وهو بيسأل: «هنرجع إمتى؟». ماما بتقول إن بطنه بتوجعه قبل الحضانة، وإنه بقى يعيط عند الباب.',watch:['ماسك في هدوم ماما وبيبص على الباب','بيتكلم بصوت واطي وبيتحرك ناحية الكرسي القريب من أمه','بيحط إيده على بطنه كل شوية'],scenes:[
  {title:'بداية المقابلة — الأمان قبل الأسئلة',domain:'بناء الأمان',from:'سليم',intro:'سليم واقف جنب ماما، ماسك طرف هدومها. يبصلك ويسأل بصوت واطي: «ماما هتسيبني هنا؟»',prompt:'هتفتحي الكلام معاه إزاي؟',reflect:'ابدئي بإحساس الأمان والاختيار، من غير وعود مش مضمونة أو ضغط.',options:[
   {text:'«واضح إنك محتاج تطمّن. تحب ماما تقعد جنبك شوية وإحنا نختار لعبة؟»',reply:'«آه… بس تفضل شايفاني.»',coach:'كويس: اعترفتي باحتياجه وقدّمتي اختيار بسيط، وما استعجلتيش الانفصال.',score:1,trust:.15},
   {text:'«ماما هترجع بسرعة، متقلقش.»',reply:'«وعد؟ طب لو اتأخرت؟»',coach:'الطمأنة العامة ممكن ما تقنعوش، خصوصًا لو حصل تأخير قبل كده. قولي بس اللي متأكدين منه.',score:.45,trust:-.02},
   {text:'«إنت كبير، مفيش داعي للخوف.»',reply:'«أنا مش خايف… أنا عايز أمشي.»',coach:'تقليل الخوف ممكن يخليه يخبي مشاعره بدل ما يحكيها. مش مطلوب منه يثبت إنه شجاع.',score:0,trust:-.14}],repair:{text:'«أنا استعجلت في الكلام. خد وقتك، وماما هتفضل معانا دلوقتي لحد ما نتفق سوا على الخطوة الجاية.»',reply:'سليم يرخّي إيده شوية، لكنه يفضل قاعد قريب من ماما.',coach:'الإصلاح هنا مش إننا نمسح خوفه؛ إننا نرجّع له الإحساس إن صوته مسموع.'}},
  {title:'اللعب بيحكي',domain:'الاستماع والاستكشاف',from:'سليم',intro:'بعد شوية سليم اختار مكعبات وبنى بيت صغير. حط عربية جوه البيت وقال: «دي ماما… ودي أنا».',prompt:'هتعلّقي على لعبه بإيه؟',reflect:'خلي الطفل هو صاحب معنى اللعب؛ ما تفسريش الرموز بدلًا منه.',options:[
   {text:'«البيت ده باين مهم عندك. تحب تحكيلي مين جواه؟»',reply:'«أنا وماما… بس الباب لازم يفضل مفتوح.»',coach:'سؤال مفتوح مرتبط بما عمله، وبيسمح له يضيف المعنى بنفسه.',score:1,trust:.13},
   {text:'«إنت عامل البيت عشان خايف ماما تسيبك؟»',reply:'«مش عارف… إنتِ ليه بتقولي كده؟»',coach:'السؤال فيه تفسير جاهز. ارجعي لوصف اللي شايفاه وسيبيه يشرح.',score:.35,trust:-.08},
   {text:'«يلا نعمل بيت أكبر وأحلى!»',reply:'«لأ، أنا عايز ده زي ما هو.»',coach:'تغيير النشاط بسرعة ممكن يضيّع فرصة فهم اللي بيعبّر عنه.',score:.3,trust:-.04}],repair:{text:'«أنا خمنت بدل ما أسمعك. احكيلي إنت عايز البيت يبقى عامل إزاي، أو نكمل لعب من غير كلام.»',reply:'«الباب يفضل مفتوح… عشان أشوف ماما.»',coach:'التصحيح الجيد بيرجع فضولنا للطفل بدل ما نفرض عليه معنى.'}},
  {title:'وجع البطن — ناخد الشكوى بجد',domain:'فهم الأعراض والسياق',from:'سليم',intro:'سليم يقول: «قبل ما نلبس وننزل، بطني بتوجعني. ساعات مش بعرف أفطر».',prompt:'إيه أنسب سؤال في اللحظة دي؟',reflect:'ما تفترضيـش إن الوجع نفسي لمجرد إنه مرتبط بالحضانة؛ اجمعي تفاصيل وخدي الشكوى بجد.',options:[
   {text:'«الوجع بيبدأ إمتى؟ وبيحصل في أيام تانية ولا غالبًا قبل الحضانة؟»',reply:'«غالبًا قبل ما نلبس… بس امبارح بالليل كمان حسيت بيه.»',coach:'ده استكشاف مفيد للتوقيت والنمط، مع ضرورة متابعة أي ألم متكرر طبيًا.',score:1,trust:.1},
   {text:'«ده من الخوف، مش وجع حقيقي.»',reply:'«بس أنا موجوع بجد!»',coach:'الألم تجربة حقيقية حتى لو القلق له دور. ما تنفيهوش ولا تشخّصيه من الحوار.',score:0,trust:-.13},
   {text:'«خلاص، ما تروحش الحضانة تاني.»',reply:'«يعني هفضل في البيت بكرة كمان؟»',coach:'القرار السريع ممكن يريح اللحظة لكنه ما بيساعدش نفهم المشكلة أو نخطط لها.',score:.2,trust:-.06}],repair:{text:'«أنا آسفة إني قلت إنه مش حقيقي. الوجع مهم ونفهمه سوا، وماما تقدر تحكيلي إمتى بيحصل.»',reply:'«طيب… هو بييجي لما أفكر في باب الحضانة.»',coach:'الاستماع لا يغني عن تقييم طبيب أطفال، خصوصًا مع استمرار الألم أو شدته.'}},
  {title:'الخوف اللي ورا الوداع',domain:'استكشاف الفكرة والموقف',from:'سليم',intro:'بعد ما حس إنك بتسمعيه، سليم يقول: «أنا بخاف ماما تمشي ومتعرفش ترجع».',prompt:'هتستكشفي الفكرة من غير ما تستهوني بيها إزاي؟',reflect:'افهمي الصورة اللي في دماغ الطفل، وهل فيه تجربة سابقة مرتبطة بالخوف.',options:[
   {text:'«افتكرت مرة اتأخرت عليك؟ احكيلي حصل إيه وقتها.»',reply:'«مرة خرجت من الحضانة وكل العيال مشيت… وأنا فضلت مستني.»',coach:'ربط الخوف بخبرة محددة يساعدنا نفهمه بدل ما نجادله في صحته.',score:1,trust:.12},
   {text:'«ماما عمرها ما هتنساك، مستحيل.»',reply:'«بس هي اتأخرت مرة…»',coach:'تأكيد مطلق مش في إيدنا. الأفضل نعترف بالتجربة ونفهم إيه اللي كان صعب فيها.',score:.35,trust:-.04},
   {text:'«ما تفكرش في الكلام ده، ركز في اللعب.»',reply:'«بييجي في دماغي لوحده.»',coach:'تشتيت الطفل من غير فهم ممكن يوقف الكلام مؤقتًا بس ما يكشفش مصدر الخوف.',score:.1,trust:-.1}],repair:{text:'«واضح إن الانتظار كان صعب ومخيف. أنا عايزة أفهم حصل إيه، ومش هقولك إنك غلطان عشان خفت.»',reply:'«كنت ببص على الباب ومش عارف مين هييجي ياخدني.»',coach:'اعترفي بالتجربة من غير ما تبالغي في الطمأنة أو تلومي الطفل.'}},
  {title:'دقيقة مع الأم',domain:'التعاون مع الأسرة',from:'ماما سليم',intro:'بعد ما سليم انشغل بالمكعبات، ماما بتقول إنها محتارة: «هو بيعيط كل يوم، وأنا ساعات بمشي من غير ما يشوفني عشان ما يعيطش أكتر».',prompt:'هتسألي الأم عن إيه الأول؟',reflect:'اجمعي سياقًا محددًا، واسألي من غير لوم؛ كمان اسمعي ملاحظات الحضانة.',options:[
   {text:'«بدأ من إمتى؟ وهل حصل تغيير في البيت أو الحضانة؟ وإيه اللي بيحصل بعد ما تمشي؟»',reply:'«من وقت ما اتنقل لمجموعة تانية. وفيه مُدرّسة جديدة، وهو قال إنها بتزعق لما يتأخر.»',coach:'سؤال عن البداية والتغيرات وما يحدث بعدها يفتح احتمالات بدل ما يحمّل الأم المسؤولية.',score:1,trust:.12},
   {text:'«يمكن إنتِ مدلعاه زيادة؟»',reply:'«أنا بحاول أعمل الصح… ومش عارفة أتصرف إزاي.»',coach:'اللوم بيقفل التعاون. نتعامل مع الأم كشريكة ونفهم الظروف.',score:0,trust:-.14},
   {text:'«سيبيه يعيط، وبعد يومين هيتعود.»',reply:'«طب لو فضل يعيط أو بطنه وجعته؟»',coach:'تجاهل الضيق مش خطة. نحتاج نفهم شدته وسياقه ونتفق مع الحضانة على انتقال آمن.',score:.1,trust:-.08}],repair:{text:'«سؤالي كان فيه لوم، وده مش قصدي. واضح إنك بتحاولي تساعديه. خلينا نفهم التغيير اللي حصل ونتواصل مع الحضانة.»',reply:'«أنا ممكن أكلم المُدرّسة وأسألها عن اللي بيحصل.»',coach:'التعاون مع الأسرة والمدرسة جزء من فهم الصورة، مش مجرد إعطاء تعليمات.'}},
  {title:'خطة صغيرة قابلة للتجربة',domain:'خطة مشتركة وآمنة',from:'سليم',intro:'سليم رجع يسمع الكلام وقال: «طب لو رحت الحضانة، أعمل إيه لما ماما تمشي؟»',prompt:'هتتفقوا على خطوة واقعية مع الطفل والأسرة إزاي؟',reflect:'الخطة لازم تكون متوقعة ومتفق عليها، وتتراجع حسب استجابة الطفل؛ لا مفاجآت ولا إجبار.',options:[
   {text:'«نتفق مع ماما على وداع قصير وثابت، وتاخد عربيتك، وتستقبلك مُدرّسة متفقين عليها. وهنعرفك مين هيرجع ياخدك وإمتى.»',reply:'«ممكن العربية تفضل في الشنطة؟ وماما تقولّي باي باي قبل ما تمشي؟»',coach:'خطة واضحة بالتعاون مع الأسرة والحضانة، مع غرض انتقالي وموعد مفهوم للطفل، ومن غير استعجال.',score:1,trust:.16},
   {text:'«ماما تمشي من غير ما تحس، عشان ما تعيطش.»',reply:'«يعني ممكن تختفي فجأة تاني؟»',coach:'الاختفاء المفاجئ قد يضعف الثقة. الوداع الواضح والمتوقع أفضل من الخداع.',score:0,trust:-.15},
   {text:'«خلاص، بلاش حضانة خالص الفترة دي.»',reply:'«طب وأنا هرجع إمتى؟»',coach:'تجنب الموقف تمامًا مش خطة متوازنة. أي تغيير في الحضور يتقرر مع الأسرة والمدرسة والمختص حسب التقييم.',score:.2,trust:-.07}],repair:{text:'«خليني أقولها بطريقة أوضح: مش هنخبي عليك. هنعمل خطة تعرف فيها مين هيسلم عليك ومين هياخدك، ونجربها خطوة خطوة.»',reply:'«كده أبقى عارف اللي هيحصل.»',coach:'القدرة على توقع الخطوة التالية تساعد الطفل، مع متابعة الخطة وتعديلها.'}}
 ],closing:'اتفقنا مع سليم وماما على وداع واضح، وغرض صغير من البيت، وشخص محدد يستقبله في الحضانة. هنراجع مع الأسرة والمدرسة هل الخطة مناسبة، وهنستكمل تقييم أي ألم جسدي متكرر بدل افتراض إنه نفسي.',family:'متابعة ألم البطن مع طبيب أطفال عند تكراره أو شدته، وسؤال الحضانة عن المواقف التي تسبق البكاء، مع خطة انتقال متفق عليها بين الأسرة والحضانة.'},
 {n:'مريم',age:'٦ سنين',why:'بتزق زميلتها وقت الخلاف',c:'#a96a62',story:'مريم دخلت مع ماما وهي مكشرة ومربعة إيديها. المعلمة بعتت ملاحظة إنها زقّت زميلتها لما اختلفوا على لعبة. ماما بتقول إن مريم بقت عصبية من وقت ما جه البيبي الجديد.',watch:['مربعة إيديها ومبعدة الكرسي عن ماما','بتضغط بالقلم على الورقة وهي بترسم','بتبص ناحية ماما لما الكلام ييجي عن البيبي'],scenes:[
  {title:'أول لقاء — من غير اتهام',domain:'بناء الأمان',from:'مريم',intro:'مريم تقعد وتقول بسرعة: «أنا مش عايزة أتكلم. كل ما أعمل حاجة تقولولي إنتِ غلطانة».',prompt:'هتردي عليها بإيه؟',reflect:'ابدئي بعلاقة آمنة وخيار بسيط، مش باستجواب عن السلوك.',options:[
   {text:'«مش لازم تحكي دلوقتي. تحبي نرسم، ولا تختاري لعبة وإحنا قاعدين؟»',reply:'«هارسم… بس مش هوريكي كل حاجة.»',coach:'احترمتي حدودها واديتيها اختيارًا مناسبًا لسنها.',score:1,trust:.15},
   {text:'«ماما قالت إنك ضربتي صاحبتك. ليه عملتي كده؟»',reply:'«أنا مزقيتهاش! هي اللي بدأت!»',coach:'البدء بالاتهام غالبًا هيخلّيها تدافع عن نفسها بدل ما تحكي التسلسل.',score:.15,trust:-.08},
   {text:'«عيب، لازم تسمعي الكلام وتردي عليا.»',reply:'«مش هتكلم خلاص.»',coach:'الإجبار على الكلام بيقلل إحساسها بالتحكم والأمان.',score:0,trust:-.15}],repair:{text:'«أنا بدأت بالموضوع بسرعة. مش هضغط عليك. نرسم شوية، ولما تحبي تحكي أنا هسمع.»',reply:'مريم ترجع تبص للورقة وتختار لون أحمر.',coach:'إصلاح البداية يفتح فرصة للكلام من غير فرض.'}},
  {title:'الرسمة مش تشخيص',domain:'الاستماع والاستكشاف',from:'مريم',intro:'مريم رسمت نفسها جنب طفل صغير، وبعدين قالت: «ده أخويا… كل الناس بتقعد معاه».',prompt:'هتفتحي مساحة لحكايتها إزاي؟',reflect:'ما نفسريش الرسمة أو نفترضي الغيرة؛ خلي الطفلة تشرح تجربتها.',options:[
   {text:'«حاسّة إن وقت كبير بقى مع البيبي؟ احكيلي إيه اللي اتغير في يومك.»',reply:'«ماما بتقعد ترضعه وتنام جنبه. وأنا لازم أستنى.»',coach:'عكستي كلامها بصيغة قابلة للتصحيح، وطلبتي وصف التغيير من وجهة نظرها.',score:1,trust:.12},
   {text:'«إنتِ أكيد غيرانة من أخوكي.»',reply:'«لأ! أنا مش غيرانة!»',coach:'وصف الشعور نيابة عنها ممكن يخليها تنكره. اسألي عن تجربتها بدل التصنيف.',score:.2,trust:-.08},
   {text:'«بس ده أخوكي الصغير، لازم تحبيه.»',reply:'«أنا مش عايزة أتكلم عنه.»',coach:'المطالبة بشعور معين بتلغي مشاعرها المختلطة. الحب مش معناه إنها ما تتضايقش.',score:0,trust:-.12}],repair:{text:'«مش هحدد إنتِ حاسة بإيه. ممكن تبقي بتحبيه وتتضايقي في نفس الوقت. تحبي تقوليلي إيه أكتر حاجة وحشتك؟»',reply:'«ماما كانت بتلعب معايا قبل ما ييجي.»',coach:'اسمحي بمشاعر متعارضة من غير حكم.'}},
  {title:'نفهم اللي حصل قبل الزق',domain:'فهم السلوك والمحفزات',from:'مريم',intro:'مريم تقول: «هي خدت اللعبة من إيدي، وأنا زقيتها».',prompt:'إيه السؤال اللي يساعدنا نفهم الموقف بالتفصيل؟',reflect:'اسألي عن اللي حصل قبل السلوك وأثناءه وبعده، مش عن صفة ثابتة في الطفلة.',options:[
   {text:'«احكيلي من أول ما كنتوا بتلعبوا. مين كان ماسك اللعبة وإيه اللي اتقال؟»',reply:'«أنا كنت مستنية دوري، وهي خطفتها. قلتلها رجعيها وما ردتش.»',coach:'جمعتي تسلسل الحدث، وده بيساعد نفهم المهارة أو الدعم اللي كان ناقص.',score:1,trust:.12},
   {text:'«إنتِ بتضربي لما ما تاخديش اللي إنتِ عايزاه؟»',reply:'«أنا مش كده دايمًا!»',coach:'التعميم بيحوّل موقف محدد لحكم على شخصية الطفلة.',score:.15,trust:-.1},
   {text:'«أكيد عملتي كده عشان البيبي واخد اهتمام ماما.»',reply:'«لأ! دي ملهاش دعوة!»',coach:'ما تربطيش كل سلوك بسبب واحد قبل ما تجمعي معلومات من الطفلة والأسرة والمدرسة.',score:0,trust:-.13}],repair:{text:'«خلينا نرجع للموقف نفسه من غير ما نحكم عليكي. إيه اللي حصل قبل ما إيدك تتحرك؟»',reply:'«كنت متضايقة ومحدش سمعني.»',coach:'التركيز على الحدث المحدد يفتح بابًا لفهم الاحتياج.'}},
  {title:'نقبل الشعور ونوقف الأذى',domain:'التعاطف والحدود',from:'مريم',intro:'مريم تقول: «كنت متعصبة أوي… هي استفزتني».',prompt:'هتردي بطريقة تجمع التفهّم والحدود إزاي؟',reflect:'الشعور مسموح، لكن الضرب والزق مش مسموحين. الاتنين يتقالوا بوضوح.',options:[
   {text:'«من حقك تتضايقي لما لعبتك تتاخد، بس الزق بيوجع ومش هنسمح بيه. نلاقي طريقة تانية توصلي بيها حقك.»',reply:'«ممكن أقولها: أنا كنت بلعب، رجعيها لما تخلصي؟»',coach:'اعترفتي بالشعور وحددتي السلوك غير المقبول وقدّمتي بديلًا.',score:1,trust:.12},
   {text:'«البنات الشاطرة ما بتتعصبش.»',reply:'«يعني أنا وحشة عشان اتعصبت؟»',coach:'ربط الغضب بالأخلاق بيزود الخجل، ومش بيعلم مهارة بديلة.',score:0,trust:-.13},
   {text:'«لو زقيتي حد تاني هتتعاقبي.»',reply:'«مش هحكيلك تاني.»',coach:'التهديد وحده لا يعلّمها إزاي تتصرف وقت الخلاف. حطي حدًا واضحًا مع تدريب على بديل.',score:.15,trust:-.08}],repair:{text:'«أنا مش بقول إنك وحشة. الغضب إحساس عادي، بس مسؤوليتنا نمنع الأذى. نجرب جملة تقدري تقوليها وقتها؟»',reply:'«أنا زعلانة، دي لعبتي ولسه دوري.»',coach:'تسمية الشعور وتدريب الجملة البديلة يحوّل الكلام لمهارة قابلة للاستخدام.'}},
  {title:'نتدرّب على بديل عملي',domain:'حل المشكلة وتنظيم الانفعال',from:'مريم',intro:'مريم جربت الجملة وقالت: «طب لو هي ما سمعتنيش؟».',prompt:'هتساعديها تختار خطوة آمنة بعدها؟',reflect:'قدمي بدائل قصيرة قابلة للتطبيق، وحددي دور الشخص الكبير وقت الخلاف.',options:[
   {text:'«تقولي الجملة مرة، ولو ما استجابتش تبعدي خطوة وتنادي المُدرّسة تساعدكم تتفقوا على الدور.»',reply:'«يعني ما أخدش اللعبة من إيدها؟» — «بالضبط، نطلب مساعدة بدل ما نستخدم إيدينا.»',coach:'البديل واضح: كلام، مسافة آمنة، ثم طلب مساعدة من شخص بالغ.',score:1,trust:.1},
   {text:'«خدي اللعبة منها بسرعة قبل ما تسبقك.»',reply:'«طب لو زقتها تاني؟»',coach:'ده بيشجع نفس الصراع ومش بيعلم حلًا آمنًا.',score:0,trust:-.12},
   {text:'«سيبي كل الألعاب وما تلعبيش معاها.»',reply:'«بس أنا عايزة ألعب معاهم.»',coach:'الانسحاب الدائم قد يحرمها من المشاركة؛ الأفضل دعم حل الخلاف ومراقبة اللعب.',score:.2,trust:-.05}],repair:{text:'«خلينا نختار حل يخليكي تكملي لعب بأمان. تنادي المُدرّسة مش معناه إنك ضعيفة؛ ده طلب مساعدة.»',reply:'«ماشي، أقول للمُدرّسة تساعدنا نقسم الوقت.»',coach:'طلب المساعدة مهارة، مش عقوبة.'}},
  {title:'كلام مع ماما وخطة البيت',domain:'الشراكة مع الأسرة',from:'ماما مريم',intro:'ماما تقول: «هي فعلًا اتغيرت بعد البيبي. بس أنا مش بلحق أقعد معاها لوحدنا».',prompt:'هتتفقوا مع الأم على إيه من غير لوم أو وعود سريعة؟',reflect:'قدمي دعمًا واقعيًا للأسرة، مع ملاحظة السلوك عبر أكثر من موقف ومكان.',options:[
   {text:'«نجرب وقت قصير ثابت لمريم معاكِ لوحدها، حتى لو عشر دقايق، ونسجل إمتى الخلافات بتحصل وإيه اللي بيساعدها تهدى.»',reply:'«أقدر أعمل ده بعد ما البيبي ينام، وأقولها إن ده وقتنا إحنا.»',coach:'اقتراح محدد وواقعي، مع متابعة المواقف بدل افتراض سبب وحيد.',score:1,trust:.12},
   {text:'«لازم تساوي بينها وبين أخوها في كل حاجة.»',reply:'«ده صعب، هو رضيع ومحتاجني.»',coach:'المساواة الحرفية مش واقعية؛ نبحث عن وقت نوعي ثابت واهتمام متوقع يناسب ظروف البيت.',score:.15,trust:-.07},
   {text:'«تجاهليها لما تعمل كده، وهتبطل.»',reply:'«بس أنا خايفة تأذي طفل تاني.»',coach:'تجاهل السلوك المؤذي مش مناسب. لازم خطة إشراف وحدود وتعليم بديل، مع فهم ما يسبقه.',score:0,trust:-.12}],repair:{text:'«خلينا نختار حاجة صغيرة تقدري تلتزمي بيها، ونحط خطة أمان وقت اللعب. مش مطلوب منك تعملي كل حاجة مرة واحدة.»',reply:'«كده أقدر أبدأ من بكرة.»',coach:'الخطة الأفضل قابلة للتطبيق والمتابعة، وليست مثالية على الورق فقط.'}}
 ],closing:'مريم محتاجة تعرف إن الغضب والضيق مسموحين، لكن الأذى له حدود واضحة. اتفقنا على جملة تطلب بها دورها، والابتعاد وطلب مساعدة المُدرّسة، ووقت قصير ثابت مع ماما. نتابع هل السلوك بيتكرر وفي أي مواقف، ونراجع خطة الأمان.',family:'تعاون مع المدرسة لملاحظة ما يسبق الزق وما يتبعه، والإشراف وقت الخلاف، وتعليم بدائل عملية. تخصيص وقت فردي ثابت ممكن يساعد العلاقة، من غير افتراض أن الغيرة هي السبب الوحيد.'},
 {n:'يوسف',age:'٤ سنين',why:'مش بيتكلم في الفصل',c:'#66857a',story:'يوسف دخل ورا باباه واستخبى ورا الكرسي. باباه بيقول إنه بيتكلم ويلعب في البيت، لكن في الحضانة بقاله فترة مش بيرد على المعلمة أو الأطفال.',watch:['بيبص من ورا الكرسي من غير ما يقرب','بيمسك لعبة صغيرة وبيحركها في إيده','بيتابع كلام الكبار بعينه لكنه ما بيطلعش صوت'],scenes:[
  {title:'بداية هادئة — مش لازم يرد',domain:'تقليل ضغط التواصل',from:'يوسف',intro:'يوسف مستخبي ورا الكرسي. لما تبصي ناحيته، يثبت مكانه ويمسك اللعبة بقوة.',prompt:'هتفتحي مساحة تواصل من غير ما تطلبي منه يتكلم؟',reflect:'ابدئي بتعليق هادئ ونشاط مشترك، من غير سؤال مباشر أو توقع رد.',options:[
   {text:'«أنا هحط العربية هنا جنب الطريق… ينفع ألعب بيها شوية؟ مش لازم ترد.»',reply:'يوسف يطلع نص خطوة، ويبص للعربية، وبعدها يزقها ناحيتك بهدوء.',coach:'تعليق من غير طلب إجابة بيقلل ضغط التواصل ويفتح باب المشاركة.',score:1,trust:.16},
   {text:'«قولّي اسمك يا يوسف، أنا مستنياك.»',reply:'يوسف يرجع ورا الكرسي ويغطي بقه بإيده.',coach:'توجيه الكلام له مباشرة ممكن يزود التجمّد. اقبلي وجوده ومشاركته من غير إجابة لفظية.',score:0,trust:-.15},
   {text:'«إنت مكسوف؟ مفيش حاجة تخوف.»',reply:'يوسف يبص للأرض وما يتحركش.',coach:'تسمية الشعور بدل الطفل مش مفيدة، وعبارة «مفيش حاجة تخوف» ما بتقللش الإحساس بالضغط.',score:.1,trust:-.08}],repair:{text:'«مش هطلب منك تقول حاجة. أنا هكمل أركّب الطريق، ولو حبيت تقرب أو تشاور براحتك.»',reply:'يوسف يقرب العربية من الطريق من غير كلام.',coach:'قبول التواصل غير اللفظي مشاركة حقيقية، مش فشل.'}},
  {title:'نفتح طرق تواصل مختلفة',domain:'التواصل غير اللفظي',from:'يوسف',intro:'يوسف قرب من صندوق اللعب ووقف قدامه، لكنه ما طلبش أي لعبة.',prompt:'هتقدمي له اختيار إزاي؟',reflect:'استخدمي الاختيار بالإشارة أو الصور أو الحركة، من غير جعل الكلام شرطًا للعب.',options:[
   {text:'«فيه أرنب وعربية. ممكن تختار بإيدك أو تبص على اللي تحبه.»',reply:'يوسف يشاور على الأرنب، ويمسكه من ودنه.',coach:'وفرتي وسيلة تواصل مناسبة من غير إجبار على الكلام.',score:1,trust:.13},
   {text:'«اطلب اللعبة بصوتك عشان أديهالك.»',reply:'يوسف يسحب إيده ويرجع خطوة.',coach:'ربط حصوله على اللعبة بالكلام بيزود الضغط وممكن يمنع المشاركة.',score:0,trust:-.15},
   {text:'«مش هعرف إنت عايز إيه لو ما اتكلمتش.»',reply:'يوسف يسيب الصندوق ويمسك في باباه.',coach:'الرسالة دي بتخليه مسؤول عن صعوبة الموقف بدل ما نسهّل التواصل.',score:0,trust:-.14}],repair:{text:'«أنا فهمت إنك اخترت الأرنب. شكرًا إنك وريتهولي. تقدر تشاور أو تهز راسك، وأنا هفهم.»',reply:'يوسف يهز راسه لما تسأليه إذا كان عايز الأرنب جنبه.',coach:'استجيبي طبيعيًا للإشارة، من غير احتفال كبير يلفت الانتباه.'}},
  {title:'اللعب جنب بعض',domain:'بناء العلاقة دون ضغط',from:'يوسف',intro:'يوسف يحرك الأرنب جنب العربية، وبعد شوية يهمس: «الأرنب مش بيتكلم في الفصل».',prompt:'هتردي على كلامه القليل إزاي؟',reflect:'ما تحوّليش الهمس إلى اختبار أو تطلبي منه يكرر الكلام قدام حد.',options:[
   {text:'«الأرنب بيحب يلعب هنا. ممكن نخليه يختار مكان يقعد فيه.»',reply:'يوسف يهمس: «ورا الشجرة… عشان محدش يبصله.»',coach:'كملتي اللعب من غير ما تسلطي الضوء على صوته أو تطلبي تكرار الكلام.',score:1,trust:.12},
   {text:'«إنت كمان مش بتتكلم في الفصل، صح؟»',reply:'يوسف يحط الأرنب على الأرض ويسكت.',coach:'ربط اللعبة به مباشرة ممكن يحسسه إنه اتكشف أو تحت الملاحظة.',score:.2,trust:-.08},
   {text:'«برافو! قول الجملة تاني بصوت أعلى.»',reply:'يوسف يبص ناحية باباه ويبعد اللعبة.',coach:'الاحتفال العلني أو طلب التكرار ممكن يزود الضغط حتى لو نيتك التشجيع.',score:0,trust:-.14}],repair:{text:'«أنا سمعتك، ومش محتاج تعيدها. نكمل لعب الأرنب بالطريقة اللي تريحه.»',reply:'يوسف يرجع يمسك الأرنب ويكمل اللعب بصوت همس.',coach:'رد فعل هادئ وطبيعي أفضل من جعل الكلام حدثًا كبيرًا.'}},
  {title:'نفهم الصورة من الأب',domain:'جمع المعلومات من الأسرة',from:'بابا يوسف',intro:'بعد ما يوسف انشغل باللعب، باباه يقول: «في البيت بيتكلم كتير، لكن في الحضانة ولا كلمة. بقاله حوالي شهرين».',prompt:'هتستوضح من الأب إيه؟',reflect:'افهمي السياقات والمدة والتأثير والتطور اللغوي والسمعي؛ ما نثبتش تشخيص من معلومة واحدة.',options:[
   {text:'«في البيت بيتكلم مع مين؟ وهل بيحصل نفس الشيء مع الأقارب أو في أماكن تانية؟ وإيه اللي بيحصل لما حد يطلب منه يرد؟»',reply:'«بيتكلم معانا ومع جدته. أول ما المعلمة تسأله قدام الأطفال بيبص في الأرض ومش بيتحرك.»',coach:'سألتي عن اختلاف المواقف، والمحفزات، وطريقة استجابة الكبار، وده يساعد في التقييم.',score:1,trust:.12},
   {text:'«هو بس خجول، وهيكبر وينسى.»',reply:'«بس ده مأثر على مشاركته ومش عارف يطلب يدخل الحمام.»',coach:'ما نقللش من الأثر الوظيفي أو نفترض إنه هيختفي وحده؛ نحتاج نفهم المدة والاحتياجات.',score:0,trust:-.1},
   {text:'«أكيد المعلمة بتخوفه.»',reply:'«أنا مش عارف… هو بيحب المدرسة بس مش بيرد.»',coach:'ما ننسبش السبب لشخص قبل جمع تفاصيل من الأسرة والمدرسة والطفل.',score:.2,trust:-.06}],repair:{text:'«خلينا ما نستعجلش في السبب. عايزة أعرف كمان عن تطور كلامه وسمعه، ومواقف تانية بيكون فيها مرتاح.»',reply:'«تمام، أقدر أجيب ملاحظات المعلمة ونراجعها سوا.»',coach:'جمع المعلومات من أكثر من مصدر يمنع القفز لاستنتاج واحد.'}},
  {title:'نتفق مع الحضانة على دعم آمن',domain:'التعاون مع المدرسة',from:'بابا يوسف',intro:'الأب يقول إن المعلمة ساعات تسأله فجأة أمام الفصل، ولما ما يردش بتعيد السؤال بصوت أعلى.',prompt:'هتوصي المدرسة بإيه كخطوة أولى؟',reflect:'خلي المشاركة ممكنة من غير ضغط لفظي، واتفقوا على شخص مألوف وطرق رد بديلة.',options:[
   {text:'«نتفق مع المعلمة على شخص مألوف يستقبله، وتعليقات هادئة، واختيارات بالإشارة؛ ومن غير مناداته فجأة أو مطالبته بالكلام أمام الفصل.»',reply:'«هكلمها. هو ممكن يشاور أو يختار صورة بدل ما يرد.»',coach:'خطة منخفضة الضغط وتقبل التواصل غير اللفظي تساعده يشارك من غير إجبار.',score:1,trust:.13},
   {text:'«خليها تسأله كل يوم لحد ما يتعود يرد.»',reply:'«هو بيتجمد لما كل العيال تبصله.»',coach:'التكرار تحت الضغط مش تدريب مناسب؛ ممكن يزيد الخوف من الكلام.',score:0,trust:-.15},
   {text:'«ما حدش يكلمه في الحضانة خالص.»',reply:'«طب هيشارك في اللعب إزاي؟»',coach:'تقليل الضغط لا يعني عزله؛ نضمن المشاركة والاندماج بوسائل مناسبة.',score:.1,trust:-.06}],repair:{text:'«قصدي نقلل طلب الكلام، مش نعزله. نخليه يشارك في اللعب والاختيارات، ونقبل الإشارة أو الهز بالرأس.»',reply:'«كده المعلمة تقدر تفهمه من غير ما تحرجه.»',coach:'الهدف مشاركة آمنة، مش إسكات الطفل أو عزله.'}},
  {title:'الخطوة التالية — من غير تشخيص سريع',domain:'التقييم والمتابعة',from:'بابا يوسف',intro:'الأب يسأل: «يعني ابني عنده إيه؟ وهل أضغط عليه يتكلم شوية كل يوم؟»',prompt:'هتجاوبي بمسؤولية إزاي؟',reflect:'اشرح حدود المحاكاة، ووجهي لتقييم متخصص إذا استمر الصمت وأثر على حياته؛ لا تضغطي على الكلام.',options:[
   {text:'«ما نقدرش نشخّص من مقابلة واحدة. بما إن ده مستمر ومأثر على مشاركته، الأفضل تقييم عند مختص أطفال/تواصل، مع استمرار دعم المدرسة من غير ضغط.»',reply:'«تمام، المهم ما نخليهوش يحس إنه غلطان.»',coach:'إجابة مسؤولة: لا تشخيص متسرع، ولا انتظار سلبي؛ تقييم مهني ودعم متعاون.',score:1,trust:.14},
   {text:'«ده اسمه صمت اختياري، ولازم نخلّيه يتكلم.»',reply:'«هو مش بيرفض، هو كأنه مش قادر يرد.»',coach:'تسمية الحالة من غير تقييم والقول إنه اختيار منه غير دقيق وقد يحمّله ذنبًا.',score:0,trust:-.16},
   {text:'«خليه يتكلم في البيت قدام ناس أكتر وخلاص.»',reply:'«حتى قدام قرايبنا ساعات بيسكت.»',coach:'توسيع الضغط في مواقف جديدة ليس بديلًا عن تقييم وفهم نمط التواصل.',score:.15,trust:-.07}],repair:{text:'«أنا استعجلت في التفسير. مش هسمي الحالة دلوقتي. هنطلب تقييم مناسب ونخلي التواصل متاح بالكلام أو الإشارة من غير ضغط.»',reply:'«ده يطمني. هنسأل المختص ونتكلم مع المدرسة.»',coach:'التقييم يحدد الاحتياجات؛ المحاكاة لا تقدر تشخّص أو تصف علاجًا.'}}
 ],closing:'يوسف شارك بالإشارة واللعب، وده تواصل يُحترم. اتفقنا إن المدرسة تقلل أسئلة الأداء المفاجئة، وتوفر شخصًا مألوفًا وطرق تواصل غير لفظية. وبما إن الصعوبة مستمرة ومؤثرة على المشاركة، فالخطوة المسؤولة تقييم متخصص يجمع معلومات الأسرة والمدرسة والتواصل والسمع واللغة.',family:'لا تضغطوا عليه للكلام ولا تطلبوا منه يكرر صوته أمام الناس. اقبلوا الإشارة والاختيار واللعب كوسائل تواصل، ونسقوا تقييمًا متخصصًا مع الأسرة والمدرسة لأن الصعوبة مستمرة ومؤثرة على حياته اليومية.'}
,
 {n:'آدم',age:'٨ سنين',why:'بيبدأ الواجب ومش بيكمله',c:'#748aa7',model:'youssef',adultModel:'father',
 story:'آدم دخل وهو ماسك كراسة الواجب. باباه بيقول إنه ساعات يبدأ السؤال وبعد دقيقة يقوم أو ينسى المطلوب. المدرسة بتقول إنه شاطر في الحاجات اللي بيحبها، لكن التعليمات الطويلة بتتلخبط عليه. آدم يقول: «أنا بحاول، بس بنسى كنت بعمل إيه».',
 watch:['بيتنقل بين الكراسة والشنطة قبل ما يخلص السؤال','بيطلب إعادة التعليمات لما تكون طويلة','بيكمل النشاط لما يتقسم لخطوات قصيرة','بيستجيب أكتر لما النشاط فيه حركة أو تركيب'],
 decoys:['آدم كسول ومش عايز يبذل مجهود','عنده اضطراب انتباه مؤكد من الملاحظات دي'],
 scenes:[
  clinicScene('نبدأ من نقاط قوته','بناء علاقة آمنة','آدم','آدم يحط الكراسة ويقول: «أنا بعرف أحل… بس ساعات بنسى أنا كنت فين».','هتردي عليه إزاي من غير ما تحسسيه إنه مقصّر؟','ابدئي بتصديق تجربته وفهم اللي بيساعده، مش بوصفه بالكسل.',[
   clinicOption('«واضح إنك بتحاول. وريني سؤال بتحبه ونشوف إيه اللي بيساعدك تكمله.»','«بحب المسائل اللي فيها رسمة.»','بدأتِ من قوته واهتمامه وفتحتِ فرصة للملاحظة.',1,.13),
   clinicOption('«طب ركّز شوية وهتخلص.»','«أنا مركز… بس مش عارف أبدأ منين.»','الطلب العام لا يوضح أين تتعطل الخطوة.',.35,-.03),
   clinicOption('«إنت بتتشتت عشان مش منظم.»','«أنا مش كده!»','الحكم المبكر يزيد الدفاع بدل فهم التجربة.',0,-.13)
  ],{text:'«أنا حكمت بسرعة. خلينا نشوف إيه اللي سهل وإيه اللي محتاج مساعدة.»',reply:'آدم يفتح الكراسة عند السؤال اللي فيه رسمة.',coach:'إصلاح الحوار يبدأ بإزالة اللوم.'},
  clinicFollowup('«أنا عارف السؤال، بس مش فاكر أبدأ منين».','يشير إلى أول سطر ثم ينظر للورقة.',[
   clinicOption('«نحدد أول خطوة صغيرة. تحب تشير لها ولا تكتبها؟»','«أشاور عليها.»','خطوة مرئية مع اختيار طريقة الاستجابة.',1,.07),
   clinicOption('«إنت عارفها، فكر تاني.»','«مش عارف.»','إعادة الطلب من غير تغيير طريقة عرضه قد لا تساعد.',.35,-.01),
   clinicOption('«لو مش هتحاول مش هنكمل.»','آدم يغلق الكراسة.','التهديد يزيد الإحباط.',0,-.08)])),
  clinicScene('التعليمات خطوة خطوة','تجزئة المهام','آدم','«لما بابا يقولي اعمل تلات حاجات، بنسى أول واحدة قبل ما أبدأ التانية».','إيه التجربة الأنسب؟','جربي تقسيمًا واضحًا واختاري طريقة العرض مع الطفل.',[
   clinicOption('«نجرب خطوة واحدة كل مرة. تحب أكتبها ولا نرسمها؟»','«ارسمهم… واحدة واحدة.»','اقتراح قابل للتجربة ويمنح الطفل اختيارًا.',1,.12),
   clinicOption('«هقولهم تاني بصوت أعلى.»','«أنا سامعك، بس كتير عليا.»','رفع الصوت لا يعالج طول التعليمات.',.3,-.02),
   clinicOption('«لازم تحفظ التعليمات من أول مرة.»','«مش بعرف.»','التوقع غير الواقعي يحول الصعوبة إلى فشل شخصي.',0,-.12)
  ],{text:'«خلينا نكتب كل خطوة لوحدها ونبدأ بالأولى.»',reply:'آدم يشاور على أول رسمة.',coach:'التجزئة دعم تجريبي نراجع أثره.'},
  clinicFollowup('آدم ينجز خطوة ثم يقوم ويتحرك ناحية الألعاب.','أنجز جزءًا من المهمة ثم غيّر مكانه.',[
   clinicOption('«تحب استراحة حركة قصيرة وبعدها نرجع للخطوة التالية؟»','«آه، وأرجع أكمل.»','استراحة متفق عليها وتجربة أثرها.',1,.07),
   clinicOption('«اقعد مكانك لحد ما تخلص.»','«بس أنا تعبت.»','الإجبار لا يكشف ما يناسبه.',.3,-.02),
   clinicOption('«إنت مش مركز خالص.»','آدم يترك القلم.','التعميم السلبي يؤثر على الثقة.',0,-.09)])),
  clinicScene('إمتى بيكون التركيز أسهل؟','فهم السياق','آدم','«بعرف أقعد أركب الليجو وقت طويل، بس الواجب بزهق منه بسرعة».','هتستكشفي الفرق بين المواقف إزاي؟','قارني الأنشطة والبيئة والوقت من غير اعتبار نشاط واحد دليلًا تشخيصيًا.',[
   clinicOption('«إيه المختلف في الليجو؟ الخطوات ولا إنك شايف اللي بتبنيه؟»','«كل مرة بعمل جزء وبشوفه قدامي.»','المقارنة المحددة تساعد على فهم خصائص المهمة.',1,.12),
   clinicOption('«يبقى تقدر تركز بس مش عايز الواجب.»','«أنا عايز أخلصه عشان ألعب.»','التركيز في نشاط لا يثبت أن الصعوبة اختيار.',.25,-.04),
   clinicOption('«يبقى المشكلة في المدرسة بس.»','«مش عارف.»','حصر السبب قبل جمع السياقات استنتاج متسرع.',0,-.11)
  ],{text:'«خلينا نفهم كل موقف لوحده وإيه اللي بيسهّله.»',reply:'«ممكن أوريكي الليجو الأول؟»',coach:'الاهتمام مدخل للاستكشاف وليس اختبارًا.'},
  clinicFollowup('«في الفصل مش بفهم لما الميس تشرح بسرعة».','يقلد بإيده انتقال الكلام بسرعة.',[
   clinicOption('«إيه اللي يساعدك: التعليمات المكتوبة ولا مثال قدامك؟»','«لو مكتوبة أرجع أبص عليها.»','تيسير محدد يمكن تجربته مع المدرسة.',1,.07),
   clinicOption('«لازم تركز أكتر.»','«بحاول.»','تحميل المسؤولية للطفل وحده غير كافٍ.',.3,-.02),
   clinicOption('«يبقى الميس مش بتشرح كويس.»','«هي بتشرح للكل.»','اللوم لا يكشف السياق.',0,-.07)])),
  clinicScene('النوم والحركة والصحة','جمع معلومات يومية','آدم','آدم يفرك عينيه: «ساعات ببقى نعسان في الحصة اللي بعد الفسحة».','إيه اللي محتاج تعرفيه قبل أي استنتاج؟','اسألي عن النوم والروتين والصحة والحركة، ولا تختزلي الأداء في سبب نفسي.',[
   clinicOption('«بتنام إمتى؟ وبتصحى مرتاح؟ والنعاس بيحصل كام يوم؟»','«بنام متأخر لما ألعب على التابلت.»','سؤال عن الروتين يضيف سياقًا مهمًا.',1,.12),
   clinicOption('«إنت بتسهر كتير، نام بدري وخلاص.»','«بس مش كل يوم.»','النصيحة قبل فهم النمط لا تكفي.',.35,-.02),
   clinicOption('«أكيد عندك مشكلة تركيز.»','«يعني إيه؟»','تسمية حالة من مشهد محدود غير مسؤولة.',0,-.14)
  ],{text:'«نجمع صورة عن يومك كله قبل ما نقرر السبب.»',reply:'آدم يصف وقت النوم والمدرسة واللعب.',coach:'النوم والصحة والبيئة عوامل تستحق الاستكشاف.'},
  clinicFollowup('«امبارح نمت متأخر عشان كنت بلعب».','يذكر ليلة واحدة، ولا نعرف هل هو نمط متكرر.',[
   clinicOption('«ده حصل كام مرة الأسبوع ده؟ وبتصحى مرتاح؟»','«تقريبًا تلات مرات.»','تحديد التكرار والأثر أفضل من التعميم.',1,.08),
   clinicOption('«يبقى السهر هو المشكلة كلها.»','«مش كل يوم.»','اختزال الصعوبات في عامل واحد غير مدعوم.',.25,-.02),
   clinicOption('«مفيش داعي نتكلم عن النوم.»','آدم يعود للكراسة.','تجاهل معلومة قد تكون مهمة.',0,-.06)])),
  clinicScene('نسمع المدرسة والأسرة','التعاون مع الكبار','بابا آدم','بابا يقول: «المعلمة بتقول إنه مش بيسمع الكلام، وأنا ساعات بعاقبه لما يسيب الواجب».','هتسألي الأب عن إيه الأول؟','اطلبي أمثلة من أكثر من بيئة واسمعي ما جُرّب من غير لوم.',[
   clinicOption('«تحكيلي مثال من الفصل والبيت؟ وإيه اللي بيحصل لما المهمة تتقسم؟»','«في البيت بيكمل أكتر لما أكتبله المطلوب.»','الأمثلة والمقارنة أفضل من الأحكام العامة.',1,.12),
   clinicOption('«لازم المدرسة تصبر عليه.»','«الفصل زحمة.»','المطالبة العامة لا تحدد تيسيرًا ممكنًا.',.3,-.02),
   clinicOption('«العقاب هو اللي مخليه كده.»','«أنا بحاول أساعده.»','لوم الأب يضعف الشراكة.',0,-.13)
  ],{text:'«خلينا نفهم اللي بيحصل قبل ما نحكم على أي حد.»',reply:'«ممكن نطلب من المدرسة تكتب التعليمات؟»',coach:'التعاون يجمع ملاحظات ويدعم الطفل.'},
  clinicFollowup('بابا يقول: «أنا مستعجل الصبح فبدي له كذا أمر مرة واحدة».','الأب يصف ضغط الوقت في البيت.',[
   clinicOption('«تجربوا أمر واحد واضح في كل مرة وتشوفوا هل الصبح أسهل؟»','«ممكن أحط ورقة جنب الباب.»','اقتراح عملي من غير لوم.',1,.07),
   clinicOption('«لازم تصحى بدري أكتر.»','«مش دايمًا نقدر.»','النصيحة قد لا تراعي ظروف الأسرة.',.35,-.02),
   clinicOption('«إنت بتلخبطه.»','الأب يتوقف عن الكلام.','اللوم يضعف التعاون.',0,-.08)])),
  clinicScene('خطة دعم قابلة للمراجعة','خطة مشتركة','آدم','آدم يقول: «نفسي أخلص الواجب من غير ما حد يزعقلي».','إزاي تتفقوا على تجربة واضحة؟','خطة بسيطة مع مراجعة أثرها وإحالة عند استمرار الصعوبات وتأثيرها.',[
   clinicOption('«نجرب ورقة فيها ٣ خطوات وراحة قصيرة، ونسأل المدرسة عن نفس الطريقة، وبعد أسبوع نراجع.»','«وأعلّم صح لما أخلص كل خطوة؟»','خطة قابلة للملاحظة والتعديل بلا عقاب.',1,.15),
   clinicOption('«هتعمل الواجب كله قبل اللعب.»','«ده كتير.»','الشرط الكبير لا يراعي ما عرفناه.',.25,-.04),
   clinicOption('«هنمنع التابلت لحد ما تركز.»','«بس ده مش هيخليني أعرف أبدأ.»','العقوبة وحدها لا تحدد الدعم المناسب.',0,-.13)
  ],{text:'«هنجرب خطوات صغيرة، ولو الصعوبة مستمرة نطلب تقييم مناسب بدل التخمين.»',reply:'آدم يطلب ورقة ملونة للخطوات.',coach:'التقييم الشامل يحدده المختصون.'},
  clinicFollowup('«لو خلصت خطوة واحدة، ينفع أعلّم عليها؟»','يقترح بنفسه طريقة لتتبع المهمة.',[
   clinicOption('«طبعًا، ونجرب ونشوف هل العلامة ساعدتك.»','«هعمل علامة صح.»','تعزيز مشاركة الطفل مع مراجعة الفاعلية.',1,.08),
   clinicOption('«مش محتاج علامات، ركز بس.»','«بس العلامة بتفكرني.»','رفض الأداة من غير تجربة.',.3,-.02),
   clinicOption('«هعلّم لك كل حاجة أنا.»','آدم يبعد الورقة.','إلغاء دور الطفل يقلل استقلاليته.',0,-.07)]))
 ],
 closing:'اتفقنا على تجربة تقسيم المهام وكتابة التعليمات ومراجعة النوم، مع جمع أمثلة من البيت والمدرسة. لو الصعوبات مستمرة ومؤثرة، الأسرة تطلب تقييمًا مناسبًا يشمل التعلم والصحة والنوم والسمع والبصر والسياق.',
 family:'اتفقوا مع المدرسة على تعليمات قصيرة ومكتوبة ومهام مجزأة، وسجلوا متى تكون المهمة أسهل أو أصعب. اهتموا بالنوم والروتين، واطلبوا تقييمًا متخصصًا عند استمرار الصعوبات أو تأثيرها على الحياة اليومية.'
 },
 {n:'ليلى',age:'٧ سنين',why:'بتخاف وقت النوم وبتطلب وجود ماما',c:'#a58ab0',model:'mariam',adultModel:'parent',
 story:'ليلى دخلت وهي شايلة دبدوبها. ماما بتقول إنها بقت تطلب إن النور يفضل مفتوحًا، وبتنادي عليها بعد ما تدخل السرير. ليلى تقول: «لما الأوضة تسكت، بحس إني سامعة أصوات». الأسرة مش عارفة هل ده بدأ بعد تغيير الروتين ولا قبله.',
 watch:['ليلى تمسك الدبدوب قريبًا منها','تطلب ترك باب الغرفة مفتوحًا','تلتفت ناحية الباب عند سماع صوت في الممر','تبدو مرهقة في الصباح حسب وصف الأسرة'],
 decoys:['ليلى بتتدلع ومش عايزة تنام','الأصوات دليل مؤكد على اضطراب محدد'],
 scenes:[
  clinicScene('نقابل الخوف باحترام','بناء الأمان','ليلى','ليلى تضم الدبدوب وتقول: «مش عايزة أروح الأوضة لوحدي».','هتفتحي الكلام من غير تقليل أو تخويف؟','صدّقي شعورها واسألي عما يساعدها الآن، من غير ضغط.',[
   clinicOption('«واضح إن وقت النوم بقى صعب. تحبي الدبدوب يقعد جنبك وتحكيلي إيه اللي بيخوفك؟»','«هو بيخليني أحس إني مش لوحدي.»','اعتراف بالشعور ووسيلة أمان تختارها الطفلة.',1,.14),
   clinicOption('«مفيش حاجة تخوف، نامي وخلاص.»','«بس أنا خايفة.»','نفي الخوف لا يجعلها تشعر بأنها مفهومة.',.2,-.04),
   clinicOption('«إنت كبيرة، مينفعش تخافي من الضلمة.»','«مش هنام هنا.»','الضغط والعار قد يزيدان المقاومة.',0,-.14)
  ],{text:'«ماكانش ينفع أقلل من خوفك. احكيلي إيه اللي بيحصل وخدي وقتك.»',reply:'ليلى تلمس الدبدوب وتبدأ تحكي.',coach:'إصلاح العلاقة يسبق تغيير الروتين.'},
  clinicFollowup('«لما ماما تمشي من الأوضة، بخاف أناديها وما تسمعنيش».','تضع الدبدوب عند طرف السرير.',[
   clinicOption('«إيه طريقة متفقين عليها تخليكي تعرفي إن ماما سمعتك؟»','«ممكن أنادي مرة وترد عليا.»','اتفاق واضح ومناسب للأسرة.',1,.07),
   clinicOption('«ماما جنبك، ما تخافيش.»','«بس مش بشوفها.»','الطمأنة لا تجيب عن احتياجها العملي.',.35,-.02),
   clinicOption('«ما تناديش عليها تاني.»','ليلى تضم الدبدوب.','منع طلب المساعدة قد يزيد الوحدة.',0,-.09)])),
  clinicScene('نفهم الأصوات من غير افتراض','استكشاف التجربة','ليلى','«بسمع طقطقة عند الشباك، وبفتكر حد واقف بره».','إيه السؤال اللي يساعدنا نفهم التجربة؟','استكشفي ما سمعته ومتى وأين، وافحصوا البيئة بهدوء؛ لا تؤكدي تفسيرًا مخيفًا.',[
   clinicOption('«الصوت بيحصل إمتى؟ تحبي نطلب من ماما تفحص الشباك معانا؟»','«بيحصل لما الهوا يخبط في الشباك.»','تحقق واقعي آمن بدل تأكيد الخيال أو إنكاره.',1,.13),
   clinicOption('«أكيد ده صوت الشجر.»','«بس أنا مش متأكدة.»','تفسير جاهز قبل الفحص قد لا يطمئنها.',.35,-.02),
   clinicOption('«آه، ممكن يكون حد بره فعلًا.»','ليلى تتمسك بالدبدوب وتطلب ماما.','تأكيد احتمال مخيف بلا دليل قد يفاقم الخوف.',0,-.16)
  ],{text:'«خلينا ما نخمنش. نراجع المكان مع ماما ونشوف إيه اللي بيعمل الصوت.»',reply:'«ممكن ماما تفتح الستارة معايا؟»',coach:'تحقق واقعي هادئ من غير تهويل.'},
  clinicFollowup('«الصوت ده بيخضني كل ليلة هوا».','تحدد مصدرًا محتملًا للصوت.',[
   clinicOption('«نراجع الشباك مع ماما في النهار ونشوف هل فيه جزء بيتحرك.»','«آه، ممكن نجرب.»','فحص بيئي آمن بدل التخمين.',1,.08),
   clinicOption('«أكيد مفيش حاجة.»','«بس الصوت موجود.»','النفي قبل التحقق يضعف الثقة.',.3,-.02),
   clinicOption('«ممكن يكون حد بيحاول يدخل.»','ليلى تنادي ماما.','تغذية تصور مخيف بلا دليل غير آمن.',0,-.12)])),
  clinicScene('روتين المساء كما هو','جمع تفاصيل النوم','ليلى','«بنام متأخر لما أتفرج على فيديوهات، وبصحى لما النور يتقفل».','إيه اللي تحتاجي تعرفيه عن الروتين؟','اجمعي وقت النوم والاستيقاظ والشاشات والتغيرات ولا تفترضي عاملًا واحدًا.',[
   clinicOption('«نمشي يومك من بعد العشا لحد ما تصحي. إمتى بتبعدي الشاشة؟»','«أوقات الفيديو بيخلص متأخر.»','سؤال وصفي يحدد ما يمكن مراجعته مع الأسرة.',1,.12),
   clinicOption('«اقفلي الفيديو بدري وخلاص.»','«بس ساعات مش بعرف أوقف.»','التوجيه قبل فهم العوائق لا يبني خطة.',.35,-.03),
   clinicOption('«إنتِ السبب عشان بتتفرجي كتير.»','ليلى تنظر لماما ولا تكمل.','تحميل الطفلة الذنب يغلق باب الحديث.',0,-.13)
  ],{text:'«نشوف الروتين سوا من غير لوم ونختار تغيير واحد ممكن تجربوه.»',reply:'«ممكن أختار آخر قصة بدل الفيديو؟»',coach:'التدرج والاتفاق يجعلان التغيير قابلًا للتنفيذ.'},
  clinicFollowup('«أنا بتفرج على فيديوهات وأنا في السرير».','تذكر عادة في مكان النوم.',[
   clinicOption('«تحبي تختاري مع ماما وقت نقفل فيه الشاشة ونبدلها بقصة؟»','«قصة قصيرة.»','خطة تدريجية تشارك فيها الطفلة.',1,.07),
   clinicOption('«الموبايل ممنوع للأبد.»','«ده كتير.»','المنع المطلق لا يبني اتفاقًا.',.3,-.02),
   clinicOption('«إنتِ اللي بتعملي في نفسك كده.»','ليلى تسكت.','اللوم لا يساعد.',0,-.08)])),
  clinicScene('المشاعر خلال اليوم','فهم السياق العاطفي','ليلى','«أوقات ببقى زعلانة من المدرسة، وبفتكر ده وأنا في السرير».','هتسألي إزاي من غير ربط كل شيء بسبب واحد؟','اسألي عن مواقف محددة وأشخاص آمنين، ولا تستخرجي معنى من حلم أو خوف منفرد.',[
   clinicOption('«إيه أكتر وقت كان صعب النهارده؟ ومين ممكن يساعدك؟»','«لما البنات ضحكوا على إجابتي.»','طلب مثال محدد ودعم متاح من غير تعميم.',1,.13),
   clinicOption('«يبقى المدرسة هي سبب خوف النوم.»','«مش كل يوم.»','الربط السببي سابق لأوانه.',.25,-.04),
   clinicOption('«ما تفكريش في المدرسة بالليل.»','«الفكرة بتيجي لوحدها.»','طلب إيقاف الفكرة لا يمنحها وسيلة للتعامل معها.',0,-.11)
  ],{text:'«خلينا نفهم كل موقف لوحده وإيه اللي بيساعدك لما تفتكريه.»',reply:'«ممكن أقول لماما لو حد ضايقني؟»',coach:'افهمي السياق من دون افتراض علاقة سببية.'},
  clinicFollowup('«بنت ضحكت عليا لما حكيت عن خوفي».','تبدو مترددة في إكمال الحديث.',[
   clinicOption('«تحبي تحكيلي حصل إيه ومين الشخص الآمن اللي تقدري تلجئي له؟»','«الميس اللي بحبها.»','استكشاف الموقف وتحديد بالغ موثوق.',1,.08),
   clinicOption('«ما تهتميش بكلامها.»','«بس افتكرت كلامها بالليل.»','التقليل لا يحدد دعمًا.',.3,-.02),
   clinicOption('«ردي عليها وخليها تخاف.»','ليلى ترفض برأسها.','تشجيع التصعيد لا يحميها.',0,-.1)])),
  clinicScene('ماما تحكي عن الليالي','التعاون مع الأسرة','ماما ليلى','ماما تقول: «أنا بقعد جنبها لحد ما تنام، وبعدين تصحى تناديني. بقيت مرهقة».','هتسمعي الأم من غير لوم وتستكشفي إيه اللي جربته؟','اسألي عن التكرار والمدة والأثر النهاري وأي أعراض صحية.',[
   clinicOption('«ده مرهق ليكي. بقاله قد إيه؟ وبتصحى كام مرة؟ وإيه اللي بيحصل تاني يوم؟»','«من كام أسبوع، وبقت تعبانة الصبح.»','جمعتِ المدة والتكرار والأثر مع التعاطف.',1,.12),
   clinicOption('«سيبيها تعيط شوية وهتنام.»','«مش عارفة إذا كان ده مناسب.»','اقتراح واحد لا يراعي ظروف الطفلة.',.25,-.05),
   clinicOption('«إنتِ عودتيها تعتمد عليكي.»','«أنا بس بحاول أطمنها.»','اللوم لا يساعد الأسرة على فهم النمط.',0,-.14)
  ],{text:'«مش هنحكم على طريقتك. نفهم الليالي ونختار خطوة آمنة تريحكم.»',reply:'ماما تقترح تسجيل مواعيد النوم والاستيقاظ.',coach:'التوثيق الوصفي يساعد الأسرة والمختص عند الحاجة.'},
  clinicFollowup('ماما تقول: «ليلى بتصحى تعبانة ومش مركزة في المدرسة».','الأثر النهاري يظهر في وصف الأسرة.',[
   clinicOption('«من إمتى؟ وهل فيه شخير أو ألم أو استيقاظ كتير؟ نراجع طبيب الأطفال مع سجل النوم.»','«هسجل ده ونحدد موعد.»','التعب النهاري يستحق فهمًا وتقييمًا صحيًا.',1,.08),
   clinicOption('«ده طبيعي وهي هتتعود.»','«بس بقت تعبانة فعلًا.»','التطبيع لا يكفي مع أثر النهار.',.25,-.03),
   clinicOption('«ده كله خوف نفسي.»','ماما تبدو غير مطمئنة.','حصر السبب نفسيًا دون فحص الصحة غير مسؤول.',0,-.11)])),
  clinicScene('اتفاق نوم مريح','خطة مشتركة وآمنة','ليلى','ليلى تقول: «نفسي أنام وأنا مطمنة، بس مش عايزة الباب يتقفل».','هتتفقوا على تجربة تدريجية من غير إجبار؟','الخطة لا تعتمد على التهديد أو المفاجأة؛ وإذا استمر الأثر تراجع الأسرة مختصًا.',[
   clinicOption('«نختار قصة هادية، ونراجع الشباك مع ماما، ونسيب الباب موارب، ونسجل اللي ساعد.»','«وأخلي الدبدوب جنبي؟»','خطة بسيطة تشارك فيها الطفلة وتُراجع حسب الاستجابة.',1,.15),
   clinicOption('«من النهارده هتنامي لوحدك والباب مقفول.»','«مش هقدر.»','قفزة مفاجئة لا تراعي ما عرفناه.',.2,-.08),
   clinicOption('«هنسيب كل حاجة ومش هنتكلم في الموضوع.»','«طب هفضل أصحى؟»','تجنب فهم المشكلة لا يساعد على تقييمها.',.1,-.05)
  ],{text:'«هنجرب الخطوة اللي اخترتيها ونلاحظ نومك الصبح، ولو استمر الموضوع نطلب مساعدة.»',reply:'ليلى تختار الدبدوب والقصة وتوافق على تسجيل الليالي.',coach:'استمرار اضطراب النوم أو أثره النهاري يستحق مراجعة مختص.'},
  clinicFollowup('«ممكن نجرب القصة والدبدوب كام ليلة؟»','تقترح بنفسها تجربة يمكن متابعتها.',[
   clinicOption('«نجرب ونسجل النوم والصباح، ونراجع هل التجربة مناسبة.»','«هحط علامة كل صباح.»','مشاركة الطفلة والمتابعة.',1,.08),
   clinicOption('«أكيد هتنجح من أول ليلة.»','«ولو ما نجحتش؟»','وعد غير مضمون.',.35,-.02),
   clinicOption('«مش مهم نسجل حاجة.»','ليلى تفقد حماسها.','من دون متابعة يصعب معرفة ما يساعد.',0,-.06)]))
 ],
 closing:'اتفقنا على فحص مصادر الأصوات، وتسجيل روتين النوم، وتجربة خطوة مسائية تختارها ليلى مع ماما. لو الخوف أو اضطراب النوم استمر أو أثر على نشاطها، تطلب الأسرة تقييمًا مناسبًا.',
 family:'حافظوا على حوار هادئ من غير سخرية أو تأكيد تفسيرات مخيفة. راجعوا بيئة النوم والروتين والشاشات، وسجلوا المدة والتكرار والأثر النهاري. اطلبوا تقييمًا طبيًا/متخصصًا إذا استمر اضطراب النوم أو ظهرت أعراض مقلقة.'
 },
 {n:'نور',age:'٩ سنين',why:'بتتوتر جدًا قبل الامتحان',c:'#bd906c',model:'mariam',adultModel:'parent',
 story:'نور دخلت وهي ماسكة ورقة امتحان قديم. بتمسح الإجابة كذا مرة وبتسأل المعلمة إذا كل إجابة صح. ماما بتلاحظ إنها بتشتكي من وجع بطن قبل الامتحان وبتنام متأخر وهي بتراجع.',
 watch:['تمسح الإجابة وتعيد كتابتها أكثر من مرة','تسأل عن صحة الإجابة قبل تسليم الورقة','تذكر وجع البطن قبل بعض الامتحانات','تراجع الدرس لوقت متأخر حسب وصف الأسرة'],
 decoys:['نور ضعيفة الشخصية ولا تتحمل المسؤولية','عندها اضطراب قلق مؤكد لأنها تتوتر قبل الامتحان'],
 scenes:[
  clinicScene('نسمع نور قبل ما نطمّنها','بناء علاقة آمنة','نور','نور تبص للورقة: «لو غلطت في سؤال، ماما هتزعل مني؟»','هتردي إزاي وتفتحي مساحة لمخاوفها؟','اعترفي بالضغط من غير وعود بنتيجة أو تقليل من المشاعر.',[
   clinicOption('«واضح إن النتيجة شاغلة بالك. إيه أكتر حاجة بتخافي تحصل لو إجابة طلعت غلط؟»','«أحس إني خيبت أملهم.»','سؤال مفتوح يحدد معنى الخطأ بالنسبة لها.',1,.14),
   clinicOption('«أكيد ماما مش هتزعل، متقلقيش.»','«بس هي بتسألني جبت كام.»','الطمأنة العامة لا تفهم ما تخشاه.',.35,-.02),
   clinicOption('«الامتحان سهل، ما تكبريش الموضوع.»','«بالنسبة لي مش سهل.»','التقليل قد يجعلها تخفي توترها.',0,-.13)
  ],{text:'«أنا قللت من اللي حاسة بيه. احكيلي إيه اللي بيخلي السؤال الغلط مخيف.»',reply:'نور تنظر للورقة وتبدأ تحكي.',coach:'التصحيح يعيد التركيز لتجربتها.'},
  clinicFollowup('«لو غلطت في سؤال، بحس إن الامتحان كله ضاع».','تضغط على الممحاة وهي تتحدث.',[
   clinicOption('«إيه اللي ممكن تعمليه لو قابلتي سؤال صعب قبل ما تحكمي على باقي الورقة؟»','«أعديه وأرجع له.»','استراتيجية قابلة للتدريب من غير وعود بالنتيجة.',1,.08),
   clinicOption('«ما تفكريش كده.»','«مش بعرف أوقف التفكير.»','طلب إيقاف الفكرة لا يقدم بديلًا.',.3,-.02),
   clinicOption('«لو ذاكرتي كويس مش هتغلطي.»','«ممكن أغلط برضه.»','لا يمكن ضمان عدم الخطأ.',0,-.1)])),
  clinicScene('نفهم لحظة مسح الإجابة','استكشاف الفكرة','نور','نور تمسح إجابة صحيحة ثم تكتبها مرة تانية: «مش واثقة إنها حلوة».','إيه اللي تستكشفيه قبل النصيحة؟','اسألي عن معيارها لما تعتبر الإجابة كافية، من غير وصفها بالكمال.',[
   clinicOption('«إيه العلامة اللي بتخليكي تحسي إن الإجابة جاهزة؟»','«لما أكون متأكدة مية في المية.»','استكشاف المعيار الداخلي يوضح ما يطيل المراجعة.',1,.12),
   clinicOption('«راجعي مرة واحدة بس.»','«طب لو فاتني غلط؟»','التوجيه لا يفهم الخوف من عدم اليقين.',.35,-.02),
   clinicOption('«إنتِ بتضيعي وقتك في المسح.»','«أنا بحاول أعملها صح.»','انتقاد السلوك من غير فهمه قد يزيد التوتر.',0,-.12)
  ],{text:'«خلينا نفهم إيه معنى الإجابة الكفاية بالنسبة لك قبل ما نغير حاجة.»',reply:'«يمكن لما أقرأها مرة وأفهمها.»',coach:'المعيار الواقعي يُبنى مع الطفلة.'},
  clinicFollowup('نور تمسح الإجابة للمرة الرابعة وتقول: «مش واثقة».','تكرر المراجعة بلا معلومة جديدة.',[
   clinicOption('«نقرأ السؤال ونراجع المطلوب، وبعدها نقرر نكمل ولا نرجع له في الآخر.»','«كده مش هفضل فيه كتير.»','خطوات واضحة دون مطالبة بالكمال.',1,.07),
   clinicOption('«خلاص سيبيها زي ما هي.»','«بس يمكن غلط.»','الأمر لا يبني معيار مراجعة.',.35,-.02),
   clinicOption('«إنتِ بتضيعي الوقت كالعادة.»','نور تنظر للأرض.','التعميم واللوم يزيدان الضغط.',0,-.09)])),
  clinicScene('الجسم بيقول إيه؟','فهم الأعراض والسياق','نور','نور تقول: «بطني بتوجعني ليلة الامتحان، وأوقات الصبح كمان».','هتتعاملِي مع الشكوى إزاي؟','خدي الألم بجد واسألي عن توقيته وشدته، ولا تنسبيه تلقائيًا للتوتر.',[
   clinicOption('«الوجع مهم. بيحصل في أيام تانية؟ خلينا نتابعه مع ماما وطبيب الأطفال لو بيتكرر.»','«أوقات بيحصل حتى في الويك إند.»','صدّقتِ الشكوى وفتحتِ احتمال التقييم الطبي.',1,.13),
   clinicOption('«ده من توتر الامتحان أكيد.»','«بس ساعات في الويك إند.»','التفسير السريع يتجاهل معلومة جديدة.',.1,-.08),
   clinicOption('«كملي مذاكرة وهيروح.»','«مش عارفة أركز لما بيوجعني.»','تجاهل الألم قد يؤخر التقييم المناسب.',0,-.13)
  ],{text:'«ما ينفعش أحدد سبب الوجع من الكلام ده. هنسمعه ونتابعه طبيًا لو متكرر.»',reply:'نور تقول إنها عايزة تحكي لماما.',coach:'الألم المتكرر أو الشديد يحتاج تقييمًا طبيًا.'},
  clinicFollowup('«بطني وجعتني النهارده برضه، حتى بعد ما خلص الامتحان».','معلومة جديدة عن توقيت الألم.',[
   clinicOption('«شكرًا إنك قلتي. نبلغ ماما ونتابع الوجع مع طبيب الأطفال بدل ما نفترض سببه.»','«هقولها لما نرجع.»','فصل المتابعة الطبية عن تفسير التوتر.',1,.08),
   clinicOption('«ده من الامتحان اللي فات.»','«بس خلص.»','تفسير لا يراعي التوقيت الجديد.',.2,-.04),
   clinicOption('«ما تتكلميش عن الوجع.»','نور تضم بطنها.','إسكات الشكوى قد يؤخر المساعدة.',0,-.12)])),
  clinicScene('المذاكرة والراحة','تنظيم الروتين','نور','«بذاكر لحد ما أنام، ولو وقفت بحس إني نسيت كل حاجة».','إيه اللي تعرفيه عن روتينها؟','استكشفي المذاكرة والراحة والنوم والأنشطة من غير وصفة واحدة للجميع.',[
   clinicOption('«بتذاكري قد إيه من غير راحة؟ وإيه اللي بيحصل لو قسمنا المراجعة لفترات قصيرة؟»','«لما أرتاح شوية برجع أركز أحسن.»','استكشاف تجربة واقعية يتيح تنظيمًا يناسبها.',1,.12),
   clinicOption('«لازم تذاكري ساعتين متواصلين.»','«ده بيخليني أتعب.»','قاعدة عامة لا تراعي تركيزها.',.25,-.04),
   clinicOption('«بطلي مذاكرة خالص قبل النوم.»','«بس بخاف أنسى.»','التوجيه القطعي لا يعالج الخوف.',.2,-.03)
  ],{text:'«نجرب جدول بسيط ونحافظ على النوم ونشوف إيه اللي يناسبك.»',reply:'نور تقترح فترات قصيرة وبينها حركة.',coach:'الراحة والنوم جزء من فهم الروتين.'},
  clinicFollowup('«أنا بذاكر لحد نص الليل عشان ما أنساش».','تصف مذاكرة طويلة تؤثر على النوم.',[
   clinicOption('«إيه اللي يطمنك إنك راجعتي كفاية؟ ونعمل جدول ينتهي بوقت نوم مناسب؟»','«أحل أسئلة قليلة وأراجع الغلط.»','معيار واقعي مع حماية النوم.',1,.08),
   clinicOption('«ذاكري أكتر وخلاص.»','«أنا أصلًا تعبانة.»','زيادة الوقت ليست بالضرورة زيادة تعلم.',.2,-.04),
   clinicOption('«بطلي مذاكرة خالص.»','«هخاف أنسى.»','المنع المفاجئ لا يبني توازنًا.',0,-.08)])),
  clinicScene('الأسرة ومعنى النجاح','التعاون مع الأم','ماما نور','ماما تقول: «هي بتعيط لو نقصت درجة. وأنا نفسي أشوفها متفوقة».','هتسألي الأم إيه من غير لوم؟','افهمي رسائل الأسرة عن النجاح وردود الفعل الواقعية، واحترمي نية الأم.',[
   clinicOption('«إيه اللي بتقولوه بعد نتيجة أقل؟ وإيه اللي بيفرح نور بعيدًا عن الدرجات؟»','«ساعات بنركز على الغلط.»','سؤال محدد يوضح ما تسمعه الطفلة.',1,.12),
   clinicOption('«لازم تبطلي تهتمي بالدرجات.»','«التعليم مهم عندنا.»','المطالبة العامة تتجاهل قيم الأسرة.',.3,-.02),
   clinicOption('«إنتِ سبب خوفها من الامتحان.»','«أنا مش قصدي أضغط عليها.»','اللوم يغلق التعاون ويختزل الصورة.',0,-.14)
  ],{text:'«نقدر نشجع المجهود والتعلم ونتكلم عن الغلط كجزء من المحاولة.»',reply:'ماما تقترح الاحتفال بالمحاولة لا بالدرجة فقط.',coach:'التعاون يدعم الطفلة ولا يعني التخلي عن التعليم.'},
  clinicFollowup('ماما تقول: «بسألها عن الدرجة أول ما ترجع، ومش باخد بالي».','الأم تلاحظ عادة يومية.',[
   clinicOption('«ابدئي بسؤالها عن يومها ومجهودها، وبعدها اسمعي لو حابة تحكي عن النتيجة.»','«هجرب أسألها كانت حاسة بإيه.»','تغيير بسيط يجعل الطفلة أهم من النتيجة.',1,.07),
   clinicOption('«ما تسأليهاش عن المدرسة أبدًا.»','«بس عايزة أتابعها.»','المتابعة ممكنة بطريقة داعمة.',.35,-.02),
   clinicOption('«ده ضغط منك عليها.»','ماما تدافع عن نفسها.','اللوم لا يبني تغييرًا مشتركًا.',0,-.08)])),
  clinicScene('خطة امتحان أهدأ','خطة مشتركة','نور','نور تقول: «عايزة أدخل الامتحان وأنا عارفة أعمل إيه لو اتلخبطت».','هتتفقوا على خطوات واقعية ومراجعة بعد التجربة؟','خطة واضحة تناسب المدرسة والأسرة وتُراجع إذا استمرت الأعراض.',[
   clinicOption('«نجهز أدواتك بدري، ونقسم المراجعة، وبعد الامتحان نراجع إيه اللي ساعدك.»','«ولو نسيت سؤال، أبدأ باللي أعرفه؟»','خطوات عملية مع مراجعة التجربة.',1,.15),
   clinicOption('«فكري بإيجابية وخلاص.»','«مش بعرف أعمل كده وقتها.»','النصيحة العامة لا تمنح إجراء محددًا.',.3,-.02),
   clinicOption('«لازم تجيبي الدرجة النهائية.»','نور تسكت وتنظر إلى الورقة.','توقع الكمال يزيد الضغط.',0,-.15)
  ],{text:'«هنجهز خطوات بسيطة، ولو الألم والتوتر مستمرين نطلب مساعدة مناسبة.»',reply:'نور تكتب أول خطوة في ورقة صغيرة.',coach:'إذا استمر التوتر أو عطّل الحياة اليومية، فالتقييم المتخصص مناسب.'},
  clinicFollowup('«هحط في المقلمة ورقة فيها الخطوات اللي اتفقنا عليها».','تحول الخطة إلى تذكير من اختيارها.',[
   clinicOption('«فكرة مناسبة. نجرب ونراجع بعد الامتحان إيه اللي نفع.»','«هكتب: أقرأ، أبدأ بالسهل، وأرجع للصعب.»','دعم استقلالية الطفلة والتعلم من التجربة.',1,.08),
   clinicOption('«لازم تلتزمي بيها بالحرف.»','«طب لو نسيت؟»','تحويل الخطة لشرط صارم يعيد الضغط.',.3,-.02),
   clinicOption('«مش محتاجة الورقة، إنتِ عارفة.»','نور تضع المقلمة جانبًا.','رفض أداتها يقلل مشاركتها.',0,-.07)]))
 ],
 closing:'اتفقنا على تجهيز الأدوات مبكرًا، ومراجعة موزعة مع فترات راحة، وتشجيع المجهود بدل الكمال. نتابع ألم البطن طبيًا إذا تكرر، ونطلب دعمًا متخصصًا إذا استمر التوتر أو عطّل الحياة اليومية.',
 family:'شجعوا المحاولة والتعلم لا قيمة الطفل بالدرجات. راجعوا النوم والراحة وتنظيم المذاكرة، واسألوا المدرسة عن طبيعة التقييمات. لا تنسبوا وجع البطن للتوتر تلقائيًا؛ تابعوه طبيًا إذا تكرر أو اشتد.'
 }
 ];
const FOLLOWUPS=[
 // سليم
 {prompt:'سليم يسكت لحظة، ويبص لماما قبل ما يرد. بعدين يسأل: «طب لو عيطت لما تمشي؟»',cue:'ينقل نظره بينك وبين أمه، ويمسك المكعب بإيده الاتنين.',options:[
  {text:'«ممكن تعيط، ومش هنعاقبك على ده. نجهز سوا حاجة تساعدك وقت الوداع؟»',reply:'«أحط العربية الصغيرة في جيبي؟»',coach:'استقبلتِ احتمال البكاء من غير تهديد أو وعد، وساعدتيه يشارك في حل بسيط.' ,score:1,trust:.07},
  {text:'«طب إيه أكتر حاجة بتحبها في الحضانة؟»',reply:'«مش عارف… يمكن الملعب.»',coach:'سؤال لطيف، لكنه نقل الحوار بعيدًا عن خوفه قبل ما نفهمه أو نعترف به. ارجعي لموضوع الوداع بعد الإجابة.',score:.55,trust:.01},
  {text:'«لو عيطت يبقى مش هتدخل الحضانة.»',reply:'«خلاص مش هعيط…» ويشد كتفه.',coach:'قد يحوّل البكاء إلى شيء يخجل منه ويشجعه على إخفاء الضيق بدل طلب الدعم.',score:0,trust:-.08}]},
 {prompt:'سليم يحرك العربية عند باب البيت اللي بناه ويقول: «هي لازم تخرج من هنا؟»',cue:'يركز على الباب ويعيد فتحه وإغلاقه أكثر من مرة.',options:[
  {text:'«إنت عايز تعرف إمتى ماما تخرج وإمتى ترجع. تحب توريني بالعربية إيه اللي بيحصل؟»',reply:'«ماما تروح الشغل… وبعدين ترجع من الباب ده.»',coach:'اتبعتِ لعبه بدل تفسيره، وفتحتِ فرصة لفهم التسلسل من منظوره.',score:1,trust:.07},
  {text:'«البيت جميل. نرسم شجرة جنبه؟»',reply:'«لأ، خلينا في الباب.»',coach:'احترمي إشارته للموضوع المهم؛ لا تغيّري النشاط لمجرد أن المشاعر ظهرت.',score:.45,trust:0},
  {text:'«إنت بترسم بيت عشان عندك قلق انفصال.»',reply:'«يعني إيه قلق؟» ويبطل لعب.',coach:'استخدام تسمية تشخيصية مبكرًا لا يفيد الطفل وقد يوقف التواصل. وصفي ما ترينه فقط.',score:0,trust:-.08}]},
 {prompt:'بعد السؤال عن التوقيت، سليم يقول: «مرات بطني توجعني وأنا في البيت كمان».',cue:'يضع يده على بطنه، ثم يرجع يلعب. لا يمكن استنتاج سبب الألم من المشهد وحده.',options:[
  {text:'«شكرًا إنك قلتلي. الوجع محتاج نفهمه كويس؛ هنقول لماما ونسأل طبيب الأطفال عن تفاصيله.»',reply:'«يعني هتصدقيني؟»',coach:'صدّقتِ الشكوى ولم تنسبيها تلقائيًا للقلق. الألم المتكرر أو الشديد يحتاج تقييمًا طبيًا مناسبًا.',score:1,trust:.06},
  {text:'«بيزيد لما تكون زعلان؟»',reply:'«مش دايمًا… ساعات فجأة.»',coach:'قد يكون سؤالًا مساعدًا، لكنه لا يكفي. استكملي التوقيت والشدة والأعراض المصاحبة، ولا تحصري السبب نفسيًا.',score:.65,trust:.01},
  {text:'«يبقى أكيد عشان الحضانة.»',reply:'«بس قلتلك وأنا في البيت كمان.»',coach:'ده استنتاج سابق لأوانه ويتجاهل معلومة جديدة. ارجعي للاستكشاف والتقييم الطبي.',score:0,trust:-.08}]},
 {prompt:'سليم يضيف: «أنا فضلت لوحدي عند الباب مرة وماما اتأخرت».',cue:'صوته يوطى وهو بيحكي، ويوقف حركة العربية.',options:[
  {text:'«ده كان موقف صعب. فاكر مين كان معاك؟ وإيه اللي حصل لحد ما ماما وصلت؟»',reply:'«الميس كانت جنبي… بس أنا ماكنتش عارف هي هترجع ولا لأ.»',coach:'استكشاف الحدث كما يتذكره الطفل، خطوة خطوة، من غير تلقين أو تضخيم.',score:1,trust:.08},
  {text:'«أكيد الميس كانت مسؤولة عنك، صح؟»',reply:'«مش فاكر…»',coach:'السؤال يقترح إجابة. استخدمي سؤالًا مفتوحًا واتركي مساحة لعدم التذكر.',score:.45,trust:0},
  {text:'«مامتك غلطانة إنها اتأخرت.»',reply:'«هي كانت في الشغل…»',coach:'اللوم قد يضع الطفل في صراع ولاء. ركزي على تجربته وما كان يحتاجه وقتها.',score:0,trust:-.07}]},
 {prompt:'ماما تقول: «أنا بخاف لو فضلت أودعه يعيط أكتر، فبمشي بسرعة من غير ما يشوفني».',cue:'الأم تتكلم بسرعة وتبدو مرهقة، وسليم يسمع من مكانه.',options:[
  {text:'«واضح إن الوداع مرهق ليكي وله. احكيلي بيحصل إيه عادة من أول الوصول لحد ما تمشي؟»',reply:'«بوصله، أقول له هاجي بعدين، ولما يمسك فيا بتوتر وبمشي.»',coach:'بدأتِ بفهم النمط من غير لوم الأم، وجمعتِ تسلسلًا يمكن بناء خطة مشتركة عليه.',score:1,trust:.06},
  {text:'«محتاجين نكون حازمين وخلاص.»',reply:'«أنا حاولت، بس الموضوع مش سهل.»',coach:'النصيحة العامة لا تكشف ما يحدث فعليًا ولا تراعي ظروف الأسرة والحضانة.',score:.35,trust:-.01},
  {text:'«ماينفعش تمشي من غير ما يشوفك، ده سبب المشكلة.»',reply:'«أنا كده وحشة؟»',coach:'اللوم يقلل أمان الأم ويجعل التعاون أصعب. ناقشي السلوك وأثره من دون إصدار حكم عليها.',score:0,trust:-.08}]},
 {prompt:'سليم يسأل: «طب مين هيستقبلني لما أوصل؟»',cue:'بدأ يسأل عن تفاصيل عملية بدل تكرار سؤال الرجوع.',options:[
  {text:'«نقدر نتفق مع ماما والميس على شخص محدد يستقبلك. ونرسم خطوات الوداع سوا، ونجربها ونراجعها.»',reply:'«والميس هتعرف إني جاي؟»',coach:'خطة صغيرة قابلة للملاحظة بالتعاون مع الأسرة والحضانة، وليست وعدًا بأن القلق سيختفي فورًا.',score:1,trust:.08},
  {text:'«هتتعود مع الوقت.»',reply:'«إمتى؟»',coach:'قد يكون صحيحًا أن التكيف يحتاج وقتًا، لكن الجملة لا تعطيه خطوة عملية ولا موعدًا مضمونًا.',score:.35,trust:0},
  {text:'«لازم تدخل لوحدك من بكرة.»',reply:'«مش هاجي.»',coach:'القفز لخطوة كبيرة قد يزيد الإحساس بفقدان السيطرة. اتفقوا على التدرج وفق تقييم الأسرة والحضانة والمختص.',score:0,trust:-.08}]},
 // مريم
 {prompt:'مريم تسكت وتبص للأرض، ثم تقول: «مش عايزة حد يقول إني وحشة».',cue:'تضم إيديها لبعض وتبعد نظرها عنك.',options:[
  {text:'«مش دوري أحكم عليكي. دوري أفهم اللي حصل، ونقدر نتكلم أو نبدأ بلعبة.»',reply:'«ممكن ألعب الأول؟»',coach:'قللتِ الخوف من الحكم ووفرتِ اختيارًا مناسبًا بدل الضغط على الكلام.',score:1,trust:.07},
  {text:'«أنا مش هقول إنك وحشة، بس لازم تحكي الحقيقة.»',reply:'«مش فاكرة.»',coach:'الطمأنة يتبعها ضغط مباشر؛ ممكن تخليها تشعر أنها في استجواب.',score:.45,trust:0},
  {text:'«لو اتكلمتي هنعرف نساعدك، غير كده مش هنعرف.»',reply:'«خلاص مش عايزة.»',coach:'ربط المساعدة بالإفصاح الفوري قد يزيد الانسحاب. ابدئي بعلاقة آمنة واختيارات بسيطة.',score:0,trust:-.08}]},
 {prompt:'مريم تشير للرسم وتقول: «ماما شايلة أخويا طول الوقت».',cue:'ضغطت بالقلم على شكل الأم في الرسم، ثم تركت القلم.',options:[
  {text:'«إنتِ ملاحظة إن وقت ماما مع أخوكي كتير. إمتى بتحسي إنك محتاجاها ومش لاقياها؟»',reply:'«لما أرجع من المدرسة… هي بتكون بترضعه.»',coach:'ربطتِ المعنى بكلامها وطلبتِ مثالًا محددًا بدل تفسير الرسم وحده.',score:1,trust:.07},
  {text:'«إنتِ غيرانة من أخوكي؟»',reply:'«لأ…» وتضم الرسم.',coach:'التسمية قد تكون صحيحة أو لا؛ الأفضل أن تصفي ما قالته وتسألي عن مواقف محددة.',score:.4,trust:0},
  {text:'«بس هو صغير ومحتاج ماما أكتر.»',reply:'«وأنا كمان صغيرة!»',coach:'المقارنة تقلل من احتياجها. يمكن الاعتراف باحتياج الطفلين من غير منافسة.',score:0,trust:-.08}]},
 {prompt:'مريم تقول: «هي خدت اللعبة بسرعة، وأنا زقيتها، وبعد كده الميس زعقتلي».',cue:'تحكي الحدث في جملة واحدة؛ ترتيب التفاصيل ما زال ناقصًا.',options:[
  {text:'«خلينا نمشيها واحدة واحدة: كنتوا فين؟ حصل إيه قبل ما تمدي إيدك؟ وبعدها إيه اللي حصل؟»',reply:'«كنا بنلعب، وهي شدت اللعبة من إيدي، وأنا اتعصبت.»',coach:'جمعتِ تسلسل الحدث قبل تفسير السلوك، وده يساعد على تحديد المثيرات والبدائل.',score:1,trust:.06},
  {text:'«إنتِ زقيتيها جامد؟»',reply:'«مش عارفة…»',coach:'سؤال مغلق وموجّه وقد يؤثر في وصفها. ابدئي بسرد مفتوح ومحايد.',score:.45,trust:0},
  {text:'«الضرب غلط، كان لازم تسيبي اللعبة.»',reply:'«هي اللي بدأت!»',coach:'الحدود مهمة لكن إصدار الحكم قبل فهم الموقف يوقف جمع المعلومات. افصلي الفهم عن وضع الحد.',score:0,trust:-.07}]},
 {prompt:'مريم تقول بصوت أعلى: «أنا كنت متعصبة ومحدش سمعني».',cue:'نبرة صوتها ارتفعت، لكنها ما زالت في مكانها وتكمل الحديث.',options:[
  {text:'«الغضب مفهوم، والزق مش آمن. نقدر نفهم غضبك ونلاقي طريقة تحميكي وتحمي صاحبتك.»',reply:'«يعني ينفع أكون زعلانة بس ما أزقش؟»',coach:'فصلتِ بين قبول الشعور ووضع حد واضح للسلوك المؤذي.',score:1,trust:.07},
  {text:'«كلنا بنتعصب.»',reply:'«بس محدش بيسمعني.»',coach:'تطبيع الشعور قد يخفف العزلة، لكنه لا يكفي وحده؛ ارجعي لما كانت تحتاجه في الموقف.',score:.55,trust:0},
  {text:'«مافيش مبرر للزق.»',reply:'«إنتِ كمان مش سامعاني.»',coach:'الحد صحيح، لكن من دون تعاطف واستكشاف قد يبدو كأنه تجاهل لتجربتها.',score:0,trust:-.06}]},
 {prompt:'بعد ما تتدرب على قول «دي لعبتي، ممكن آخد دوري؟»، تسأل: «ولو ما سمعتنيش؟»',cue:'تجرب الجملة بصوت منخفض، وتنتظر ردك.',options:[
  {text:'«ساعتها ترجعي خطوة، تقولي للميس بهدوء، ونطلب مساعدة بدل ما نستخدم إيدينا.»',reply:'«يعني أقدر أطلب حد كبير؟»',coach:'قدمتِ بديلًا عمليًا مناسبًا للعمر مع خطة أمان واضحة.',score:1,trust:.07},
  {text:'«قوليها بصوت أعلى.»',reply:'«ولو فضلت مش سامعة؟»',coach:'رفع الصوت ليس دائمًا حلًا، وقد يصعّد الموقف. أضيفي خيار الانسحاب وطلب مساعدة بالغ.',score:.45,trust:0},
  {text:'«خدي اللعبة منها زي ما عملت.»',reply:'«بس كده هنتخانق تاني.»',coach:'ده يعيد السلوك المؤذي ولا يعلّم حل النزاع. اختاري بديلًا آمنًا.',score:0,trust:-.08}]},
 {prompt:'ماما مريم تقول: «بعد البيبي بقيت فعلًا مش بلحق أقعد معاها لوحدنا».',cue:'الأم تبدو متأثرة، ومريم تتابع رد فعلها.',options:[
  {text:'«ده تغيير كبير على البيت كله. إيه وقت قصير واقعي ممكن يبقى لمريم معاكِ بانتظام؟»',reply:'«ممكن عشر دقايق قبل النوم، من غير موبايل.»',coach:'حوّلتِ الشعور بالذنب لخطة صغيرة قابلة للتنفيذ من غير لوم.',score:1,trust:.07},
  {text:'«لازم تساوي بين الاتنين.»',reply:'«بحاول، بس مش دايمًا بعرف.»',coach:'التوازن مهم، لكن النصيحة العامة لا تراعي احتياجات الرضيع والظروف اليومية.',score:.4,trust:0},
  {text:'«ده سبب تصرف مريم.»',reply:'«يعني أنا السبب؟»',coach:'اختزال سلوك الطفلة في سبب واحد يحمّل الأم مسؤولية مبسطة ويتجاهل عوامل أخرى.',score:0,trust:-.08}]},
 // يوسف
 {prompt:'يوسف يثبت مكانه لما تلتفتي ناحيته. أبوه يقول: «هو بس مكسوف، خليه يرد».',cue:'يوسف لا يجيب، لكنه يتابع اللعبة بعينيه. الصمت وحده لا يوضح السبب.',options:[
  {text:'«مش لازم يرد دلوقتي. هسيب اللعبة هنا، وممكن يختار أو يشاور لما يحب.»',reply:'يوسف يمد إيده ناحية العربية من غير كلام.',coach:'خففتِ الضغط واعتبرتِ الإشارة مشاركة وتواصلًا، من غير افتراض تشخيص.',score:1,trust:.06},
  {text:'«يوسف، تحب العربية ولا المكعب؟»',reply:'لا يرد، لكنه ينظر للعربية.',coach:'الاختيار قد يساعد، لكن اتركي وقتًا ولا تكرري السؤال. اقبلي النظر أو الإشارة كإجابة محتملة.',score:.65,trust:0},
  {text:'«قول بابا أنا عايز العربية.»',reply:'يوسف يخفي وجهه خلف الكرسي.',coach:'طلب تكرار الكلام قد يزيد الضغط ويحوّل التفاعل لاختبار أداء.',score:0,trust:-.08}]},
 {prompt:'يوسف واقف أمام الصندوق، وينظر إلى الأرنب ثم إلى يدك.',cue:'يبدو مهتمًا باللعب، لكنه لم يطلب شيئًا بالكلام.',options:[
  {text:'حطي الأرنب والعربية قريبين وقولي: «أنا هبدأ ألعب، وإنت ممكن تنضم بأي طريقة تحبها».',reply:'يوسف يأخذ الأرنب ويضعه بجوار العربية.',coach:'نمذجة اللعب من غير طلب استجابة لفظية تتيح المشاركة التدريجية.',score:1,trust:.07},
  {text:'«وريني بإيدك عايز إيه» مع انتظار هادئ.',reply:'يوسف يشير للأرنب.',coach:'الإشارة وسيلة تواصل معتبرة. تأكدي من عدم تحويلها لاختبار متكرر.',score:.9,trust:.06},
  {text:'«مش هديك اللعبة غير لما تطلبها.»',reply:'يوسف يرجع خطوتين للخلف.',coach:'حجب اللعب لفرض الكلام يجعل التواصل شرطًا للحصول على شيء وقد يزيد التوتر.',score:0,trust:-.09}]},
 {prompt:'يوسف يحرّك الأرنب ويهمس: «الأرنب مش بيتكلم في الفصل».',cue:'همس بصوت منخفض من خلال اللعب، ولم يوجّه كلامه مباشرة إليك.',options:[
  {text:'«الأرنب بيلاقي الكلام صعب في الفصل. تحب نلعب ونشوف إيه اللي بيساعده يحس بالأمان؟»',reply:'«لما أبقى مع صاحبي بس، بيبقى أسهل.»',coach:'استخدمتِ اللعب لمتابعة ما يشاركه من غير إجباره على الكلام المباشر أو تسمية حالته.',score:1,trust:.08},
  {text:'«وإنت كمان مش بتتكلم في الفصل؟»',reply:'يوسف يوقف الأرنب ويبص للأرض.',coach:'السؤال المباشر قد يشعره بأنه مكشوف. يمكن متابعة كلامه عن الأرنب أولًا.',score:.35,trust:-.01},
  {text:'«طب قول للأرنب بصوت عالي.»',reply:'يوسف يبعد الأرنب عنك.',coach:'رفع مستوى الصوت أو تحويل الهمس إلى اختبار قد يقطع التواصل.',score:0,trust:-.09}]},
 {prompt:'بابا يوسف يقول: «في البيت بيتكلم كتير، لكن في الحضانة ولا كلمة من حوالي شهرين».',cue:'الأب يصف اختلافًا بين بيئتين. نحتاج معلومات من أكثر من مصدر، ولا يكفي ذلك لتشخيص.',options:[
  {text:'«إمتى لاحظتوا الفرق أول مرة؟ وهل بيحصل مع كل الناس والأماكن، ولا مواقف معينة؟»',reply:'«مع أهله بيتكلم، ومع ناس جديدة بياخد وقت طويل.»',coach:'استكشاف البداية والسياقات والاختلافات، مع جمع معلومات من الأسرة والمدرسة دون قفز لاستنتاج.',score:1,trust:.07},
  {text:'«هل حصل موقف خوّفه في الحضانة؟»',reply:'«مش عارف، محدش قالنا.»',coach:'سؤال ممكن نسأله لاحقًا، لكنه يقترح سببًا واحدًا. ابدأي بوصف النمط المفتوح.',score:.5,trust:0},
  {text:'«ده غالبًا انتقائي.»',reply:'«يعني عنده مرض؟»',coach:'لا يمكن تشخيص طفل من مشهد قصير. التشخيص يحتاج تقييمًا متخصصًا وتاريخًا وسياقات متعددة.',score:0,trust:-.08}]},
 {prompt:'الأب يقول إن المعلمة تسأله فجأة أمام الفصل وتعيد السؤال بصوت أعلى.',cue:'الأب يصف موقفًا متكررًا قد يزيد شعور الطفل بأنه تحت الملاحظة.',options:[
  {text:'«نتفق مع المدرسة على عدم استدعائه للكلام أمام المجموعة، وإتاحة إجابة بالإشارة أو مع شخص مألوف، ثم نراجع أثر التغييرات.»',reply:'«المعلمة ممكن تتعاون، لو فهمت نعمل إيه.»',coach:'خطة بيئية بالتعاون مع المدرسة، قابلة للمراجعة، من غير جعل الكلام هدفًا فوريًا.',score:1,trust:.07},
  {text:'«خليها تسأله بس لما يكون لوحده.»',reply:'«حتى لوحده ساعات ما بيردش.»',coach:'تقليل الجمهور قد يساعد أحيانًا، لكنه ليس حلًا كافيًا أو موحدًا لكل طفل. يلزم تقييم سياقي.',score:.5,trust:0},
  {text:'«خليها تفضل تسأله لحد ما يرد.»',reply:'«هو بيقفل أكتر لما تعمل كده.»',coach:'تكرار الطلب والضغط أمام الآخرين قد يزيد الصعوبة. أوقفي أسلوب الاختبار واطلبي توجيهًا متخصصًا.',score:0,trust:-.09}]},
 {prompt:'الأب يسأل: «يعني ابني عنده إيه؟ وهل أضغط عليه يتكلم كل يوم؟»',cue:'الأب يريد إجابة واضحة وخطة، ومن المهم توضيح حدود هذه المقابلة.',options:[
  {text:'«مش هقدر أشخّص من المعلومات دي. الأفضل تقييم متخصص يجمع كلام الأسرة والمدرسة والنمو واللغة والسمع، ومن غير ضغط على الكلام في البيت.»',reply:'«تمام، نبدأ نجمع معلومات المدرسة ونحجز تقييم.»',coach:'وضحتِ حدود المحاكاة، وحددتِ إحالة مسؤولة، ونصحتِ بعدم تحويل الكلام لتدريب قسري.',score:1,trust:.08},
  {text:'«ممكن نجرب نشجعه بجوايز لما يتكلم.»',reply:'«جربنا، وبقى يتوتر أكتر.»',coach:'المكافأة المشروطة قد تزيد إحساس الأداء والضغط. يلزم خطة يحددها المختص مع الأسرة والمدرسة.',score:.25,trust:-.02},
  {text:'«أيوه، لازم تضغطوا شوية عشان يتعود.»',reply:'الأب يتردد: «بس هو بيتوتر جدًا…»',coach:'الضغط أو إجبار الطفل على الكلام غير مناسب. الأولوية للأمان والتقييم والدعم المتخصص.',score:0,trust:-.1}]}
];
FOLLOWUPS.push(...CASES.slice(3).flatMap(x=>x.scenes.map(s=>s.followup)));
CASES.forEach((item,k)=>item.scenes.forEach((scene,i)=>{scene.followup=FOLLOWUPS[k*6+i]}));
const CLINIC_AI_ENDPOINT="https://uevccntxjchswppgasmb.supabase.co/functions/v1/clinic-dialogue";
const CLINIC_SUPABASE_PUBLIC_KEY="sb_publishable_vAED0nhwBG20U36tKLLqFA_c4ca4lpS";

let speechModeActive=false,speechCaseSelected=false,speechCaseIndex=0,speechSceneIndex=0,speechArticulationZoom=false;
let speechTrust=.52,speechCurrentActor='child',speechCurrentEmotion='neutral',speechCurrentGesture='still';
let speechTurns=[],speechSoap={s:'',o:'',a:'',p:''};
const SPEECH_ROOM_TOOLS=[
 {name:'بطاقات المفردات',detail:'اختاري صورة واطلبي من الطفل تسميتها أو الإشارة إليها دون ضغط.'},
 {name:'مرآة مخارج الحروف',detail:'استخدمي المرآة لملاحظة وضع الشفتين واللسان مع نموذج بصري لطيف.'},
 {name:'بطاقات تسلسل القصة',detail:'رتبي صور القصة واطلبي من الطفل أن يحكيها بالكلمات أو الإشارة.'},
 {name:'تمرين النفس والطلاقة',detail:'استخدمي حركة المروحة لتوضيح تدفق الهواء وإيقاع الكلام بهدوء.'}
];

const $=id=>document.getElementById(id),info=$('info'),say=$('say'),opts=$('opts'),bar=document.querySelector('#bar i');
const shirts=[];body.traverse(o=>{if(o.material&&o.material.color.equals(new T.Color(shirt)))shirts.push(o)});
let i=0,trust=.25,talk=0,cur=0,log=[],mood=0,done={},sound=false,ac,c;
let observations=[],sessionNotes=[],freeAnswers=[],lastReport='';
let freeMode=false,selectedTool=null,toolMode=false,observationSelections=[],observationCorrect=0,observationMistakes=0,planCorrect=0,caseXP=0,sortedPlan=[];
let currentStreak=0,bestStreak=0,lastDecisionLevel='neutral',activeSpeaker='none';
let parentTrust=.35,schoolTrust=.2,caseMemory=null,interviewResumeStage=0;
let dialogueToken=0,dialogueQueue=[],dialogueTimer=null,dialogueRunning=false;
const CASE_REALISM=[
 {
  parentOpening:"ماما سليم تقول بصوت قلق: «أنا بقيت بخاف من وقت النزول. أول ما أقول حضانة، يمسك فيا ويقول بطنه بتوجعه. ساعات بحس إني السبب إني بسيبه وأمشي».",
  parentOptions:[
   {text:"«من إمتى بدأ ده؟ وإيه اللي اتغير في الحضانة أو البيت وقتها؟ وبيحصل إيه بعد الوداع؟»",reply:"«من لما نقلوه لمجموعة تانية وجت مُدرّسة جديدة. ساعات بيهدى بعد شوية، بس مرة اتأخرت عليه في الاستلام.»",coach:"سألتي عن البداية والتغيرات وما يحدث بعد الموقف، فظهرت تفاصيل قابلة للتحقق بدل تفسير سريع.",score:1,trust:.13,fact:"بدأ الضيق بعد انتقاله لمجموعة جديدة وظهور مُدرّسة جديدة؛ وذُكرت مرة تأخر فيها الاستلام."},
   {text:"«غالبًا ده تعلق طبيعي وهيعدّي لوحده، حاولي ما تقلقيش.»",reply:"«أنا نفسي يكون طبيعي، بس هو ساعات بيشتكي من بطنه حتى في البيت.»",coach:"الطمأنة سبقت فهم المدة والشدة والأثر، وتجاهلت شكوى جسدية تحتاج استكشافًا.",score:.25,trust:-.07,fact:"الأم ذكرت ألمًا بالبطن خارج وقت الذهاب للحضانة أيضًا."},
   {text:"«يمكن إنتِ بتطولي الوداع وده اللي بيخليه يعيط.»",reply:"«أنا بحاول أعمل الصح. مش عارفة أسيبه إزاي وهو متعلق بيا كده.»",coach:"تحميل الأم السبب قد يزيد شعورها بالذنب ويغلق باب التعاون؛ نحتاج فهم الروتين لا لومها.",score:0,trust:-.14,fact:"الأم تشعر بالذنب والحيرة حول طريقة الوداع."}
  ],
  parentFeelingPrompt:"بعد ما سليم يبعد شوية بالمكعبات، ماما تقول: «أنا كمان بتوتر لما يعيط، وساعات برجع آخده بدري عشان قلبي بيتقطع. بس مش عارفة ده بيساعده ولا لأ».",
  parentFeelingOptions:[
   {text:"«واضح إن ده مرهق ليكي كمان. إيه اللي بتلاحظيه لما ترجعي تاخديه بدري، وإيه اللي بيحصل في الأيام اللي بيكمل فيها؟»",reply:"«في يوم كمل مع المُدرّسة المساعدة ولعب، بس ما عرفتش ده حصل إزاي بالضبط.»",coach:"اعترفتي بمشاعر الأم ثم طلبتِ مقارنة واقعية، من غير وصف قرارها بالصواب أو الخطأ.",score:1,trust:.12,fact:"في يوم استطاع سليم الاستمرار مع مساعدة الحضانة ولعب؛ تفاصيل ذلك اليوم غير معروفة."},
   {text:"«لازم تبطلي ترجعيه، كده بتثبتي له إن العياط ينفع.»",reply:"«أنا مش بعاقبه، أنا بخاف عليه.»",coach:"وصفة حاسمة من غير فهم السياق قد تشعر الأم باللوم. ناقشي النمط والتدرج مع الأسرة والحضانة.",score:.15,trust:-.09,fact:"الأم قد تشعر بأنها موضع لوم عند مناقشة العودة المبكرة."},
   {text:"«خلاص خليه في البيت لحد ما يبقى جاهز.»",reply:"«بس هو بيحب أصحابه، ومش عايزة يبعد عنهم.»",coach:"تجنب الحضانة قرار كبير لا يؤخذ من لقطة واحدة؛ نحتاج فهم الضيق والأمان والبدائل.",score:.2,trust:-.05,fact:"الأم تقول إن سليم يحب أصدقاءه ولا تريد عزله عنهم."}
  ],
  schoolConsentPrompt:"قبل التواصل مع الحضانة، ماما تسأل: «هتقولوا لهم كل اللي اتقال هنا؟ أنا مش عايزة سليم يتوصف إنه طفل صعب».",
  schoolPermissionOptions:[
   {text:"«هنطلب موافقتك الأول، ونشارك أقل قدر لازم لفهم الانتقال والوداع، وهنسأل عن نقاط قوته كمان. مش هنطلب من المدرسة تشخيصه».",reply:"«موافقة. بس عايزة أعرف إيه اللي هيتبعت لهم قبلها.»",score:1,trust:.13,consent:true,fact:"الأم وافقت على تواصل محدد مع الحضانة بعد معرفة محتواه."},
   {text:"«هأبعت لهم تقرير الجلسة كله عشان يبقوا عارفين كل حاجة.»",reply:"«لا، أنا مش موافقة إن كل التفاصيل تتبعت.»",score:0,trust:-.15,consent:false,fact:"الأم لم توافق على مشاركة التقرير الكامل؛ يجب احترام حدود الخصوصية."},
   {text:"«هسأل المُدرّسة إذا كان عنده قلق انفصال ولا لأ.»",reply:"«هي مُدرّسة مش دكتورة، ومش عايزة حد يحط عليه اسم.»",score:.2,trust:-.08,consent:false,fact:"الأم قلقة من وضع تسمية تشخيصية من المدرسة."}
  ],
  teacherPrompt:"مساعدة الحضانة تقول: «أنا بشوفه أول ما بيدخل. أحيانًا يعيط، وأحيانًا يمسك إيدي ويدخل. محتاجة أعرف أسجل إيه عشان نساعده من غير ما نضغط عليه».",
  teacherOptions:[
   {text:"«سجلي وقت الوصول، الشخص اللي استقبله، مدة الضيق، النشاط اللي ساعده، وهل حصل ألم أو طلب خروج. وسجلي كمان المرات اللي شارك فيها براحة».",reply:"«لاحظت إنه بيدخل أسهل لما نفس المساعدة تستقبله، وبيبدأ يلعب بعد حوالي ربع ساعة في بعض الأيام. هسجل ده بدقة بدل ما أقول إنه بيعيط وخلاص.»",score:1,trust:.1,fact:"الحضانة لاحظت دخولًا أسهل مع شخص استقبال مألوف وبداية لعب بعد نحو ربع ساعة في بعض الأيام؛ تحتاج المدة والنمط إلى سجل منتظم."},
   {text:"«قوليلي هو عنده مشكلة تعلق ولا لأ؟»",reply:"«مش هقدر أشخص. أقدر أوصف اللي بشوفه في الفصل.»",score:.2,trust:-.04,fact:"المُدرّسة لا تستطيع تحديد تشخيص؛ المتاح هو وصف سلوك ملحوظ."},
   {text:"«ابعتِلي كل تفاصيل البيت وتصرفات ماما كمان.»",reply:"«دي معلومات مش من اختصاصي. أقدر أتكلم عن اللي بيحصل في الحضانة فقط.»",score:0,trust:-.08,fact:"معلومات الأسرة الخاصة ليست جزءًا من الملاحظات المدرسية المطلوبة."}
  ],
  schoolReport:"الحضانة تصف تفاوتًا بين أيام الدخول، واستجابة أفضل مع شخص استقبال مألوف؛ لا يوجد سجل منتظم بعد لمدة البكاء أو ألم البطن.",
  childLow:"سليم يلف العربية في إيده ويقول: «مش عايز حد يستعجلني وأنا لسه عند الباب».",
  childHigh:"سليم يضيف من نفسه: «لما المساعدة تستقبلني وبعرف مين هياخدني، ببقى أقدر أدخل».",
  childRecall:"سليم فاكر إنك سمعتي خوفه من التأخير، وبيرجع يبص للباب قبل ما يكمل.",
  perspectiveDifference:"الطفل ذكر ألمًا في المساء أيضًا، بينما بدأت رواية الأم من وقت الحضانة؛ نحتاج جدول توقيت للألم بدل اختيار رواية واحدة.",
  endings:{
   collaborative:{title:"مسار: انتقال متفق عليه",body:"الطفل شارك في اختيار غرض صغير وخطوات وداع واضحة، والأسرة وافقت على تواصل محدود مع الحضانة. الخطوة التالية هي تجربة الروتين وتسجيل ما يحدث في أيام مختلفة، مع متابعة ألم البطن طبيًا إذا تكرر."},
   cautious:{title:"مسار: صورة غير مكتملة",body:"ظهرت تفاصيل عن المجموعة والاستلام، لكن معلومات الحضانة أو نمط الأعراض غير مكتملة. لا نعتبر غياب البيانات دليلًا على غياب المشكلة؛ نحدد ما نحتاج معرفته قبل أي استنتاج."},
   repair:{title:"مسار: نحتاج إعادة بناء الثقة",body:"الأم أو الطفل شعر باللوم أو الضغط في جزء من المقابلة. الأولوية في اللقاء التالي هي الاعتراف بأثر الكلام، وإعادة شرح الهدف، ثم جمع المعلومات بإذن واضح."},
   mixed:{title:"مسار: اختلاف السياقات",body:"تظهر فروق بين ما يصفه الطفل وما تلاحظه الأسرة والحضانة. هذه ليست تناقضات تثبت خطأ أحد؛ نحتاج تتبع التوقيت والأشخاص والمواقف، وفحص الشكوى الجسدية عند اللزوم."}
  }
 },
 {
  parentOpening:"ماما مريم تقول: «من ساعة ما البيبي جه وأنا حاسة إن مريم بتختبرني. ساعات تبقى حنينة عليه، وساعات تعصب على أختها في الحضانة. أنا مرهقة ومش عايزة أظلمها».",
  parentOptions:[
   {text:"«احكيلي عن يومها قبل وبعد ولادة البيبي، وإمتى بتظهر الخلافات؟ وإيه اللي بيحصل قبل الزق وبعده؟»",reply:"«الخلافات غالبًا وقت تبادل اللعب أو لما أكون مشغولة بالرضيع. في البيت بتساعدني أوقات.»",coach:"جمعتي توقيت السلوك وما يسبقه وما يليه، وبدأتِ تميّزين بين سياقات مختلفة.",score:1,trust:.13,fact:"الخلافات تظهر غالبًا في انتقالات اللعب وعندما تكون الأم منشغلة بالرضيع؛ ومريم تساعد أحيانًا في البيت."},
   {text:"«دي غيرة من البيبي، ادّيها اهتمام أكتر وخلاص.»",reply:"«يمكن، بس هي كمان بتتضايق من بنت معينة في الفصل.»",coach:"افتراض سبب واحد أغفل علاقة الأقران ومواقف اللعب؛ نحتاج معلومات من أكثر من سياق.",score:.2,trust:-.05,fact:"الأم ذكرت خلافًا متكررًا مع طفلة بعينها في الفصل."},
   {text:"«لازم تكوني حازمة وما تدلعيهاش.»",reply:"«أنا مش بدلعها، أنا أصلًا بحاول أوازن بين الاتنين.»",coach:"الحكم على أسلوب التربية لا يجيب عن الموقف ولا يساعد الأم على وصف ما يحدث.",score:0,trust:-.14,fact:"الأم تشعر بالإرهاق وتحاول الموازنة بين احتياجات طفلين."}
  ],
  parentFeelingPrompt:"ماما تقول بصوت منخفض: «أنا بحس بالذنب لما أطلب من مريم تستنى. وبعدين بزعل لما تزق حد، فبزعق لها… وبعدها أندم».",
  parentFeelingOptions:[
   {text:"«واضح إنك واقعة بين احتياجين، وده متعب. إيه اللي ممكن يساعدك تحطي حد للزق من غير ما تحسي إنك بتبعدي مريم؟»",reply:"«يمكن أقول لها إني هخلص إرضاع البيبي وبعدها لينا وقتنا، وأوقف إيدها بهدوء لو مدت على حد.»",coach:"جمعتِ بين التعاطف مع الأم والحفاظ على حد واضح يمنع الأذى، وخرجتما بخطوة قابلة للتجربة.",score:1,trust:.13,fact:"الأم مستعدة لتجربة وقت خاص متوقع مع مريم وحد هادئ وواضح عند الأذى."},
   {text:"«ما تزعقيش لها أبدًا، ده بيبوظ ثقتها.»",reply:"«طيب أعمل إيه لحظة ما تزق أختها؟»",coach:"النصيحة المطلقة لا تقدم استجابة آمنة وقت حدوث الأذى؛ ناقشي الحماية والحدود والبديل.",score:.3,trust:-.02,fact:"الأم تحتاج خطة عملية للتدخل عند حدوث الزق."},
   {text:"«هي لازم تفهم إن البيبي أهم لأنه صغير.»",reply:"مريم تسمع الكلام وتقول: «يعني أنا بقيت مش مهمة؟»",coach:"ترتيب قيمة الأطفال قد يزيد شعور الاستبعاد. نحتاج تلبية الاحتياج مع حد ثابت للسلوك المؤذي.",score:0,trust:-.13,fact:"مريم عبّرت عن خوفها من أن تصبح أقل أهمية."}
  ],
  schoolConsentPrompt:"ماما تسأل: «المعلمة بتقول إنها بتزق، بس أنا خايفة تكبر الموضوع وتفضل شايفاها عدوانية».",
  schoolPermissionOptions:[
   {text:"«نطلب موافقتك ونشرح للمعلمة إننا محتاجين أمثلة محددة: قبل الخلاف، وقت الانتقال، وبعده، وإيه اللي بيساعد مريم. مش هنستخدم وصف ثابت لشخصيتها».",reply:"«موافقة، بس خلّوا الكلام عن المواقف مش عن إنها بنت وحشة.»",score:1,trust:.13,consent:true,fact:"الأم وافقت على سؤال المدرسة عن مواقف محددة مع تجنب الوصم."},
   {text:"«هبلغ المدرسة إنها عدوانية ولازم يعاقبوها.»",reply:"«مش موافقة على وصفها بالطريقة دي.»",score:0,trust:-.16,consent:false,fact:"الأم رفضت مشاركة تصنيف وصمي أو طلب عقاب عام."},
   {text:"«مش محتاجين المدرسة؛ إحنا هنحلها في البيت.»",reply:"«بس المشكلة حصلت في الفصل، ومحتاجة أفهم اللي بيحصل.»",score:.2,trust:-.04,consent:false,fact:"الأم ترغب في فهم ما يحدث في الفصل ولا ترى أن المنزل وحده يكفي."}
  ],
  teacherPrompt:"المعلمة تقول: «مريم شاطرة في الرسم وبتحب تساعد زمايلها. الخلافات بتحصل غالبًا لما طفل ياخد اللعبة قبل انتهاء الدور، وبتزيد وقت الانتقال من نشاط للتاني».",
  teacherOptions:[
   {text:"«ممكن تسجلي مثالين بالتسلسل، وتلاحظي هل تقسيم الدور أو التنبيه قبل الانتقال بيساعد؟ وسجلي كمان المرات اللي بتتعاون فيها».",reply:"«لما بنستخدم مؤقت بصري ونوضح مين دوره، الخلاف بيقل في بعض الأيام. هسجل المواقف اللي ما بينفعش فيها كمان.»",score:1,trust:.1,fact:"المعلمة تصف الخلاف في تبادل الأدوار والانتقالات، وتذكر أن المؤقت البصري قد يساعد أحيانًا."},
   {text:"«هي غيورة من أختها، صح؟»",reply:"«ما أقدرش أعرف ده من الفصل. أقدر أوصف اللعب هنا.»",score:.15,trust:-.03,fact:"المعلمة لا تستطيع استنتاج سبب منزلي من سلوك الفصل."},
   {text:"«عايزة تقرير يثبت إنها بتضرب دايمًا.»",reply:"«ده مش وصف دقيق؛ السلوك مش بيحصل في كل وقت.»",score:0,trust:-.08,fact:"المعلمة تنفي أن الزق يحدث دائمًا وتؤكد تفاوت المواقف."}
  ],
  schoolReport:"المعلمة تلاحظ نقاط قوة في الرسم ومساعدة الأقران، وخلافات مرتبطة بالدور والانتقالات؛ وتذكر فائدة محتملة للتنبيه البصري دون أن يكون فعالًا دائمًا.",
  childLow:"مريم تضم إيديها وتقول: «كل مرة بتقولولي استني. محدش بيسأل أنا كنت مستنية من إمتى».",
  childHigh:"مريم تشرح: «أنا بحب البيبي، بس ساعات عايزة ماما تبقى معايا أنا كمان».",
  childRecall:"مريم فاكرة إنك فصلتي بين إحساس الغضب وبين الزق نفسه، وبتختبر إذا كنتِ هتلوميها.",
  perspectiveDifference:"الأم تركز على قدوم الرضيع، بينما الطفلة تركز أيضًا على انتظار الدور والخلاف مع زميلة؛ كلا السياقين يحتاج متابعة.",
  endings:{
   collaborative:{title:"مسار: حدود واضحة واحتياج مسموع",body:"اتفقتم على حماية الأطفال من الزق، وتعليم جملة لطلب الدور، ووقت فردي متوقع مع الأم. المدرسة ستراقب الانتقالات ونظام الدور. نراجع ما نجح وما لم ينجح بدل افتراض أن سببًا واحدًا يفسر كل السلوك."},
   cautious:{title:"مسار: نحتاج فهم المواقف",body:"لم تكتمل صورة ما يسبق الزق أو ما يحدث بعده. نبدأ بتوثيق مواقف محددة، ونضع خطة أمان بسيطة في اللعب، ثم نراجع وجهة نظر الطفلة والأسرة والمعلمة."},
   repair:{title:"مسار: الأم تحتاج شراكة لا لومًا",body:"ظهر أن الأم تشعر بالإرهاق والذنب. اللقاء التالي يبدأ بالاستماع لاحتياجاتها، ثم وضع خطوات حماية وحدود واقعية يمكن للأسرة والمدرسة تطبيقها."},
   mixed:{title:"مسار: سلوك مختلف حسب السياق",body:"البيت والفصل يقدمان صورتين مختلفتين جزئيًا. نتابع دور الأقران والانتقالات ووقت الاهتمام الأسري، مع عدم اختزال مريم في وصف مثل «عدوانية»."}
  }
 },
 {
  parentOpening:"بابا يوسف يقول: «في البيت بيتكلم معايا ومع أخته، لكن في الحضانة ساعات المعلمة تسأله فيسكت. الناس بتفتكره مش بيرد عليهم أو مش مؤدب، وده مضايقني».",
  parentOptions:[
   {text:"«مع مين بيتكلم براحة؟ وفي أي مواقف بيقل الكلام؟ وهل فيه إشارة أو همس أو مشاركة من غير كلام؟»",reply:"«بيتكلم معانا ومع ابن خالته. في الفصل بيشاور، لكن لما المعلمة تسأله قدام المجموعة بيبص في الأرض».",coach:"سألتي عن اختلاف السياقات وأشكال التواصل كلها، ولم تعتبري الصمت رفضًا متعمدًا.",score:1,trust:.14,fact:"يوسف يتكلم مع الأسرة وابن خالته، ويستخدم الإشارة في الفصل، ويقل صوته أمام المجموعة."},
   {text:"«يمكن هو خجول ومحتاج يتعود على الناس.»",reply:"«بقاله مدة، ومش بيقدر يرد حتى لما يكون عارف الإجابة.»",coach:"وصف الخجل قد يقلل من أثر الصمت الوظيفي. نحتاج المدة والمواقف والأثر وفرص التواصل.",score:.25,trust:-.04,fact:"الأب يقول إن الصمت مستمر ويظهر حتى عندما يعرف يوسف الإجابة."},
   {text:"«خليه يرد غصب عنه عشان يتعود.»",reply:"«أنا خايف يكره الحضانة أكتر.»",coach:"الضغط على الكلام أو تحويله لاختبار قد يزيد التجمّد؛ نحتاج قبول التواصل غير اللفظي وتدرجًا مناسبًا.",score:0,trust:-.15,fact:"الأب يخشى أن يؤدي الضغط إلى زيادة نفور يوسف من الحضانة."}
  ],
  parentFeelingPrompt:"بابا يقول: «أنا ساعات برد على الناس بداله عشان ما يتكسفش. بس خايف يكون كده بيعتمد عليا ومش هيتكلم أبدًا».",
  parentFeelingOptions:[
   {text:"«مفهوم إنك بتحاول تحميه. نقدر ندي له وقت ومساحة يرد بإشارة أو كلمة لو جاهز، من غير ما نتكلم بدلًا منه فورًا».",reply:"«أقدر أستنى شوية وأقول للناس إنه ممكن يشاور بدل ما أجاوب عنه.»",coach:"دعمتِ الأب من غير لوم، ووضعتِ بديلًا يحترم وتيرة الطفل ويقبل الإشارة.",score:1,trust:.13,fact:"الأب مستعد يمنح يوسف وقتًا للرد ويقبل الإشارة بدل الإجابة عنه مباشرة."},
   {text:"«لازم ما تجاوبش مكانه أبدًا.»",reply:"«طب لو الشخص فضل يزن عليه؟»",coach:"القاعدة المطلقة لا تراعي المواقف؛ الأفضل الاتفاق على طريقة تحميه من الضغط وتترك له فرصة التواصل.",score:.35,trust:-.02,fact:"الأب يحتاج طريقة للتعامل مع أسئلة الآخرين الملحّة."},
   {text:"«سيبه، هو لازم يعتمد على نفسه.»",reply:"«هو لسه صغير ومش عايز أحطه في موقف صعب.»",coach:"التجاهل لا يوفر دعمًا. المطلوب تهيئة موقف مريح مع قبول أي طريقة تواصل متاحة.",score:0,trust:-.1,fact:"الأب يحتاج توجيهًا لكيفية تهيئة مواقف التواصل لا ترك الطفل وحده."}
  ],
  schoolConsentPrompt:"بابا يسأل: «هل هتكلموا المدرسة؟ مش عايزهم يفضلوا يطلبوا منه يتكلم قدام الفصل».",
  schoolPermissionOptions:[
   {text:"«بموافقتك هنشرح للمعلمة إن المطلوب وصف المواقف وقبول الإشارة، من غير نداء مفاجئ أو اختبار للكلام. هنشارك المعلومات الضرورية فقط».",reply:"«موافق. أهم حاجة ما يحرجوش يوسف قدام زمايله.»",score:1,trust:.15,consent:true,fact:"الأب وافق على التواصل مع المدرسة مع طلب تجنب الضغط العلني."},
   {text:"«هطلب من المعلمة تختبره في القراءة عشان نشوف بيتكلم ولا لأ.»",reply:"«ده بالضبط اللي بيخوفه.»",score:0,trust:-.15,consent:false,fact:"الأب رفض تحويل المدرسة إلى اختبار علني للكلام."},
   {text:"«هنبعت لهم كل تفاصيل كلامه في البيت.»",reply:"«مش شايف إنهم محتاجين تفاصيل البيت كلها.»",score:.2,trust:-.08,consent:false,fact:"الأب لا يوافق على مشاركة تفاصيل أسرية غير لازمة."}
  ],
  teacherPrompt:"المعلمة تقول: «يوسف بيشارك في تركيب المكعبات، ويشاور على اختياراته. لما أنادي اسمه قدام الفصل يتجمد. مع طفل واحد مألوف، أحيانًا يهمس».",
  teacherOptions:[
   {text:"«ممكن نوثق مين موجود، شكل السؤال، وسيلة الرد، ومدى المشاركة؟ ونتفق ما نطلبش منه إجابة علنية أو نلفت الانتباه لهمسه».",reply:"«ده ممكن. هعمل سجل للمواقف، وأسيب له اختيار الإشارة أو المشاركة جنب زميل مألوف.»",score:1,trust:.12,fact:"المعلمة لاحظت مشاركة غير لفظية وهمسًا أحيانًا مع زميل مألوف، وتجمدًا عند النداء العلني."},
   {text:"«هل تعتقدي إنه عنده طفرات صمت انتقائي؟»",reply:"«مش دوري أشخّص، ومحتاجين تقييمًا مختصًا لو ده مؤثر.»",score:.2,trust:-.03,fact:"المعلمة لا تقدم تشخيصًا؛ التقييم المختص مطلوب إذا كان الصمت مؤثرًا."},
   {text:"«خلي الفصل كله يشجعه لما يقول كلمة.»",reply:"«ممكن ده يحرجه أكتر؛ هو بيخاف من لفت النظر.»",score:0,trust:-.1,fact:"لفت الانتباه العلني إلى الكلام قد يحرج يوسف ويزيد الضغط."}
  ],
  schoolReport:"المدرسة تصف مشاركة بالمكعبات والإشارة، وتجمدًا عند النداء أمام المجموعة، وهمسًا أحيانًا مع زميل مألوف؛ لا يوجد تقييم كلام/لغة أو سجل منظم بعد.",
  childLow:"يوسف يضم الأرنب ويهمس: «مش عايز حد يبصلي وأنا بتكلم».",
  childHigh:"يوسف يختار بطاقة بدل الكلام، ثم يهمس: «أقدر أقولها لواحد صاحبي، مش قدام الفصل كله».",
  childRecall:"يوسف فاكر إنك قبلتِ إشارته ولم تطلبي منه إعادة الكلام، لذلك يختار هل يهمس أو يشاور.",
  perspectiveDifference:"الأب يصف كلامًا مريحًا في البيت، والمدرسة تصف صمتًا في المجموعة وهمسًا مع زميل؛ اختلاف السياق أساسي ولا يثبت أن الطفل يرفض الكلام.",
  endings:{
   collaborative:{title:"مسار: تواصل بلا ضغط وتقييم مشترك",body:"اتفقتم على قبول الإشارة والهمس، وتجنب النداء العلني، وجمع وصف من البيت والحضانة. الخطوة المناسبة هي تقييم متعدد التخصصات عند الحاجة، يشمل التواصل والكلام واللغة والقلق والسياق، دون تشخيص من المحاكاة."},
   cautious:{title:"مسار: نحتاج بيانات أكثر من البيئات",body:"لم تكتمل إفادة المدرسة أو موافقتها. نبدأ بمعلومات الأسرة وملاحظة الطفل، ونطلب لاحقًا موافقة واضحة لجمع بيانات عن التواصل عبر المواقف المختلفة."},
   repair:{title:"مسار: استعادة الإحساس بالأمان",body:"يوسف أظهر انسحابًا عند الضغط أو لفت الانتباه. لا نطلب منه الكلام لإثبات التقدم. نعيد تهيئة البيئة ونقبل الإشارة وننسق مع الأسرة قبل أي خطوة."},
   mixed:{title:"مسار: فرق واضح بين البيئات",body:"الطفل يتواصل في بيئات مألوفة بطرق لا تظهر في الفصل. نحتاج وصفًا دقيقًا للسياقات وتقييم الكلام واللغة والسمع والنمو والقلق عند الاختصاصيين، ولا نستنتج تشخيصًا من الصمت وحده."}
  }
 },
 {
  parentOpening:"ماما آدم تقول: «هو ذكي وبيفهم، بس الواجب بياخد ساعات. يقعد قدام الكراسة ومش بيبدأ، وبعدها يتضايق ويقول مش عارف».",
  parentOptions:[
   {text:"«إيه نوع الواجب اللي بيبدأه بسهولة؟ وإيه اللي بيوقفه: فهم المطلوب، ترتيب الخطوات، التعب، ولا حاجة تانية؟»",reply:"«لما المسألة فيها رسمة يبدأ أسرع. لكن لو التعليمات طويلة ينسى أول خطوة».",coach:"فصلتِ بين فهم المهمة وتنظيم البدء والذاكرة والتعليمات، بدل وصفه بالكسل.",score:1,trust:.13,fact:"آدم يبدأ المهام المدعومة بالصور بسهولة أكبر، ويصعب عليه تذكر التعليمات الطويلة."},
   {text:"«ده محتاج انضباط أكتر وجدول صارم.»",reply:"«جربنا جدول، بس أول ما يتعطل بيتوتر ويسيبه كله.»",coach:"الجدول قد لا يحل سبب التعثر. نحتاج معرفة نوع المهمة والوقت والمساندة التي تساعده.",score:.2,trust:-.05,fact:"الجداول الصارمة لم تحل التعثر وقد تزيد الإحباط عند التعطل."},
   {text:"«يمكن عنده تشتت انتباه.»",reply:"«أنا سمعت الكلمة دي من حد، بس مش عايزة نستعجل.»",coach:"التسمية التشخيصية لا تستنتج من الواجب وحده؛ نحتاج تاريخًا نمائيًا ومعلومات من المدرسة وأسبابًا أخرى.",score:0,trust:-.1,fact:"الأم قلقة من التسرع في وضع تسمية تشخيصية."}
  ],
  parentFeelingPrompt:"ماما تقول: «بصراحة أنا ساعات بقعد جنبه وأقوله كل خطوة، ولما يتأخر بقول له ركز. وبعدها أحس إني ضغطت عليه».",
  parentFeelingOptions:[
   {text:"«خلينا نشوف إمتى المساعدة بتسهّل البداية وإمتى بتخلي الخطوات كلها عليكِ. إيه أصغر خطوة يقدر يعملها وحده؟»",reply:"«لو حددنا أول سؤال وسبنا له صورة للخطوات، غالبًا يكمل جزء لوحده.»",coach:"ساعدتِ الأم تلاحظ الفرق بين الدعم والاستبدال، وحددتما وسيلة قابلة للتجربة.",score:1,trust:.12,fact:"تحديد أول سؤال واستخدام صورة للخطوات قد يدعم استقلالية آدم."},
   {text:"«ما تقعديش معاه خالص، لازم يعتمد على نفسه.»",reply:"«هو محتاج مساعدة أحيانًا، مش عايزة أسيبه يتعطل.»",coach:"الاستقلال لا يعني سحب الدعم؛ نبحث عن مساعدة تدريجية ومحددة.",score:.25,trust:-.06,fact:"الأم تريد دعمًا يخفف التعثر دون أداء الواجب نيابة عنه."},
   {text:"«اعملي له الواجب معاه عشان تخلصوا بسرعة.»",reply:"«بس كده أنا اللي بحل بدل منه.»",coach:"إنجاز الورقة لا يوضح أين يحتاج الطفل دعمًا ولا يبني الاستقلال.",score:0,trust:-.1,fact:"الأم لا تريد أن يتحول الدعم إلى حل الواجب نيابة عن آدم."}
  ],
  schoolConsentPrompt:"ماما تقول: «المعلمة شايفة إنه بيتكلم وبيشارك، لكن بتقول ساعات ما بيلحقش يكتب كل المطلوب».",
  schoolPermissionOptions:[
   {text:"«بموافقتك نسأل عن أنواع المهام والتعليمات والوقت ونقاط القوة، ونطلب أمثلة محددة بدل سؤال هل عنده مشكلة».",reply:"«موافقة. يمكن المدرسة توضح إذا كان ده بيحصل في كل المواد ولا في نوع معين».",score:1,trust:.12,consent:true,fact:"الأم وافقت على سؤال المدرسة عن اختلاف الأداء حسب نوع المهمة."},
   {text:"«هطلب من المعلمة تقييمه على إنه غير منظم.»",reply:"«لا، مش عايزة وصف ثابت.»",score:0,trust:-.1,consent:false,fact:"الأم رفضت وصفًا عامًا ثابتًا لآدم."},
   {text:"«هقول للمدرسة كل تفاصيل البيت والواجب.»",reply:"«خلينا في المعلومات اللي تخص الدراسة بس.»",score:.3,trust:-.05,consent:false,fact:"الأم تحدد مشاركة المعلومات التعليمية الضرورية فقط."}
  ],
  teacherPrompt:"المعلمة تقول: «آدم بيشارك شفهيًا وبيفهم المسائل المصورة. لما أدي 3 تعليمات ورا بعض، ساعات ينفذ الأولى وينسى الباقي. في الكتابة الطويلة بيتأخر».",
  teacherOptions:[
   {text:"«ممكن نقارن بين تعليمات خطوة واحدة ومتعددة، ونلاحظ أثر الكتابة والوقت والوسائل البصرية؟ وسجلي أمثلة على اللي ينجح فيه».",reply:"«هعمل مقارنة خلال أسبوعين وأوضح له التعليمات خطوة خطوة من غير ما أقلل مستوى المهمة».",score:1,trust:.1,fact:"المعلمة تصف فرقًا بين التعليمات القصيرة والمتعددة، وبين المسائل المصورة والكتابة الطويلة."},
   {text:"«هل ده دليل على اضطراب تعلم؟»",reply:"«لا أقدر أستنتج ده من الفصل وحده؛ محتاجين تقييم مناسب.»",score:.15,trust:-.04,fact:"المعلمة لا تعتبر ملاحظتها دليلًا تشخيصيًا."},
   {text:"«خليه يقعد وقت أطول من بقية الفصل.»",reply:"«الوقت الإضافي وحده مش هيحل نسيان التعليمات.»",score:0,trust:-.08,fact:"زيادة الوقت وحدها لا تفسر صعوبة الاحتفاظ بتعليمات متعددة."}
  ],
  schoolReport:"المدرسة تصف مشاركة شفوية وفهمًا أفضل مع الصور، وصعوبة نسبية في التعليمات المتتابعة والكتابة الطويلة؛ لا توجد نتيجة تقييم معياري ضمن هذه المحاكاة.",
  childLow:"آدم يقفل الكراسة ويقول: «كل ما تسألوني خلصت ولا لأ، بحس إني متأخر».",
  childHigh:"آدم يشير إلى المسألة المصورة: «لما أشوف أول خطوة قدامي بعرف أكمل».",
  childRecall:"آدم فاكر إنك بدأتي من الحاجة اللي بيعرف يعملها، وبيستنى هل هتطلبي منه يثبت نفسه ولا تفتحي معه خطوة صغيرة.",
  perspectiveDifference:"الأم تلاحظ التعثر في الواجب المنزلي، والمدرسة ترى مشاركة شفوية جيدة مع تعثر في التعليمات المتعددة والكتابة؛ نحتاج مقارنة مهام وسياقات.",
  endings:{
   collaborative:{title:"مسار: دعم وظيفي قابل للقياس",body:"اتفقتم على خطوة بدء صغيرة وتعليمات مقسمة ووسائل بصرية، مع متابعة المدرسة لنوع المهمة لا وصف الطفل. إذا استمرت الصعوبات، يلزم تقييم نمائي وتعليمي مناسب يشمل السمع والبصر والنوم والتعلم حسب التاريخ."},
   cautious:{title:"مسار: لا نعرف بعد أين يبدأ التعثر",body:"الملاحظات لا تكفي لتحديد إن كانت الصعوبة في الفهم أو البدء أو الكتابة أو تنظيم الخطوات. نحتاج عينات مهام ومقارنة بين البيت والمدرسة قبل أي استنتاج."},
   repair:{title:"مسار: تخفيف الضغط وإعادة التعاون",body:"آدم بدأ يربط الواجب بالشعور بالتأخر. نعيد بناء التعاون مع الأسرة، ونقسم المهمة إلى خطوة واحدة، ونراجع أثر الدعم بدل زيادة الضغط أو اللوم."},
   mixed:{title:"مسار: الأداء يتغير بحسب نوع المهمة",body:"تختلف ملاحظات المنزل والمدرسة حسب شكل التعليمات والكتابة والوسائل البصرية. هذه معلومة مهمة وليست تناقضًا؛ نجمع أمثلة من كل بيئة ونبني دعمًا قابلًا للمراجعة."}
  }
 },
 {
  parentOpening:"ماما ليلى تقول: «بقالها فترة بتصحى بالليل وتنده عليا. ساعات تقول سمعت صوت في الصالة، وأنا ساعات أكون مرهقة وبقول لها مفيش حاجة».",
  parentOptions:[
   {text:"«احكيلي عن روتين النوم: المعاد، اللي بيحصل قبل السرير، وقت الاستيقاظ، وإيه اللي بتقوله أو تسمعه بالضبط؟»",reply:"«بتنام متأخر لما نرجع من عند جدتها، وفي ليالي تانية تصحى حتى لو اليوم هادي.»",coach:"طلبتِ وصفًا زمنيًا وروتينًا بدل تفسير الصوت أو الخوف مسبقًا.",score:1,trust:.13,fact:"ميعاد النوم يتغير بعد زيارة الجدة، والاستيقاظ يحدث أحيانًا حتى في الأيام الهادئة."},
   {text:"«ده خوف ظلام طبيعي، سيبي نور خافت وخلاص.»",reply:"«النور بيساعد أحيانًا، لكن هي بتصحى في ليالي تانية برضه.»",coach:"حل واحد لا يفسر اختلاف الليالي؛ نحتاج توقيتًا وأعراضًا وعوامل بيئية وصحية.",score:.2,trust:-.04,fact:"النور الخافت يساعد أحيانًا لكنه لا يوقف الاستيقاظ دائمًا."},
   {text:"«ما تروحيش لها لما تصحى عشان ما تتعودش.»",reply:"«بس ساعات بتكون مرعوبة ومش عارفة ترجع تنام.»",coach:"تجاهل الضيق من غير تقييم أو فهم قد يزيد الخوف. نحتاج استجابة آمنة وروتينًا ثابتًا.",score:0,trust:-.13,fact:"الأم تصف ليالي يظهر فيها ضيق شديد عند الاستيقاظ."}
  ],
  parentFeelingPrompt:"ماما تقول: «أنا محرومة من النوم، وبقيت متوترة لما أسمعها بتناديني. أوقات أقول لها كفاية دلع، وبعدها أندم».",
  parentFeelingOptions:[
   {text:"«قلة النوم بتضغط على الكل. إيه اللي تقدري تعمليه بهدوء وقت ما تصحى، وإيه اللي محتاجة دعم فيه؟»",reply:"«ممكن أتفق مع أبوها نتبادل الليالي، ونثبت وقت النوم بدل ما كل يوم شكل».",coach:"اعترفتي بإرهاق الأم وطلبتِ حلًا عمليًا دون لومها أو تجاهل حاجة الطفلة.",score:1,trust:.13,fact:"الأم تحتاج دعمًا في تناوب الرعاية وتثبيت الروتين."},
   {text:"«لازم تكوني ثابتة وما تضعفيش لما تعيط.»",reply:"«الثبات صعب لما تكون خايفة فعلًا.»",coach:"الثبات مهم، لكنه يحتاج فهمًا واستجابة مطمئنة لا قسوة أو إهمالًا.",score:.25,trust:-.05,fact:"الأم تجد صعوبة في الاستجابة المتوازنة وقت خوف ليلى."},
   {text:"«سيبيها تنام جنبك كل ليلة وخلاص.»",reply:"«ده بيخليني ماعرفش أنام، وهي نفسها بتصحى بعدها.»",coach:"حل واحد لا يناسب كل الأسرة ولا يعالج سبب الاستيقاظ؛ اتفقوا على روتين قابل للتجربة.",score:.2,trust:-.04,fact:"النوم بجوار الأم لم يحل كل الاستيقاظ ويؤثر على نوم الأسرة."}
  ],
  schoolConsentPrompt:"ماما تقول: «المعلمة قالت إن ليلى ساعات تبقى نعسانة الصبح، بس مش عارفة إذا ده بسبب النوم ولا حاجة تانية».",
  schoolPermissionOptions:[
   {text:"«بموافقتك نسأل عن النعاس والمشاركة في أوقات مختلفة، ونشارك الحد الأدنى من المعلومات اللازمة من غير تفاصيل البيت».",reply:"«موافقة، يمكن نعرف إذا ده بيأثر على يومها الدراسي».",score:1,trust:.12,consent:true,fact:"الأم وافقت على جمع وصف مدرسي للنعاس والأداء النهاري."},
   {text:"«هقول للمدرسة إنها عندها فوبيا من النوم.»",reply:"«مش عايزة حد يسميها بحاجة قبل ما نفهم.»",score:0,trust:-.13,consent:false,fact:"الأم ترفض وضع تسمية قبل التقييم."},
   {text:"«مش لازم نسأل المدرسة، دي مشكلة بيت.»",reply:"«بس النعاس بيظهر عندهم كمان.»",score:.1,trust:-.04,consent:false,fact:"الأم تشير إلى أثر محتمل في المدرسة أيضًا."}
  ],
  teacherPrompt:"المعلمة تقول: «ليلى بتشارك كويس في أول اليوم، لكن بعد الفسحة في أيام معينة بتبقى مرهقة وتطلب تشرب مياه أو ترتاح. ده مش كل يوم».",
  teacherOptions:[
   {text:"«ممكن تسجلي وقت التعب والنشاط السابق ومدى مشاركتها، من غير افتراض إنه بسبب النوم؟»",reply:"«هسجل الأيام والأنشطة، وهلاحظ هل التعب بيتكرر مع حصص معينة أو بعد يوم مختلف».",score:1,trust:.1,fact:"المدرسة تلاحظ تفاوتًا في التعب بعد الفسحة في بعض الأيام؛ لا يوجد سبب مؤكد."},
   {text:"«هل هي بتنام في الفصل بسبب خوف الليل؟»",reply:"«ما عنديش معلومات عن الليل، أقدر أوصف اللي بشوفه بس.»",score:.2,trust:-.02,fact:"المعلمة لا تعرف تفاصيل الليل، وملاحظتها تقتصر على النهار."},
   {text:"«خليها تنام في الفصل لو تعبت.»",reply:"«لازم نفهم سبب التعب ونراعي مشاركتها وسلامتها.»",score:0,trust:-.08,fact:"المدرسة تحتاج خطة دعم وملاحظة لا مجرد السماح بالنوم أثناء الدرس."}
  ],
  schoolReport:"المدرسة تلاحظ مشاركة جيدة صباحًا وتعبًا متقطعًا بعد الفسحة؛ لا تعرف تفاصيل الليل ولا تستطيع تفسير سبب التعب.",
  childLow:"ليلى تهمس: «لما أصحى لوحدي، بخاف أنده ومحدش يسمعني».",
  childHigh:"ليلى تقول: «مش كل ليلة بخاف. أكتر حاجة بتضايقني إني مش عارفة مين صاحي في البيت».",
  childRecall:"ليلى فاكرة إنك ما قلتيش إن الصوت خيال أو حقيقة؛ بتختبر هل هتصدقي وصفها من غير ما تزرعي تفسيرًا.",
  perspectiveDifference:"الأم تصف الاستيقاظ والروتين المتغير، والطفلة تصف الخوف من البقاء وحدها، والمدرسة ترى تعبًا نهاريًا متقطعًا؛ نحتاج ربط الأوقات لا افتراض سبب واحد.",
  endings:{
   collaborative:{title:"مسار: روتين آمن وملاحظة مشتركة",body:"اتفقتم على استجابة هادئة وروتين نوم يمكن تجربته، وتسجيل الاستيقاظ والتعب النهاري. استمرار الأعراض أو تأثيرها على الصحة يستدعي مراجعة طبيب الأطفال وتقييمًا مناسبًا دون افتراض أن السبب نفسي وحده."},
   cautious:{title:"مسار: نحتاج يوميات أوضح",body:"لا تزال أوقات الاستيقاظ والأصوات والتعب النهاري غير موثقة بما يكفي. نبدأ بسجل بسيط للنوم والأعراض والروتين، ونراجع أي عوامل بيئية أو صحية."},
   repair:{title:"مسار: دعم الأم والطفلة معًا",body:"إرهاق الأم وخوف ليلى يحتاجان مساحة بلا لوم. نضع خطة ليلية يمكن للأسرة تحملها، ونراجع ما إذا كانت الطفلة تشعر بالأمان عند الاستيقاظ."},
   mixed:{title:"مسار: الليل والنهار يقدمان معلومات مختلفة",body:"تصف الطفلة خوفًا وقت الاستيقاظ، بينما المدرسة ترى تعبًا في أوقات معينة. نحتاج توقيتًا وملاحظة منظمة ومراجعة صحية عند الحاجة قبل تفسير العلاقة."}
  }
 },
 {
  parentOpening:"ماما نور تقول: «نور شاطرة، بس قبل الامتحان بيوم بتقعد تراجع الإجابة كتير، وتصحى تقول بطنها بتوجعها. أنا بسألها عن الدرجة عشان أطمن عليها».",
  parentOptions:[
   {text:"«إيه اللي بيحصل قبل الامتحان وبعده؟ وإيه معنى الدرجة بالنسبة لنور؟ وهل الألم بيظهر خارج أيام الامتحان؟»",reply:"«بتراجع كل سؤال، وبتخاف أزعل لو نقصت. الوجع حصل يوم جمعة كمان مرة.»",coach:"استكشفتي أثر التوقعات والتوقيت والأعراض خارج الامتحان، ولم تختزلي الألم في القلق.",score:1,trust:.13,fact:"نور تخشى خيبة أمل الأسرة، ويُذكر ألم بالبطن خارج أيام الامتحان أيضًا."},
   {text:"«دي طبيعة المتفوقين، خليكي فخورة بيها.»",reply:"«أنا فخورة، بس هي بتعيط لو نقصت درجة.»",coach:"المدح لا يكفي لفهم الضيق والأثر الوظيفي، وقد يترك الخوف من الخطأ دون استكشاف.",score:.2,trust:-.03,fact:"الأم فخورة بأداء نور لكنها تلاحظ بكاءً عند نقص الدرجات."},
   {text:"«لازم تقللي ضغطك عليها.»",reply:"«أنا مش قصدي أضغط، بس مش عارفة أساعدها إزاي.»",coach:"قد يكون للرسائل الأسرية دور، لكن اللوم لا يساعد. اسألي عن العبارات والمواقف الفعلية.",score:0,trust:-.12,fact:"الأم تشعر بالحيرة حول كيفية دعم نور دون زيادة الضغط."}
  ],
  parentFeelingPrompt:"ماما تقول: «أنا كمان كنت متفوقة، وبحب أشوفها تنجح. يمكن بسأل عن الدرجة بسرعة قبل ما أسألها كانت عاملة إيه».",
  parentFeelingOptions:[
   {text:"«إيه السؤال اللي ممكن يخليها تحس إنك مهتمة بتجربتها ومجهودها قبل النتيجة؟»",reply:"«ممكن أسألها كان الامتحان عامل إيه وإيه أصعب سؤال، من غير ما أبدأ بكام؟»",coach:"ساعدتي الأم تختار تغييرًا محددًا وقابلًا للتجربة دون إنكار قيمة التعليم لديها.",score:1,trust:.12,fact:"الأم مستعدة أن تبدأ بالسؤال عن تجربة نور ومجهودها قبل الدرجة."},
   {text:"«ما تسأليهاش عن المدرسة خالص.»",reply:"«بس عايزة أتابعها وأفهم احتياجها.»",coach:"المنع الكامل لا يحقق تواصلًا متوازنًا؛ يمكن السؤال بطريقة تركز على التجربة لا الرقم.",score:.25,trust:-.04,fact:"الأم تريد متابعة المدرسة لكنها منفتحة على تغيير طريقة السؤال."},
   {text:"«قولي لها إن الدرجة مش مهمة أبدًا.»",reply:"«هي عارفة إن التعليم مهم عندنا، ومش هتصدق الكلام ده.»",coach:"إنكار قيمة مهمة للأسرة قد لا يكون صادقًا؛ الأفضل فصل قيمة الطفلة عن النتيجة.",score:.1,trust:-.05,fact:"التعليم قيمة مهمة للأسرة، والحاجة هي تخفيف ربط القيمة الشخصية بالدرجات."}
  ],
  schoolConsentPrompt:"ماما تقول: «أنا موافقة نسأل المدرسة، بس مش عايزة نور تحس إن كل الناس بتراقبها».",
  schoolPermissionOptions:[
   {text:"«هنطلب موافقتك ونحدد أسئلة قليلة عن المواقف والمشاركة والتوتر، ونشارك الحد الضروري فقط. هنحافظ على خصوصيتها».",reply:"«موافقة. خلوا الكلام عملي ومن غير ما يتقال قدام زميلاتها».",score:1,trust:.13,consent:true,fact:"الأم وافقت على تواصل محدود وسري مع المدرسة."},
   {text:"«هطلب من المعلمة تديها امتحانات أصعب عشان تتعود.»",reply:"«هي أصلًا مضغوطة، مش عايزة نزود عليها.»",score:0,trust:-.12,consent:false,fact:"الأم ترفض زيادة الضغط أو استخدام اختبارات أصعب دون تقييم."},
   {text:"«هشارك المعلمة كل كلام نور عن خوفها.»",reply:"«عايزة نحدد إيه اللي فعلاً محتاجين نقوله.»",score:.2,trust:-.06,consent:false,fact:"الأم تطلب تحديد المعلومات الضرورية قبل مشاركتها."}
  ],
  teacherPrompt:"المعلمة تقول: «نور بتجاوب صح غالبًا، لكنها تمسح إجاباتها وتعيد كتابتها. في الاختبارات الشفهية بتشارك، لكن في الورقة بتطلب تتأكد من المطلوب أكثر من مرة».",
  teacherOptions:[
   {text:"«ممكن نسجل كم مرة تراجع الإجابة، ووقت التسليم، وإيه نوع السؤال اللي بيزود التردد؟ وسجلي كمان المواقف اللي تجاوب فيها بثقة».",reply:"«هلاحظ النمط من غير ما أنبهها قدام الفصل، وأشوف هل ده مرتبط بنوع سؤال أو وقت معين».",score:1,trust:.1,fact:"المعلمة تلاحظ إعادة مراجعة الإجابات وطلب التأكد، مع مشاركة أفضل شفهيًا."},
   {text:"«هل شايفة إنها عندها وسواس؟»",reply:"«مش هقدر أحدد ده، أقدر أوصف السلوك فقط.»",score:.15,trust:-.03,fact:"المعلمة لا تستطيع استنتاج تشخيص من الملاحظة."},
   {text:"«قولي لها إن لازم تسلم أول ما تخلص.»",reply:"«ده ممكن يزود توترها؛ محتاجة نفهم إيه اللي مخوفها من التسليم.»",score:0,trust:-.08,fact:"الضغط على التسليم السريع قد يزيد التوتر ولا يوضح سبب المراجعة."}
  ],
  schoolReport:"المدرسة تلاحظ دقة الإجابات غالبًا مع مراجعة متكررة وطلب تأكيد، ومشاركة شفوية أفضل؛ أثر ذلك على الوقت والدرجات يحتاج بيانات.",
  childLow:"نور تنظر إلى الورقة وتقول: «لو غلطت في سؤال، بحس إن الامتحان كله ضاع».",
  childHigh:"نور تقول: «أنا عايزة أكون متأكدة، بس لما أراجع كتير الوقت بيخلص».",
  childRecall:"نور فاكرة إنك ما وعدتيهاش إنها هتجيب الدرجة النهائية؛ هي بتراقب هل هتسمعي خوفها من غير طمأنة فارغة.",
  perspectiveDifference:"الأم ترى طالبة مجتهدة وتقلق من الدرجات، والطفلة تخشى خيبة الأمل، والمدرسة تلاحظ مراجعة متكررة؛ نحتاج تقدير الأثر اليومي ومتابعة ألم البطن.",
  endings:{
   collaborative:{title:"مسار: نجاح بلا شرط الكمال",body:"اتفقتم على معيار مراجعة واقعي، وفترات راحة، ورسالة أسرية تركز على المجهود، مع متابعة المدرسة للتردد دون لفت نظر. الألم المتكرر يحتاج مراجعة صحية، واستمرار التوتر المؤثر يستدعي تقييمًا متخصصًا."},
   cautious:{title:"مسار: نحتاج فهم أثر التوتر",body:"المعلومات توضح خوفًا من الخطأ ومراجعة متكررة، لكن لا تكفي لمعرفة المدة والشدة والأثر أو أسباب الألم. نحتاج متابعة منظمة ومعلومات من نور والأسرة والمدرسة."},
   repair:{title:"مسار: تخفيف الضغط وإعادة الثقة",body:"نور لا تحتاج وعودًا بالدرجة؛ تحتاج أن يُسمع خوفها وأن تُفصل قيمتها عن النتيجة. نبدأ برسالة أسرية داعمة وخطوة صغيرة قابلة للتجربة."},
   mixed:{title:"مسار: الطفلة والأسرة والمدرسة ترى جوانب مختلفة",body:"تفوق نور لا ينفي ضيقها، وقلق الأسرة لا يفسر وحده ألم البطن. ندمج الأداء والمشاعر والتوقيت والأثر الجسدي قبل أي صياغة للحالة."}
  }
 }
];
const SPEECH_CASES = [
  {
    id:'expressive',
    n:'سليم',
    age:'٤ سنين',
    model:'selim',
    adultModel:'parent',
    diagnosis:'تأخر نمو اللغة التعبيرية (Expressive Language Delay)',
    complaint:'الأم: «سليم فاهم كل كلامنا وبيرد بالإشارة، بس كلامه لسه كلمات مفردة ومش بيعمل جمل زي اللي في سنه».',
    history:'السمع طبيعي حسب فحص مبدئي، بيستخدم ~١٢ كلمة مفردة مع إشارات واضحة، ومفيش تاريخ تأخر حركي.',
    target:'توسيع المفردات الوظيفية، ربط كلمتين (فعل + مفعول)، وتقليل الاعتماد على التسميع القسري.',
    scenes:[
      {
        title:'١. الاستقبال وقياس الفهم السمعي',
        domain:'الاستقبال اللغوي',
        from:'سليم',
        intro:'سليم قاعد جنب مامته وبيبص على بطاقات التسمية على الترابيزة. ماما بتقوله: «قول للدكتورة اسمك إيه يلا!».',
        prompt:'إزاي تبدأي التقييم اللغوي من غير ضغط كلامي مباشر؟',
        options:[
          {text:'«خليه براحته يا ماما. بص يا سليم، فين العربية؟ حطها جوه العلبة.» (اختبار فهم عبر أمر بسيط)',reply:'سليم يمد إيده بهدوء وياخد العربية ويحطها جوه العلبة ويبصلك.',coach:'ممتاز: قِستي الاستقبال اللغوي بأمر عملي من خطوتين قبل ما تطلبي كلام تعبيري.',trust:.15,emotion:'curious',gesture:'lean_forward',speech:'حاضر.'},
          {text:'«قولّي: اسمي سليم، وعندي أربع سنين.»',reply:'سليم يلف وشه ناحية مامته ويسكت.',coach:'طلب الترديد المباشر في بداية الجلسة بيزود المقاومة عند أطفال التأخر التعبيري.',trust:-.12,emotion:'hesitant',gesture:'look_away',speech:''},
          {text:'«هو مش بيتكلم خالص ولا إيه؟»',reply:'الأم: «لأ بيتكلم كلمات بس لما يكون مرتاح».',coach:'توجيه السؤال عن الطفل في وجوده بصيغة سلبية يقلل الألفة.',trust:-.08,emotion:'worried',gesture:'still',speech:''}
        ]
      },
      {
        title:'٢. التوسيع اللغوي (Language Expansion)',
        domain:'التعبير والجمل',
        from:'سليم',
        intro:'سليم مسك مجسم الأرنب وشاور عليه وقال بصوت واضح: «أرنب».',
        prompt:'إيه أنسب استجابة تخاطبية (Expansion / Modeling) بعد كلمته؟',
        options:[
          {text:'«آه! أرنب أبيض… أرنب بياكل! تحب الأرنب ينط؟»',reply:'سليم يبتسم ويحرك الأرنب لفوق ويقول: «أرنب… نط!»',coach:'نموذج مثالي للتوسيع (Expansion): قبلتِ كلمته وأضفتِ كلمة وظيفية جديدة في جملة قصيرة.',trust:.16,emotion:'relieved',gesture:'open_hands',speech:'أرنب… نط!'},
          {text:'«لأ قول جملة كاملة: هذا أرنب أبيض كبير.»',reply:'سليم يسيب الأرنب ويرجع للكرسي.',coach:'التصحيح الأكاديمي الطويل يفوق قدرته التعبيرية الحالية ويوقف التفاعل.',trust:-.14,emotion:'frustrated',gesture:'lean_back',speech:''},
          {text:'«شاطر! قول أرنب تاني خمس مرات.»',reply:'سليم يقول: «أرنب» مرة واحدة ويبص بعيد.',coach:'التكرار الميكانيكي ما بيبنيش لغة وظيفية في السياق.',trust:-.05,emotion:'neutral',gesture:'look_away',speech:'أرنب.'}
        ]
      },
      {
        title:'٣. إشراك الأم في خطة البيت',
        domain:'إرشاد الأسرة',
        from:'ماما سليم',
        intro:'الأم بتسأل: «أنا بنفّذ له كل طلباته أول ما يشاور عشان ما يعيطش. أوقف الإشارة خالص؟»',
        prompt:'هتوجّهي الأم إزاي بأسلوب عملي؟',
        options:[
          {text:'«لأ ما تمنعيش الإشارة؛ قدّمي له اختيارين قدام عينه واسأليه: عايز مية ولا لبن؟ واستني ٥ ثواني بنموذج واضح.»',reply:'الأم: «فهمت، يعني أدي له فرصة يسمع الكلمة ويربطها بالاختيار من غير ما أحرمه.»',coach:'استراتيجية الاختيارات والانتظار المتوقع (Expectant Waiting) من أنجح أساليب التأهيل المنزلي.',trust:.15,emotion:'relieved',gesture:'nod',speech:'فهمت يا دكتورة، هجرب ده في البيت.'}
        ]
      }
    ]
  },
  {
    id:'articulation',
    n:'مريم',
    age:'٥ سنين',
    model:'mariam',
    adultModel:'parent',
    diagnosis:'إبدال وتشويه أصوات الكلام (لدغة الراء والسين)',
    complaint:'الأم: «مريم كلامها مفهوم بس بتبدّل الراء لام (تقول لمّان بدل رمّان) والسين ثاء، وأصحابها في الحضانة بيقلدوها».',
    history:'الأسنان وسقف الحلق واللسان سليمين مبدئياً؛ الملاحظة تتركز على موضع طرف اللسان وتدفق الهواء.',
    target:'تقييم قابلية الاستثارة الصوتية (Stimulability) وتدريب مخرج الصوت بالتدرج دون ضغط.',
    scenes:[
      {
        title:'١. فحص الاستثارة الصوتية (Stimulability)',
        domain:'مخارج الحروف',
        from:'مريم',
        intro:'مريم بتبص على لوحة مخارج الحروف وبتقولك: «أنا بقول ثعلب وثمكة صح، بس ماما بتقولي غلط».',
        prompt:'هتعملي تقييم الاستثارة لمخرج السين (/س/) إزاي؟',
        options:[
          {text:'«تعالي نقرب من المراية ونبص على طرف اللسان: نخليه جوه ورا السنان ونطلع هوا خفيف زي صوت التعبان… سسس.»',reply:'مريم تركز في الكاميرا وتجرب: «ث… سسس!»',coach:'ربط المخرج بحركة مرئية وصوت حسي (التعبان) هو أساس تقييم الاستثارة الصوتية.',trust:.15,emotion:'curious',gesture:'lean_forward',speech:'ث… سسس!'},
          {text:'«إنتِ بتطلعي لسانك بره السنان وده غلط، اقفيلي بؤك كويس.»',reply:'مريم تضم شفايفها وتقول: «مش عايزة أقولها».',coach:'النقد المباشر من غير توضيح الموضع الصحيح بيزود الخجل.',trust:-.12,emotion:'frustrated',gesture:'look_away',speech:'مش عايزة أقولها.'}
        ]
      },
      {
        title:'٢. التمييز السمعي قبل الإنتاج',
        domain:'التمييز السمعي',
        from:'مريم',
        intro:'مريم لسه بتخلط بين «رمان» و«لمان» في الكلام العفوي.',
        prompt:'إيه الخطوة الإكلينيكية الصح قبل التثبيت في جمل؟',
        options:[
          {text:'«أنا هقول الكلمة، ولو سمعتيها بالراء الصح ارفعي البطاقة؛ لو سمعتيها باللام نصلحها سوا: لمّان… رمّان.»',reply:'مريم تضحك وترفع البطاقة عند «رمّان»: «دي الصح!»',coach:'التمييز السمعي (Auditory Discrimination) خطوة أساسية قبل الانتقال من الصوت المفرد للكلمة والجملة.',trust:.16,emotion:'relieved',gesture:'nod',speech:'دي الصح!'}
        ]
      }
    ]
  },
  {
    id:'fluency',
    n:'يوسف',
    age:'٦ سنين',
    model:'youssef',
    adultModel:'father',
    diagnosis:'اضطراب الطلاقة المبكر / التلعثم (Early Stuttering)',
    complaint:'الأب: «يوسف بقى له ٤ شهور بيقف أو يكرر أول الكلمة لما يتحمس: بـ بـ بـ بابا، وأنا بقوله خد نفسك وقولها تاني».',
    history:'بدأ التلعثم تدريجياً مع دخول المدرسة؛ يزداد مع الاستعجال والمقاطعة ويقل أثناء الغناء واللعب الهادئ.',
    target:'تقييم نوع عدم الطلاقة، تقليل الضغط الزمني، وتدريب الأسرة على الحديث البطيء المريح.',
    scenes:[
      {
        title:'١. التفاعل أثناء لحظة التلعثم',
        domain:'الطلاقة الكلامية',
        from:'يوسف',
        intro:'يوسف متحمس يحكي عن القصة المصورة وبيقول: «و بـ بـ بـ بعدين الـ الـ أسد جري!»',
        prompt:'رد فعلك الإكلينيكي وإنتِ بتسمعيه؟',
        options:[
          {text:'(تفضلّي بصّاله بهدوء وبنفس التعبيرات الدافية لحد ما يخلص جملته، وبعدها تردي بإيقاع أهدى): «واو… الأسد جري بسرعة!»',reply:'يوسف ياخد نفسه ويكمل براحة: «أيوة، واستخبى ورا الشجرة».',coach:'عدم مقاطعة الطفل أو إكمال الكلمة بدلاً منه مع الحفاظ على التواصل البصري الهادئ يقلل التوتر الثانوي.',trust:.16,emotion:'relieved',gesture:'open_hands',speech:'أيوة، واستخبى ورا الشجرة.'},
          {text:'«استنى يا يوسف، خد نفس عميق وابدأ الجملة من الأول بالراحة.»',reply:'يوسف يبص للأرض ويسكت شوية: «نسيت كنت هقول إيه».',coach:'إيقاف الطفل وإعادته للجملة بيلفت انتباهه للخلل ويزود القلق الكلامي.',trust:-.14,emotion:'worried',gesture:'look_away',speech:'نسيت كنت هقول إيه.'}
        ]
      },
      {
        title:'٢. تعديل بيئة التواصل مع الأب',
        domain:'إرشاد الأسرة',
        from:'بابا يوسف',
        intro:'الأب: «يعني لما يتأتأ ما أقولوش قولها بالراحة؟ طب أساعده إزاي؟»',
        prompt:'هتشرحي للأب إزاي يعدّل إيقاع الحوار في البيت؟',
        options:[
          {text:'«بدل ما تطلب منه يبطّأ، إنت اللي تبطّأ كلامك وتسيب ثانية صمت قبل ما ترد، وما تقطعوش وقت الكلام.»',reply:'الأب: «يعني أكون أنا النموذج الهادئ قدامه من غير ما أعلق على كلامه.»',coach:'تقليل سرعة كلام الأهل (Speech Rate Reduction) ووقت الانتظار أكثر فاعلية من توجيه أوامر مباشرة للطفل.',trust:.15,emotion:'calm',gesture:'nod',speech:'يعني أكون أنا النموذج الهادئ قدامه.'}
        ]
      }
    ]
  },
  {
    id:'receptive',
    n:'آدم',
    age:'٧ سنين',
    model:'youssef',
    adultModel:'father',
    diagnosis:'صعوبة الفهم السمعي وتنفيذ التعليمات المركبة',
    complaint:'الأب: «آدم بينفذ أول جزء من الطلب وينسى الباقي في المدرسة والبيت».',
    history:'السمع الطرفي سليم؛ التحدي يظهر في الذاكرة السمعية العاملة والتعليمات متعددة الخطوات.',
    target:'تقييم طول الجملة المستقبلة، استخدام الدعم البصري، وتدريب التسلسل.',
    scenes:[
      {
        title:'١. قياس سعة الفهم السمعي',
        domain:'الاستقبال والذاكرة',
        from:'آدم',
        intro:'آدم مستعد قدام البطاقات والسبورة.',
        prompt:'هتختبري سعة التعليمات بالتدرج إزاي؟',
        options:[
          {text:'«نبدأ بأمر من خطوتين واضحتين: شاور على القلم الأحمر وبعدين حط المكعب في الطبق.»',reply:'آدم ينفذ الخطوتين بدقة وبثقة.',coach:'التدرج من خطوتين لثلاث خطوات يحدد بالضبط سقف الذاكرة السمعية دون إحباط.',trust:.14,emotion:'curious',gesture:'nod',speech:'عملتها!'}
        ]
      }
    ]
  },
  {
    id:'voice',
    n:'ليلى',
    age:'٥ سنين',
    model:'mariam',
    adultModel:'parent',
    diagnosis:'بحة صوتية وإجهاد صوتي وظيفي (Pediatric Voice Hygiene)',
    complaint:'الأم: «صوت ليلى مبحوح بقاله ٣ أسابيع عشان بتزعق كتير وقت اللعب مع إخواتها».',
    history:'البحة تزيد آخر اليوم وتتحسن صباحاً؛ مهمة الأخصائية توجيه العادات الصوتية مع التوصية بفحص حنجرة (ENT) لاستبعاد أي سبب عضوي.',
    target:'فحص كفاءة النفس، تدريب الصوت المريح، وإحالة طبية للأنف والأذن عند استمرار البحة.',
    scenes:[
      {
        title:'١. التقييم الأولي والإحالة الطبية',
        domain:'الصوت والرنين',
        from:'ماما ليلى',
        intro:'الأم: «هو الصوت المبحوح ده محتاج تمارين تخاطب وبس؟»',
        prompt:'إيه الرد الإكلينيكي المسؤول؟',
        options:[
          {text:'«لما البحة تكمل أكتر من أسبوعين، لازم الأول فحص طبيب أنف وأذن وحنجرة (ENT) نطمن على الأحبال الصوتية، وبالتوازي نبدأ برنامج راحة وصحة صوتية.»',reply:'الأم: «تمام جداً، هحجز مع دكتور الأنف والأذن ونكمل معاكم».',coach:'ممتاز: القاعدة الذهبية في اضطرابات الصوت هي التقييم الحنجري الطبي قبل التدخل الصوتي المكثف.',trust:.16,emotion:'relieved',gesture:'nod',speech:'تمام جداً، هحجز مع دكتور الأنف والأذن.'}
        ]
      }
    ]
  }
];

const BADGES=[
 {id:'eyes',icon:'👁️',title:'عين الملاحظة',desc:'ميّزتِ بين الوصف والتفسير.'},
 {id:'listening',icon:'👂',title:'أذن الاستماع',desc:'أعطيتِ مساحة للطفل والأسرة.'},
 {id:'safe',icon:'💚',title:'مساحة آمنة',desc:'حافظتِ على الاختيار والهدوء.'},
 {id:'repair',icon:'🧩',title:'شجاعة الإصلاح',desc:'حاولتِ إصلاح تواصل صعب.'},
 {id:'play',icon:'🧸',title:'اختيار اللعب',desc:'استخدمتِ اللعب كمدخل للتواصل.'},
 {id:'plan',icon:'🗺️',title:'خطة قابلة للمراجعة',desc:'رتبتِ خطوات متابعة واضحة.'}
];
const STAGE_GOALS=[
 ['لاحظي من غير ما تفسري','اختاري مدخلًا آمنًا','اتبعي معنى اللعب','افهمي الشكوى والسياق','اسمعي وجهة نظر الأسرة','رتبي خطوة متابعة قابلة للمراجعة'],
 ['صفي السلوك كما هو','افتحي مساحة من غير حكم','اسألي عن الموقف المحدد','افصلي الشعور عن السلوك','اسمعي احتياج الأم والطفلة','اختاري دعمًا واقعيًا'],
 ['اقبلي الصمت والإشارة','اختاري وسيلة تواصل مريحة','اتبعي اهتمام الطفل','افهمي اختلاف السياقات','اجمعي معلومات من أكثر من مصدر','راجعي خطة دعم غير ضاغطة'],
 ['ابدئي من نقاط القوة','قسّمي المهمة لخطوات','قارني بين المواقف','اسألي عن النوم والصحة','اجمعي ملاحظات الأسرة والمدرسة','جربي دعمًا يمكن مراجعته'],
 ['استقبلي الخوف باحترام','تحققي من البيئة بهدوء','افهمي روتين النوم','استكشفي أحداث النهار','اسمعي الأسرة وأثر المشكلة','اتفقي على خطوة آمنة'],
 ['افهمي معنى الخطأ','استكشفي معيار الإجابة','خدي الشكوى الجسدية بجد','وازني المذاكرة والراحة','افهمي رسائل الأسرة','خططي للامتحان دون ضغط']
];
const CASE_PLANS=[
 ['نوثّق توقيت الشكوى ونستكمل التقييم الطبي عند الحاجة.','نتفق مع الأسرة والحضانة على وداع واضح وشخص استقبال ثابت.','نراجع التجربة بعد فترة ونسأل عن الخطوة اللي ساعدت.'],
 ['نفهم المواقف التي تحتاج فيها مريم وقتًا خاصًا مع أمها.','نتفق على وقت قصير ثابت يجمع مريم وأمها من غير لوم.','نراجع احتياج الأسرة وما تغيّر في الروتين.'],
 ['نجمع وصف التواصل من البيت والحضانة ومن أكثر من مصدر.','نتفق على بدائل تواصل لا تضغط على يوسف ليتكلم أمام الجميع.','نراجع أثر التغييرات مع مختص مؤهل ومن غير تشخيص مسبق.'],
 ['نجرب ورقة تعليمات قصيرة ومقسمة، مع راحة حركة متفق عليها.','نجمع أمثلة من البيت والمدرسة عن الأوقات التي تسهل فيها المهمة أو تصعب.','نراجع النوم والصحة ونتفق على تقييم متخصص إذا استمرت الصعوبات.'],
 ['نسجل أوقات النوم والاستيقاظ والأثر على نشاط ليلى نهارًا.','نجرب روتينًا مسائيًا تختاره ليلى مع دعم الأسرة وفحص البيئة.','نراجع الاستجابة ونطلب تقييمًا طبيًا/متخصصًا إذا استمر اضطراب النوم.'],
 ['نجهز أدوات الامتحان ونقسم المراجعة إلى فترات مناسبة.','نتفق على طريقة للتعامل مع السؤال الصعب ورسائل أسرية تشجع المحاولة.','نراجع التوتر والألم بعد الامتحان ونطلب تقييمًا إذا استمر الأثر.']
];
const PLAN_MIXES=[[2,0,1],[1,2,0],[2,1,0],[1,0,2],[2,0,1],[1,2,0]];
let gameProfile={xp:0,badges:[],caseBest:{}};
try{
 const saved=JSON.parse(localStorage.getItem('clinic3')||'{}');
 if(saved&&typeof saved==='object'&&!Array.isArray(saved))done=saved;
 const profile=JSON.parse(localStorage.getItem('clinicGameProfileV1')||'{}');
 if(profile&&typeof profile==='object')gameProfile={
  xp:Number.isFinite(profile.xp)?Math.max(0,profile.xp):0,
  badges:Array.isArray(profile.badges)?profile.badges.filter(id=>BADGES.some(b=>b.id===id)):[],
  caseBest:profile.caseBest&&typeof profile.caseBest==='object'?profile.caseBest:{}
 };
}catch{}
function saveGame(){try{localStorage.setItem('clinic3',JSON.stringify(done));localStorage.setItem('clinicGameProfileV1',JSON.stringify(gameProfile))}catch{}}
function isUnlocked(k){return k===0||!!done[k-1]||freeMode}
function updateJourney(){
 const totalStages=CASES.reduce((n,item)=>n+item.scenes.length,0);
 const completed=CASES.reduce((n,item,k)=>n+(done[k]?item.scenes.length:0),0);
 const current=c&&!done[cur]?Math.min(i+1,c.scenes.length):0;
 const total=Math.min(totalStages,completed+current);
 const label=$('journeyLabel'),fill=$('journeyFill'),goal=$('stageGoal');
 if(label)label.textContent=total+' / '+totalStages+' مرحلة';
 if(fill)fill.style.width=(totalStages?total/totalStages*100:0)+'%';
 if(goal)goal.textContent=c?'هدف المرحلة: '+(STAGE_GOALS[cur]?.[i]||'واصلي الاستكشاف بهدوء'):(freeMode?'وضع اللعب الحر مفتوح — اختاري حالة وجرّبي فروعًا مختلفة.':'كل حالة فيها ست مراحل. إكمالها يفتح الحالة التالية.');
}
function renderAchievements(){
 const list=$('badgeList');if(!list)return;list.innerHTML='';
 BADGES.forEach(b=>{
  const earned=gameProfile.badges.includes(b.id),card=document.createElement('div');
  card.className='game-badge'+(earned?'':' locked');
  const icon=document.createElement('span');icon.textContent=earned?b.icon:'🔒';
  const title=document.createElement('strong');title.textContent=b.title;
  const desc=document.createElement('small');desc.textContent=earned?b.desc:'تُفتح مع التقدم في اللعبة';
  card.append(icon,title,desc);list.append(card);
 });
 const total=$('xpTotal');if(total)total.textContent=gameProfile.xp+' نقطة تعلم — للعب فقط';
}
function openAchievements(){renderAchievements();const dialog=$('achievementsDialog');if(dialog&&typeof dialog.showModal==='function')dialog.showModal()}
$('achievementsBtn').addEventListener('click',openAchievements);
$('closeAchievements').addEventListener('click',()=> $('achievementsDialog').close());
$('resetProgress').addEventListener('click',()=>{
 if(!window.confirm('هتمسحي كل الحالات المفتوحة والشارات ونقاط اللعب من هذا الجهاز؟'))return;
 done={};gameProfile={xp:0,badges:[],caseBest:{}};freeMode=false;
 try{localStorage.removeItem('clinic3');localStorage.removeItem('clinicGameProfileV1')}catch{}
 $('achievementsDialog').close();lobby();
});
function tone(f,at=0,len=.25){if(!sound)return;try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;ac||=new AudioCtx();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+len)}catch{}}
$('snd').onclick=e=>{sound=!sound;e.target.textContent=sound?'🔊':'🔇';tone(523)};
function speakText(text){
 if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){coach('ميزة القراءة الصوتية غير متاحة في هذا المتصفح.');return}
 try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text||''));u.lang='ar-EG';u.rate=.9;u.pitch=1;window.speechSynthesis.speak(u)}catch{coach('تعذرت القراءة الصوتية على هذا الجهاز.');}
}
function btn(t,f){const b=document.createElement('button');b.type='button';b.className='choice-button';if(t.startsWith('🔊')||t.startsWith('＋ إضافة ملاحظة'))b.classList.add('auxiliary-choice');if(t.startsWith('✍️'))b.classList.add('free-text-choice');b.textContent=t;b.style.setProperty('--choice-delay',Math.min(opts.children.length,8)*45+'ms');b.onclick=f;opts.append(b);return b}
function screen(small,text){
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 dialogueToken++;dialogueQueue=[];dialogueRunning=false;activeSpeaker='none';talk=0;
 if(dialogueTimer!==null){clearTimeout(dialogueTimer);dialogueTimer=null}
 info.textContent=small;const step=document.getElementById('stepNo');
 if(step)step.textContent=c?'المرحلة '+Math.min(i+1,c.scenes.length)+' / '+c.scenes.length:'الاستقبال';
 say.innerHTML='';
 if(text){const p=document.createElement('div');p.className='bubble context';p.textContent=text;say.append(p)}
 opts.innerHTML='';$('ui').scrollTop=0;say.classList.remove('screen-enter');opts.classList.remove('screen-enter');void say.offsetWidth;say.classList.add('screen-enter');opts.classList.add('screen-enter');updateJourney();updateGameHud();
}
function runPatientTypewriter(){
 const job=dialogueQueue[0];
 if(!job){
  dialogueRunning=false;dialogueTimer=null;activeSpeaker='none';talk=0;return;
 }
 if(job.token!==dialogueToken||!job.body.isConnected){
  dialogueQueue.shift();runPatientTypewriter();return;
 }
 if(!job.started){
  job.started=true;activeSpeaker=job.actor;
  talk=Math.max(talk,.24);
  talk=Math.max(talk,Math.min(4.2,job.duration/1000));
  dialogueTimer=setTimeout(runPatientTypewriter,job.duration);
  return;
 }
 dialogueQueue.shift();
 dialogueTimer=setTimeout(runPatientTypewriter,110);
}
function speakClinicVoice(text,actor){
 if(!sound||!text||!('speechSynthesis' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 try{
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang='ar-EG';
  u.rate=actor==='child'?.96:.92;
  u.pitch=actor==='child'?1.28:actor==='receptionist'?1.02:actor==='roro'?1.06:.96;
  window.speechSynthesis.speak(u);
 }catch(_){}
}
let floatingBubbleState={actor:'none',who:'',text:'',kind:'patient',until:0};
function showFloatingHeadBubble(who,text,kind,actor){
 const clean=String(text||'').trim();
 if(!clean||actor==='context')return;
 const shortText=clean.length>110?clean.slice(0,107)+'…':clean;
 floatingBubbleState={actor,who,text:shortText,kind,until:performance.now()+Math.max(3200,Math.min(6800,shortText.length*55))};
}
function bubble(who,text,kind='patient'){
 const b=document.createElement('div');b.className='bubble '+kind;
 const isReceptionistSpeaker=/(موظفة الاستقبال|الاستقبال)/.test(who);
 b.setAttribute('data-speaker',kind==='patient'?(isReceptionistSpeaker?'receptionist':/(ماما|الأم|بابا|الأب|ولي الأمر|الأسرة|الأهل|المعلمة|معلمة|المدرسة)/.test(who)?'adult':'child'):kind==='doctor'?'doctor':'context');
 const label=document.createElement('span');label.className='who';label.textContent=who;
 const body=document.createElement('div');body.className='message-text';
 const value=String(text??'');
 // Assign the current interview role from the person who is speaking, so family and teacher rigs animate too.
 if(kind==='patient'&&caseMemory?.dialogue&&!isReceptionistSpeaker){
  caseMemory.dialogue.currentActor=/(المعلمة|معلمة|المدرسة)/.test(who)?'school':
   /(ماما|الأم|بابا|الأب|ولي الأمر|الأسرة|الأهل)/.test(who)?'family':'child';
 }
 // Always reveal the complete line immediately; animation is now only for the speaker rig.
 body.textContent=value;b.append(label,body);say.append(b);
 const actor=b.dataset.speaker==='doctor'?'roro':b.dataset.speaker;
 if(actor!=='context'&&value.trim()){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   activeSpeaker='none';talk=0;
  }else{
   const duration=Math.max(650,Math.min(4200,Array.from(value).length*42));
   dialogueQueue.push({body,actor,duration,started:false,token:dialogueToken});
   if(!dialogueRunning){dialogueRunning=true;runPatientTypewriter()}
   speakClinicVoice(value,actor);
   showFloatingHeadBubble(who,value,kind,actor);
  }
 }
 const ui=document.getElementById('ui');
 if(ui){ui.scrollTop=ui.scrollHeight;say.scrollIntoView({block:'nearest',behavior:'smooth'})}
 return b;
}
function renderInterviewQuestion(recipient,question,context=''){
 const card=document.createElement('section');
 card.className='interview-question-card';
 card.setAttribute('role','group');
 card.setAttribute('aria-label','سؤال الدكتورة إلى '+recipient);
 const meta=document.createElement('div');meta.className='interview-question-meta';
 const from=document.createElement('span');from.className='interview-from';from.textContent='د. رورو تسأل';
 const to=document.createElement('span');to.className='interview-to';to.textContent='إلى '+recipient;
 meta.append(from,to);
 const text=document.createElement('p');text.className='interview-question-text';text.textContent=String(question||'');
 card.append(meta,text);
 if(context){const hint=document.createElement('small');hint.className='interview-question-hint';hint.textContent=context;card.append(hint)}
 say.append(card);
 const ui=document.getElementById('ui');if(ui){ui.scrollTop=ui.scrollHeight}
 return card;
}
function renderChoiceHeading(title='اختاري رد الدكتورة',detail='اختاري صياغة واحدة، ثم راقبي كيف يستجيب الطرف الآخر.'){
 const group=document.createElement('div');group.className='interview-choice-heading';
 const strong=document.createElement('strong');strong.textContent=title;
 const small=document.createElement('small');small.textContent=detail;
 group.append(strong,small);opts.append(group);return group;
}
function sourceLabelFor(source){
 return source==='family'?'ولي الأمر':source==='school'?'المعلمة':'الطفل';
}
function typingIndicator(who){
 const b=document.createElement('div');b.className='bubble patient typing-bubble';b.setAttribute('role','status');b.setAttribute('aria-live','polite');
 const label=document.createElement('span');label.className='who';label.textContent=who;
 const text=document.createElement('span');text.className='typing-label';text.textContent='بيفكر في كلامك';
 const dots=document.createElement('span');dots.className='typing-dots';dots.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++){const dot=document.createElement('i');dots.append(dot)}
 b.append(label,text,dots);say.append(b);
 const ui=document.getElementById('ui');if(ui)ui.scrollTop=ui.scrollHeight;
 return b;
}
function coach(text){const p=document.createElement('div');p.className='coach';p.textContent=String(text||'');say.append(p)}
function choiceFeedback(choices,selected,reward=0,streakBonus=0){
 const best=choices.reduce((top,item)=>Number(item.score)>Number(top.score)?item:top,choices[0]);
 const chosenScore=Number(selected.score)||0,bestScore=Number(best.score)||0;
 const level=chosenScore>=bestScore-0.0001?'best':chosenScore>=.3?'partial':'wrong';
 const panel=document.createElement('section');panel.className='decision-feedback '+level;panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
 const title=document.createElement('strong');title.className='decision-feedback-title';
 title.textContent=level==='best'?'✓ استجابة داعمة في السياق':level==='partial'?'△ استجابة فيها جانب مفيد وتحتاج استكمال':'! استجابة قد تقلل المشاركة أو تفترض السبب';
 const detail=document.createElement('p');detail.textContent=selected.coach||'راجعي أثر الرد على شعور الطفل أو ولي الأمر.';
 panel.append(title,detail);
 const xp=document.createElement('div');xp.className='decision-xp';
 xp.textContent=reward>0?'⭐ +'+reward+' XP'+(streakBonus?' · منها '+streakBonus+' مكافأة سلسلة':''):'المهم تتعلمي من أثر القرار؛ تقدري تعيدي المحاولة.';
 panel.append(xp);
 if(level!=='best'){
  const bestLabel=document.createElement('strong');bestLabel.className='decision-best-label';bestLabel.textContent='بديل ممكن يكون أكثر فائدة في الموقف:';
  const bestText=document.createElement('blockquote');bestText.textContent='«'+best.text+'»';
  const why=document.createElement('p');why.className='decision-best-why';why.textContent='ما الذي يجعله مفيدًا هنا؟ '+(best.coach||'لأنه يفتح مساحة آمنة ويجمع معلومات من غير ضغط أو افتراض.');
  panel.append(bestLabel,bestText,why);
 }
 say.append(panel);
 return {level,best};
}
function freshCaseMemory(){
 return {
  childTrust:.25,parentTrust:.35,schoolTrust:.2,
  evidence:{child:[],family:[],school:[]},events:[],decisions:[],differences:[],
  interviews:{opening:false,family:false,childAssent:false,childPrivate:false,schoolConsent:false,school:false,safetyReview:false},
  unknowns:["مدة المشكلة وشدتها","ما الذي يساعد الطفل في مواقف مختلفة","الأثر على الحياة اليومية"],
  dialogue:{turns:[],topics:[],lastTopic:"",activeQuestion:"",branchHistory:[],flags:{safetyConcern:false,safetyReviewDone:false,urgentHealth:false,medicalMentioned:false,schoolMentioned:false,peerMentioned:false,impactMentioned:false,repairNeeded:false}},
  branch:"initial",ending:null,lastMemoryLine:"",lastParentMemoryLine:""
 };
}
function addCaseEvidence(source,text){
 if(!caseMemory||!caseMemory.evidence[source]||!text)return;
 const list=caseMemory.evidence[source];
 if(!list.includes(text))list.push(text);
}
function addCaseEvent(source,text){
 if(!caseMemory||!text)return;
 caseMemory.events.push({source,text,stage:i+1});
}
function addCaseDifference(text){
 if(!caseMemory||!text)return;
 if(!caseMemory.differences.includes(text))caseMemory.differences.push(text);
}
function setParentTrust(value){
 parentTrust=Math.max(0,Math.min(1,value));
 if(caseMemory)caseMemory.parentTrust=parentTrust;
 updateGameHud();
}
function setSchoolTrust(value){
 schoolTrust=Math.max(0,Math.min(1,value));
 if(caseMemory)caseMemory.schoolTrust=schoolTrust;
 updateGameHud();
}
function renderCaseDossier(){
 if(!caseMemory)return;
 const panel=document.createElement('section');panel.className='case-dossier';
 const title=document.createElement('strong');title.textContent='ملف الحالة — المعلومات التي جمعناها';
 panel.append(title);
 const sections=[
  ["الطفل",caseMemory.evidence.child],
  ["الأسرة",caseMemory.evidence.family],
  ["المدرسة",caseMemory.evidence.school]
 ];
 sections.forEach(([name,items])=>{
  const block=document.createElement('div');block.className='case-dossier-source';
  const heading=document.createElement('b');heading.textContent=name;
  const body=document.createElement('p');body.textContent=items.length?items.slice(-3).join(' • '):(name==="المدرسة"&&!caseMemory.interviews.school?"لم تُجمع معلومات بموافقة الأسرة بعد.":"لم تُسجل معلومات كافية بعد.");
  block.append(heading,body);panel.append(block);
 });
 if(caseMemory.differences.length){
  const differences=document.createElement('div');differences.className='case-dossier-difference';
  differences.textContent='نقطة تحتاج استكشافًا: '+caseMemory.differences[0];
  panel.append(differences);
 }
 say.append(panel);
}
function caseFormulation(){
 if(!caseMemory)return '';
 const items=[];
 items.push("معلومات الطفل: "+(caseMemory.evidence.child.join("؛ ")||"محدودة حتى الآن"));
 items.push("معلومات الأسرة: "+(caseMemory.evidence.family.join("؛ ")||"لم تكتمل المقابلة"));
 items.push("معلومات المدرسة: "+(caseMemory.evidence.school.join("؛ ")||"غير متاحة أو لم تجمع بموافقة الأسرة"));
 items.push("اختلافات تحتاج فهمًا: "+(caseMemory.differences.join("؛ ")||"لا توجد اختلافات موثقة، وهذا لا يعني اكتمال الصورة"));
 items.push("محاور استكشافها الحوار: "+((caseMemory.dialogue?.topics||[]).join("؛ ")||"لم يُسجل حوار حر بعد"));
 items.push("مصادر المقابلة: الطفل "+(caseMemory.interviews.childAssent?"اختار طريقة المقابلة":"لم تُستكمل موافقته بعد")+"؛ الأسرة "+(caseMemory.interviews.family?"تم الاستماع إليها":"لم تكتمل روايتها")+"؛ المدرسة "+(caseMemory.interviews.school?"قدمت ملاحظات":"معلوماتها غير متاحة أو غير مكتملة"));
 items.push("أسئلة مفتوحة: "+caseMemory.unknowns.join("؛ "));
 items.push("مسار الجلسة: "+(caseMemory.dialogue?.branchHistory||[]).map(x=>"المرحلة "+x.stage+": "+x.branch).join(" ← "));
 items.push("القراءة التعليمية: هذه صياغة أولية قابلة للمراجعة وليست تشخيصًا. السؤال عن موضوع لا يعني أن سببه قد ثبت، والمعلومات الناقصة تظل مفتوحة.");
 return items.join("\n");
}
function chooseCaseEnding(){
 const cfg=CASE_REALISM[cur],childLow=trust<.3,parentLow=parentTrust<.3;
 if(caseMemory?.dialogue?.flags?.safetyConcern)return {type:'safety-review',title:'مسار: أولوية توضيح الأمان',body:caseMemory.dialogue.flags.safetyHandled?'ظهرت إشارة احتاجت إيقاف المقابلة العامة وتوضيحًا وفق إجراءات الحماية. لا تستنتج المحاكاة وقوع أذى، وتظل المراجعة المختصة ضرورية.':'ظهرت إشارة أمان لم تُحسم داخل المحاكاة؛ يجب عدم الاكتفاء بنتيجة اللعبة، واتباع إجراءات الحماية والإشراف المختصة في الواقع.'};
 if(caseMemory?.dialogue?.flags?.urgentHealth)return {type:'medical-review',title:'مسار: أولوية المراجعة الطبية',body:'ظهرت عبارة قد تشير إلى عرض صحي مهم. المحاكاة لا تقيّم الحالة الطبية؛ يلزم تقييم مناسب بحسب الأعراض والسياق، ولا ينبغي نسبتها تلقائيًا إلى سبب نفسي.'};
 if(childLow||parentLow||caseMemory?.dialogue?.flags?.repairNeeded)return {type:"repair",...cfg.endings.repair};
 if(caseMemory?.dialogue?.flags?.medicalMentioned&&caseMemory?.dialogue?.flags?.urgentHealth)return {type:"medical-review",title:"مسار: لا نؤجل المراجعة الصحية",body:"ظهر عرض صحي يحتاج التعامل معه في مسار طبي مناسب، ولا يجوز اختزاله في تفسير نفسي داخل المحاكاة."};
 if(caseMemory.differences.length&&caseMemory.interviews.school)return {type:"mixed",...cfg.endings.mixed};
 const topics=new Set(caseMemory.dialogue?.topics||[]);
 (caseMemory.decisions||[]).forEach(decision=>{const domain=c.scenes[Number(decision.stage)-1]?.domain;if(domain)topics.add(domain)});
 const explored=topics.size;
 const sourcesReady=caseMemory.evidence.child.length>0&&caseMemory.evidence.family.length>0&&caseMemory.evidence.school.length>0;
 if(!caseMemory.interviews.family||!caseMemory.interviews.school||!sourcesReady||explored<3)return {type:"cautious",...cfg.endings.cautious};
 if(trust>=.55&&parentTrust>=.55&&caseMemory.interviews.school&&explored>=4)return {type:"collaborative",...cfg.endings.collaborative};
 return {type:"cautious",...cfg.endings.cautious};
}
function setTrust(v){
 trust=Math.max(0,Math.min(1,v));
 if(caseMemory)caseMemory.childTrust=trust;
 const el=$('rapport');
 if(el){const state=trust<.28?'الشخصية متحفّظة وتحتاج وقتًا':trust<.62?'بدأ يظهر ارتياح تدريجي':'تفاعل أكثر انفتاحًا داخل هذا السيناريو';el.textContent='إشارة سردية مؤقتة داخل الحالة — '+state;}
 updateGameHud();
}
function updateGameHud(){
 const caseLabel=document.getElementById('hudCaseLabel'),stageLabel=document.getElementById('hudStageLabel');
 const xp=document.getElementById('hudXp'),goal=document.getElementById('hudGoal');
 const stageFill=document.getElementById('hudStageFill'),trustLabel=document.getElementById('hudTrustLabel');
 const room=window.__clinicRoom||'psych';
 if(caseLabel)caseLabel.textContent=c?'الحالة '+(cur+1)+' / '+CASES.length+' · '+c.n:room==='office'?'إدارة المركز':room==='lobby3d'?'بهو الاستقبال':'رحلة العيادة';
 if(stageLabel)stageLabel.textContent=c?'المرحلة '+Math.min(i+1,c.scenes.length)+' من '+c.scenes.length+' · '+(c.scenes[i]?.title||'مراجعة الحالة'):room==='office'?'مكتب د. رورو جاهز':room==='lobby3d'?'اختاري ملف الحالة':'اختاري حالة لبدء اللعب';
 if(xp)xp.textContent=String(caseXP);
 if(goal)goal.textContent=c?(STAGE_GOALS[cur]?.[i]||'واصلي الاستكشاف بهدوء'):room==='office'?'راجعي التقارير والإنجازات أو عودي إلى غرفة الجلسات.':room==='lobby3d'?'اختاري حالة من ملفات الاستقبال لبدء الرحلة.':'ابدئي أول حكاية واكتشفي فروعها.';
 if(stageFill)stageFill.style.width=(c?Math.max(4,Math.min(100,((i+1)/c.scenes.length)*100)):0)+'%';
 if(trustLabel)trustLabel.textContent=!c?'لا توجد جلسة نشطة':trust<.28?'متحفّظ ويحتاج وقتًا':trust<.62?'بدأ يشارك بحذر':'يشارك براحة أكبر';
 const parentLabel=document.getElementById('hudParentTrustLabel');
 if(parentLabel)parentLabel.textContent=!c?'لا توجد جلسة نشطة':!caseMemory?'لم يبدأ الحوار':parentTrust<.28?'متحفظة وتحتاج احتواء':parentTrust<.62?'بدأت تتعاون':'مشاركة أكثر انفتاحًا';
}
function awardDecisionPoints(level,attempt=1,improved=false){
 let points=0,streakBonus=0;
 if(attempt===1){
  if(level==='best'){
   points=12;currentStreak++;
   if(currentStreak%3===0){streakBonus=5;points+=streakBonus}
   bestStreak=Math.max(bestStreak,currentStreak);
  }else{points=level==='partial'?6:0;currentStreak=0}
 }else if(improved)points=level==='best'?4:level==='partial'?2:0;
 caseXP+=points;updateGameHud();
 return {points,streakBonus};
}
function setProgress(){bar.style.width=(c?Math.min(100,((i+1)/c.scenes.length)*100):0)+'%';updateJourney();updateGameHud()}

function addNote(stage='ملاحظة عامة'){
 const panel=document.createElement('div');panel.className='notePanel';
 const label=document.createElement('label');label.textContent='ملاحظة وصفية — اكتبي ما قيل أو ما لوحظ، من غير تفسير أو تشخيص.';
 const ta=document.createElement('textarea');ta.placeholder='مثال: قال الطفل: «بطني بتوجعني قبل الحضانة»…';ta.setAttribute('aria-label','ملاحظة وصفية للجلسة');
 const hint=document.createElement('div');hint.className='noteHint';hint.textContent='تجنبي كتابة اسم كامل أو بيانات تعريفية حقيقية. الملاحظات تظل في هذه الجلسة حتى تصدير التقرير.';
 const save=document.createElement('button');save.type='button';save.textContent='حفظ الملاحظة';save.onclick=()=>{const value=ta.value.trim();if(!value){ta.focus();return}sessionNotes.push({stage,text:value});panel.innerHTML='<div class="noteSaved">✓ تم حفظ الملاحظة ضمن تقرير هذه الجلسة.</div>';};
 panel.append(label,ta,hint,save);say.append(panel);ta.focus();
}
function notesButton(){btn('＋ إضافة ملاحظة للجلسة',()=>addNote(c?c.scenes[i]?.title||'ملاحظة عامة':'ملاحظة عامة'))}
function downloadText(name,content){const blob=new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function intro(){
 screen('أهلًا بيكي في عيادة د. رورو','إنتِ هنا بدور د. رورو. هتقابلي طفلًا وأسرته في مواقف خيالية، وهتختاري تتعاملي معاهم إزاي. مفيش وقت محدد، ومفيش رسوب. مهم: المحاكاة لا تشخّص ولا تعالج ولا تقيس كفاءتك المهنية. التقدم والشارات بيتحفظوا على الجهاز ده فقط، وما تدخليش بيانات حقيقية.');
 const guide=document.createElement('div');guide.className='how-to-play';
 const steps=[
  ['01','ابدئي بحالة','اختاري سليم أولًا. بعد ما تكمّلي أي حالة هتتفتح الحالة اللي بعدها بالتدريج.'],
  ['02','لاحظي واختاري — اسمعي الطفل','الطفل يقدر يجاوب بالكلام أو اللعب أو الإشارة؛ ومش لازم يجاوب فورًا.'],
  ['03','اقابلي الأسرة','هتسمعي رواية ولي الأمر بشكل مستقل، وتراعي موافقة الطفل وحدود الخصوصية.'],
  ['04','اسألي المدرسة','بموافقة الأسرة، اجمعي أمثلة محددة عن المواقف ونقاط القوة.'],
  ['05','اتحركي داخل المبنى','كمّلي الرحلة بالمشي داخل مبنى واحد؛ اسحبي لتلفّي، واضغطي على الأرض للتنقل بين الاستقبال وغرف الجلسات والمكتب وجناح التخاطب.']
 ];
 steps.forEach(([n,title,desc])=>{
  const card=document.createElement('div');card.className='how-step';
  const num=document.createElement('span');num.textContent=n;
  const strong=document.createElement('strong');strong.textContent=title;
  const small=document.createElement('small');small.textContent=desc;
  card.append(num,strong,small);guide.append(card);
 });
 say.append(guide);
 bubble('اطمني','اللعبة بتشرحلك المطلوب في كل خطوة. مش محتاجة خبرة في الألعاب أو حفظ معلومات قبل ما تبدأي.','context');
 btn('ابدئي اللعب',()=>{enter=1;tone(392);tone(523,.2);lobby()});
}
let clinicJourney={phase:'idle',caseIndex:null,companionMode:'with',adultInOffice:false,token:'',startedAt:0};
async function waitForClinicRigs(names,timeout=12000){
 const started=performance.now();
 while(performance.now()-started<timeout){
  if(names.every(name=>!!H[name]))return true;
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 return names.every(name=>!!H[name]);
}
function syncDoctorOfficePresence(room){
 const doctor=H.roro;
 if(!doctor)return;
 if(!doctor.officeHome){
  doctor.officeHome={
   root:doctor.root.position.clone(),
   model:doctor.model.position.clone(),
   rotation:doctor.root.rotation.clone(),
   base:cloneRigPose(doctor.base)
  };
 }
 const restoreHome=()=>{
  doctor.root.position.copy(doctor.officeHome.root);
  doctor.model.position.copy(doctor.officeHome.model);
  doctor.root.rotation.copy(doctor.officeHome.rotation);
  if(doctor.officeHome.base){
   doctor.base=cloneRigPose(doctor.officeHome.base);
   applyRigPose(doctor,doctor.base);
  }
 };
 if(room==='office'||room==='speech'){
  // Leaving free-roam must also restore the rig state, not only its bone transforms.
  // Otherwise liveHumans() sees poseMode='standing' and overwrites this seated pose
  // with standingBase on the very next animation frame.
  restoreHome();
  doctor.transition=null;
  doctor.walking=null;
  doctor.poseMode='seated';
  if(room==='office'){
   doctor.root.position.set(9.3,0,-1.25);
   doctor.root.rotation.set(0,0,0);
   faceRigTowardWorldPoint(doctor,V3(9.2,1.2,3.05));
   const deskCenter=officeDeskBounds.getCenter(V3());
   const deskTop=officeDeskBounds.max.y+.025;
   poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.34,deskTop+.015,deskCenter.z+.30));
   poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.34,deskTop+.015,deskCenter.z+.30));
   doctor.chair=doctorChair;
  }else{
   doctor.root.position.set(18.4+.92,0,-1.25);
   doctor.root.rotation.set(0,0,0);
   faceRigTowardWorldPoint(doctor,V3(18.4-1.55,1.2,-.48));
   const deskCenter=speechDeskBounds.getCenter(V3());
   const deskTop=speechDeskBounds.max.y+.025;
   poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.34,deskTop+.015,deskCenter.z+.30));
   poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.34,deskTop+.015,deskCenter.z+.30));
   doctor.chair=speechDoctorChair;
  }
  doctor.base={};doctor.motionQ={};
  for(const name in doctor.B){
   doctor.base[name]={q:doctor.B[name].quaternion.clone(),p:doctor.B[name].position.clone()};
   doctor.motionQ[name]=doctor.B[name].quaternion.clone();
  }
 }else if(room==='walk'){
  restoreHome();
  doctor.root.position.set(walkPos.x,doctor.standingRootY,walkPos.z);
  doctor.model.position.copy(doctor.standingModelPosition);
  doctor.root.rotation.set(0,walkPlayerYaw,0);
  doctor.base=cloneRigPose(doctor.standingBase);applyRigPose(doctor,doctor.base);
  doctor.transition=null;doctor.walking=null;doctor.poseMode='standing';doctor.chair=doctorChair;
  doctor.motionQ={};for(const name in doctor.base)doctor.motionQ[name]=doctor.base[name].q.clone();
 }else{
  doctor.chair=doctorChair;
  restoreHome();
  doctor.transition=null;
  doctor.walking=null;
  doctor.poseMode='seated';
  doctor.motionQ={};
  for(const name in doctor.base)doctor.motionQ[name]=doctor.base[name].q.clone();
 }
 doctor.root.updateWorldMatrix(true,true);
 doctor.model.updateWorldMatrix(true,true);
}
function faceRigTowardWorldPoint(h,target){
 if(!h?.root||!h?.model||!h?.B?.Head||!target)return;
 h.root.updateWorldMatrix(true,true);
 h.model.updateWorldMatrix(true,true);
 const head=h.B.Head.getWorldPosition(V3());
 // Read the real anatomical forward vector from the skinned nose bone.
 // Mesh-node transforms alone do not include the skeleton's bind/rest rotations.
 let feature=h.B.MNose?.getWorldPosition(V3());
 if(!feature&&h.B.REye&&h.B.LEye){
  feature=h.B.REye.getWorldPosition(V3()).add(h.B.LEye.getWorldPosition(V3())).multiplyScalar(.5);
 }
 if(!feature)return;
 const forward=feature.sub(head);
 const desired=target.clone().sub(head);
 forward.y=0;desired.y=0;
 if(forward.lengthSq()<.0001||desired.lengthSq()<.0001)return;
 forward.normalize();desired.normalize();
 const yawDelta=Math.atan2(forward.z*desired.x-forward.x*desired.z,forward.dot(desired));
 h.root.rotation.y+=yawDelta;
 h.root.updateWorldMatrix(true,true);
 h.model.updateWorldMatrix(true,true);
}

function setClinicRoom(room){
 // Keep one physical building; let the camera travel to the selected room anchor.
 const changed=window.__clinicRoom!==room;
 window.__clinicRoom=room;
 buildingRoom=room;
 cinematicClinic?.setRoom(room);
 if(changed){
  const destinations={
   lobby3d:V3(-9.2,1.72,2.55),
   psych:V3(-.42,1.72,2.55),
   office:V3(9.2,1.72,2.55),
   speech:V3(18.4,1.72,1.55),
   journey:V3(-3.55,1.72,2.55)
  };
  if(destinations[room])walkTarget=destinations[room];
  else if(room==='walk')walkTarget=null;
  if(room==='lobby3d'&&Math.abs(walkPos.x+9.2)<2.0){walkYaw=0;walkPitch=-.08;}
 }
 syncDoctorOfficePresence(room);
 if(roomBarEl)roomBarEl.querySelectorAll('.room-btn').forEach(button=>button.classList.toggle('active',false));
 if(walkPadEl)walkPadEl.classList.toggle('visible',room==='walk');
 updateGameHud();
}
function childRigForCase(){return H[c?.model||(c?.n==='مريم'?'mariam':c?.n==='يوسف'?'youssef':'selim')]}
function adultRigForCase(){return H[c?.adultModel||(c?.n==='يوسف'?'father':'parent')]}
function doctorReceptionLine(text){bubble('موظفة الاستقبال',text,'patient')}
function showCaseBriefing(){
 setClinicRoom('psych');
 screen('مقدمة الحالة — داخل غرفة الجلسة',c.story+'\\n\\nخلي بالك: دي معلومات أولية من الأسرة، مش تفسير نهائي للي بيحصل. الدكتورة دلوقتي تقدر تبدأ المقابلة أو تحدي الملاحظة.');
 bubble('د. رورو','أهلًا بيكم. قبل ما نبدأ، حابة أسمع منكم إيه اللي خلاكم تيجوا النهارده، ونمشي خطوة خطوة.','doctor');
 btn('💬 ابدئي الحوار والأسئلة مباشرة',()=>{i=0;ask()});
 btn('ابدئي تحدي الملاحظة أولًا',observe);
 notesButton();
}
async function beginReceptionArrival(k){
 clinicJourney={phase:'arrival',caseIndex:k,companionMode:'with',adultInOffice:false,token:'R-'+String(k+1).padStart(2,'0'),startedAt:performance.now()};
 setClinicRoom('lobby3d');
 screen('🏛️ الوصول إلى استقبال المركز','الحالة وصلت للمركز. موظفة الاستقبال هتستقبل الطفل وولي أمره، وتسجل الوصول، وبعدها توجههم لمنطقة الانتظار.');
 await waitForClinicRigs(['receptionist',c.model||'selim',c.adultModel||'parent']);
 const child=childRigForCase(),adult=adultRigForCase(),receptionist=H.receptionist;
 if(receptionist){receptionist.root.position.set(-10.1,receptionist.standingRootY,.28);receptionist.root.rotation.set(0,0,0)}
 if(child)setRigStandingAt(child,V3(-12.45,0,1.65),0);
 if(adult)setRigStandingAt(adult,V3(-13.0,0,2.05),0);
 doctorReceptionLine('أهلًا بيكم في مركز د. رورو. عندكم موعد أو جايين تسألوا عن مقابلة؟');
 bubble(c.n,'إحنا جايين نقابل الدكتورة.','patient');
 renderInterviewQuestion('الطفل والأسرة','موظفة الاستقبال هتسجل الوصول وتوضح مين هيدخل مع الطفل.','اختاري ترتيب المرافق قبل التوجه للانتظار.');
 renderChoiceHeading('مين هيكون مع الحالة؟','وجود مرافق اختياري حسب راحة الطفل والحالة.');
 btn('الطفل مع ولي أمره في كل الزيارة',()=>chooseClinicCompanion('with'));
 btn('ولي الأمر ينتظر قريب ويدخل عند الحاجة',()=>chooseClinicCompanion('nearby'));
}
async function chooseClinicCompanion(mode){
 if(clinicJourney.phase!=='arrival')return;
 clinicJourney.companionMode=mode;clinicJourney.phase='checkin';
 const child=childRigForCase(),adult=adultRigForCase();
 screen('تسجيل الوصول — الاستقبال','موظفة الاستقبال بتراجع الموعد الافتراضي داخل اللعبة، من غير إدخال أي معلومات شخصية حقيقية.');
 doctorReceptionLine(mode==='with'?'تمام، ولي الأمر يقدر يدخل الجلسة مع الطفل لو حابب.':'تمام، ولي الأمر يقدر يستنى في منطقة الانتظار ونستدعيه لو احتجنا رأيه.');
 if(child)await walkRigTo(child,[V3(-11.4,0,1.65),V3(-10.7,0,1.65)],950);
 if(adult)await walkRigTo(adult,[V3(-12.0,0,2.05),V3(-11.15,0,2.05)],1050);
 doctorReceptionLine('تم تسجيل الوصول. رقم انتظاركم '+clinicJourney.token+'. اتفضلوا منطقة الانتظار، والدكتورة هتنادي عليكم لما تجهز.');
 if(child)await walkRigTo(child,[V3(-7.1,0,1.0),V3(-5.35,0,.78)],1250);
 if(adult)await walkRigTo(adult,[V3(-9.2,0,1.1),V3(-8.65,0,.78)],1250);
 if(child)await seatRigAtChair(child,waitingChildChair);
 if(adult)await seatRigAtChair(adult,waitingCaregiverChair);
 clinicJourney.phase='waiting';
 screen('🛋️ منطقة الانتظار','تم تسجيل الوصول. الطفل وولي الأمر في انتظار النداء. اسمعي ما يقولانه أو اطلبي من موظفة الاستقبال توضيح الدور.');
 bubble(c.n,'هنستنى هنا ولا هنروح دلوقتي؟','patient');
 if(mode==='with')bubble('ولي الأمر','هنستنى شوية لحد ما الدكتورة تنادينا.','patient');
 doctorReceptionLine('د. رورو خلصت المقابلة السابقة، تقدروا تدخلوا دلوقتي.');
 btn('🚪 ادخلوا غرفة الدكتورة',callClinicPatientToSession);
 btn('اسألي موظفة الاستقبال عن الانتظار',()=>{doctorReceptionLine('د. رورو هتنادي عليكم أول ما تجهز. تقدروا تفضلوا قاعدين هنا.');btn('تمام، ندخل لما تنادي',callClinicPatientToSession)});
}
async function callClinicPatientToSession(){
 if(clinicJourney.phase!=='waiting')return;
 clinicJourney.phase='walking-to-session';
 setClinicRoom('journey');
 screen('🚶 الانتقال إلى غرفة الجلسة','موظفة الاستقبال نادت على الحالة. الطفل بيتحرك من منطقة الانتظار إلى غرفة د. رورو، والمرافق هيمشي معاه لو اختار يرافقه.');
 const child=childRigForCase(),adult=adultRigForCase();
 const childPath=[V3(-5.35,0,.78),V3(-4.55,0,1.25),V3(-4.25,0,1.65),V3(-3.2,0,.85),V3(-1.55,0,-.48)];
 const adultPath=[V3(-8.65,0,.78),V3(-6.6,0,1.15),V3(-4.55,0,1.55),V3(-4.25,0,1.65),V3(-2.4,0,.7),V3(-.35,0,-.42)];
 const movements=[child?walkRigTo(child,childPath,3300):Promise.resolve()];
 if(adult&&clinicJourney.companionMode==='with')movements.push(walkRigTo(adult,adultPath,3500));
 await Promise.all(movements);
 if(child)await seatRigAtChair(child,childChair);
 clinicJourney.adultInOffice=clinicJourney.companionMode==='with';
 if(adult&&clinicJourney.adultInOffice)await seatRigAtChair(adult,caregiverChair);
 clinicJourney.phase='consultation';
 setClinicRoom('psych');
 showCaseBriefing();
}
async function inviteCaregiverToSession(){
 if(clinicJourney.adultInOffice)return;
 const adult=adultRigForCase();
 if(!adult){clinicJourney.adultInOffice=true;return}
 clinicJourney.phase='inviting-caregiver';
 screen('استدعاء ولي الأمر','الدكتورة طلبت حضور ولي الأمر بعد ما سمعت جزءًا من الطفل. موظفة الاستقبال هتبلّغه ويرجع لغرفة الجلسة.');
 setClinicRoom('journey');
 await walkRigTo(adult,[V3(-8.65,0,.78),V3(-6.6,0,1.15),V3(-4.55,0,1.55),V3(-4.25,0,1.65),V3(-2.4,0,.7),V3(-.35,0,-.42)],3100);
 await seatRigAtChair(adult,caregiverChair);
 clinicJourney.adultInOffice=true;clinicJourney.phase='consultation';setClinicRoom('psych');
}

function speechSetHud(visible){
 const hud=$('gameHud');if(hud)hud.style.display=visible?'':'none';
}
function speechLobby(){
 speechArticulationZoom=false;camPreset='auto';
 speechModeActive=true;speechCaseSelected=false;speechCurrentActor='child';activeSpeaker='none';
 speechSetHud(false);
 screen('🏥 جناح التخاطب والنطق','أهلًا بيكي في عيادة التخاطب داخل نفس مركز د. رورو. اختاري ملف الحالة، ثم استخدمي أدوات المفردات ومخارج الحروف والقصص والطلاقة الموجودة داخل الغرفة.');
 SPEECH_CASES.forEach((item,idx)=>btn(item.n+' — '+item.age+' · '+item.diagnosis,()=>speechStartCase(idx)));
 btn('العودة للممر الداخلي',leaveSpeechWing);
}
async function speechStartCase(index){
 const item=SPEECH_CASES[index];if(!item)return;
 speechModeActive=true;speechCaseSelected=true;speechCaseIndex=index;speechSceneIndex=0;speechArticulationZoom=false;
 speechTrust=.5;speechCurrentActor='child';speechCurrentEmotion='neutral';speechCurrentGesture='still';speechTurns=[];
 speechSoap={s:item.complaint,o:item.history,a:item.diagnosis,p:item.target};
 speechSetHud(false);setClinicRoom('speech');
 screen('تجهيز جلسة التخاطب — '+item.n,'الدكتورة بتجهز أدوات الجلسة، والطفل وولي الأمر بيتحركوا لمقاعدهم داخل جناح التخاطب.');
 await waitForClinicRigs(['roro',item.model||'selim',item.adultModel||'parent']);
 const child=H[item.model||'selim'],adult=H[item.adultModel||'parent'];
 const movements=[];
 if(child){
  setRigStandingAt(child,V3(14.65,0,2.58),0);
  movements.push(walkRigTo(child,[V3(15.15,0,1.75),V3(16.85,0,.20)],2400).then(()=>seatRigAtChair(child,speechChildChair)));
 }
 if(adult){
  setRigStandingAt(adult,V3(14.40,0,3.05),0);
  movements.push(walkRigTo(adult,[V3(15.45,0,2.35),V3(16.15,0,1.55),V3(18.05,0,.28)],2700).then(()=>seatRigAtChair(adult,speechCaregiverChair)));
 }
 await Promise.all(movements);
 speechRenderOverview();
}
function speechRenderOverview(){
 const item=SPEECH_CASES[speechCaseIndex];if(!item)return;
 speechModeActive=true;speechCaseSelected=true;
 screen('حالة تخاطب — '+item.n+' ('+item.age+')',
  item.diagnosis+'\n\nشكوى الأسرة: '+item.complaint+'\n\nالتاريخ والملاحظة المبدئية: '+item.history+'\n\nهدف الجلسة: '+item.target);
 bubble('د. رورو','أهلًا بيكم. هناخد وقتنا ونبدأ بحاجة مريحة للطفل، ونلاحظ الفهم والتواصل والصوت من غير ضغط.','doctor');
 btn('ابدئي التقييم التفاعلي للجلسة',speechRenderScene);
 btn('افتحي الحوار الإكلينيكي الحر بالصوت أو الكتابة',speechRenderLiveDialogue);
 btn('اختيار حالة تخاطب أخرى',speechLobby);
}
function speechRenderScene(){
 const item=SPEECH_CASES[speechCaseIndex],sc=item?.scenes?.[speechSceneIndex];
 if(!sc){speechRenderSummary();return;}
 screen(item.n+' — '+sc.title,'المجال: '+sc.domain+'\n\n'+sc.intro+'\n\nالسؤال الإكلينيكي: '+sc.prompt);
 bubble('سياق الجلسة',sc.intro,'context');bubble('السؤال الإكلينيكي',sc.prompt,'doctor');
 sc.options.forEach(opt=>btn(opt.text,()=>{
  screen('استجابة الجلسة — '+item.n,'اختيارك بيوجه المحاكاة، وهنلاحظ استجابة الطفل والأسرة ونراجع أثرها.');
  bubble('د. رورو (الأخصائية)',opt.text,'doctor');bubble(sc.from,opt.reply,'patient');
  if(opt.coach)coach(opt.coach);
  speechTrust=T.MathUtils.clamp(speechTrust+(opt.trust||0),0,1);
  speechCurrentEmotion=opt.emotion||'neutral';speechCurrentGesture=opt.gesture||'still';
  speechCurrentActor=sc.from.includes('ماما')||sc.from.includes('بابا')?'caregiver':'child';
  activeSpeaker=speechCurrentActor==='caregiver'?'adult':'child';
  if(opt.speech)speakClinicVoice(opt.speech,activeSpeaker);
  else setTimeout(()=>{if(speechModeActive)activeSpeaker='none'},2400);
  speechTurns.push({doctor:opt.text,patient:opt.reply});
  btn(speechSceneIndex+1<item.scenes.length?'الانتقال للخطوة التالية':'عرض ملخص الجلسة وتقرير SOAP',()=>{speechSceneIndex++;speechRenderScene()});
  btn('حوار حر مباشر مع الحالة الآن',speechRenderLiveDialogue);
 }));
 if(item.id==='articulation'){
  btn(speechArticulationZoom?'إغلاق تكبير الفم':'🔎 تكبير الفم ومخرج الصوت',()=>{
   speechArticulationZoom=!speechArticulationZoom;camPreset='auto';activeSpeaker='child';
   screen(speechArticulationZoom?'تكبير مخرج الصوت واللسان':'العودة لمنظور الجلسة',
    speechArticulationZoom?'اقتربي من منطقة الفم لملاحظة وضع اللسان وتدفق الهواء أثناء المحاكاة. ده منظور ملاحظة بصري، مش قياس آلي للنطق.':'رجعنا لمنظور الجلسة الكامل؛ كمّلي الملاحظة والحوار مع الحالة.');
  });
 }
 btn('حوار حر مباشر (ميكروفون / كتابة)',speechRenderLiveDialogue);
 btn('العودة لملف الحالة',speechRenderOverview);
}
function speechRenderSummary(){
 const item=SPEECH_CASES[speechCaseIndex];if(!item)return;
 screen('ملخص جلسة التخاطب — '+item.n,'انتهت الخطوات الموجهة. راجعي ما لوحظ وما زال يحتاج متابعة، ثم دوّني تقرير SOAP أو تابعي حوارًا حرًا. هذه محاكاة تعليمية وليست تشخيصًا.');
 speechTurns.slice(-6).forEach(turn=>{bubble('د. رورو',turn.doctor,'doctor');bubble(item.n,turn.patient,'patient')});
 btn('تدوين / طباعة تقرير SOAP',speechRenderSOAP);
 btn('متابعة الحوار الإكلينيكي الحر',speechRenderLiveDialogue);
 btn('اختيار حالة تخاطب أخرى',speechLobby);
}
function speechRenderSOAP(){
 const item=SPEECH_CASES[speechCaseIndex];if(!item)return;
 screen('تقرير SOAP — '+item.n,'راجعي الملاحظات واكتبي ما تم جمعه داخل محاكاة الجلسة. لا يُحفظ التقرير كسجل طبي.');
 const fields=[['S — الشكوى ومعلومات الأسرة','s'],['O — الملاحظة والسمع والنطق','o'],['A — التقييم الأولي ومحاور الفحص','a'],['P — الخطة والمتابعة المنزلية','p']];
 const grid=document.createElement('div');grid.className='speech-soap-grid';
 fields.forEach(([label,key])=>{
  const cell=document.createElement('label');cell.className='speech-soap-cell';
  const strong=document.createElement('strong');strong.textContent=label;
  const area=document.createElement('textarea');area.rows=3;area.value=speechSoap[key]||'';
  area.oninput=()=>{speechSoap[key]=area.value};
  cell.append(strong,area);grid.append(cell);
 });
 say.append(grid);
 const report=()=>fields.map(([label,key])=>label+'\n'+(speechSoap[key]||'')).join('\n\n');
 btn('⬇ تحميل تقرير SOAP',()=>downloadText('speech-clinic-'+item.id+'-SOAP.txt',report()));
 btn('🖨️ طباعة التقرير',()=>window.print());
 btn('العودة للجلسة',speechRenderOverview);
}
function speechRenderLiveDialogue(){
 const item=SPEECH_CASES[speechCaseIndex];if(!item)return;
 screen('حوار إكلينيكي مباشر — '+item.n,'اكتبي توجيهًا أو سؤالًا للطفل، أو بدّلي المخاطب إلى ولي الأمر. يمكن استخدام الميكروفون إذا كان المتصفح يدعمه.');
 speechTurns.slice(-3).forEach(turn=>{bubble('د. رورو',turn.doctor,'doctor');bubble(item.n,turn.patient,'patient')});
 const box=document.createElement('div');box.className='dialogue-box';
 const label=document.createElement('label');label.textContent='تحدثي أو اكتبي توجيهك أو سؤالك للحالة أو ولي الأمر:';
 const area=document.createElement('textarea');area.rows=3;area.placeholder='مثال: بص يا سليم، فين العربية؟ أو نلعب ببطاقات التسمية…';
 const controls=document.createElement('div');controls.className='dialogue-controls';
 let role='child';
 const roleBtn=document.createElement('button');roleBtn.type='button';roleBtn.className='mic-btn';roleBtn.textContent='المخاطب: الطفل';
 roleBtn.onclick=()=>{role=role==='child'?'caregiver':'child';roleBtn.textContent=role==='child'?'المخاطب: الطفل':'المخاطب: ولي الأمر'};
 const micBtn=document.createElement('button');micBtn.type='button';micBtn.className='mic-btn';micBtn.textContent='🎙️ تحدث بالمايك';
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){micBtn.disabled=true;micBtn.title='المتصفح الحالي لا يدعم التعرف الصوتي';}
 else micBtn.onclick=()=>{
  try{
   const rec=new SR();rec.lang='ar-EG';rec.interimResults=false;
   micBtn.classList.add('listening');micBtn.textContent='🎙️ جاري الاستماع…';
   rec.onresult=e=>{const transcript=e.results?.[0]?.[0]?.transcript||'';if(transcript)area.value=(area.value?area.value+' ':'')+transcript};
   rec.onend=()=>{micBtn.classList.remove('listening');micBtn.textContent='🎙️ تحدث بالمايك'};
   rec.onerror=()=>{micBtn.classList.remove('listening');micBtn.textContent='🎙️ تحدث بالمايك'};
   rec.start();
  }catch(_){coach('تعذر تشغيل الميكروفون في هذا المتصفح. اكتبي الرد بدلًا منه.')}
 };
 const send=document.createElement('button');send.type='button';send.className='choice-button direct-chat-choice';send.textContent='إرسال الرد';
 send.onclick=()=>speechSendLiveTurn(area.value,role);
 controls.append(roleBtn,micBtn,send);box.append(label,area,controls);say.append(box);
 btn('العودة للخطوات الموجهة',speechRenderScene);btn('تقرير SOAP',speechRenderSOAP);
}
async function speechSendLiveTurn(rawText,source='child'){
 const msg=String(rawText||'').trim();if(!msg)return;
 const item=SPEECH_CASES[speechCaseIndex];if(!item)return;
 screen('رد د. رورو — '+item.n,'جاري تجهيز استجابة الشخصية بناءً على سياق جلسة التخاطب.');
 bubble('د. رورو',msg,'doctor');
 const waiting=document.createElement('div');waiting.className='bubble context';waiting.textContent='جاري الاستجابة…';say.append(waiting);
 let data=null;
 try{
  const response=await fetch(CLINIC_AI_ENDPOINT,{
   method:'POST',headers:{'Content-Type':'application/json','apikey':CLINIC_SUPABASE_PUBLIC_KEY},
   body:JSON.stringify({
    clinic_type:'speech',source:source==='caregiver'?'caregiver':'child',user_message:msg,
    case_context:{name:item.n,age:item.age,diagnosis:item.diagnosis,complaint:item.complaint,target:item.target},
    history:speechTurns.slice(-6),memory:{rapport:Math.round(speechTrust*100)}
   }),cache:'no-store'
  });
  try{data=await response.json()}catch(_){}
  if(!response.ok)data=null;
 }catch(_){data=null;}
 const fallback=source==='caregiver'
  ?'ولي الأمر: «هجرّب أدي له وقته وأستخدم الاختيارات في البيت من غير ضغط».'
  :(item.id==='articulation'?'«حاضر يا دكتورة… سسس… سمكة!»':item.id==='fluency'?'«أيوة… أنا… عـ عايز أجرب القصة».':'«أرنب… نط!»');
 const reply=String(data?.character_reply||fallback);
 waiting.remove();bubble(source==='caregiver'?'ولي الأمر':item.n,reply,'patient');
 if(data?.coach_note)coach(data.coach_note);
 speechCurrentEmotion=data?.emotion||'curious';speechCurrentGesture=data?.gesture||'nod';
 speechCurrentActor=source;activeSpeaker=source==='caregiver'?'adult':'child';
 speechTrust=T.MathUtils.clamp(speechTrust+.02,0,1);speechTurns.push({doctor:msg,patient:reply});
 speakClinicVoice(reply,activeSpeaker);
 btn('متابعة الحوار الحر',speechRenderLiveDialogue);btn('تقرير SOAP',speechRenderSOAP);
}
function speechUseTool(index){
 const item=SPEECH_ROOM_TOOLS[index];if(!item)return;
 lastToyPos=V3(18.4+2.38,1.05,[.18,.92,1.68,2.43][index]);lastToyFocusTime=performance.now();
 mood=.35;tone(587);
 screen('أداة التخاطب — '+item.name,item.detail);
 bubble('د. رورو','هنستخدم الأداة كفرصة للتواصل والملاحظة، مش كاختبار ضغط على الطفل.','doctor');
 if(speechCaseSelected){
  const prompts=['خلينا نختار صورة. إيه اللي شايفه؟ ممكن تسميها أو تشير ليها.','بصي في المرآة على وضع الشفتين واللسان. نجرب الصوت بهدوء مع بعض؟','رتب الصور زي ما تحب. احكي القصة أو ورّيني إيه اللي حصل الأول.','نلاحظ الهوا وهو بيحرك المروحة. نجرب نفس هادي من غير استعجال.'];
  const replies=['الطفل ينظر للصور ويختار بطاقة.','الطفل يقترب من المرآة ويجرب وضع الفم.','الطفل يرتب بطاقتين ويشير إلى بداية القصة.','الطفل يتابع دوران المروحة ويجرب إخراج الهواء.'];
  bubble('د. رورو',prompts[index],'doctor');bubble(SPEECH_CASES[speechCaseIndex].n,replies[index],'patient');
  speechCurrentActor='child';speechCurrentEmotion='curious';speechCurrentGesture='lean_forward';activeSpeaker='child';
  speechTurns.push({doctor:prompts[index],patient:replies[index]});
 }
 btn('العودة إلى جناح التخاطب',speechLobby);
 if(speechCaseSelected)btn('العودة لملف الحالة',speechRenderOverview);
}
function leaveSpeechWing(){
 speechModeActive=false;speechCaseSelected=false;activeSpeaker='none';speechSetHud(true);
 setClinicRoom('walk');walkTarget=V3(14.65,1.72,2.78);
 screen('الممر الداخلي — مركز د. رورو','خرجتي من جناح التخاطب إلى الممر الداخلي. تقدري تكملي المشي داخل نفس المبنى أو ترجعي للاستقبال.');
 btn('🏛️ الاستقبال',()=>enterBuildingRoom('lobby3d'));
 btn('🧠 غرفة العلاج النفسي',()=>enterBuildingRoom('psych'));
 btn('💼 مكتب د. رورو',()=>enterBuildingRoom('office'));
}

function lobby(){
 speechModeActive=false;speechCaseSelected=false;speechSetHud(true);
 clinicJourney={phase:'idle',caseIndex:null,companionMode:'with',adultInOffice:false,token:'',startedAt:0};
 setClinicRoom('lobby3d');
 setTrust(0);bar.style.width='0%';mood=0;c=null;toolMode=false;
 const count=CASES.filter((x,k)=>done[k]!=null).length;
 screen('🏛️ استقبال مركز د. رورو — اختاري الحالة','موظفة الاستقبال موجودة في الكاونتر. اختاري ملف الحالة الخيالية، وهي هتسجل وصولها وتوجهها لمنطقة الانتظار قبل مقابلة الدكتورة.');
 if(H.receptionist)bubble('موظفة الاستقبال','أهلًا بيكي في مركز د. رورو. اختاري ملف الحالة، وأنا هساعدكم في إجراءات الوصول.','patient');
 const grid=document.createElement('div');grid.className='cases-grid';
 CASES.forEach((x,k)=>{
  const open=isUnlocked(k),complete=!!done[k];
  const b=document.createElement('button');b.type='button';
  b.className='level-choice case-card-btn';
  b.disabled=!open;b.setAttribute('aria-disabled',String(!open));
  b.onclick=()=>start(k);
  const top=document.createElement('div');top.className='case-card-top';
  const badge=document.createElement('span');
  badge.className='case-badge '+(complete?'done':open?'open':'locked');
  badge.textContent=complete?'✓ مكتملة':open?'متاح الآن':'🔒 لاحقاً';
  const age=document.createElement('span');age.className='case-age';age.textContent=x.age;
  top.append(badge,age);
  const name=document.createElement('strong');name.className='case-name';name.textContent=x.n;
  const why=document.createElement('small');why.className='case-why';why.textContent=x.why;
  b.append(top,name,why);
  grid.append(b);
 });
 say.append(grid);
 const actions=document.createElement('div');actions.className='lobby-actions-grid';
 const addAct=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;actions.append(b);return b};
 addAct('🗣️ دخول جناح التخاطب',()=>enterBuildingRoom('speech'));
 addAct('🏅 إنجازاتي',openAchievements);
 addAct('إزاي ألعب؟',intro);
 addAct('مبادئ المحاكاة',principles);
 if(count)addAct(freeMode?'إيقاف اللعب الحر':'اللعب الحر',()=>{freeMode=!freeMode;lobby()});
 if(count)addAct('مسح السجل',clearProgress);
 opts.append(actions);
 updateJourney();
}
function principles(){screen('مبادئ العمل داخل المحاكاة',`١) افصلي بين الملاحظة والتفسير.
٢) استخدمي أسئلة مفتوحة ولغة تناسب عمر الطفل.
٣) اقبلي الصمت والإشارة واللعب كطرق للتواصل.
٤) افهمي السياق من الطفل والأسرة والمدرسة قبل أي استنتاج.
٥) عند ظهور خطر أو احتياج طبي/نمائي، أوقفي المحاكاة واتبعي مسار الأمان والإحالة المناسب في الواقع.

الحالات افتراضية، ومحتواها ليس بروتوكولًا علاجيًا.`);btn('مرجع NHS: التعامل مع الصمت في مواقف محددة',()=>window.open('https://www.nhs.uk/mental-health/conditions/selective-mutism/','_blank','noopener'));btn('مرجع Alder Hey: دعم التواصل دون ضغط',()=>window.open('https://www.alderhey.nhs.uk/conditions/patient-information-leaflets/what-is-selective-mutism/','_blank','noopener'));btn('رجوع للاستقبال',lobby)}
function clearProgress(){if(!window.confirm('هتمسحي سجل إنجاز الحالات والشارات من هذا المتصفح؟'))return;done={};gameProfile={xp:0,badges:[],caseBest:{}};try{localStorage.removeItem('clinic3');localStorage.removeItem('clinicGameProfileV1')}catch{}lobby()}
function start(k){
 if(!isUnlocked(k)){coach('الحالة دي هتتفتح بعد إكمال الحالة السابقة.');return}
 cur=k;c=CASES[k];i=0;log=[];observations=[];observationSelections=[];observationCorrect=0;observationMistakes=0;selectedTool=null;toolMode=false;planCorrect=0;caseXP=0;sortedPlan=[];sessionNotes=[];freeAnswers=[];currentStreak=0;bestStreak=0;lastDecisionLevel='neutral';caseMemory=freshCaseMemory();parentTrust=.35;schoolTrust=.2;interviewResumeStage=0;
 setTrust(.25);setParentTrust(.35);setSchoolTrust(.2);setProgress();mood=-.25;shirts.forEach(o=>o.material.color.set(c.c));
 beginReceptionArrival(k);
}
let lastObservedFeedback='';
function observe(){
 const decoys=c.decoys|| (c.n==='سليم'?['سليم عنده حتمًا قلق انفصال','ماما هي سبب المشكلة']:c.n==='مريم'?['مريم غيورة من أخوها بالتأكيد','رسمها يثبت وجود مشكلة محددة']:['يوسف عنده تشخيص محدد من صمته','هو لا يريد التواصل مع أحد']);
 const options=c.watch.concat(decoys);
 screen('تحدي الملاحظة — اختاري ما شاهدتيه فعلًا','اختاري فقط السلوك الظاهر الذي يمكن رؤيته أو سماعه (ولا تختاري التفسيرات أو الأحكام الجاهزة). عند الضغط على أي خيار سيظهر لك تقييم فوري لدقته.');
 bubble('ملاحظة من المشهد',c.story,'context');
 if(lastObservedFeedback){
  const fb=document.createElement('div');
  fb.className='coach';
  fb.textContent=lastObservedFeedback;
  say.append(fb);
 }
 options.forEach(w=>{
  const chosen=observationSelections.includes(w);
  const b=btn((chosen?'✓ ':'＋ ')+w,()=>{
   const nextChosen=!chosen;
   observationSelections=chosen?observationSelections.filter(x=>x!==w):observationSelections.concat(w);
   if(nextChosen){
    lastObservedFeedback=c.watch.includes(w)
     ?'✓ اختيار دقيق: «'+w+'» يصف سلوكًا ظاهرًا يمكن ملاحظته دون افتراض سبب.'
     :'⚠ تنبيه: «'+w+'» يعتبر تفسيرًا أو حكمًا متسرعًا وليس سلوكًا ظاهرًا — يُفضل عدم اختياره.';
   }else{
    lastObservedFeedback='';
   }
   observe();
  });
  b.setAttribute('aria-pressed',String(chosen));
  if(chosen)b.classList.add('selected-choice');
 });
 btn('اعتمدي الملاحظات وابدئي الحوار',()=>{
  lastObservedFeedback='';
  observations=observationSelections.filter(x=>c.watch.includes(x));
  observationCorrect=observations.length;
  observationMistakes=observationSelections.length-observations.length;
  caseXP+=Math.max(0,observationCorrect*2-observationMistakes);
  coach('اختيار الملاحظات الظاهرة يساعدنا نجمع معلومات. وصف السلوك لا يساوي تشخيصًا، والقرائن وحدها لا تكفي لتحديد السبب.');
  choosePlayTool();
 });
 notesButton();
}

function choosePlayTool(){
 toolMode=true;selectedTool=null;
 const names=['مكعبات البناء','الرسم والألوان','دمية أو أرنب','بطاقات المشاعر'];
 const details=['اعملي مساحة لعب يختار الطفل منها بنفسه.','خلي الرسم مدخلًا لوصف ما يراه الطفل، من غير تفسير الرموز عنه.','استخدمي الدمية لفتح حوار غير مباشر من غير ضغط.','ساعدي الطفل يختار كلمة أو صورة تعبّر عن إحساسه.'];
 screen('ركن اللعب — اختاري أداة من الغرفة','اختاري لعبة من الأزرار أو المسي إحدى القطع الملونة في المشهد ثلاثي الأبعاد. كل اختيار يفتح استجابة مختلفة داخل السيناريو.');
 names.forEach((name,k)=>btn(name+' — '+details[k],()=>selectPlayTool(k)));
 notesButton();
}
let lastToyFocusTime=0,lastToyPos=null;
function selectPlayTool(k){
 toolMode=false;selectedTool=k;caseXP+=4;mood=.45;talk=1.7;setTrust(trust+.06);
 const target=toys[k%Math.max(1,toys.length)];
 if(target){
  target.userData.hop=1;
  lastToyPos=target.position.clone().add(new T.Vector3(0,.22,0));
  lastToyFocusTime=performance.now();
  toys.forEach((group,n)=>group.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissive.set(n===k?'#8b6a28':'#000000')}));
 }
 const response=c.n==='سليم'?['سليم يبدأ يبني بيتًا ويترك الباب مفتوحًا.','سليم يختار لونًا ويرسم بابًا قريبًا من ماما.','سليم يحرك الدمية ناحية الكرسي اللي جنب أمه.','سليم يشير لبطاقة تعبّر عن التردد.']:c.n==='مريم'?['مريم ترتب المكعبات وتشرح هي عايزة إيه.','مريم تختار لونًا وتحكي عن يومها.','مريم تبدأ تحكي من خلال الدمية بدل ما تتكلم عن نفسها مباشرة.','مريم تختار بطاقة وتقول إمتى بتحس بكده.']:['يوسف يمد إيده ناحية المكعبات ويختار واحدًا.','يوسف يرسم إشارة بدل الكلام.','يوسف يحرك الدمية ويشارك بطريقته.','يوسف يشير لبطاقة من غير إجبار على الكلام.'];
 screen('اختيار اللعب — '+['المكعبات','الألوان','الدمية','بطاقات المشاعر'][k],'اختيارك وسيلة تواصل، مش اختبار للطفل. سيبي له حرية يرفض أو يغيّر النشاط.');
 bubble('اللعبة المختارة',details[k],'doctor');bubble(c.n,response[k],'patient');
 btn('نبدأ باتفاق المقابلة',beginOpeningAgreement);notesButton();
}
function beginOpeningAgreement(){
 const cfg=CASE_REALISM[cur];
 screen('اتفاق البداية — نفهم الهدف والخصوصية','قبل الأسئلة، لازم الأسرة والطفل يعرفوا ليه بنتكلم، وإيه حدود الخصوصية، وإن الطفل يقدر يطلب استراحة أو يرفض سؤالًا.');
 bubble('ولي الأمر',cfg.parentOpening,'patient');
 renderInterviewQuestion('الطفل والأسرة','هتشرحي المقابلة إزاي، وإيه حدود الخصوصية، وإزاي يقدر الطفل يطلب استراحة؟','ابدئي بشرح بسيط ومناسب للعمر قبل جمع التفاصيل.');
 renderChoiceHeading('اختاري شرح الدكتورة للأسرة والطفل','اختاري صياغة تشرح الهدف والحدود وتطلب الموافقة.');
 const choices=[
  {text:'«هنتكلم عشان نفهم اللي بيمر بيه طفلك، مش عشان نحكم عليه. هنسمع رأيه ورأيك، وهنحافظ على خصوصيته، ولو ظهر خطر يستدعي حماية هنوضح الخطوة اللازمة. ينفع نبدأ؟»',reply:'الأم تهز رأسها: «كده فهمت. المهم ما نحسّسوش إنه متهم».',score:1,trust:.13,coach:'شرحتي الهدف وحدود السرية وأشركتِ الأسرة بدل افتراض موافقتها.'},
  {text:'«كل اللي يتقال هنا هيفضل سر مهما حصل، ومش هقول لأي حد أبدًا».',reply:'الأم تسأل: «حتى لو فيه حاجة تخص سلامته؟»',score:0,trust:-.13,coach:'الوعد بسرية مطلقة غير دقيق؛ يجب شرح الاستثناءات المتعلقة بالحماية والسلامة.'},
  {text:'«خلينا نبدأ الأسئلة بسرعة، وبعدها أبقى أشرح لكم».',reply:'الأم تبدو مترددة: «طب إحنا جايين عشان إيه بالضبط؟»',score:.2,trust:-.05,coach:'تجاوز الشرح والموافقة قد يجعل الطفل والأسرة يشعران بأن المقابلة مفروضة.'}
 ];
 choices.forEach((o,k)=>btn(o.text,()=>finishOpeningAgreement(o,choices)));
 notesButton();
}
function finishOpeningAgreement(option,choices){
 const level=option.score>=.85?'best':option.score>=.3?'partial':'wrong';
 setParentTrust(parentTrust+option.trust);
 caseMemory.interviews.opening=true;
 addCaseEvidence('family',CASE_REALISM[cur].parentOpening);
 addCaseEvent('opening',option.text);
 screen('رد الأسرة على شرح المقابلة','');
 bubble('إنتِ',option.text,'doctor');bubble('ولي الأمر',option.reply,'patient');
 choiceFeedback(choices,option);
 btn('نسمع الطفل بالطريقة اللي تناسبه',ask);
 notesButton();
}
function beginFamilyInterview(fromReception=false){
 if(clinicJourney.phase==='consultation'&&!clinicJourney.adultInOffice&&!fromReception){
  inviteCaregiverToSession().then(()=>beginFamilyInterview(true));return;
 }

 const cfg=CASE_REALISM[cur];
 screen('مقابلة ولي الأمر — رواية الأسرة','بعد ما سمعنا جزءًا من الطفل، هنتكلم مع ولي الأمر بشكل منفصل نسبيًا. هنسمع تجربته من غير لوم، وهنفصل بين اللي شاهده بنفسه واللي استنتجه.');
 if(caseMemory.lastParentMemoryLine)bubble('ذاكرة ولي الأمر',caseMemory.lastParentMemoryLine,'context');
 bubble('ولي الأمر',cfg.parentOpening,'patient');
 renderInterviewQuestion('ولي الأمر','عايزة أفهم بداية المشكلة، والتغييرات اللي حصلت، وإيه اللي بتلاحظيه قبل الموقف وبعده.','دي مقابلة مستقلة لسماع رواية الأسرة، مش سؤال موجّه للطفل.');
 renderChoiceHeading('اختاري سؤال الدكتورة للأم','اختاري سؤالًا واحدًا، أو اكتبي سؤالك بنفسك بدل الاختيارات الجاهزة.');
 cfg.parentOptions.forEach((o,k)=>btn(o.text,()=>finishFamilyOpening(k)));
 const familyChat=btn('💬 اسألي ولي الأمر بطريقتك',()=>{caseMemory.dialogue.activeQuestion=cfg.parentOptions[0]?.text||'احكيلي عن بداية الموقف.';freePractice('family')});
 familyChat.classList.add('direct-chat-choice');
 notesButton();
}
function finishFamilyOpening(k){
 const cfg=CASE_REALISM[cur],o=cfg.parentOptions[k];
 setParentTrust(parentTrust+o.trust);
 caseMemory.branch=o.score>=.85?'family-open':o.score>=.3?'family-limited':'family-defensive';
 caseMemory.parentOpeningChoice=o.text;
 addCaseEvidence('family',o.fact);
 addCaseEvent('family',o.text);
 screen('استجابة ولي الأمر','');
 bubble('إنتِ',o.text,'doctor');bubble('ولي الأمر',o.reply,'patient');choiceFeedback(cfg.parentOptions,o);
 if(o.score<.3)bubble('ملاحظة المقابلة','ولي الأمر بقى أكثر تحفظًا. محتاجين نرجع للاعتراف بمشاعره ونسأل سؤالًا أهدأ قبل استكمال التفاصيل.','context');
 btn('نكمل فهم أثر المشكلة على الأسرة',beginFamilyFeeling);
 notesButton();
}
function beginFamilyFeeling(){
 const cfg=CASE_REALISM[cur];
 screen('مقابلة الأسرة — أثر المشكلة على البيت','مش كفاية نعرف سلوك الطفل؛ لازم نفهم ضغط الرعاية، نقاط قوة الأسرة، وإيه اللي تقدر الأسرة تجربه بالفعل.');
 bubble('ولي الأمر',cfg.parentFeelingPrompt,'patient');
 renderInterviewQuestion('ولي الأمر','إيه اللي بيحصل في البيت قبل الموقف وبعده؟ وإيه اللي بيكون مرهق ليكي أو بيساعد الطفل؟','خلي السؤال عن خبرة مقدم الرعاية، من غير لوم أو افتراض سبب.');
 renderChoiceHeading('اختاري رد الدكتورة على الأم','الرد ممكن يبدأ بالاعتراف بمشاعرها، ثم استكشاف مثال محدد.');
 cfg.parentFeelingOptions.forEach((o,k)=>btn(o.text,()=>finishFamilyFeeling(k)));
 const feelingChat=btn('💬 تابعي مع الأم بسؤال من عندك',()=>{caseMemory.dialogue.activeQuestion=cfg.parentFeelingOptions[0]?.text||'إيه أكتر وقت بيكون صعب؟';freePractice('family')});
 feelingChat.classList.add('direct-chat-choice');
 notesButton();
}
function finishFamilyFeeling(k){
 const cfg=CASE_REALISM[cur],o=cfg.parentFeelingOptions[k];
 setParentTrust(parentTrust+o.trust);
 caseMemory.parentFeelingChoice=o.text;
 addCaseEvidence('family',o.fact);
 addCaseEvent('family-feeling',o.text);
 screen('استجابة الأسرة','');bubble('إنتِ',o.text,'doctor');bubble('ولي الأمر',o.reply,'patient');choiceFeedback(cfg.parentFeelingOptions,o);
 btn('نتفق مع الطفل على شكل المقابلة',beginChildAssent);
 notesButton();
}
function beginChildAssent(){
 const age=parseInt(String(c.age).replace(/[^0-9]/g,''),10)||6;
 const preference=age>=7?'«ممكن نتكلم شوية لوحدنا، بس ماما تبقى مستنياني قريبة».':'«ماما تفضل قريبة مني دلوقتي، وممكن أوريكي باللعب».';
 screen('وقت خاص مع الطفل — بموافقته','الحديث الفردي قد يساعد بعض الأطفال، لكنه مش شرط ولا يتفرض. هنشرح للطفل حدود الخصوصية، ونسأله عن راحته، ونحترم اختياره.');
 bubble('ولي الأمر','«هتتكلموا لوحدكم؟ أنا عايزة أطمن إنه فاهم اللي بيحصل».','patient');
 bubble(c.n,preference,'patient');
 const choices=[
  {text:'«هشرح له إن من حقه يختار ماما قريبة أو وقت قصير لوحده، وإننا مش هنخبي عنه حدود الخصوصية، وممكن يوقف في أي وقت».',reply:preference+' ويبدو إنه فهم إن الاختيار في إيده.',score:1,trust:.12,coach:'أخذتِ موافقة مناسبة وشرحتِ الحدود واحترمتِ تفضيل الطفل بدل فرض الانفراد.'},
  {text:'«هقول له إن كل حاجة سر ومش هتطلع بره الأوضة أبدًا».',reply:'الطفل يسأل: «حتى لو أنا أو حد تاني مش آمن؟»',score:0,trust:-.1,coach:'لا ينبغي الوعد بسرية مطلقة؛ يجب شرح متى نحتاج مشاركة معلومة لحماية الطفل.'},
  {text:'«هطلب من ماما تخرج، والطفل هيتكلم لما يلاقي نفسه لوحده».',reply:'الطفل يمسك إيد ماما ويقول: «أنا مش عايزها تمشي دلوقتي».',score:0,trust:-.14,coach:'الانفراد لا يُفرض. نحتاج موافقة الطفل ومراعاة العمر والسياق، ويمكن إجراء جزء من المقابلة بوجود مقدم الرعاية.'}
 ];
 choices.forEach((o,k)=>btn(o.text,()=>finishChildAssent(o,choices,age)));
 notesButton();
}
function finishChildAssent(option,choices,age){
 const cfg=CASE_REALISM[cur],best=option.score>=.85;
 caseMemory.interviews.childAssent=best;
 caseMemory.interviews.childPrivate=best&&age>=7;
 caseMemory.interviews.family=true;
 caseMemory.childPreference=age>=7?'وافق على وقت قصير منفرد مع بقاء ولي الأمر قريبًا':'فضّل بقاء ولي الأمر قريبًا أثناء اللعب';
 addCaseEvidence('child',age>=7?'اختار وقتًا قصيرًا للحديث منفردًا مع معرفة أن ولي الأمر قريب.':'فضّل أن يبقى ولي الأمر قريبًا أثناء نشاط اللعب؛ تم احترام اختياره.');
 addCaseDifference(cfg.perspectiveDifference);
 addCaseEvent('child-assent',option.text);
 screen('اتفاق المقابلة مع الطفل والأسرة','');
 bubble('إنتِ',option.text,'doctor');bubble(c.n,option.reply,'patient');choiceFeedback(choices,option);
 bubble('ملحوظة مهنية',caseMemory.interviews.childPrivate?'الطفل وافق على وقت قصير منفرد، مع توضيح أن له حق التوقف.':'الطفل فضّل وجود ولي الأمر قريبًا؛ ده اختيار محترم ومش معناه رفض التعاون.','context');
 renderCaseDossier();
 btn('نرجع للطفل ونكمل الحالة',()=>{i=2;ask()});
 notesButton();
}
function beginSchoolInterview(){
 const cfg=CASE_REALISM[cur];
 screen('التواصل مع المدرسة — موافقة وحدود','معلومات المدرسة مصدر إضافي، وليست بديلًا عن كلام الطفل والأسرة. قبل التواصل نحدد الغرض والمعلومات الضرورية ونطلب موافقة ولي الأمر.');
 bubble('ولي الأمر',cfg.schoolConsentPrompt,'patient');
 renderInterviewQuestion('ولي الأمر','هل تسمحي بتواصل محدود مع المدرسة؟ وما المعلومات التي توافقين على مشاركتها؟','موافقة الأسرة وحدود المعلومات تسبق أي تواصل مع المدرسة.');
 renderChoiceHeading('اختاري رد الدكتورة على سؤال الأم','وضحي الغرض، وأقل قدر لازم من المعلومات، وما لن تتم مشاركته.');
 cfg.schoolPermissionOptions.forEach((o,k)=>btn(o.text,()=>finishSchoolPermission(k)));
 notesButton();
}
function finishSchoolPermission(k){
 const cfg=CASE_REALISM[cur],o=cfg.schoolPermissionOptions[k];
 caseMemory.interviews.schoolConsent=!!o.consent;
 addCaseEvidence('family',o.fact);
 addCaseEvent('school-permission',o.text);
 setParentTrust(parentTrust+o.trust);
 screen('قرار التواصل مع المدرسة','');
 bubble('إنتِ',o.text,'doctor');bubble('ولي الأمر',o.reply,'patient');choiceFeedback(cfg.schoolPermissionOptions,o);
 if(o.consent){setSchoolTrust(.48);btn('نجهز سؤالًا محددًا للمعلمة',beginTeacherInterview)}
 else{
  addCaseEvent('school','لم تُجمع معلومات من المدرسة احترامًا لعدم وجود موافقة واضحة.');
  caseMemory.unknowns.push('ملاحظات المدرسة عن السلوك في البيئة التعليمية');
  bubble('قرار الخصوصية','هنحترم عدم الموافقة. نقدر نكمل بالمعلومات الحالية ونوضح للأسرة إن ده سؤال مفتوح لو قررت تشارك لاحقًا.','context');
  btn('نكمل الحالة بالمعلومات المتاحة',finishSchoolPhase);
 }
 notesButton();
}
function beginTeacherInterview(){
 const cfg=CASE_REALISM[cur];
 screen('مقابلة المدرسة — ملاحظة لا تشخيص','هنسأل عن أمثلة قابلة للملاحظة، السياق، نقاط القوة، وما الذي يساعد الطفل. دور المدرسة وصف ما تراه، وليس وضع تشخيص.');
 bubble('المعلمة',cfg.teacherPrompt,'patient');
 renderInterviewQuestion('المعلمة','ممكن تحكيلي مثالًا محددًا من الفصل: إيه اللي حصل، وفي أي وقت، وإيه اللي ساعد الطفل؟','دور المعلمة وصف ما شاهدته في المدرسة، وليس تشخيص الطفل أو تفسير ما يحدث في البيت.');
 renderChoiceHeading('اختاري سؤال الدكتورة للمعلمة','اسألي عن موقف قابل للملاحظة، ونقاط القوة، وما الذي جرّبته المدرسة.');
 cfg.teacherOptions.forEach((o,k)=>btn(o.text,()=>finishTeacherInterview(k)));
 const teacherChat=btn('💬 اسألي المعلمة بطريقتك',()=>{caseMemory.dialogue.activeQuestion=cfg.teacherOptions[0]?.text||'إيه اللي بتلاحظيه في الفصل؟';freePractice('school')});
 teacherChat.classList.add('direct-chat-choice');
 notesButton();
}
function finishTeacherInterview(k){
 const cfg=CASE_REALISM[cur],o=cfg.teacherOptions[k];
 setSchoolTrust(schoolTrust+o.trust);
 caseMemory.interviews.school=o.score>=.6;
 addCaseEvent('teacher',o.text);
 if(o.score>=.6){
  addCaseEvidence('school',o.fact);
  addCaseEvidence('school',cfg.schoolReport);
  caseMemory.unknowns=caseMemory.unknowns.filter(x=>x!=="ملاحظات المدرسة عن السلوك في البيئة التعليمية");
 }else{
  addCaseEvidence('school',o.fact);
  caseMemory.unknowns.push("أمثلة مدرسية أكثر تحديدًا عبر أيام ومواقف متعددة");
 }
 screen('رد المعلمة','');bubble('إنتِ',o.text,'doctor');bubble('المعلمة',o.reply,'patient');choiceFeedback(cfg.teacherOptions,o);
 if(o.score<.6)btn('أعيد صياغة السؤال للمعلمة',beginTeacherInterview);
 btn('نقفل مقابلة المدرسة ونراجع الملف',finishSchoolPhase);
 notesButton();
}
function finishSchoolPhase(){
 caseMemory.interviews.schoolDone=true;
 if(!caseMemory.interviews.schoolConsent)addCaseEvent('school','لم تُجرَ مقابلة مدرسية دون موافقة؛ المعلومة تظل غير متاحة.');
 if(caseMemory.interviews.schoolConsent&&!caseMemory.interviews.school)caseMemory.unknowns.push("لم تكتمل ملاحظات المدرسة بعد؛ نحتاج سؤالًا وصفيًا غير تشخيصي");
 renderCaseDossier();
 screen('تجميع المعلومات — الطفل والأسرة والمدرسة','كل مصدر بيحكي جزءًا من الصورة. اختلاف الملاحظات مش معناه إن حد بيبالغ؛ ممكن السلوك يتغير حسب المكان والناس والمهمة.');
 renderCaseDossier();
 btn('نرجع للطفل ونكمل',()=>{i=4;ask()});
 notesButton();
}

function dialogueSourceForScene(scene){
 const label=scene?.from||'';
 if(/معلمة|المعلمة|مدرسة|الحضانة/.test(label))return 'school';
 if(/ماما|بابا|الأم|الأب|ولي الأمر/.test(label))return 'family';
 return 'child';
}
function adaptiveSceneForCurrentStage(scene){
 const turns=caseMemory?.dialogue?.turns||[];
 const last=turns[turns.length-1];
 let intro=scene.intro,prompt=scene.prompt,branchNote='';
 if(trust<.28&&i>0){
  intro+=' '+c.n+' لسه محتاج وقت، وبيفضل إنك تسيبي له الاختيار بين الكلام واللعب أو الإشارة.';
  prompt='«تحب نكمل بالطريقة دي، ولا نرجع لحاجة أسهل؟ وإيه اللي يخليك مرتاح دلوقتي؟»';
  branchNote='المشاركة محدودة؛ الأولوية لاستعادة الأمان والاختيار قبل جمع تفاصيل جديدة.';
 }else if(last){
  const depth=(turns.filter(turn=>turn.topic===last.topic).length)||1;
  const branches={
   medical:{intro:'بعد ما اتفتح موضوع الأعراض الجسدية، الشخصية ترجع للتفصيلة دي بدل ما نفترض إن سببها نفسي.',prompt:'«خلينا نفصل بين توقيت العرض والموقف: بيحصل في أيام تانية؟ وراجعتموه طبيًا لو بيتكرر؟»'},
   timeline:{intro:'التفصيلة الزمنية اللي ذكرتيها بقت جزءًا من الصورة، ولسه محتاجين نعرف إيه اللي سبقها.',prompt:'«إيه اللي اتغير قبل بداية الموضوع؟ وهل حصل مرة واحدة ولا بدأ يزيد بالتدريج؟»'},
   school:{intro:'الشخصية بتقارن بين اللي بيحصل في البيت واللي بيظهر في المدرسة، من غير ما نعتبر اختلاف السياق تناقضًا.',prompt:'«بيختلف الموقف حسب الشخص أو النشاط أو وقت اليوم؟ ممكن نفتكر مثالًا محددًا؟»'},
   family:{intro:'الكلام السابق فتح جانب الأسرة والروتين؛ نحتاج نفهم احتياج الطفل واحتياج مقدم الرعاية معًا.',prompt:'«إيه اللي بيحصل في البيت قبل الموقف وبعده؟ وإيه اللي بيساعد ولو شوية؟»'},
   peer:{intro:'المشهد بيرجع لموقف العلاقة مع الأطفال، مش لوصف ثابت لشخصية الطفل.',prompt:'«مين كان موجود؟ وإيه اللي حصل قبل الخلاف مباشرة وبعده؟»'},
   impact:{intro:'بنوسع الصورة من الموقف نفسه لتأثيره على اليوم العادي.',prompt:'«أكتر حاجة اتأثرت إيه: النوم أو الأكل أو اللعب أو المدرسة؟ وإمتى بيكون الأمر أسهل؟»'},
   strengths:{intro:'بنرجع لنقاط القوة والحاجات اللي بتنجح، مش للصعوبة وحدها.',prompt:'«إيه اللي بيخلي الموقف أسهل؟ ومين أو إيه بيساعدك تحس براحة؟»'},
   emotion:{intro:'الشخصية بتحتاج نسمع إحساسها من غير ما نستعجل تفسيره.',prompt:'«لما الإحساس ده يظهر، إيه اللي بيحصل حواليك؟ وإيه اللي بتحتاجه وقتها؟»'},
   autonomy:{intro:'الشخصية اختارت طريقة تواصل، وهنحترم الطريقة دي بدل الضغط.',prompt:'«تحب تختار لعبة أو ترسم أو تشير؟ وممكن نوقف في أي وقت.»'}
  };
  const branch=branches[last.topic];
  if(branch){
   if(depth>1&&last.topic==='medical')branch.prompt='«عايزة أتأكد من النمط من غير افتراض: الألم بيبدأ فين، وبيستمر قد إيه، وإيه اللي لاحظتوه خارج الموقف؟»';
   intro=branch.intro;
   prompt=branch.prompt;
   branchNote='المسار الحالي اتحدد من محور الحوار السابق: '+last.topic+'.';
  }
 }
 if(caseMemory?.differences?.length&&i>=2&&last?.topic!=='timeline'){
  branchNote+=(branchNote?' ':'')+'فيه اختلاف بين روايات المصادر؛ لازم نراجع واقعة واحدة وتوقيتها قبل أي تفسير.';
 }
 return {intro,prompt,branchNote};
}
function ask(){
 const s=c.scenes[i];setProgress();screen(c.n+' — '+s.title,'');
 if(i>0&&caseMemory?.lastMemoryLine){bubble('الطفل فاكر اللي حصل',caseMemory.lastMemoryLine,'context');caseMemory.lastMemoryLine=''}
 if(i>0&&caseMemory?.lastParentMemoryLine){bubble('ذاكرة ولي الأمر',caseMemory.lastParentMemoryLine,'context');caseMemory.lastParentMemoryLine=''}
 if(i>0){
  const previous=log[i-1]||{};
  const priorScore=previous.followupScore??previous.score??0;
  const priorBest=Math.max(...(c.scenes[i-1]?.followup?.options||[]).map(o=>Number(o.score)||0),0);
  const line=trust<.28
   ?c.n+' لسه متحفّظ شوية، وبيبص ناحية ولي أمره قبل ما يكمل الكلام.'
   :trust>=.62
    ?c.n+' بدأ يحس إنك بتسمعيه، فبيشارك تفاصيل أكتر من غير استعجال.'
    :c.n+' بيتابع رد فعلك وبيختبر إذا كان يقدر يحكي براحة.';
  bubble('تطور العلاقة',line,'context');
  if(priorScore<priorBest*.3&&priorBest>0)bubble('أثر القرار السابق','الرد السابق خلّى المشاركة أصعب؛ المرحلة دي فرصة ترجعي تبني الأمان خطوة خطوة.','context');
 }
 const attempts=log[i]?.choiceAttempts||0;
 if(attempts>0)bubble('إعادة المحاولة','شفتي أثر الاختيار الأول. جرّبي صياغة مختلفة وخدي بالك من استجابة الشخصية.','context');
 const adaptive=adaptiveSceneForCurrentStage(s);
 const targetSource=dialogueSourceForScene(s),targetLabel=sourceLabelFor(targetSource);
 caseMemory.dialogue.activeSource=targetSource;
 if(adaptive.branchNote)bubble('سياق من الحوار السابق',adaptive.branchNote,'context');
 bubble(s.from||c.n,adaptive.intro,'patient');
 renderInterviewQuestion(targetLabel,adaptive.prompt,'اسمعي رد الشخصية أولًا، ثم اختاري رد الدكتورة أو اكتبي صياغتك بنفسك.');
 renderChoiceHeading('اختاري رد الدكتورة','كل اختيار يمثل طريقة مختلفة للرد على كلام '+targetLabel+'؛ راقبي أثره في الرسالة التالية.');
 const directChat=btn('💬 افتحي محادثة مباشرة مع '+targetLabel+' — واكتبي سؤالك بطريقتك',()=>{caseMemory.dialogue.activeQuestion=adaptive.prompt;freePractice(targetSource)});
 directChat.classList.add('direct-chat-choice');
 if('speechSynthesis' in window)btn('🔊 اسمعي الحوار بصوت الجهاز',()=>speakText((s.from||c.n)+'. '+adaptive.intro+' '+adaptive.prompt));
 const shuffled=s.options.map((o,k)=>({o,k}));
 for(let x=shuffled.length-1;x>0;x--){const y=Math.floor(Math.random()*(x+1));[shuffled[x],shuffled[y]]=[shuffled[y],shuffled[x]]}
 shuffled.forEach(({o,k},index)=>{const b=btn(o.text,()=>pick(k));b.classList.add('answer-option');b.dataset.choice=String(index+1)});
 const quickAskBox=document.createElement('div');quickAskBox.className='dialogueEngine';
 const qLbl=document.createElement('strong');qLbl.textContent='✍️ أو اكتبي سؤالك الخاص لـ '+targetLabel+' الآن (وتظهر إجابته فوق رأسه في المشهد):';
 const qInput=document.createElement('textarea');qInput.style.minHeight='68px';
 qInput.placeholder=targetSource==='family'?'مثال: هل لاحظتي توتره في مواقف تانية غير الحضانة؟':'مثال: تحب تقولي إيه أكتر حاجة مضايقاك يا '+c.n+'؟';
 const qSend=document.createElement('button');qSend.type='button';qSend.textContent='إرسال سؤالي إلى '+targetLabel;
 qSend.onclick=()=>{const val=qInput.value.trim();if(!val){qInput.focus();return}qSend.disabled=true;qSend.textContent=targetLabel+' بيفكر في الرد…';caseMemory.dialogue.activeQuestion=adaptive.prompt;runTypedDialogue(val,false,targetSource);};
 quickAskBox.append(qLbl,qInput,qSend);say.append(quickAskBox);
 notesButton();
}

function normalizeArabic(value){
 return String(value||'').toLowerCase().normalize('NFKC')
  .replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي')
  .replace(/[ـ،؛؟!.,:()\[\]{}"']/g,' ').replace(/\s+/g,' ').trim();
}
function phraseCount(text,phrases){const padded=' '+text+' ';return phrases.reduce((n,p)=>{const q=normalizeArabic(p);return n+(q.includes(' ')?(text.includes(q)?1:0):(padded.includes(' '+q+' ')?1:0))},0)}
function hasAnyPhrase(text,phrases){
 return phrases.some(phrase=>text.includes(normalizeArabic(phrase)));
}
function hasUnnegatedPhrase(text,phrases){
 return phrases.some(phrase=>{
  const q=normalizeArabic(phrase),at=text.indexOf(q);
  if(at<0)return false;
  const prefix=text.slice(Math.max(0,at-18),at);
  return !/(مش|ما|مفيش|محصلش|متعرضتش|عمري ما)\s*$/.test(prefix);
 });
}
function analyzeTypedReply(value){
 const t=normalizeArabic(value);
 const signals={
  empathy:hasAnyPhrase(t,['فاهم شعورك','حاسس بيك','واضح ان','باين ان','صعب عليك','ده مخيف','مضايقك','زعلك','من حقك','شكرا انك قلت','مقدر شعورك','شايف ان ده صعب','متفهم']),
  open:hasAnyPhrase(t,['احكيلي','ممكن تحكي','ايه اللي','ايه حصل','امتي','ازاي','مين','فين','تحب','تفتكر','ممكن نفهم','عايز افهم','ايه رايك','ايه اكتر','حصل بعد كده','ممكن توضح']),
  autonomy:hasAnyPhrase(t,['خد وقتك','براحتك','مش لازم','مش هنضغط','اختار','ممكن تشاور','ممكن نرسم','لو تحب','تحب نبدأ','ماما تقعد','نقدر نستني','ممكن نوقف']),
  timeline:hasAnyPhrase(t,['امتي بدأ','من امتي','اول مرة','من وقت','من يوم','قبل كده','بعد ما','من ساعتها','بقاله','بقالها','من فترة','امبارح','النهارده']),
  medical:hasAnyPhrase(t,['وجع','الم','بطن','صداع','دوخة','تعب','نوم','شهية','بياكل','بتاكل','بيشرب','بتشرب','طبيب','دكتور']),
  school:hasAnyPhrase(t,['مدرسة','حضانة','فصل','معلمة','زمايل','زملاء','الفسحة','الواجب','الامتحان']),
  family:hasAnyPhrase(t,['ماما','بابا','الام','الاب','البيت','اخوه','اخته','البيبي','الاسرة','ولي الامر']),
  peer:hasAnyPhrase(t,['صاحبه','صاحبتها','زميل','زميلة','الاطفال','اللعبة','الدور','اتخانق','خلاف','زق','تنمر']),
  impact:hasAnyPhrase(t,['اثر','بيأثر','بتأثر','بيمنعه','مش قادر','مش قادرة','مش بيعرف','مش بتعرف','مش بيقدر','مش بتقدر','توقف عن','قلل','الاكل','النوم','اللعب','المذاكرة','الواجب']),
  strengths:hasAnyPhrase(t,['بيحب','بتحب','بيقدر','بتقدر','نجح','قدر','ساعده','ساعدها','بيساعد','بتساعد','بيستمتع','بتستمتع','نقطة قوة','ايه اللي بيريحه','ايه اللي بيساعد']),
  emotion:hasAnyPhrase(t,['خايف','خايفة','قلقان','قلقانة','زعلان','زعلانة','غضبان','غضبانة','متوتر','متوترة','مكسوف','مكسوفة','حاسس','حاسه','مش مرتاح','مش مرتاحة','حزين','حزينة']),
  pressure:hasAnyPhrase(t,['لازم','قول','اتكلم','يلا','بطل','اسكت','غصب','مش هديك','متعيطش','عيب','انت كبير','رد عليا','جاوب','ركز بقى']),
  minimizing:hasAnyPhrase(t,['متقلقش','ما تخافش','مفيش حاجة','مش مشكلة','مش حقيقي','بسيطة','كبر دماغك','هترجع بسرعة','مفيش داعي للخوف','مافيش سبب']),
  leading:hasAnyPhrase(t,['انت عندك','ده بسبب','انت غيران','انتي غيرانة','انت خايف من','ده قلق','تشخيصك','انت بتعمل كده عشان','اكيد انت']),
  blame:hasAnyPhrase(t,['مدلع','بتدلعي','غلطان','غلطانة','انت السبب','انتي السبب','ماما السبب','بابا السبب']),
  safety:hasUnnegatedPhrase(t,['بيضربني','بيأذيني','بيهددني','لمسني غصب','بيجبرني','مش حاسس بالامان','مش حاسة بالامان','عايز اذي نفسي','عايزة اذي نفسي','بفكر اذي نفسي','اضرب نفسي','خايف من شخص']),
  urgentHealth:hasUnnegatedPhrase(t,['وجع شديد جدا','صعوبة في التنفس','اغمى علي','اغماء','دم في القيء','نزيف','تشنج'])
 };
 const order=['safety','urgentHealth','medical','timeline','peer','school','family','impact','strengths','emotion','autonomy','open'];
 const topic=order.find(key=>signals[key])||'general';
 const negative=signals.pressure||signals.minimizing||signals.leading||signals.blame;
 const positive=signals.empathy||signals.autonomy||(signals.open&&!signals.leading);
 let kind='neutral',label='سؤال أو استجابة تحتاج سياقًا إضافيًا',delta=0;
 let coachText='المعنى لا يتحدد من كلمة واحدة. اربطي السؤال بسياق الطفل، واتركي له فرصة يصحح فهمك أو يرفض الإجابة.';
 if(signals.safety){kind='safety';label='ظهرت عبارة تستحق توضيحًا متعلقًا بالأمان';delta=-.015;coachText='لا نفترض أن العبارة تثبت وقوع أذى، ولا نتجاوزها. أوقفي الأسئلة العامة، ووضحي المقصود بهدوء، واتبعي إجراءات الحماية والإشراف المناسبة في الواقع.';}
 else if(signals.urgentHealth){kind='health';label='ظهرت عبارة قد تشير إلى حاجة صحية عاجلة';delta=0;coachText='المحاكاة لا تقيّم الحالات الطبية. لا تكملي باعتبارها مسألة نفسية؛ اتبعي التقييم الطبي العاجل وإجراءات المؤسسة المناسبة.';}
 else if(negative){kind='risky';label='الصياغة قد تحمل ضغطًا أو افتراضًا أو تقليلًا';delta=-.055;coachText='الصياغة قد تجعل الطفل أو الأسرة يشعران باللوم أو بأن النتيجة محسومة. ارجعي لوصف ما سمعتيه، ثم اسألي سؤالًا واحدًا غير موجّه.';}
 else if(positive){kind='supportive';label='الصياغة تتيح تعاطفًا أو اختيارًا أو استكشافًا';delta=.035;coachText='الصياغة تفتح مساحة للحوار. انتظري الإجابة، ثم تابعي تفصيلة قالها الطفل أو ولي الأمر بدل الانتقال آليًا للسؤال التالي.';}
 else if(signals.timeline||signals.medical||signals.school||signals.family||signals.peer||signals.impact||signals.strengths){kind='exploratory';label='تم تحديد محور استكشاف محدد';delta=.012;coachText='السؤال يلمس جانبًا من السياق. حاولي تحديد مثال واقعي واحد: متى حدث، ومن كان حاضرًا، وماذا حدث بعده؟';}
 return {kind,label,delta,coachText,signals,topic};
}
const DYNAMIC_DIALOGUE_FACTS=[
 {emotion:["لما ماما تبعد عني، بخاف وما ببقاش عارف مين هياخدني وإمتى.","أنا محتاج أعرف ماما هترجع إمتى، مش بس إنها هترجع."],timeline:["الموضوع بقى أوضح بعد ما اتنقلت لمجموعة تانية وجت مُدرّسة جديدة.","في مرة ماما اتأخرت في الاستلام، ومن وقتها بقيت بسأل أكتر عن الرجوع."],medical:["بطني بتوجعني قبل الحضانة، وقلت إن الوجع حصل بالليل كمان؛ لسه مش عارفين سببه.","مش كل مرة الوجع بيكون قبل الحضانة، وده محتاج يتسجل ويتفهم."],school:["بدخل أسهل لما المساعدة اللي أعرفها تستقبلني، وبعدها ممكن أبدأ ألعب.","في أيام ببقى أقدر أكمل مع المساعدة، بس محتاجين نعرف إيه المختلف في الأيام دي."],family:["ماما بتتوتر لما أعيط، وساعات ترجع تاخدني بدري؛ هي كمان مش عارفة إذا ده بيساعد.","أنا بحب ماما، ومش عايزها تمشي من غير ما أعرف هترجع إمتى."],peer:["أنا بحب أصحابي في الحضانة، بس وقت الدخول بيكون صعب عليا.","لما أعرف مين هيكون معايا، ببقى أقدر أقرب من الأطفال."],impact:["ساعات مش بعرف أفطر قبل الحضانة، وبسأل كتير عن وقت الرجوع.","وقت الوداع بيكون صعب، وبعدها أوقات بقدر ألعب."],strengths:["أنا بحب أصحابي، وفي يوم كملت ولعبت مع المساعدة.","العربية الصغيرة والوداع الواضح ممكن يساعدوني أجرب الدخول."],general:["ممكن أوريكي بالمكعبات بدل ما أشرح كل حاجة بالكلام.","لسه مش عارف أقول كل اللي جوايا، بس أقدر أبدأ بحاجة صغيرة."]},
 {emotion:["أوقات بحس إن ماما مشغولة بالبيبي ومش فاضية لي.","أنا ممكن أحب البيبي وأتضايق في نفس الوقت لما دوري يتأخر."],timeline:["الخلافات زادت بعد ما البيبي جه، لكنها بتحصل كمان مع بنت معينة في الفصل.","المواقف بتظهر غالبًا وقت تبادل اللعب أو لما الكبار يكونوا مشغولين."],medical:["المعلومات اللي عندنا عن الموقف أكترها عن الغضب والخلاف؛ لسه ما جمعناش تفاصيل صحية كفاية.","مش عايزين نفترض إن كل حاجة بسبب البيبي من غير ما نفهم باقي اليوم."],school:["الخلاف بيظهر أحيانًا لما طفل ياخد اللعبة قبل ما ييجي دوري، والمعلمة شايفة إني شاطرة في الرسم وبحب أساعد.","مش كل اليوم بيكون فيه مشكلة؛ في أوقات بلعب وبساعد زمايلي."],family:["ماما مرهقة وبتحاول توازن بيني وبين البيبي، وساعات بتزعق وبعدها تندم.","أنا محتاجة أعرف إن ليا وقت خاص مع ماما حتى لو البيبي موجود."],peer:["الخلاف بيحصل وقت اللعبة أو لما حد ياخدها قبل انتهاء دوري؛ محتاجين نفهم اللي حصل قبل الزق.","أنا بتضايق لما حد ياخد اللعبة، بس ده مش معناه إني عايزة أؤذيه."],impact:["بعد الخلاف ممكن أبعد عن اللعب أو أسمع صوت عالي من الكبار؛ محتاجين نعرف إيه اللي بيحصل بعده.","في البيت أوقات بساعد ماما، وده جزء تاني من يومي."],strengths:["أنا بحب الرسم وبقدر أساعد زمايلي في أوقات تانية.","ممكن نتدرب إزاي أطلب دوري أو أقول إني متضايقة من غير زق."],general:["أنا عايزة تحكيلي عن الموقف نفسه، مش تقولي إني بنت وحشة.","ممكن أشرح بالدمية أو بالرسم لو الكلام صعب."]},
 {emotion:["ممكن أبقى عايز أشارك، بس الكلام قدام ناس في الحضانة بيكون صعب.","أنا أقدر أشاور أو أختار لعبة حتى لو مش جاهز أتكلم."],timeline:["بابا بيقول إني بتكلم وألعب في البيت، لكن في الحضانة مش برد على المعلمة أو الأطفال.","لسه محتاجين نعرف من إمتى ده بيحصل، وهل بيظهر مع كل الناس ولا في أماكن معينة."],medical:["المعلومات الحالية بتركز على اختلاف الكلام بين البيت والحضانة؛ ما ينفعش نستنتج سببًا طبيًا أو تشخيصًا من الصمت وحده.","محتاجين نفهم السمع واللغة والنمو والسياقات من المختصين لو فيه قلق، مش نفترض السبب."],school:["في الحضانة أوقات ببقى ساكت، لكن ده مش معناه إني مش فاهم أو مش عايز ألعب.","محتاجين نعرف هل بقدر أتكلم أو أشارك مع شخص مألوف أو في نشاط معين."],family:["بابا بيقول إني بتكلم في البيت، وده مختلف عن اللي بيشوفوه في الحضانة.","ممكن بابا يفضل قريب في الأول لحد ما أحس بالأمان."],peer:["ممكن أتابع الأطفال بعيني وأشارك في اللعبة من غير كلام في البداية.","محتاجين نعرف هل في طفل مألوف بيساعدني أشارك براحة."],impact:["الصمت ممكن يخلي المعلمة مش عارفة أنا محتاج إيه، لكن نقدر نستخدم الإشارة والصور.","أنا ممكن أختار أو أشاور بدل ما حد يطلب مني أتكلم قدام الكل."],strengths:["أقدر ألعب وأختار وأشير، ودي طرق تواصل مهمة.","اللعب والبطاقات ممكن يساعدوني أشارك من غير إجبار على الكلام."],general:["ممكن أوريكي بإيدي أو باللعبة بدل الكلام دلوقتي.","أنا سامعكم، ومحتاج وقت ومش عايز حد يضغط عليا."]},
 {emotion:["أنا بحاول، بس ساعات بنسى كنت بعمل إيه أو أبدأ منين.","لما التعليمات تبقى كتير، بحس إنها بتتلخبط في دماغي."],timeline:["الصعوبة بتظهر أكتر لما التعليمات طويلة أو فيها أكتر من خطوة.","بقدر أكمل أحسن لما المهمة تتقسم أو يكون قدامي رسم يوضحها."],medical:["بابا ذكر إني ساعات بنام متأخر، وبحس بالنعاس في بعض الحصص؛ محتاجين نفهم النوم والروتين والصحة.","مش كل تشتت معناه سبب واحد؛ النوم والحركة وطريقة عرض المهمة عوامل لازم تتفهم."],school:["المدرسة شايفة إني شاطر في الحاجات اللي بحبها، لكن التعليمات الطويلة بتتلخبط عليا.","لو التعليمات مكتوبة أو قدامي مثال، ممكن أرجع له بدل ما أنسى الخطوة."],family:["بابا بيلاحظ إني أبدأ الواجب وبعدها أقوم أو أنسى المطلوب، وده مش معناه إني مش عايز أحاول.","محتاجين نشوف إيه اللي بيحصل في البيت وقت الواجب من غير لوم."],peer:["في الفصل ممكن أحتاج وقت أفهم التعليمات قبل ما أشارك مع باقي الأطفال.","النشاط اللي فيه تركيب أو حركة بيخليني أشارك أكتر."],impact:["الواجب ممكن يفضل ناقص لما أنسى الخطوة التالية، وده بيضايقني.","لما نقسم المطلوب لخطوة واحدة، ببقى أقدر أبدأ وأكمل جزء."],strengths:["أنا بحب الليجو والمسائل اللي فيها رسمة، وبقدر أقعد على النشاط اللي يهمني.","الخطوات القصيرة والرسم واستراحة الحركة حاجات ممكن نجربها ونشوف أثرها."],general:["وريني أول خطوة، وممكن أشاور عليها بدل ما أفتكر كل التعليمات مرة واحدة.","أنا مش كسول؛ محتاج نفهم إيه اللي بيصعب البداية أو الاستمرار."]},
 {emotion:["وقت النوم لما الأوضة تسكت، بحس بالخوف وبفتكر الأصوات.","الدبدوب بيساعدني أحس إني مش لوحدي."],timeline:["الأسرة لسه مش متأكدة هل الخوف بدأ بعد تغيير الروتين أو قبله.","محتاجين نمشي في يومي من بعد العشا لحد النوم عشان نفهم التغييرات."],medical:["ماما قالت إني ساعات ببقى مرهقة الصبح؛ لازم نفهم النوم والروتين وأي أعراض تانية بدل ما نفسر الخوف لوحده.","الصوت عند الشباك محتاج تحقق هادي من البيئة، مش تأكيد إن فيه حد بره ولا نفي من غير فحص."],school:["في يوم من الأيام اتضايقت لما بنات ضحكوا على إجابتي؛ محتاجين نفهم هل ده مرتبط بوقت النوم أو موضوع منفصل.","مش كل حاجة بتحصل في المدرسة معناها إنها سبب الخوف، لكن لازم نسمع الموقف."],family:["أنا محتاجة ماما ترد عليا لو ناديت، وماما محتاجة تعرف إيه اللي بيحصل من غير لوم.","ماما تقدر تراجع الشباك معايا في وقت مناسب وتساعدني أعمل روتين متوقع."],peer:["في موقف في المدرسة بنات ضحكوا على إجابتي، وده زعلني.","محتاجين نفهم مين كان موجود وإيه اللي حصل بعد الموقف."],impact:["أوقات بنام متأخر وبصحى مرهقة، وده ممكن يأثر على يومي.","لما أعرف إيه اللي بيعمل الصوت وألاقي طريقة أطلب بيها مساعدة، ببقى أهدى."],strengths:["الدبدوب والقصة القصيرة ووجود اتفاق مع ماما حاجات بتساعدني.","ممكن نراجع الشباك في النهار ونختار روتين هادي قبل النوم."],general:["مش عايزة حد يقول لي إن الصوت حقيقي أو مش حقيقي قبل ما نفهمه.","ممكن أشرح بالدبدوب أو أقول لماما لما أخاف."]},
 {emotion:["أنا بخاف أغلط وأحس إني خيبت أمل ماما.","لما أمسح الإجابة كذا مرة، بكون مش واثقة إنها كفاية."],timeline:["التوتر بيزيد قبل الامتحان، لكن وجع البطن اتقال إنه حصل أحيانًا في الويك إند كمان.","محتاجين نعرف من إمتى المراجعة بتطول وهل حصل تغيير في المدرسة أو التوقعات."],medical:["نور قالت إن وجع البطن بيحصل قبل بعض الامتحانات وأحيانًا في الويك إند؛ ما ينفعش ننسبه للتوتر تلقائيًا.","لو الألم متكرر أو شديد، لازم يتراجع مع طبيب الأطفال حتى لو فيه ضغط امتحانات."],school:["الامتحان بيخليني أعيد الإجابة وأسأل إذا كانت صح؛ نحتاج نفهم المطلوب وطريقة التقييم وملاحظات المدرسة.","ممكن أسأل المعلمة عن وقت الامتحان وطريقة مراجعة الإجابات من غير ما أطلب منها تشخيص."],family:["ماما بتلاحظ إني أراجع لوقت متأخر وبتسأل عن الدرجة؛ محتاجين نفهم التوقعات وكلام الأسرة عن الخطأ.","أنا عايزة أعرف إن الغلط في سؤال مش معناه إني خيبت أملهم."],peer:["محتاجين نعرف هل مقارنة الدرجات مع الأطفال التانيين بتزود الضغط ولا لأ، من غير افتراض.","الامتحان نفسه بيشغلني حتى لو مش بتكلم عن زمايلي."],impact:["المراجعة لوقت متأخر ممكن تأثر على نومي، ووجع البطن ممكن يصعب عليا التركيز.","لما أقسم المذاكرة وأرتاح شوية، ممكن أرجع أركز أحسن."],strengths:["ممكن أعدي السؤال الصعب وأرجع له بعدين بدل ما أفضل أمسحه.","الراحة القصيرة والخطة الواضحة ممكن تساعدني أراجع من غير ما أسهر طول الليل."],general:["أنا محتاجة أفهم إن الإجابة ممكن تكون كفاية حتى لو مش متأكدة مية في المية.","مش عايزة حد يوعدني إني هجيب درجة معينة؛ عايزة نعرف أتعامل مع القلق."]}
];
function buildDynamicPatientReply(result,sourceOverride=''){
 const profile=DYNAMIC_DIALOGUE_FACTS[cur]||DYNAMIC_DIALOGUE_FACTS[0];
 const cfg=CASE_REALISM[cur]||{};
 const scene=c.scenes[i]||{};
 const source=['child','family','school'].includes(sourceOverride)?sourceOverride:dialogueSourceForScene(scene);
 const topic=result.topic;
 const feminineChild=['مريم','ليلى','نور'].includes(c?.n);
 if(topic==='safety')return 'الشخصية تتوقف لحظة وتقول: «'+(feminineChild?'أنا مترددة':'أنا متردد')+' أحكي، ومحتاج'+(feminineChild?'ة':'')+' أعرف مين ممكن يساعدني وإيه الخطوة الجاية.»';
 if(topic==='urgentHealth')return 'الشخصية تقول: «'+(feminineChild?'أنا تعبانة':'أنا تعبان')+' دلوقتي ومحتاج'+(feminineChild?'ة':'')+' حد كبير يسمعني ويساعدنا نطلب تقييم طبي مناسب.»';
 const previousTurns=caseMemory.dialogue.turns.filter(turn=>turn.source===source&&turn.topic===topic);
 const repeated=previousTurns.length;
 let fact='';
 if(source==='school'){
  const teacherOptions=cfg.teacherOptions||[];
  const matching=teacherOptions[Math.min(repeated,Math.max(0,teacherOptions.length-1))];
  fact=matching?.reply||cfg.teacherPrompt||'المعلمة تفضل وصف ما تلاحظه في مواقف محددة بدل وضع تفسير أو تشخيص.';
 }else if(source==='family'){
  if(topic==='school')fact=cfg.schoolConsentPrompt||cfg.parentOpening;
  else if(topic==='emotion'||topic==='impact')fact=repeated%2===0?(cfg.parentFeelingPrompt||cfg.parentOpening):(cfg.parentOptions?.[0]?.reply||cfg.parentOpening);
  else if(topic==='medical')fact=repeated%2===0?cfg.parentOpening:(cfg.parentOptions?.[1]?.reply||cfg.parentOpening);
  else if(topic==='timeline')fact=cfg.parentOptions?.[0]?.reply||cfg.parentOpening;
  else fact=repeated%2===0?(cfg.parentOpening||'ولي الأمر يفكر قبل أن يجيب.'):(cfg.parentFeelingPrompt||cfg.parentOpening);
 }else{
  const choices=profile[topic]||profile.general;
  fact=choices[repeated%choices.length];
 }
 let opening=source==='child'?(trust<.28?'الطفل يتردد قليلًا، ثم يقول: ':trust>=.62?'بعد ما حس إنك بتسمعه، الطفل يضيف: ':'الطفل يفكر لحظة ثم يقول: '):source==='family'?(parentTrust<.28?'ولي الأمر يتحفظ قليلًا ويقول: ':parentTrust>=.62?'بعد ما حس إنك بتسمعه، ولي الأمر يضيف: ':'ولي الأمر يفكر ثم يقول: '):(schoolTrust<.28?'المعلمة تتردد وتوضح: ':'المعلمة ترد بملاحظة من الفصل: ');
 if(result.signals.pressure||result.signals.leading||result.signals.blame)opening=source==='child'?'الطفل يسكت لحظة ثم يقول باختصار: ':'الطرف الآخر يتحفظ ثم يقول: ';
 if(result.signals.autonomy)opening='بعد ما اتاحتي الاختيار، '+(source==='child'?'الطفل':'الشخصية')+' يقول: ';
 if(result.signals.empathy)opening='بعد ما سمع اعترافك بالمشاعر، '+(source==='child'?'الطفل':'الشخصية')+' يكمل: ';
 if(repeated>0&&source==='child')return opening+fact+' «لسه في جزء تاني مش عارف أشرحه كله، بس ممكن نرجع له واحدة واحدة».';
 return opening+fact;
}
function adaptiveQuestionForTopic(topic){
 const questions={
  safety:"«عايزة أفهم قصدك من غير ما أفترض حاجة: هل بتتكلمي عن موقف حصل فعلًا؟ وهل فيه خطر أو احتياج للحماية دلوقتي؟»",
  urgentHealth:"«الكلام ده محتاج أولوية صحية. هل الأعراض موجودة الآن؟ وهل تم طلب مساعدة طبية مناسبة؟»",
  medical:"«الوجع أو التعب بيبدأ إمتى، وبيستمر قد إيه، وبيحصل في أيام تانية؟ وهل اتراجع طبيًا لو متكرر؟»",
  timeline:"«فاكر أول مرة حصل فيها ده؟ كان فيه تغيير في البيت أو المدرسة أو الروتين وقتها؟»",
  peer:"«خلينا نمسك موقف واحد: مين كان موجود، وإيه اللي حصل قبل الخلاف وبعده؟»",
  school:"«في المدرسة، بيحصل ده مع كل المعلمات والأنشطة، ولا في أوقات أو مواقف محددة؟»",
  family:"«إيه اللي بتلاحظوه في البيت؟ وإيه اللي بيحصل قبل الموقف وبعده؟»",
  impact:"«ده بيأثر على الأكل أو النوم أو اللعب أو الواجب إزاي؟ وإيه أكتر وقت بيكون صعب؟»",
  strengths:"«إيه اللي بيساعد ولو بنسبة صغيرة؟ ومين الشخص أو النشاط اللي بتحس معاه براحة أكتر؟»",
  emotion:"«لما الموقف ده يحصل، إيه أكتر حاجة بتخوفك أو بتضايقك؟»",
  autonomy:"«تحب نكمل بالكلام، ولا بالرسم أو اللعب أو الإشارة؟»",
  open:"«احكيلي آخر مرة حصل فيها ده خطوة خطوة، من غير ما نستعجل التفسير.»",
  general:"«ممكن نبدأ بموقف واحد حصل قريب؟ إيه اللي حصل الأول وبعده إيه؟»"
 };
 return questions[topic]||questions.general;
}
function adaptiveFollowupQuestion(scene,previous,cfg){
 const turns=caseMemory?.dialogue?.turns||[];
 const latest=turns[turns.length-1];
 if(latest?.live&&caseMemory?.dialogue?.activeQuestion)return caseMemory.dialogue.activeQuestion;
 if(turns.length)return adaptiveQuestionForTopic(turns[turns.length-1].topic);
 if(trust<.28)return '«حاسس إن الكلام بقى تقيل شوية. تحب نرجع لنقطة أسهل، أو تختار ترسم/تشاور بدل ما تجاوب؟»';
 if(previous&&Number(previous.score)<.3)return '«عايزة أتأكد إني ما استعجلتش عليك. إيه الجزء اللي تحب أوضحه أو نرجع له بهدوء؟»';
 if(caseMemory?.differences.length&&caseMemory.interviews.family)return '«سمعنا وصفًا من الطفل ووصفًا من الأسرة، ومش بنفترض إن واحد فيهم غلط. '+cfg.perspectiveDifference+' ممكن نفتكر موقفًا واحدًا ونحدد إمتى وفين حصل؟»';
 if(previous&&Number(previous.score)>=.85)return '«ذكرت تفصيلة مهمة. ممكن تحكيلي عن آخر مرة حصل فيها ده: كان مين موجود، وإيه اللي حصل قبلها وبعدها؟»';
 if(previous&&Number(previous.score)>=.3)return '«خلينا نمسك موقفًا واحدًا بدل ما نعمم. إيه أول حاجة حصلت؟ وبعدها إيه اللي اتغير؟»';
 return '«تحب تبدأ من أكتر جزء شاغل بالك، بالكلام أو اللعب أو الإشارة؟»';
}
function freePractice(targetSource=''){
 const s=c.scenes[i];
 const source=['child','family','school'].includes(targetSource)?targetSource:dialogueSourceForScene(s);
 const sourceLabel=sourceLabelFor(source);
 caseMemory.dialogue.activeSource=source;
 const question=caseMemory?.dialogue?.activeQuestion||s.prompt;
 const recentTurns=(caseMemory?.dialogue?.turns||[]).slice(-4);
 screen('حوار مباشر مع '+sourceLabel,'اكتبي كلامك الطبيعي إلى '+sourceLabel+'. الرد التالي هيكون من الشخصية نفسها، وبعده تقدري تسألي سؤالًا جديدًا. السؤال الحالي: '+question);
 if(recentTurns.length){
  bubble('استكمال الحوار','دي آخر التبادلات المسجلة عشان تفضلي شايفة سياق الكلام وما نبدأش من الصفر كل مرة.','context');
  recentTurns.forEach(turn=>{
   const character=turn.source==='family'?'ولي الأمر':turn.source==='school'?'المعلمة':s.from||c.n;
   bubble('إنتِ',turn.text,'doctor');
   bubble(character,turn.reply,'patient');
  });
 }else{
  bubble(sourceLabel,s.intro,'patient');
 }
 renderInterviewQuestion(sourceLabel,question,'اكتبي سؤالك أو ردك الطبيعي. مش لازم تختاري من قائمة جاهزة.');
 const panel=document.createElement('div');panel.className='dialogueEngine';
 const label=document.createElement('strong');label.textContent='اكتبي ردك الطبيعي';
 const ta=document.createElement('textarea');ta.placeholder=source==='family'?'مثال: إيه اللي بتلاحظيه قبل الموقف وبعده؟':source==='school'?'مثال: في أي وقت بيظهر السلوك؟ وإيه اللي بيساعده؟':'مثال: واضح إن ده كان صعب عليك… تحب تحكيلي آخر مرة حصل فيها؟';ta.setAttribute('aria-label','ردك الحر داخل المحاكاة');
 const hint=document.createElement('div');hint.className='noteHint';hint.textContent='المحادثة بتحاول الاتصال بنموذج Groq عبر الخادم الآمن، مع استخدام سياق الحالة وآخر ردود الطفل أو الأسرة. لو الاتصال الحي فشل، هيظهر تنبيه يوضح إن الرد من المحرك المحلي الاحتياطي؛ راجعي حالة المحرك بعد كل رد.';
 const send=document.createElement('button');send.type='button';send.textContent='إرسال إلى '+sourceLabel+' ومشاهدة الرد';send.onclick=()=>{const value=ta.value.trim();if(!value){ta.focus();return}freeAnswers[i]=value;send.disabled=true;send.textContent=sourceLabel+' بيرد…';setTimeout(()=>runTypedDialogue(value,false,source),120)};
 panel.append(label,ta,hint,send);say.append(panel);notesButton();ta.focus();
 if('speechSynthesis' in window)btn('🔊 اسمعي كلام الشخصية مرة تانية',()=>speakText(s.intro));
}
async function requestLiveClinicResponse(userMessage,source){
 const scene=c.scenes[i];
 const turns=(caseMemory.dialogue?.turns||[]).slice(-12).map(turn=>({
  role:turn.source==='child'?'child':turn.source==='school'?'teacher':'caregiver',
  stage:turn.stage,
  clinician_message:String(turn.text||'').slice(0,1400),
  character_response:String(turn.reply||'').slice(0,1400),
  topic:String(turn.topic||'general')
 }));
 const payload={
  source:source==='school'?'teacher':source==='family'?'caregiver':'child',
  case_context:{
   name:c.n,age:c.age,reason:c.why,story:c.story,
   current_stage:scene.title,stage_intro:scene.intro,stage_prompt:scene.prompt,
   stage_domain:scene.domain,case_storyline:c.closing
  },
  user_message:userMessage,
  history:turns,
  memory:{
   last_child_memory:caseMemory.lastMemoryLine||'',
   last_caregiver_memory:caseMemory.lastParentMemoryLine||'',
   topics:caseMemory.dialogue?.topics||[],
   branch_history:(caseMemory.dialogue?.branchHistory||[]).slice(-10),
   child_evidence:(caseMemory.evidence.child||[]).slice(-6),
   caregiver_evidence:(caseMemory.evidence.family||[]).slice(-6),
   school_evidence:(caseMemory.evidence.school||[]).slice(-6),
   perspective_differences:(caseMemory.differences||[]).slice(-5),
   unanswered_questions:(caseMemory.unknowns||[]).slice(0,8),
   child_state:trust<.28?'حذر ويحتاج وقتًا واختيارًا':trust<.62?'بدأ يشارك بحذر':'أكثر استعدادًا للمشاركة',
   caregiver_state:parentTrust<.28?'قلق أو متحفظ':parentTrust<.62?'يتعاون بحذر':'أكثر انفتاحًا'
  }
 };
 const response=await fetch(CLINIC_AI_ENDPOINT,{
  method:'POST',
  headers:{
   'Content-Type':'application/json',
   'apikey':CLINIC_SUPABASE_PUBLIC_KEY
  },
  body:JSON.stringify(payload),
  cache:'no-store'
 });
 let data={};
 try{data=await response.json()}catch{}
 if(!response.ok){
  const code=String(data.code||'');
  if(response.status===503&&code==='missing_groq_key')throw new Error('المحرك الحي جاهز برمجيًا، لكن مفتاح GROQ_API_KEY لم يُحفظ في أسرار Lovable بعد.');
  if(response.status===404)throw new Error('وظيفة المحادثة الحية لم تُنشر في Lovable Cloud بعد.');
  if(response.status===429)throw new Error('وصلنا للحد المؤقت للطلبات. خدي استراحة قصيرة ثم حاولي تاني.');
  throw new Error('تعذر الاتصال بمحرك المحادثة الحية. سنستخدم المحرك المحلي مؤقتًا.');
 }
 if(!data||!data.character_reply||!data.next_question)throw new Error('استجابة المحرك الحي غير مكتملة.');
 return data;
}
async function runTypedDialogue(value,retry=false,sourceOverride=''){
 const s=c.scenes[i],previous=log[i]||{};
 const source=['child','family','school'].includes(sourceOverride)?sourceOverride:
  ['child','family','school'].includes(caseMemory?.dialogue?.activeSource)?caseMemory.dialogue.activeSource:dialogueSourceForScene(s);
 const sourceLabel=sourceLabelFor(source);
 caseMemory.dialogue.activeSource=source;
 const localAnalysis=analyzeTypedReply(value);
 if(!retry)bubble('د. رورو',value,'doctor');
 info.textContent='د. رورو بتسمع الرد وبتحضّر سؤال المتابعة…';
 const pending=typingIndicator(sourceLabel);
 let live=null,liveError='';
 try{live=await requestLiveClinicResponse(value,source)}
 catch(error){liveError=error?.message||'تعذر الاتصال بالنموذج الحي.'}
 pending.remove();
 const topic=live?.topic||localAnalysis.topic;
 const reply=live?.character_reply||buildDynamicPatientReply(localAnalysis,source);
 const nextQuestion=live?.next_question||adaptiveQuestionForTopic(topic);
 const coachText=live?.coach_note||localAnalysis.coachText;
 const emotion=live?.emotion||(
  localAnalysis.delta<-.04?'hesitant':
  localAnalysis.delta>.02?'relieved':'neutral'
 );
 const gesture=live?.gesture||(
  localAnalysis.signals.empathy?'nod':
  localAnalysis.signals.pressure?'look_away':'still'
 );
 const turn={
  stage:i+1,source,text:value,topic,label:live?'استجابة Groq حية':localAnalysis.label,
  reply,kind:localAnalysis.kind,live:Boolean(live),bodyLanguage:live?.body_language||'',
  memoryUpdate:live?.memory_update||'',emotion,gesture
 };
 caseMemory.dialogue.turns.push(turn);
 if(!caseMemory.dialogue.topics.includes(topic))caseMemory.dialogue.topics.push(topic);
 caseMemory.dialogue.lastTopic=topic;
 caseMemory.dialogue.branchHistory.push({stage:i+1,branch:topic,live:Boolean(live)});
 caseMemory.branch=topic;
 caseMemory.dialogue.activeQuestion=nextQuestion;
 caseMemory.dialogue.currentActor=source;
 caseMemory.dialogue.motionCue=localAnalysis.signals.pressure||localAnalysis.kind==='risky'?'pressure':
  localAnalysis.signals.empathy?'empathetic':
  emotion==='hesitant'?'hesitant':'neutral';
 caseMemory.dialogue.currentEmotion=emotion;
 caseMemory.dialogue.currentGesture=gesture;
 caseMemory.dialogue.characterMemory=caseMemory.dialogue.characterMemory||{child:[],caregiver:[],teacher:[]};
 if(live?.memory_update){
  const bucket=source==='school'?'teacher':source==='family'?'caregiver':'child';
  caseMemory.dialogue.characterMemory[bucket].push(live.memory_update);
 }
 caseMemory.dialogue.flags.safetyConcern=caseMemory.dialogue.flags.safetyConcern||live?.risk_flag==='safeguarding'||localAnalysis.signals.safety;
 caseMemory.dialogue.flags.urgentHealth=caseMemory.dialogue.flags.urgentHealth||live?.risk_flag==='urgent_medical'||localAnalysis.signals.urgentHealth;
 caseMemory.dialogue.flags.medicalMentioned=caseMemory.dialogue.flags.medicalMentioned||topic==='medical'||live?.risk_flag==='urgent_medical';
 caseMemory.dialogue.flags.schoolMentioned=caseMemory.dialogue.flags.schoolMentioned||topic==='school';
 caseMemory.dialogue.flags.peerMentioned=caseMemory.dialogue.flags.peerMentioned||topic==='peer';
 caseMemory.dialogue.flags.impactMentioned=caseMemory.dialogue.flags.impactMentioned||topic==='impact';
 if(localAnalysis.kind==='risky')caseMemory.dialogue.flags.repairNeeded=true;
 log[i]={...previous,domain:s.domain,typedText:value,typedLabel:turn.label,typedReply:reply,typedCoach:coachText,typedTopic:topic,typedTurns:(previous.typedTurns||0)+1,liveAI:Boolean(live)};
 addCaseEvidence(source,reply);
 addCaseEvent('free-dialogue',((source==='family'?'الأسرة':source==='school'?'المدرسة':'الطفل')+' — سؤال الدكتورة: '+value+' | استجابة الشخصية: '+reply));
 if(topic==='medical'||topic==='urgentHealth')addCaseEvidence(source,'تم فتح محور صحي؛ لا يُفترض أن العرض نفسي، ويظل التقييم الطبي مطلوبًا عند اللزوم.');
 if(source==='family')setParentTrust(parentTrust+localAnalysis.delta);
 else if(source==='school')setSchoolTrust(schoolTrust+localAnalysis.delta);
 else setTrust(trust+localAnalysis.delta);
 if(source==='child')caseMemory.lastMemoryLine='فاكر إنك رجعتي سألتي عن '+topic+' وسمعتي إجابتي: '+(live?.memory_update||reply);
 else if(source==='family')caseMemory.lastParentMemoryLine='ولي الأمر فاكر إنك سألتي عن '+topic+' وسمعتي وجهة نظره: '+(live?.memory_update||reply);
 mood=emotion==='worried'||emotion==='sad'||emotion==='frustrated'||emotion==='hesitant'?-1:
  emotion==='relieved'||emotion==='curious'?.55:0;
 talk=2.1;
 info.textContent=live?'محادثة Groq حية — '+sourceLabel+' بيرد على د. رورو':'المحرك المحلي الاحتياطي — '+sourceLabel+' بيرد على د. رورو';
 updateGameHud();
 bubble(sourceLabel,reply,'patient');
 if(live?.body_language)bubble('لغة الجسد التمثيلية',live.body_language,'context');
 if(live)bubble('حالة المحرك','اتصال مباشر بنموذج Groq عبر الخادم الآمن.','context');
 else bubble('حالة المحرك',liveError+'\\nالرد الظاهر من المحرك المحلي الاحتياطي، وليس من نموذج لغوي حي.','context');
 if(live?.memory_update)bubble('ذاكرة الشخصية',live.memory_update,'context');
 if('speechSynthesis' in window)btn('🔊 اسمعي رد '+sourceLabel,()=>speakText(reply));
 bubble('مراجعة الحوار',coachText+' الملاحظة تعليمية وليست تقييمًا للكفاءة المهنية أو تشخيصًا.','context');
 if(live?.risk_flag==='safeguarding'||live?.risk_flag==='urgent_medical'||localAnalysis.kind==='safety'||localAnalysis.kind==='health'){
  bubble('أولوية المراجعة','ظهرت إشارة تحتاج توضيحًا منفصلًا. المحاكاة لا تحدد وقوع خطر أو تشخّص حالة طبية؛ اتبعي إجراءات الحماية أو التقييم الطبي المختص في الواقع.','context');
 }
 btn('اسألي سؤالًا آخر من عندك',()=>{caseMemory.dialogue.activeQuestion=nextQuestion;freePractice(source)});
 btn('أشوفي سؤال متابعة متغيرًا',followUp);
 btn('انتقلي للخطوة التالية',next);
 notesButton();
}
function pick(k){
 const s=c.scenes[i],o=s.options[k],previous=log[i]||{};
 const attempt=(previous.choiceAttempts||0)+1,oldBest=Number.isFinite(previous.bestChoiceScore)?previous.bestChoiceScore:-Infinity;
 const improved=Number(o.score)>oldBest,bestScore=Math.max(...s.options.map(option=>Number(option.score)||0));
 const level=Number(o.score)>=bestScore-.0001?'best':Number(o.score)>=.3?'partial':'wrong';
 const reward=awardDecisionPoints(level,attempt,improved);
 const history=(previous.choiceHistory||[]).concat([{text:o.text,score:o.score}]);
 log[i]={...previous,score:Math.max(Number(previous.score??-Infinity),Number(o.score)||0),choice:improved||!previous.choice?o.text:previous.choice,lastChoice:o.text,bestChoiceScore:Math.max(oldBest,Number(o.score)||0),choiceAttempts:attempt,choiceHistory:history,domain:s.domain,repair:previous.repair||false};
 lastDecisionLevel=level;
 const parentSpeaking=/(ماما|بابا|الأم|الأب|ولي الأمر)/.test(s.from||'');
 if(parentSpeaking)setParentTrust(parentTrust+o.trust);else setTrust(trust+o.trust);
 caseMemory.decisions.push({stage:i+1,source:parentSpeaking?'family':'child',choice:o.text,score:o.score,level});
 caseMemory.dialogue.currentActor=parentSpeaking?'family':'child';
 caseMemory.dialogue.motionCue=o.trust>=.08?'empathetic':o.trust<-.07?'pressure':'neutral';
 caseMemory.dialogue.currentEmotion=o.trust>=.08?'relieved':o.trust<-.07?'worried':'neutral';
 caseMemory.dialogue.currentGesture=o.trust>=.08?'nod':o.trust<-.07?'look_away':'still';
 addCaseEvidence(parentSpeaking?'family':'child',o.reply);
 addCaseEvent(parentSpeaking?'family':'child',o.text);
 caseMemory.lastMemoryLine=level==='wrong'?CASE_REALISM[cur].childLow:level==='best'?CASE_REALISM[cur].childHigh:CASE_REALISM[cur].childRecall;
 mood=o.trust>=.08?.9:o.trust<-.07?-1:0;talk=o.trust<-.07?1.8:3.2;tone(o.trust>=.08?520:220);
 screen('رد فعل '+(s.from||c.n),'');bubble('إنتِ',o.text,'doctor');bubble(s.from,o.reply,'patient');
 if(level==='best')bubble('لغة الجسد',(s.from||c.n)+' يرفع عينه ناحيتك ويكمل كلامه بثقة أكبر.','context');
 else if(level==='partial')bubble('لغة الجسد',(s.from||c.n)+' بيتردد لحظة، لكنه لسه مستعد يكمل لو سمع سؤال أوضح.','context');
 else bubble('لغة الجسد',(s.from||c.n)+' يسكت ويبص بعيد شوية. محتاجين نرجع للأمان قبل ما نطلب منه تفاصيل أكتر.','context');
 const result=choiceFeedback(s.options,o,reward.points,reward.streakBonus);
 const pct=Math.round((Number(o.score)||0)*100);
 coach('نسبة الصح في اختيارك: '+pct+'% — '+(pct>=90?'استجابة دقيقة وممتازة!':pct>=30?'استجابة متوسطة — يمكن صياغتها بشكل أدق.':'استجابة غير مناسبة للموقف — جربي خياراً أكثر تعاطفاً.'));
 if((result.level==='wrong'||o.trust<-.07)&&s.repair)btn('أراجع ردي وأحاول أصلّح الموقف',repair);
 if(result.level!=='best')btn('أعيد المحاولة وأختار ردًا آخر',ask);
 btn('أكمل الحوار وأشوف أثر اختياري',followUp);notesButton();
}

function repair(){const s=c.scenes[i],r=s.repair;if(log[i])log[i].repair=true;
 caseMemory.dialogue.currentActor=/(ماما|بابا|الأم|الأب|ولي الأمر)/.test(s.from||'')?'family':'child';
 caseMemory.dialogue.motionCue='empathetic';caseMemory.dialogue.currentEmotion='calm';caseMemory.dialogue.currentGesture='nod';if(caseMemory?.dialogue?.flags)caseMemory.dialogue.flags.repairNeeded=false;const parentSpeaking=/(ماما|بابا|الأم|الأب|ولي الأمر)/.test(s.from||'');if(parentSpeaking)setParentTrust(parentTrust+.07);else setTrust(trust+.07);if(caseMemory)caseMemory.lastMemoryLine='فاكر إنك رجعتي واعتذرتي وسمعتيه من غير لوم.';addCaseEvent('repair',r.text);mood=.45;talk=1.8;screen('محاولة إصلاح العلاقة','');bubble('إنتِ',r.text,'doctor');bubble(s.from,r.reply,'patient');coach(r.coach);btn('أكمل الاستكشاف بهدوء',followUp);notesButton()}
function followUp(){
 const s=c.scenes[i],f=s.followup,previous=log[i];
 screen('متابعة الحوار — دور إضافي','');
 const cfg=CASE_REALISM[cur];
 const adaptiveQuestion=adaptiveFollowupQuestion(s,previous,cfg);
 const parentPrompt=/^(ماما|الأم|بابا|الأب|ولي الأمر|والد|والدة)/.test(f.prompt.trim());
 const followSource=parentPrompt?'family':dialogueSourceForScene(s);
 const followLabel=sourceLabelFor(followSource);
 // The person speaks first; then the clinician asks a follow-up based on the conversation.
 bubble(parentPrompt?'ولي الأمر':(s.from||c.n),f.prompt,'patient');
 if(caseMemory?.dialogue?.turns?.length){
  bubble('من الذاكرة','هنبني السؤال على آخر ما قاله '+followLabel+'، مش هنبدأ مقابلة جديدة من الصفر.','context');
 }
 renderInterviewQuestion(followLabel,adaptiveQuestion,'ده سؤال الدكتورة التالي بناءً على كلام الشخصية والاختيارات السابقة.');
 renderChoiceHeading('اختاري رد الدكتورة','اختاري صياغة تساعد على استمرار الحوار من غير ضغط أو افتراض.');
 btn('💬 اكتبي ردك أو سؤال متابعة بنفسك',()=>{caseMemory.dialogue.activeQuestion=adaptiveQuestion;freePractice(followSource)}).classList.add('direct-chat-choice');
 if(previous?.score!=null){
  const bestScore=Math.max(...s.options.map(o=>Number(o.score)||0));
  const msg=previous.score>=bestScore-.0001?'الرد السابق فتح مساحة آمنة نسبيًا؛ الطفل مستعد يضيف تفصيلة من وجهة نظره.':previous.score>=.3?'الرد السابق لمس جزءًا من المشكلة؛ محتاجين نوضح نقطة واحدة قبل النصيحة.':'الرد السابق ضيّق مساحة المشاركة؛ نحتاج إصلاح العلاقة قبل طلب تفاصيل جديدة.';
  bubble('تطور العلاقة',msg,'context');
  if(trust<.28)bubble('الطفل',cfg.childLow,'patient');
  else if(trust>=.62)bubble('الطفل',cfg.childHigh,'patient');
  else bubble('ذاكرة الجلسة',cfg.childRecall,'context');
 }
 if(f.cue)bubble('ملاحظة أثناء المقابلة',f.cue,'context');
 if('speechSynthesis' in window)btn('🔊 اسمعي كلام الشخصية',()=>speakText(f.prompt));
 f.options.forEach((o,k)=>{const b=btn(o.text,()=>finishFollowUp(k));b.classList.add('answer-option')});notesButton();
}
function finishFollowUp(k){
 const s=c.scenes[i],f=s.followup,o=f.options[k],previous=log[i]||{};
 const attempt=(previous.followupAttempts||0)+1,oldBest=Number.isFinite(previous.bestFollowupScore)?previous.bestFollowupScore:-Infinity;
 const improved=Number(o.score)>oldBest,bestScore=Math.max(...f.options.map(option=>Number(option.score)||0));
 const level=Number(o.score)>=bestScore-.0001?'best':Number(o.score)>=.3?'partial':'wrong';
 const reward=awardDecisionPoints(level,attempt,improved);
 const parentSpeaking=/^(ماما|الأم|بابا|الأب|ولي الأمر)/.test(f.prompt.trim());
 log[i]={...previous,followupChoice:improved||!previous.followupChoice?o.text:previous.followupChoice,lastFollowupChoice:o.text,followupReply:o.reply,followupScore:Math.max(Number(previous.followupScore??-Infinity),Number(o.score)||0),bestFollowupScore:Math.max(oldBest,Number(o.score)||0),followupAttempts:attempt,followupHistory:(previous.followupHistory||[]).concat([{text:o.text,score:o.score,reply:o.reply}]),followupCoach:o.coach};
 if(parentSpeaking)setParentTrust(parentTrust+o.trust);else setTrust(trust+o.trust);
 caseMemory.decisions.push({stage:i+1,source:parentSpeaking?'family':'child-followup',choice:o.text,score:o.score,level});
 caseMemory.dialogue.currentActor=parentSpeaking?'family':'child';
 caseMemory.dialogue.motionCue=o.trust>=.06?'empathetic':o.trust<-.07?'pressure':'neutral';
 caseMemory.dialogue.currentEmotion=o.trust>=.06?'relieved':o.trust<-.07?'worried':'neutral';
 caseMemory.dialogue.currentGesture=o.trust>=.06?'nod':o.trust<-.07?'look_away':'still';
 caseMemory.lastMemoryLine=level==='best'?CASE_REALISM[cur].childHigh:level==='partial'?CASE_REALISM[cur].childRecall:CASE_REALISM[cur].childLow;
 addCaseEvidence(parentSpeaking?'family':'child',o.reply);addCaseEvent(parentSpeaking?'family':'child-followup',o.text);
 mood=o.trust>=.06?.9:o.trust<-.07?-1:0;talk=o.trust<-.07?1.8:3.2;
 screen('استجابة الطرف الآخر','');bubble('إنتِ',o.text,'doctor');
 const speaker=parentSpeaking?'ولي الأمر':(s.from||c.n);
 bubble(speaker,o.reply,'patient');choiceFeedback(f.options,o,reward.points,reward.streakBonus);
 if(o.score<.3&&s.repair)btn('أراجع الموقف وأصلّح التواصل',repair);
 if(o.score<.85)btn('أعيد اختيار رد المتابعة',followUp);
 btn('ننتقل للمرحلة التالية',next);notesButton();
}

function beginSafetyReview(){
 caseMemory.interviews.safetyReview=true;
 screen('وقفة أمان — نوضح قبل ما نكمل','التقطت المحاكاة عبارة ممكن تشير إلى موقف أمان. ده لا يثبت وقوع أذى، لكنه سبب كافٍ لإيقاف الأسئلة العامة وتوضيح المقصود بهدوء. في الواقع، اتبعي سياسة الحماية والإشراف والإبلاغ المعمول بها في المؤسسة والقانون المحلي، ولا تعدي بسرية مطلقة.');
 bubble('مبدأ مهني','الأولوية هي سلامة الطفل، والاستماع دون لوم أو استجواب متكرر، وتوثيق الكلمات كما قيلت، وطلب الإشراف المختص.','context');
 const options=[
  {text:'أوضح المقصود بسؤال هادئ ومباشر عن وجود خطر حالي، وأتبع مسار الحماية والإشراف المناسب.',reply:'تم إيقاف المقابلة العامة وتحديد أن المعلومة تحتاج استكمالًا وفق إجراءات الحماية، دون استنتاج أو وعد بالسرية.',score:1,trust:.02,coach:'أخذتِ الإشارة بجدية دون افتراض ما حدث، وقدمتِ السلامة على استكمال اللعبة.'},
  {text:'أتجاهل العبارة وأكمل أسئلة الحالة كأن شيئًا لم يحدث.',reply:'تظل إشارة الأمان غير موضحة، ولا يصح اعتبارها معلومة عابرة.',score:0,trust:-.08,coach:'تجاهل الإشارة قد يؤخر الحماية. يجب التوقف واتباع الإجراء المناسب.'},
  {text:'أعد الطفل أن كل شيء سيظل سرًا مهما كان.',reply:'الطفل قد يعتمد على وعد لا يمكن ضمانه إذا احتاجت سلامته إلى مشاركة المعلومة.',score:0,trust:-.08,coach:'لا تعِدي بسرية مطلقة؛ اشرحي حدود الخصوصية بلغة مناسبة للعمر.'}
 ];
 options.forEach((option,k)=>btn(option.text,()=>finishSafetyReview(option,options)));
 notesButton();
}
function finishSafetyReview(option,options){
 caseMemory.interviews.safetyReview=true;
 caseMemory.dialogue.flags.safetyReviewDone=true;
 caseMemory.dialogue.flags.safetyHandled=option.score>=.85;
 addCaseEvent('safety-review',option.text);
 addCaseEvidence('child','ظهرت عبارة تستحق استيضاحًا متعلقًا بالأمان؛ لم تُعامل كإثبات أو تشخيص.');
 screen('نتيجة وقفة الأمان','');
 bubble('قرارك',option.text,'doctor');bubble('محاكاة الاستجابة',option.reply,'context');
 choiceFeedback(options,option);
 btn('استكملي بعد توضيح أولوية الأمان',next);
 notesButton();
}
function next(){
 mood=0;
 if(caseMemory?.dialogue?.flags?.safetyConcern&&!caseMemory.dialogue.flags.safetyReviewDone){beginSafetyReview();return}
 if(i===1&&!caseMemory?.interviews.family){beginFamilyInterview();return}
 if(i===3&&!caseMemory?.interviews.schoolDone){beginSchoolInterview();return}
 if(++i<c.scenes.length)ask();else closeCase();
}
function closeCase(){
 bar.style.width='100%';
 const plans=CASE_PLANS[cur]||CASE_PLANS[0];
 const mix=PLAN_MIXES[cur]||[0,1,2];
 sortedPlan=mix.map(k=>plans[k]);
 screen('لعبة ترتيب خطة المتابعة',c.closing+'\n\nرتبي الخطوات الثلاث بالترتيب اللي يخلي الخطة آمنة وقابلة للمراجعة. استخدمي أسهم فوق وتحت؛ مفيش مؤقت.');
 bubble('متابعة مع الأسرة',c.family,'doctor');
 const wrap=document.createElement('div');wrap.className='plan-sort';
 const paint=()=>{
  wrap.innerHTML='';
  sortedPlan.forEach((step,k)=>{
   const row=document.createElement('div');row.className='plan-sort-row';
   const label=document.createElement('span');label.textContent=(k+1)+'. '+step;
   const controls=document.createElement('div');
   const up=document.createElement('button');up.type='button';up.textContent='↑';up.disabled=k===0;up.setAttribute('aria-label','تحريك الخطوة لأعلى');
   up.onclick=()=>{[sortedPlan[k-1],sortedPlan[k]]=[sortedPlan[k],sortedPlan[k-1]];paint()};
   const down=document.createElement('button');down.type='button';down.textContent='↓';down.disabled=k===sortedPlan.length-1;down.setAttribute('aria-label','تحريك الخطوة لأسفل');
   down.onclick=()=>{[sortedPlan[k+1],sortedPlan[k]]=[sortedPlan[k],sortedPlan[k+1]];paint()};
   controls.append(up,down);row.append(label,controls);wrap.append(row);
  });
 };
 paint();say.append(wrap);
 btn('اعتمدي ترتيب الخطة',()=>{
  const plansCorrect=CASE_PLANS[cur]||CASE_PLANS[0];
  planCorrect=sortedPlan.reduce((n,step,k)=>n+(step===plansCorrect[k]?1:0),0);
  caseXP+=planCorrect*3;
  coach('ترتيب الخطوات مجرد تمرين تعليمي. أي خطة واقعية تحتاج مراجعة الأسرة والمختصين والسياق الكامل.');
  end();
 });
 notesButton();
}

function printReport(){screen('التقرير الكامل — '+c.n,lastReport);btn('رجوع إلى مراجعة التعلّم',end);window.print()}
function end(){
 mood=0;
 const supportive=log.filter(x=>x&&x.score>=.85).length+log.filter(x=>x&&x.followupScore>=.85).length;
 const repairs=log.filter(x=>x&&x.repair).length;
 const review=c.scenes.map((scene,j)=>log[j]&&((log[j].score!=null&&log[j].score<.85)||(log[j].typedScore!=null&&log[j].typedScore<.85))?'• '+scene.domain+': '+scene.reflect:null).filter(Boolean);
 const decisions=c.scenes.map((scene,j)=>[
  (j+1)+'. '+scene.title,
  'الاختيار: '+(log[j]?.choice||'لم يسجل'),
  'محاولات الاختيار: '+(log[j]?.choiceAttempts||0),
  'متابعة الحوار: '+(log[j]?.followupChoice||'لم تسجل'),
  'محاولات المتابعة: '+(log[j]?.followupAttempts||0),
  log[j]?.repair?'تمت محاولة إصلاح الحوار.':'لم تُسجل محاولة إصلاح.'
 ].join('\n')).join('\n\n');
 const ending=chooseCaseEnding();caseMemory.ending=ending.type;
 const observationText=observations.length?observations.map(x=>'• '+x).join('\n'):'لم تُسجل ملاحظات محددة.';
 const noteText=sessionNotes.length?sessionNotes.map(n=>'['+n.stage+'] '+n.text).join('\n'):'لا توجد ملاحظات إضافية.';
 const freeText=freeAnswers.map((x,j)=>x?'الموقف '+(j+1)+': '+x:null).filter(Boolean).join('\n');
 const memoryText=caseMemory.events.map(e=>'['+e.source+'] '+e.text).join('\n')||'لا توجد أحداث إضافية.';
 const dialogueText=(caseMemory.dialogue?.turns||[]).map((turn,j)=>'تبادل '+(j+1)+' — '+turn.source+' / '+turn.topic+'\nالدكتورة: '+turn.text+'\nالشخصية: '+turn.reply).join('\n\n')||'لم يُجرَ حوار حر.';
 const formulation=caseFormulation();
 const date=new Date().toLocaleString('ar-EG');
 lastReport=[
  'عيادة د. رورو — تقرير تعلّم لمحاكاة تعليمية',
  'الحالة: '+c.n+'، '+c.age,
  'التاريخ: '+date,
  '',
  'تنبيه: الحالة خيالية. هذا التقرير لا يشخّص ولا يعالج ولا يقيس الكفاءة المهنية، ولا يمثل سجلًا طبيًا.',
  '',
  'نتيجة مسار الجولة: '+ending.title,
  ending.body,
  '',
  'مؤشرات العلاقة داخل اللعبة فقط:',
  'إشارات التفاعل السردية: الطفل '+(trust<.28?'متحفّظ':trust<.62?'متردد أو بدأ يشارك':'يشارك براحة أكبر')+' — الأسرة '+(parentTrust<.28?'متحفظة':parentTrust<.62?'تحتاج مزيدًا من التعاون':'أكثر تعاونًا')+' — المدرسة '+(schoolTrust<.28?'معلوماتها محدودة':schoolTrust<.62?'بدأت المشاركة':'تعاونت في جمع الملاحظات')+'. ليست نسبًا أو مقاييس نفسية.',
  '',
  'مصادر المعلومات التي جُمعت:',
  'الطفل: '+(caseMemory.evidence.child.join('؛ ')||'محدودة'),
  'الأسرة: '+(caseMemory.evidence.family.join('؛ ')||'لم تكتمل المقابلة'),
  'المدرسة: '+(caseMemory.evidence.school.join('؛ ')||'غير متاحة أو لم تجمع بموافقة الأسرة'),
  '',
  'صياغة أولية ومعلومات ناقصة:',
  formulation,
  '',
  'تحدي الملاحظة:',
  observationText,
  '',
  'مراجعة القرارات:',
  decisions,
  '',
  'أحداث وتطورات الجلسة:',
  memoryText,
  '',
  'عدد الاستجابات الداعمة في اختيارات المحاكاة: '+supportive+' من '+(c.scenes.length*2)+' فرصة. مؤشر للتأمل فقط، وليس درجة نجاح.',
  'عدد مرات إصلاح الحوار: '+repairs,
  'عدد الردود الحرة المكتوبة: '+freeAnswers.filter(Boolean).length,
  '',
  'محاور للمراجعة:',
  review.length?review.join('\n'):'راجعي ما إذا كان جمع المعلومات كافيًا، وما الذي ما زال غير معروف.',
  '',
  'الحوار الحر المتغير — النص والاستجابة:',
  dialogueText,
  '',
  'آخر صياغة حرة في كل مرحلة:',
  freeText||'لا توجد صياغات حرة مسجلة.',
  '',
  'ملاحظات الجلسة:',
  noteText,
  '',
  'الخلاصة التعليمية:',
  c.closing,
  '',
  'متابعة الأسرة/المدرسة:',
  c.family
 ].join('\n');
 const earnedXP=caseXP+supportive*2+repairs*2;
 const previousBest=Number(gameProfile.caseBest[cur]||0);
 const addedXP=Math.max(0,earnedXP-previousBest);
 const newBadges=[];
 const award=id=>{if(!gameProfile.badges.includes(id)){gameProfile.badges.push(id);newBadges.push(id)}};
 if(observationCorrect>=2)award('eyes');
 if(supportive>=3)award('listening');
 if(trust>=.55&&parentTrust>=.55)award('safe');
 if(repairs>0)award('repair');
 if(selectedTool!==null)award('play');
 if(planCorrect===3)award('plan');
 gameProfile.xp+=addedXP;gameProfile.caseBest[cur]=Math.max(previousBest,earnedXP);
 done[cur]={reviewedAt:new Date().toISOString(),supportiveChoices:supportive,repairs,xp:Math.max(previousBest,earnedXP),badges:newBadges,ending:ending.type};
 saveGame();renderAchievements();
 screen('ملخص اللعبة — '+c.n,'انتهت الجولة، لكن النتيجة مش تشخيص ولا حكم على الطفل. دي خلاصة لما عرفناه وما زال محتاجين نعرفه.');
 bubble(ending.title,ending.body,'context');
 renderCaseDossier();
 const form=document.createElement('section');form.className='case-formulation';
 const formTitle=document.createElement('strong');formTitle.textContent='تفكير الأخصائية — ما الذي نعرفه وما الذي لا نعرفه؟';
 const formBody=document.createElement('p');formBody.textContent=formulation;
 form.append(formTitle,formBody);say.append(form);
 bubble('تقدم اللعبة','نقاط التعلم في الجولة: '+earnedXP+' XP. النقاط للتقدم داخل اللعبة فقط، وليست تقييمًا مهنيًا.','context');
 bubble('ملاحظة مهمة','الحالات افتراضية. لا يمكن تشخيص طفل من مشهد قصير؛ أي تقييم حقيقي يحتاج مختصًا مؤهلًا ومصادر معلومات متعددة ومراعاة السلامة والخصوصية.','context');
 if(newBadges.length)coach('فتحتِ شارات جديدة: '+newBadges.map(id=>BADGES.find(b=>b.id===id)?.title).filter(Boolean).join('، ')+'. دي شارات لعب فقط.');
 btn('🏅 شوفي إنجازاتي',openAchievements);
 btn('⬇ تحميل تقرير الجلسة TXT',()=>downloadText('clinic-case-'+(cur+1)+'-learning-report.txt',lastReport));
 btn('طباعة / حفظ PDF',printReport);
 if(cur<CASES.length-1&&isUnlocked(cur+1))btn('ابدئي الحالة التالية',()=>{freeMode=false;start(cur+1)});
 btn('الاستقبال وخريطة الرحلة',lobby);
 btn('إعادة الحالة من البداية',()=>start(cur));
 updateJourney();
}

// toys react to touch + subtle camera look-around on drag
const ray=new T.Raycaster();
let camDragActive=false,camDragStartX=0,camDragStartY=0,camTargetYaw=0,camTargetPitch=0,camYaw=0,camPitch=0,walkTapCandidate=null;
R.domElement.onpointerdown=e=>{
 if(camPreset==='roro360'){camDragActive=true;camDragStartX=e.clientX;camDragStartY=e.clientY;R.domElement.setPointerCapture?.(e.pointerId);return;}
 const r=R.domElement.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),C);
 const doorHit=ray.intersectObjects(portalDoors,true)[0];
 if(doorHit){
  const roomKey=doorHit.object.userData.portalRoom;
  if(roomKey==='speech')enterBuildingRoom('speech');
  else walkTarget=V3(doorHit.point.x,1.72,doorHit.point.z);
  return;
 }
 const speechToolHit=speechTools.length?ray.intersectObjects(speechTools,true)[0]:null;
 if(speechToolHit){
  if(!speechModeActive)enterBuildingRoom('speech');
  speechUseTool(speechToolHit.object.userData.speechToolIndex??0);
  return;
 }
 const h=ray.intersectObjects(toys,true)[0];
 if(h){
  if(toolMode){selectPlayTool(h.object.userData.toolIndex??0);return}
  h.object.userData.hop=1;mood=.6;tone(587);
  lastToyPos=h.object.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.15,0));
  lastToyFocusTime=performance.now();
  return;
 }
 const roroHit=roroInteractiveTargets.length?ray.intersectObjects(roroInteractiveTargets,false)[0]:null;
 if(roroHit){
  roroInteractPulse=1.0;mood=Math.min(1,mood+.08);tone(659);
  if(typeof camPreset!=='undefined'){
   camPreset='roro';
   document.querySelectorAll('.cam-btn').forEach(b=>b.classList.toggle('active',b.dataset.cam==='roro'));
  }
  showFloatingHeadBubble('roro','د. رورو','أهلاً بكِ! أنا د. رورو، جاهزة نبدأ الجلسة معاً 💙','doctor');
  return;
 }
 if(buildingRoom==='walk'){
  const floorHit=ray.intersectObjects(S.children,true).find(hit=>hit.point&&hit.point.y<.14&&hit.point.y>-.22);
  if(floorHit){
   walkTapCandidate={x:e.clientX,y:e.clientY,target:V3(
    T.MathUtils.clamp(floorHit.point.x,-12.8,23.0),1.72,
    T.MathUtils.clamp(floorHit.point.z,-3.0,5.35)
   )};
  }else walkTapCandidate=null;
 }
 camDragActive=true;camDragStartX=e.clientX;camDragStartY=e.clientY;
};
window.addEventListener('pointermove',e=>{
 if(!camDragActive){
  if(roroInteractiveTargets.length){
   const r=R.domElement.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),C);
   R.domElement.style.cursor=ray.intersectObjects(roroInteractiveTargets,false).length?'pointer':'';
  }
  return;
 }
 if(camPreset==='roro360'){
  const dx=e.clientX-camDragStartX,dy=e.clientY-camDragStartY;camDragStartX=e.clientX;camDragStartY=e.clientY;
  roroOrbitYaw-=dx*.0075;roroOrbitPitch=T.MathUtils.clamp(roroOrbitPitch+dy*.0045,-.48,.48);return;
 }
 if(buildingRoom==='walk'){
  const dx=e.clientX-camDragStartX,dy=e.clientY-camDragStartY;
  camDragStartX=e.clientX;camDragStartY=e.clientY;
  walkYaw-=dx*.0045;
  walkPitch=T.MathUtils.clamp(walkPitch-dy*.0032,-.45,.38);
  return;
 }
 camTargetYaw=T.MathUtils.clamp((e.clientX-camDragStartX)*.0022,-.32,.32);
 camTargetPitch=T.MathUtils.clamp((e.clientY-camDragStartY)*.0014,-.16,.16);
});
window.addEventListener('pointerup',event=>{
 if(walkTapCandidate){
  const distance=Math.hypot(event.clientX-walkTapCandidate.x,event.clientY-walkTapCandidate.y);
  if(distance<10)walkTarget=walkTapCandidate.target;
 }
 walkTapCandidate=null;camDragActive=false;camTargetYaw=0;camTargetPitch=0;
});
let enter=0,walk=0,breath=0;const clock=new T.Clock();
// يظل مشهد Three.js ظاهرًا طوال المحاكاة؛ لا يتم تبديله بصور خارجية غير مرفقة.
intro();
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// realistic humans (Microsoft Rocketbox, MIT). The simple figures stay only if a model fails to load.
const H={},V3=(x,y,z)=>new T.Vector3(x,y,z),WQ=o=>o.getWorldQuaternion(new T.Quaternion());
function aim(a,b,dir){a.updateWorldMatrix(true,true);const d=b.getWorldPosition(V3()).sub(a.getWorldPosition(V3())).normalize(),q=new T.Quaternion().setFromUnitVectors(d,dir.normalize());a.quaternion.copy(WQ(a.parent).invert().multiply(q.multiply(WQ(a))))}
function pelvisSeatContactOffset(model,B,k){
 const pelvis=B.Pelvis.getWorldPosition(V3());
 const supportBones=['Pelvis','Spine','Spine1','Spine2']
  .map(name=>B[name]).filter(Boolean);
 let lowest=Infinity,visited=0;
 model.updateWorldMatrix(true,true);
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||typeof mesh.applyBoneTransform!=='function')return;
  const geometry=mesh.geometry,position=geometry.attributes.position;
  const skinIndex=geometry.attributes.skinIndex,skinWeight=geometry.attributes.skinWeight;
  if(!position||!skinIndex||!skinWeight||!mesh.skeleton)return;
  mesh.skeleton.update();mesh.updateWorldMatrix(true,false);
  const supportIndices=new Set(supportBones.map(bone=>mesh.skeleton.bones.indexOf(bone)).filter(index=>index>=0));
  if(!supportIndices.size)return;
  const stride=Math.max(1,Math.floor(position.count/18000)),point=V3();
  for(let index=0;index<position.count;index+=stride){
   let supportWeight=0;
   for(let slot=0;slot<4;slot++){
    const boneIndex=skinIndex.getComponent(index,slot);
    if(supportIndices.has(boneIndex))supportWeight+=skinWeight.getComponent(index,slot);
   }
   if(supportWeight<.42)continue;
   point.fromBufferAttribute(position,index);
   mesh.applyBoneTransform(index,point);
   mesh.localToWorld(point);
   const dx=point.x-pelvis.x,dz=point.z-pelvis.z;
   if(dx*dx+dz*dz>(k*.34)*(k*.34))continue;
   if(point.y<pelvis.y-.012*k&&point.y>pelvis.y-.34*k){
    lowest=Math.min(lowest,point.y);visited++;
   }
  }
 });
 if(visited&&Number.isFinite(lowest))return T.MathUtils.clamp(pelvis.y-lowest,.035*k,.24*k);
 // Geometry fallback is model-scaled and still referenced to the actual pelvis joint.
 return .105*k;
}
function fitSeatedLegs(B,root,chair){
 const floorY=.045;
 let requiredShift=0;
 for(const side of['L','R']){
  const knee=B[side+'Calf'].getWorldPosition(V3());
  const ankle=B[side+'Foot'].getWorldPosition(V3());
  const lowerLegLength=knee.distanceTo(ankle);
  // If a child's lower leg cannot reach the floor, lower that character's chair and root together.
  requiredShift=Math.min(requiredShift,floorY+lowerLegLength-.018-knee.y);
 }
 requiredShift=Math.min(0,requiredShift);
 if(Math.abs(requiredShift)>.001){
  root.position.y+=requiredShift;
 }
 for(const side of['L','R']){
  const knee=B[side+'Calf'].getWorldPosition(V3());
  const ankle=B[side+'Foot'].getWorldPosition(V3());
  const lowerLegLength=knee.distanceTo(ankle);
  const verticalDrop=T.MathUtils.clamp(knee.y-floorY,.025,lowerLegLength-.008);
  const forward=Math.sqrt(Math.max(.0001,lowerLegLength*lowerLegLength-verticalDrop*verticalDrop));
  const targetAnkle=V3(knee.x,floorY,knee.z+forward);
  aim(B[side+'Calf'],B[side+'Foot'],targetAnkle.sub(knee));
  aim(B[side+'Foot'],B[side+'Toe0'],V3(0,0,1));
 }
 root.updateWorldMatrix(true,true);
 const toeYs=['L','R'].map(side=>B[side+'Toe0'].getWorldPosition(V3()).y);
 const averageToeY=(toeYs[0]+toeYs[1])/2;
 const finalCorrection=T.MathUtils.clamp(floorY-averageToeY,-.12,.12);
 if(Math.abs(finalCorrection)>.012)root.position.y+=finalCorrection;
 return requiredShift+finalCorrection;
}
function poseHandToDesk(B,side,target){
 const upper=B[side+'UpperArm'],elbow=B[side+'Forearm'],hand=B[side+'Hand'];
 upper.updateWorldMatrix(true,true);elbow.updateWorldMatrix(true,true);hand.updateWorldMatrix(true,true);
 const shoulder=upper.getWorldPosition(V3());
 const elbowStart=elbow.getWorldPosition(V3());
 const handStart=hand.getWorldPosition(V3());
 const upperLength=shoulder.distanceTo(elbowStart);
 const forearmLength=elbowStart.distanceTo(handStart);
 let direction=target.clone().sub(shoulder);
 let distance=direction.length();
 const minReach=Math.abs(upperLength-forearmLength)+.015;
 const maxReach=upperLength+forearmLength-.018;
 distance=T.MathUtils.clamp(distance,minReach,maxReach);
 direction.normalize();
 const end=shoulder.clone().addScaledVector(direction,distance);
 const along=(upperLength*upperLength-forearmLength*forearmLength+distance*distance)/(2*distance);
 const height=Math.sqrt(Math.max(.0001,upperLength*upperLength-along*along));
 let normal=V3(Math.sign(shoulder.x-rootCenterX(B))|| (side==='L'?-1:1),0,0);
 normal.addScaledVector(direction,-normal.dot(direction)).normalize();
 if(normal.lengthSq()<.1)normal=V3(0,0,1).cross(direction).normalize();
 const elbowTarget=shoulder.clone().addScaledVector(direction,along).addScaledVector(normal,height);
 aim(upper,elbow,elbowTarget.sub(shoulder));
 const currentElbow=elbow.getWorldPosition(V3());
 aim(elbow,hand,end.sub(currentElbow));
}
function poseRoroHandToDesk(B,side,target){
 const upper=B[side+'UpperArm'],elbow=B[side+'Forearm'],hand=B[side+'Hand'];
 if(!upper||!elbow||!hand)return;
 upper.updateWorldMatrix(true,true);elbow.updateWorldMatrix(true,true);hand.updateWorldMatrix(true,true);
 const shoulder=upper.getWorldPosition(V3()),elbowStart=elbow.getWorldPosition(V3()),handStart=hand.getWorldPosition(V3());
 const upperLength=shoulder.distanceTo(elbowStart),forearmLength=elbowStart.distanceTo(handStart);
 let direction=target.clone().sub(shoulder);
 let distance=T.MathUtils.clamp(direction.length(),Math.abs(upperLength-forearmLength)+.015,upperLength+forearmLength-.018);
 direction.normalize();
 const end=shoulder.clone().addScaledVector(direction,distance);
 const along=(upperLength*upperLength-forearmLength*forearmLength+distance*distance)/(2*distance);
 const height=Math.sqrt(Math.max(.0001,upperLength*upperLength-along*along));
 const sideOut=Math.sign(shoulder.x-rootCenterX(B))||(side==='L'?1:-1);
 let normal=V3(-sideOut,0,0);
 normal.addScaledVector(direction,-normal.dot(direction)).normalize();
 if(normal.lengthSq()<.1)normal=V3(0,0,1).cross(direction).normalize();
 const elbowTarget=shoulder.clone().addScaledVector(direction,along).addScaledVector(normal,height*.76);
 aim(upper,elbow,elbowTarget.sub(shoulder));
 aim(elbow,hand,end.sub(elbow.getWorldPosition(V3())));
}
function rootCenterX(B){return B.Pelvis.getWorldPosition(V3()).x;}
function cloneSkinnedCharacter(source){
 const copy=source.clone(true),clonedBones=new Map();
 copy.traverse(node=>{if(node.isBone)clonedBones.set(node.name,node)});
 copy.traverse(node=>{
  if(!node.isSkinnedMesh||!node.skeleton)return;
  const original=node.skeleton;
  const bones=original.bones.map(bone=>clonedBones.get(bone.name));
  if(bones.some(bone=>!bone))throw new Error('تعذر نسخ هيكل موظفة الاستقبال بصورة مستقلة');
  const skeleton=new T.Skeleton(bones,original.boneInverses.map(matrix=>matrix.clone()));
  node.bind(skeleton,node.bindMatrix.clone());
  node.frustumCulled=false;node.castShadow=true;node.receiveShadow=true;
 });
 return copy;
}
function createReceptionistAvatar(source,k,sourceBase,sourceModelPosition,standingRootY){
 if(H.receptionist)return H.receptionist;
 const model=cloneSkinnedCharacter(source),root=new T.Group(),B={};
 model.traverse(node=>{
  const match=node.isBone&&node.name.match(/^Bip\d{2}[ _]/);
  if(match)B[node.name.slice(6).replace(/[ _]/g,'')]=node;
 });
 const missing=['Head','Pelvis','Spine1','RUpperArm','RForearm','RHand','LUpperArm','LForearm','LHand'].filter(name=>!B[name]);
 if(missing.length)throw new Error('هيكل موظفة الاستقبال ناقص: '+missing.join('، '));
 root.add(model);S.add(root);
 root.position.set(-10.1,standingRootY,.28);
 model.position.copy(sourceModelPosition);
 root.rotation.y=0;
 const base={},standingBase={};
 for(const name in B){
  const src=sourceBase[name];
  if(src)standingBase[name]={q:src.q.clone(),p:src.p.clone()};
  base[name]={q:B[name].quaternion.clone(),p:B[name].position.clone()};
 }
 const top=receptionDeskBounds.max.y+.025;
 poseHandToDesk(B,'L',V3(-10.42,top,.98));
 poseHandToDesk(B,'R',V3(-9.78,top,.98));
 model.updateWorldMatrix(true,true);
 for(const name in B){base[name]={q:B[name].quaternion.clone(),p:B[name].position.clone()};}
 // A small visitor badge on the upper chest identifies the receptionist.
 const badge=new T.Mesh(new T.BoxGeometry(.13,.18,.025),new T.MeshStandardMaterial({color:'#b89d76',roughness:.52,metalness:.25}));
 badge.position.set(-.12,1.22,.19);B.Spine1.add(badge);
 H.receptionist={
  name:'receptionist',root,model,B,base,standingBase,motionQ:{},k,
  standingRootY,standingModelPosition:sourceModelPosition.clone(),
  standingRootPosition:root.position.clone(),poseMode:'reception',
  chair:null,seatOffset:0,walking:null,transition:null
 };
 for(const name in B)H.receptionist.motionQ[name]=B[name].quaternion.clone();
 return H.receptionist;
}
function findDoctorSkinnedMesh(model,materialPart='head'){
 const candidates=[];
 model.traverse(node=>{
  if(!node.isSkinnedMesh||!node.geometry?.attributes?.skinIndex||!node.geometry?.attributes?.skinWeight)return;
  const materials=Array.isArray(node.material)?node.material:[node.material];
  const materialNames=materials.map(material=>String(material?.name||'').toLowerCase());
  const nodeName=String(node.name||'').toLowerCase();
  const match=materialNames.some(name=>name.includes('f001_'+materialPart)||name.endsWith('_'+materialPart))||nodeName.includes('f001_'+materialPart);
  candidates.push({node,match,materialNames,nodeName});
 });
 const found=candidates.find(candidate=>candidate.match)?.node;
 if(found)return found;
 if(materialPart==='head'&&candidates.length===1)return candidates[0].node;
 const inventory=candidates.map(candidate=>(candidate.materialNames.join('/')||candidate.nodeName||'unnamed')).join(', ');
 throw new Error('لم يتم العثور على جزء '+materialPart+' القابل للتحريك. الأجزاء المتاحة: '+(inventory||'لا يوجد'));
}
function bindDoctorOverlay(sourceMesh,geometry,material,name){
 const overlay=new T.SkinnedMesh(geometry,material);
 overlay.name=name;overlay.position.copy(sourceMesh.position);overlay.quaternion.copy(sourceMesh.quaternion);
 overlay.scale.copy(sourceMesh.scale);overlay.bindMode=sourceMesh.bindMode;
 overlay.bind(sourceMesh.skeleton,sourceMesh.bindMatrix.clone());
 overlay.frustumCulled=false;overlay.renderOrder=8;sourceMesh.parent.add(overlay);
 return overlay;
}
function createDoctorPhotoFace(model){
 const source=findDoctorSkinnedMesh(model,'head'),geo=source.geometry;
 const position=geo.attributes.position,skinIndex=geo.attributes.skinIndex,skinWeight=geo.attributes.skinWeight,index=geo.index;
 if(!position||!skinIndex||!skinWeight||!index)throw new Error('جزء الرأس لا يحتوي على بيانات الوجه أو العظام المطلوبة');
 // GLTFLoader creates one SkinnedMesh per primitive/material, so the selected f001_head mesh is already head-only.
 const points=[],normals=[],uvs=[],indices=[],skinIndices=[],skinWeights=[];
 // Widen the photo projection to match the reference's fuller cheek and oval-face proportions.
 const minX=-.083,maxX=.083,minZ=1.375,maxZ=1.715;
 const a=V3(),b=V3(),c=V3(),ab=V3(),ac=V3(),normal=V3();
 const end=index.count;
 for(let tri=0;tri+2<end;tri+=3){
  const ids=[index.getX(tri),index.getX(tri+1),index.getX(tri+2)];
  a.fromBufferAttribute(position,ids[0]);b.fromBufferAttribute(position,ids[1]);c.fromBufferAttribute(position,ids[2]);
  ab.copy(b).sub(a);ac.copy(c).sub(a);normal.crossVectors(ab,ac);
  const length=normal.length();if(length<1e-8)continue;normal.multiplyScalar(1/length);
  const cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3,cz=(a.z+b.z+c.z)/3;
  // Include cheeks, jawline and forehead; the previous .12/.2 cut clipped most of the face.
  if(cy<.045||cz<1.38||cz>1.71||Math.abs(cx)>.09||normal.y<.08)continue;
  for(const id of ids){
   const px=position.getX(id),py=position.getY(id),pz=position.getZ(id);
   const cheekWidth=1.46+0.08*Math.exp(-Math.pow((pz-1.55)/.075,2));
   points.push(px*cheekWidth+normal.x*.0015,py+normal.y*.0015,pz+normal.z*.0015);
   const n=geo.attributes.normal;
   if(n)normals.push(n.getX(id),n.getY(id),n.getZ(id));
   uvs.push(T.MathUtils.clamp((px-minX)/(maxX-minX),0,1),T.MathUtils.clamp((pz-minZ)/(maxZ-minZ),0,1));
   for(let slot=0;slot<4;slot++){skinIndices.push(skinIndex.getComponent(id,slot));skinWeights.push(skinWeight.getComponent(id,slot));}
   indices.push(indices.length);
  }
 }
 if(indices.length<240)throw new Error('سطح الوجه الأمامي صغير جدًا لتركيب الصورة');
 const faceGeometry=new T.BufferGeometry();
 faceGeometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 if(normals.length===points.length)faceGeometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 faceGeometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 faceGeometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));
 faceGeometry.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));
 faceGeometry.setIndex(indices);if(normals.length!==points.length)faceGeometry.computeVertexNormals();
 const faceTexture=new T.TextureLoader().load(new URL('roro_face_reference.svg',CLINIC_ASSET_BASE).href);
 faceTexture.colorSpace=T.SRGBColorSpace;faceTexture.flipY=true;faceTexture.wrapS=T.ClampToEdgeWrapping;faceTexture.wrapT=T.ClampToEdgeWrapping;faceTexture.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
 const faceMaterial=new T.MeshStandardMaterial({
  name:'RoroPhotoMatchedFace',map:faceTexture,transparent:true,alphaTest:.08,roughness:.58,metalness:0,
  side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,depthWrite:false
 });
 bindDoctorOverlay(source,faceGeometry,faceMaterial,'RoroPhotoFaceOverlay');
}
function createDoctorHijab(model,B){
 const source=findDoctorSkinnedMesh(model,'head'),skeleton=source.skeleton,geo=source.geometry;
 const position=geo.attributes.position,skinIndex=geo.attributes.skinIndex,skinWeight=geo.attributes.skinWeight,index=geo.index;
 if(!position||!skinIndex||!skinWeight||!index)throw new Error('تعذر قراءة جزء الرأس لعمل حجاب مطابق للمجسم');
 // The GLB opacity/hair primitive is a separate SkinnedMesh, not a material on the head mesh.
 let hiddenHairParts=0;
 model.traverse(node=>{
  if(!node.isMesh)return;
  const materials=Array.isArray(node.material)?node.material:[node.material];
  if(materials.some(material=>String(material?.name||'').toLowerCase().includes('f001_opacity'))){
   node.visible=false;hiddenHairParts++;
  }
 });
 if(!hiddenHairParts)throw new Error('لم يتم العثور على جزء الشعر الأصلي f001_opacity لإخفائه');
 // Build the crown from the actual f001_head primitive only.
 const capPositions=[],capNormals=[],capSkinIndices=[],capSkinWeights=[],capIndices=[];
 const a=V3(),b=V3(),c=V3(),ab=V3(),ac=V3(),normal=V3();
 const groupEnd=index.count;
 for(let tri=0;tri+2<groupEnd;tri+=3){
  const ids=[index.getX(tri),index.getX(tri+1),index.getX(tri+2)];
  a.fromBufferAttribute(position,ids[0]);b.fromBufferAttribute(position,ids[1]);c.fromBufferAttribute(position,ids[2]);
  ab.copy(b).sub(a);ac.copy(c).sub(a);normal.crossVectors(ab,ac);
  const len=normal.length();if(len<1e-8)continue;normal.multiplyScalar(1/len);
  const cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3,cz=(a.z+b.z+c.z)/3;
  const topScalp=cz>1.635&&(normal.z>-.18||normal.y<.42);
  const templeOrSide=Math.abs(cx)>.057&&cz>1.47&&cz<1.685&&Math.sign(cx)*normal.x>.08;
  const rearScalp=cy<.005&&cz>1.42&&normal.y<.3;
  if(!topScalp&&!templeOrSide&&!rearScalp)continue;
  for(const vertex of ids){
   const p=V3(position.getX(vertex),position.getY(vertex),position.getZ(vertex)).addScaledVector(normal,.0022);
   capPositions.push(p.x,p.y,p.z);
   const srcN=geo.attributes.normal;
   if(srcN)capNormals.push(srcN.getX(vertex),srcN.getY(vertex),srcN.getZ(vertex));
   for(let slot=0;slot<4;slot++){
    capSkinIndices.push(skinIndex.getComponent(vertex,slot));
    capSkinWeights.push(skinWeight.getComponent(vertex,slot));
   }
   capIndices.push(capIndices.length);
  }
 }
 if(capIndices.length<180)throw new Error('سطح الحجاب المستخرج من الرأس غير كافٍ');
 const capGeometry=new T.BufferGeometry();
 capGeometry.setAttribute('position',new T.Float32BufferAttribute(capPositions,3));
 if(capNormals.length===capPositions.length)capGeometry.setAttribute('normal',new T.Float32BufferAttribute(capNormals,3));
 capGeometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(capSkinIndices,4));
 capGeometry.setAttribute('skinWeight',new T.Float32BufferAttribute(capSkinWeights,4));
 capGeometry.setIndex(capIndices);if(capNormals.length!==capPositions.length)capGeometry.computeVertexNormals();
 const hijabMaterial=new T.MeshPhysicalMaterial({
  name:'RoroDeepNavyHijab',color:new T.Color('#111a2e'),roughness:.94,metalness:0,
  sheen:.38,sheenRoughness:.9,sheenColor:new T.Color('#34405d'),side:T.DoubleSide
 });
 const scalp=bindDoctorOverlay(source,capGeometry,hijabMaterial,'RoroHijabCap');
 scalp.renderOrder=7;
 const joint=name=>skeleton.bones.findIndex(bone=>bone===B[name]);
 const head=joint('Head'),neck=joint('Neck'),spine2=joint('Spine2'),spine1=joint('Spine1');
 if([head,neck,spine2,spine1].some(i=>i<0))throw new Error('عظام الرأس والرقبة غير مكتملة لربط أطراف الحجاب');
 function createGrid(name,rows,cols,pointAt,weightsAt){
  const positions=[],uvs=[],jointData=[],weightData=[],indices=[];
  for(let row=0;row<=rows;row++){
   const v=row/rows;
   for(let col=0;col<=cols;col++){
    const u=col/cols,p=pointAt(u,v),w=weightsAt(v);
    positions.push(p.x,p.y,p.z);uvs.push(u,1-v);
    jointData.push(w[0],w[1],w[2],w[3]);weightData.push(w[4],w[5],w[6],w[7]);
   }
  }
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const q=row*(cols+1)+col,r=q+1,t=q+cols+1,u=t+1;
   indices.push(q,t,r,r,t,u);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(jointData,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weightData,4));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=bindDoctorOverlay(source,geometry,hijabMaterial,name);mesh.renderOrder=7;return mesh;
 }
 const drapeWeights=v=>v<.22?[head,neck,0,0,.4,.6,0,0]:v<.65?[neck,spine2,0,0,.42,.58,0,0]:[spine2,spine1,0,0,.52,.48,0,0];
 // Two side panels frame the cheeks without crossing the eyes, nose or mouth.
 for(const side of [-1,1]){
  createGrid(side<0?'RoroHijabLeftFaceFrame':'RoroHijabRightFaceFrame',26,9,(u,v)=>{
   const z=1.69-.31*v;
   const x=side*(.078+.012*u+.065*v);
   const y=.205+.018*(1-v)+.008*Math.sin(u*Math.PI);
   return V3(x,y,z);
  },v=>v<.2?[head,neck,0,0,.72,.28,0,0]:v<.72?[head,neck,0,0,.32,.68,0,0]:[neck,spine2,spine1,0,.34,.5,.16,0]);
 }
 // The scarf starts below the chin, hangs over the chest and stays in front of the torso.
 createGrid('RoroHijabFrontDrape',34,24,(u,v)=>{
  const across=u*2-1,width=.075+.16*v;
  const fold=Math.cos((u*5.3+v*.9)*Math.PI)*(.006+.012*v);
  return V3(across*width,.235+fold,1.49-.66*v);
 },drapeWeights);
 createGrid('RoroHijabBackDrape',38,28,(u,v)=>{
  const across=u*2-1,width=.105+.205*v;
  const fold=Math.cos((u*5+v)*Math.PI)*(.009+.014*v);
  return V3(across*width,-.155-fold,1.69-.92*v);
 },drapeWeights);
}
const roroInteractiveTargets=[];
let roroInteractPulse=0;
function dressDrRoro(m,B){
 if(!B.Head||!B.Neck||!B.Spine2||m.getObjectByName('RoroSculptedHead'))return;
 m.updateWorldMatrix(true,true);
 // Keep the real 3D rigged body (houndstooth blazer, arms, hands, pants) and hide only the old head & hair cards
 let hasSkinnedHeadMesh=false;
 m.traverse(o=>{
  if(o.isMesh){
   o.visible=true;
   const mats=Array.isArray(o.material)?o.material:[o.material];
   for(const mat of mats){
    const nm=String(mat?.name||'').toLowerCase();
    // The custom skinned face and hijab replace the generic GLB head so its features cannot show through.
    if(nm.includes('head')){
     mat.visible=false;
     if(o.isSkinnedMesh)hasSkinnedHeadMesh=true;
    }
    if(nm.includes('opacity'))mat.visible=false;
   }
   roroInteractiveTargets.push(o);
   o.userData.roroInteractive=true;
  }
 });
 if(!hasSkinnedHeadMesh)throw new Error('ملف roro.glb لا يحتوي على رأس ثلاثي الأبعاد مربوط بالهيكل؛ تم رفض عرض صورة الوجه وحدها');
 const headP = B.Head.getWorldPosition(V3()), neckP = B.Neck.getWorldPosition(V3()), spineP = B.Spine2.getWorldPosition(V3());
  // Real 3D face mesh and stitched hijab follow the character's Head and Neck bones.
  const headRoot = new T.Group();
  headRoot.name = 'RoroSculptedHead';
  headRoot.position.set(headP.x, headP.y + 0.098, headP.z + 0.006);
  B.Head.attach(headRoot);
  const hijabMat = new T.MeshPhysicalMaterial({
    color:'#121318', roughness:0.92, metalness:0.01,
    sheen:0.3, sheenRoughness:0.75, sheenColor:new T.Color('#343a48'),
    side:T.DoubleSide
  });
  window.__clinicDoctorLookPending = true;
  window.__clinicDoctorLookApplied = false;
  window.__clinicDoctorLookError = null;
  import(new URL('roro_head.js', CLINIC_ASSET_BASE).href)
    .then(module => module.fillRoroHead(T, headRoot, B.Neck, hijabMat, CLINIC_ASSET_BASE, roroInteractiveTargets, m, B))
    .then(() => {
      window.__clinicDoctorLookPending = false;
      window.__clinicDoctorLookApplied = true;
      window.__clinicDoctorLookError = null;
      const status = document.getElementById('sceneStatus');
      if(status) status.classList.remove('scene-status-error');
      updateClinicModelStatus();
    })
    .catch(error => {
      window.__clinicDoctorLookPending = false;
      window.__clinicDoctorLookApplied = false;
      window.__clinicDoctorLookError = String(error?.message || error);
      // Keep a failed face request from leaving the avatar headless: the GLB
      // already contains a usable rigged head and its source material.
      m.traverse(o=>{
        if(!o.isMesh)return;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const mat of mats)if(String(mat?.name||'').toLowerCase().includes('head'))mat.visible=true;
      });
      console.error('3D Dr. Roro head/hijab failed:', error);
      updateClinicModelStatus();
      const status = document.getElementById('sceneStatus');
      if(status){
        status.textContent = 'تعذر تحميل وجه وحجاب د. رورو ثلاثي الأبعاد: ' + window.__clinicDoctorLookError;
        status.classList.add('scene-status-error');
        status.hidden = false;
      }
    });
 // 3. Houndstooth 3D Blazer Lapels & Silver Wristwatch
 const htCanvas=document.createElement('canvas');htCanvas.width=64;htCanvas.height=64;
 const hg=htCanvas.getContext('2d'),pat=[[1,1,0,0],[1,0,1,0],[0,1,1,1],[0,0,1,0]];
 for(let py=0;py<64;py+=4)for(let px=0;px<64;px+=4){hg.fillStyle=pat[(py>>2)&3][(px>>2)&3]?'#eaecef':'#16181d';hg.fillRect(px,py,4,4);}
 const htTex=new T.CanvasTexture(htCanvas);htTex.wrapS=htTex.wrapT=T.RepeatWrapping;htTex.repeat.set(2,4);htTex.colorSpace=T.SRGBColorSpace;
 const lapelMat=new T.MeshStandardMaterial({map:htTex,roughness:.85,metalness:.02});
 for(const side of[-1,1]){const lapel=new T.Mesh(new T.BoxGeometry(.032,.145,.012),lapelMat);lapel.position.set(spineP.x+side*.048,spineP.y+.065,spineP.z+.095);lapel.rotation.set(-.18,side*.22,side*-.24);lapel.castShadow=true;B.Spine2.attach(lapel);}
 if(B.LForearm&&B.LHand){
  const faP=B.LForearm.getWorldPosition(V3()),haP=B.LHand.getWorldPosition(V3()),wristP=faP.clone().lerp(haP,.84),armDir=haP.clone().sub(faP).normalize();
  const wg=new T.Group();wg.position.copy(wristP);wg.quaternion.setFromUnitVectors(V3(0,1,0),armDir);
  const sMat=new T.MeshStandardMaterial({color:'#dce0e6',metalness:.88,roughness:.22}),dMat=new T.MeshStandardMaterial({color:'#f7f8fa',metalness:.1,roughness:.35});
  const strap=new T.Mesh(new T.CylinderGeometry(.027,.027,.014,18),sMat),bezel=new T.Mesh(new T.CylinderGeometry(.014,.014,.006,18),sMat),dial=new T.Mesh(new T.CylinderGeometry(.011,.011,.007,18),dMat);
  bezel.position.set(0,0,.026);bezel.rotation.x=Math.PI/2;dial.position.set(0,0,.0265);dial.rotation.x=Math.PI/2;
  wg.add(strap,bezel,dial);B.LForearm.attach(wg);
 }
}
function applyDoctorReferenceLook(model,B){
 dressDrRoro(model,B);
}

// The replacement GLB ships as one skinned surface. Split its skull triangles into
// their own material group so the photo-derived 3D face shell can cover the head
// while the original skinned body stays visible.
function splitRoroHeadMaterial(mesh,B){
 if(!mesh?.isSkinnedMesh||!mesh.geometry?.index)return false;
 const geometry=mesh.geometry,position=geometry.attributes.position,skinIndex=geometry.attributes.skinIndex,skinWeight=geometry.attributes.skinWeight;
 const headIndex=mesh.skeleton?.bones.indexOf(B.Head);
 if(!position||!skinIndex||!skinWeight||headIndex<0)return false;
 const sourceIndex=geometry.index.array,bodyIndices=[],headIndices=[];
 for(let i=0;i<sourceIndex.length;i+=3){
  let headInfluence=0,meanY=0;
  for(let j=0;j<3;j++){
   const vertex=sourceIndex[i+j];meanY+=position.getY(vertex);
   for(let lane=0;lane<4;lane++)if(skinIndex.getComponent(vertex,lane)===headIndex)headInfluence+=skinWeight.getComponent(vertex,lane);
  }
  // Head vertices sit above the neck and carry most of their weight on the Head bone.
  const target=headInfluence/3>.38&&meanY/3>1.405;
  const bucket=target?headIndices:bodyIndices;
  bucket.push(sourceIndex[i],sourceIndex[i+1],sourceIndex[i+2]);
 }
 if(!headIndices.length||!bodyIndices.length)return false;
 geometry.setIndex(bodyIndices.concat(headIndices));
 geometry.clearGroups();
 geometry.addGroup(0,bodyIndices.length,0);
 geometry.addGroup(bodyIndices.length,headIndices.length,1);
 const original=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
 const bodyMaterial=original.clone(),headMaterial=original.clone();
 bodyMaterial.name='roro_v6_body';headMaterial.name='roro_v6_head';
 mesh.material=[bodyMaterial,headMaterial];
 return true;
}

function person(n,height,x,z,turn){
 const loader=new GLTFLoader(),modelUrl=new URL(n+'.glb',CLINIC_ASSET_BASE).href;
 loader.load(modelUrl,g=>{
  try{
   const m=g.scene,root=new T.Group(),B={};
   m.traverse(o=>{if(/^Bip\d{2}[ _]/.test(o.name))B[o.name.slice(6).replace(/[ _]/g,'')]=o;});
   if(n==='roro'){
    let roroSurface=null;m.traverse(o=>{if(!roroSurface&&o.isSkinnedMesh)roroSurface=o;});
    if(!splitRoroHeadMaterial(roroSurface,B))throw new Error('تعذر فصل الرأس المجسم عن جسم الشخصية');
   }
   // Build and pose characters offscreen. If a rig/seat step fails, never
   // leave the source GLB's upright bind pose visible in the clinic.
   root.visible=false;
   m.traverse(o=>{
    if(/^Bip\d{2}[ _]/.test(o.name))B[o.name.slice(6).replace(/[ _]/g,'')]=o;
    if(o.isMesh){
     o.castShadow=true;o.frustumCulled=false;
     const fix=sourceMaterial=>{
      const part=sourceMaterial.name.split('_').pop(),alpha=part==='opacity';
      const textureFile=n+'_'+part+'.'+(alpha?'png':'jpg');
      const textureUrl=new URL(textureFile,CLINIC_ASSET_BASE).href;
      const tx=new T.TextureLoader().load(textureUrl,undefined,undefined,error=>console.warn('Clinic character texture failed:',n,part,error));
      tx.flipY=false;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
      if(part==='head'){
       return n==='roro'
        ? new T.MeshStandardMaterial({name:sourceMaterial.name,map:tx,roughness:.68,metalness:0,envMapIntensity:.55,side:sourceMaterial.side})
        : new T.MeshPhysicalMaterial({name:sourceMaterial.name,map:tx,roughness:.52,metalness:0,sheen:.32,sheenRoughness:.6,sheenColor:new T.Color('#ffccb8'),clearcoat:.06,envMapIntensity:.8,side:sourceMaterial.side});
      }
      if(alpha){
       return new T.MeshStandardMaterial({name:sourceMaterial.name,map:tx,roughness:.45,metalness:0,transparent:true,alphaTest:.35,envMapIntensity:.85,side:sourceMaterial.side});
      }
      return new T.MeshStandardMaterial({name:sourceMaterial.name,map:tx,roughness:.88,metalness:.02,envMapIntensity:.55,side:sourceMaterial.side});
     };
     o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material);
    }
   });
   const requiredBones=['Head','Pelvis','Spine1','LThigh','RThigh','LCalf','RCalf','LFoot','RFoot','LToe0','RToe0','LUpperArm','RUpperArm','LForearm','RForearm','LHand','RHand'];
   const missingBones=requiredBones.filter(name=>!B[name]);
   if(missingBones.length)throw new Error('هيكل الجلوس ناقص: '+missingBones.join(', '));
   const chair=chairAnchors[n]||childChair;
   chair.seat.updateWorldMatrix(true,false);chair.back.updateWorldMatrix(true,false);
   const seatBounds=new T.Box3().setFromObject(chair.seat);
   const backBounds=new T.Box3().setFromObject(chair.back);
   const seatCenter=seatBounds.getCenter(V3()),seatSize=seatBounds.getSize(V3());
   const backContactZ=backBounds.max.z+seatSize.z*.08;
   root.add(m);S.add(root);root.rotation.y=chair.kind==='doctor'?0:0;
   root.position.set(seatCenter.x,0,seatCenter.z);
   root.updateWorldMatrix(true,true);m.updateWorldMatrix(true,true);
   const y=k=>B[k].getWorldPosition(V3()).y;
   const modelHeight=y('Head')-y('LFoot');
   if(!Number.isFinite(modelHeight)||modelHeight<=0)throw new Error('أبعاد مجسم الشخصية غير صالحة');
   
const k=height/(modelHeight*1.17);m.scale.multiplyScalar(k);
const standingBase={};
for(const boneName in B)standingBase[boneName]={q:B[boneName].quaternion.clone(),p:B[boneName].position.clone()};
const standingModelPosition=m.position.clone();
m.updateWorldMatrix(true,true);root.updateWorldMatrix(true,true);
const standingToeY=Math.min(B.LToe0.getWorldPosition(V3()).y,B.RToe0.getWorldPosition(V3()).y);
const standingRootY=.045-standingToeY;
if(n==='parent'){try{createReceptionistAvatar(m,k,standingBase,standingModelPosition,standingRootY)}catch(receptionError){console.error('Clinic receptionist rig could not be created:',receptionError)}}
   for(const side of['L','R']){
    // Thighs run horizontally over the measured seat; calves are fitted down and forward to the floor.
    aim(B[side+'Thigh'],B[side+'Calf'],V3(side==='L'?-.03:.03,0,1));
    aim(B[side+'Calf'],B[side+'Foot'],V3(0,-1,0));
    aim(B[side+'Foot'],B[side+'Toe0'],V3(0,0,1));
    aim(B[side+'UpperArm'],B[side+'Forearm'],V3(side==='L'?.06:-.06,-.92,.18));
    aim(B[side+'Forearm'],B[side+'Hand'],V3(side==='L'?-.16:.16,-.62,.62));
   }
   m.updateWorldMatrix(true,true);root.updateWorldMatrix(true,true);
   const contactOffset=pelvisSeatContactOffset(m,B,k);
   const pelvis=B.Pelvis.getWorldPosition(V3());
   const pelvisTarget=V3(seatCenter.x,seatBounds.max.y+contactOffset+.006,backContactZ);
   m.position.add(pelvisTarget.sub(pelvis));
   m.updateWorldMatrix(true,true);root.updateWorldMatrix(true,true);
   const seatOffset=fitSeatedLegs(B,root,chair);
   if(n==='roro'){
    const deskCenter=doctorDeskBounds.getCenter(V3());
    const deskTop=doctorDeskBounds.max.y+.025;
    poseRoroHandToDesk(B,'L',V3(deskCenter.x+.34,deskTop+.015,deskCenter.z+.30));
    poseRoroHandToDesk(B,'R',V3(deskCenter.x-.34,deskTop+.015,deskCenter.z+.30));
    // Reveal the doctor as soon as the seated body pose is ready; face
    // decoration continues asynchronously and must not make her disappear.
    root.visible=true;
   }
   let doctorReferenceLookApplied=false;
   if(n==='roro'){
    try{
     applyDoctorReferenceLook(m,B);doctorReferenceLookApplied=true;window.__clinicDoctorLookApplied=!window.__clinicDoctorLookPending;window.__clinicDoctorLookError=null;
    }catch(referenceError){
     doctorReferenceLookApplied=false;window.__clinicDoctorLookApplied=false;window.__clinicDoctorLookError=String(referenceError?.message||referenceError);
     console.error('Dr. Roro reference look was not applied:',referenceError);
     const status=document.getElementById('sceneStatus');
     if(status){status.textContent='تعذر تطبيق مظهر الدكتورة: '+window.__clinicDoctorLookError;status.classList.add('scene-status-error');status.hidden=false;}
    }
   }
   m.updateWorldMatrix(true,true);
   const base={},motionQ={};
   for(const b in B){base[b]={q:B[b].quaternion.clone(),p:B[b].position.clone()};motionQ[b]=B[b].quaternion.clone();}
   H[n]={name:n,root,model:m,B,base,standingBase,standingModelPosition,standingRootY,standingRootPosition:V3(root.position.x,standingRootY,root.position.z),motionQ,k,chair,seatOffset,rootBaseY:root.position.y,doctorReferenceLookApplied,poseMode:'seated',walking:null,transition:null};
   if(n==='roro'){syncDoctorOfficePresence(window.__clinicRoom||'psych');doc.visible=false;}
   clinicModelState.loaded++;updateClinicModelStatus();
  }catch(error){markClinicModelFailed(n,error)}
 },event=>{
  if(event.lengthComputable){const status=document.getElementById('sceneStatus');if(status&&!window.__clinicHasRendered)status.textContent='تحميل الشخصية '+n+' — '+Math.round(event.loaded/event.total*100)+'%'}
 },error=>markClinicModelFailed(n,error));
}person('selim',2.05,-.7,-.5,.25);person('mariam',2.15,-.7,-.5,.25);person('youssef',1.9,-.7,-.5,.25);person('roro',2.65,.9,-.72,-.3);person('parent',2.65,-1.75,-.55,.45);person('father',2.75,-1.75,-.55,.45);
// Seating is built into the room set above.
function turnBone(h,n,axis,a){const b=h.B[n];if(!b)return;const ax=axis.clone().applyQuaternion(WQ(b.parent).invert()).normalize();b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(ax,a))}
const AX=V3(1,0,0),AY=V3(0,1,0),AZ=V3(0,0,1);
function cloneRigPose(pose){
 const copy={};for(const name in pose)copy[name]={q:pose[name].q.clone(),p:pose[name].p.clone()};return copy;
}
function applyRigPose(h,pose){
 for(const name in pose){if(!h.B[name])continue;h.B[name].quaternion.copy(pose[name].q);h.B[name].position.copy(pose[name].p)}
}
function setRigStandingAt(h,position,yaw=0){
 if(!h)return;
 h.transition=null;h.walking=null;h.poseMode='standing';
 h.base=cloneRigPose(h.standingBase);h.motionQ={};
 applyRigPose(h,h.base);
 h.model.position.copy(h.standingModelPosition);
 h.root.position.set(position.x,h.standingRootY,position.z);
 h.root.rotation.set(0,yaw,0);
 h.root.updateWorldMatrix(true,true);h.model.updateWorldMatrix(true,true);
 for(const name in h.base)h.motionQ[name]=h.base[name].q.clone();
}
function transitionRigPose(h,targetBase,targetRoot,targetModel,duration=720,nextMode='standing'){
 if(!h)return Promise.resolve();
 const fromBase=cloneRigPose(h.base),toBase=cloneRigPose(targetBase);
 return new Promise(resolve=>{
  h.transition={
   fromBase,toBase,fromRoot:h.root.position.clone(),toRoot:targetRoot.clone(),
   fromModel:h.model.position.clone(),toModel:targetModel.clone(),
   fromRotation:h.root.rotation.clone(),toRotation:new T.Euler(0,0,0),
   started:performance.now(),duration:Math.max(1,duration),nextMode,onComplete:resolve
  };
  h.poseMode=nextMode==='seated'?'sitting':nextMode==='standing'?'standingUp':nextMode;
 });
}
async function standRig(h){
 if(!h)return;
 if(h.poseMode==='standing'||h.poseMode==='walking')return;
 const rootTarget=V3(h.root.position.x,h.standingRootY,h.root.position.z);
 await transitionRigPose(h,h.standingBase,rootTarget,h.standingModelPosition,680,'standing');
}
async function walkRigTo(h,points,duration=1900){
 if(!h||!Array.isArray(points)||!points.length)return;
 await standRig(h);
 const start=V3(h.root.position.x,h.standingRootY,h.root.position.z);
 const path=[start,...points.map(p=>p.clone())];
 const lengths=[];let total=0;
 for(let i=1;i<path.length;i++){const d=path[i].distanceTo(path[i-1]);lengths.push(d);total+=d}
 if(total<.04)return;
 await new Promise(resolve=>{
  h.poseMode='walking';
  h.walking={path,lengths,total,duration:Math.max(650,duration,total/1.30*1000),started:performance.now(),onComplete:resolve};
 });
}
function applyWalkGait(h,stridePhase,moveAmount=1){
 const amount=T.MathUtils.clamp(moveAmount,0,1);
 if(amount<.015)return;
 const leftSwing=Math.sin(stridePhase),rightSwing=Math.sin(stridePhase+Math.PI);
 turnBone(h,'LThigh',AX,leftSwing*.32*amount);turnBone(h,'RThigh',AX,rightSwing*.32*amount);
 turnBone(h,'LCalf',AX,Math.max(0,-leftSwing)*.46*amount);turnBone(h,'RCalf',AX,Math.max(0,-rightSwing)*.46*amount);
 turnBone(h,'LFoot',AX,Math.max(0,leftSwing)*.13*amount);turnBone(h,'RFoot',AX,Math.max(0,rightSwing)*.13*amount);
 turnBone(h,'LUpperArm',AX,-leftSwing*.15*amount);turnBone(h,'RUpperArm',AX,-rightSwing*.15*amount);
 turnBone(h,'Spine1',AX,-.018*amount+Math.sin(stridePhase*2)*.010*amount);
}
function rigWalkFrame(h,t,delta){
 const walk=h.walking;if(!walk)return;
 const rawProgress=T.MathUtils.clamp((t-walk.started)/walk.duration,0,1);
 const progress=rawProgress*rawProgress*(3-2*rawProgress);
 const distance=walk.total*progress;
 let remaining=distance,segment=0;
 while(segment<walk.lengths.length-1&&remaining>walk.lengths[segment]){remaining-=walk.lengths[segment];segment++}
 const a=walk.path[segment],b=walk.path[segment+1],length=walk.lengths[segment]||1;
 const k=T.MathUtils.clamp(remaining/length,0,1);
 const stridePhase=distance/1.18*Math.PI*2;
 let lookRemaining=Math.min(walk.total,distance+.32),lookSegment=0;
 while(lookSegment<walk.lengths.length-1&&lookRemaining>walk.lengths[lookSegment]){lookRemaining-=walk.lengths[lookSegment];lookSegment++}
 const lookA=walk.path[lookSegment],lookB=walk.path[lookSegment+1],lookLength=walk.lengths[lookSegment]||1,lookK=T.MathUtils.clamp(lookRemaining/lookLength,0,1);
 const lookX=T.MathUtils.lerp(lookA.x,lookB.x,lookK),lookZ=T.MathUtils.lerp(lookA.z,lookB.z,lookK);
 let targetYaw=Math.atan2(lookX-T.MathUtils.lerp(a.x,b.x,k),lookZ-T.MathUtils.lerp(a.z,b.z,k));
 if(Math.hypot(lookX-T.MathUtils.lerp(a.x,b.x,k),lookZ-T.MathUtils.lerp(a.z,b.z,k))<.02)targetYaw=Math.atan2(b.x-a.x,b.z-a.z);
 const yawDelta=Math.atan2(Math.sin(targetYaw-h.root.rotation.y),Math.cos(targetYaw-h.root.rotation.y));
 h.root.rotation.y+=yawDelta*(1-Math.exp(-Math.max(.001,delta)*8));
 h.root.position.set(T.MathUtils.lerp(a.x,b.x,k),h.standingRootY+Math.abs(Math.sin(stridePhase))*.012,T.MathUtils.lerp(a.z,b.z,k));
 applyWalkGait(h,stridePhase);
 if(rawProgress>=1){
  h.root.position.set(walk.path.at(-1).x,h.standingRootY,walk.path.at(-1).z);
  h.walking=null;h.poseMode='standing';
  const done=walk.onComplete;walk.onComplete=null;done?.();
 }
}
async function seatRigAtChair(h,chair){
 if(!h||!chair)return;
 await standRig(h);
 const originalRoot=h.root.position.clone(),originalModel=h.model.position.clone(),originalRotation=h.root.rotation.clone(),originalBase=cloneRigPose(h.base);
 applyRigPose(h,h.standingBase);h.model.position.copy(h.standingModelPosition);
 chair.seat.updateWorldMatrix(true,false);chair.back.updateWorldMatrix(true,false);
 const seatBounds=new T.Box3().setFromObject(chair.seat),backBounds=new T.Box3().setFromObject(chair.back);
 const seatCenter=seatBounds.getCenter(V3()),seatSize=seatBounds.getSize(V3());
 h.root.position.set(seatCenter.x,h.standingRootY,seatCenter.z);h.root.rotation.set(0,0,0);
 h.model.updateWorldMatrix(true,true);h.root.updateWorldMatrix(true,true);
 for(const side of['L','R']){
  aim(h.B[side+'Thigh'],h.B[side+'Calf'],V3(side==='L'?.03:-.03,0,1));
  aim(h.B[side+'Calf'],h.B[side+'Foot'],V3(0,-1,0));
  aim(h.B[side+'Foot'],h.B[side+'Toe0'],V3(0,0,1));
  aim(h.B[side+'UpperArm'],h.B[side+'Forearm'],V3(side==='L'?.06:-.06,-.92,.18));
  aim(h.B[side+'Forearm'],h.B[side+'Hand'],V3(side==='L'?.16:-.16,-.62,.62));
 }
 h.model.updateWorldMatrix(true,true);h.root.updateWorldMatrix(true,true);
 const offset=pelvisSeatContactOffset(h.model,h.B,h.k);
 const pelvis=h.B.Pelvis.getWorldPosition(V3());
 const targetPelvis=V3(seatCenter.x,seatBounds.max.y+offset+.006,backBounds.max.z+seatSize.z*.08);
 h.model.position.add(targetPelvis.sub(pelvis));
 h.model.updateWorldMatrix(true,true);h.root.updateWorldMatrix(true,true);
 const seatOffset=fitSeatedLegs(h.B,h.root,chair);
 h.model.updateWorldMatrix(true,true);
 const targetRoot=h.root.position.clone(),targetModel=h.model.position.clone(),targetBase={};
 for(const name in h.B)targetBase[name]={q:h.B[name].quaternion.clone(),p:h.B[name].position.clone()};
 h.root.position.copy(originalRoot);h.model.position.copy(originalModel);h.root.rotation.copy(originalRotation);
 h.base=originalBase;applyRigPose(h,originalBase);
 h.chair=chair;h.seatOffset=seatOffset;
 await transitionRigPose(h,targetBase,targetRoot,targetModel,760,'seated');
 h.base=cloneRigPose(targetBase);h.poseMode='seated';
}
function updateRigTransition(h,now){
 const tr=h.transition;if(!tr)return;
 const p=T.MathUtils.clamp((now-tr.started)/tr.duration,0,1),e=p*p*(3-2*p),next={};
 for(const name in tr.toBase){
  const from=tr.fromBase[name]||tr.toBase[name],to=tr.toBase[name];
  next[name]={q:from.q.clone().slerp(to.q,e),p:from.p.clone().lerp(to.p,e)};
 }
 h.base=next;h.root.position.copy(tr.fromRoot).lerp(tr.toRoot,e);
 h.model.position.copy(tr.fromModel).lerp(tr.toModel,e);
 h.root.rotation.set(
  T.MathUtils.lerp(tr.fromRotation.x,tr.toRotation.x,e),
  T.MathUtils.lerp(tr.fromRotation.y,tr.toRotation.y,e),
  T.MathUtils.lerp(tr.fromRotation.z,tr.toRotation.z,e),
  'XYZ'
 );
 if(p>=1){
  h.base=cloneRigPose(tr.toBase);h.root.position.copy(tr.toRoot);h.model.position.copy(tr.toModel);
  h.poseMode=tr.nextMode;h.transition=null;
  const done=tr.onComplete;tr.onComplete=null;done?.();
 }
}

// Rig-event compatibility: currentActor==='child'&&n===kidKey;
// family/school/caregiver/teacher map to the active adult character.
// if(gesture==='fidget'), if(gesture==='look_away'), and if(emotion==='worried'||emotion==='sad')
// are all gated by isCurrentCharacter below, so the non-speaking listener stays in a listening pose.
function liveHumans(t,delta){
 const speechItem=speechModeActive&&speechCaseSelected?SPEECH_CASES[speechCaseIndex]:null;
 const logicalRoom=window.__clinicRoom||'psych';
 const name=speechItem?.n||(c?c.n:'سليم');
 const kidKey=speechItem?.model||c?.model||(name==='مريم'?'mariam':name==='يوسف'?'youssef':'selim');
 const adult=speechItem?.adultModel||c?.adultModel||(name==='يوسف'?'father':'parent');
 const currentActor=speechModeActive?speechCurrentActor:(caseMemory?.dialogue?.currentActor||'child');
 const emotion=speechModeActive?speechCurrentEmotion:(caseMemory?.dialogue?.currentEmotion||'neutral');
 const gesture=speechModeActive?speechCurrentGesture:(caseMemory?.dialogue?.currentGesture||'still');
 const cue=speechModeActive?'neutral':(caseMemory?.dialogue?.motionCue||'neutral');
 const activeTrust=speechModeActive?speechTrust:trust;
 const childPose=H[kidKey],adultPose=H[adult],doctorPose=H.roro;
 childChair.setOffset(childPose?.seatOffset||0);
 caregiverChair.setOffset(adultPose?.seatOffset||0);
 doctorChair.setOffset(doctorPose?.chair===speechDoctorChair?0:doctorPose?.seatOffset||0);
 speechChildChair.setOffset(speechModeActive?(childPose?.seatOffset||0):0);
 speechCaregiverChair.setOffset(speechModeActive?(adultPose?.seatOffset||0):0);
 speechDoctorChair.setOffset(speechModeActive?(doctorPose?.seatOffset||0):0);
 kid.visible=false;caregiver.visible=false;doc.visible=false;
 const speakerKey=activeSpeaker==='child'?kidKey:activeSpeaker==='adult'?adult:activeSpeaker==='roro'?'roro':activeSpeaker==='receptionist'?'receptionist':null;
 const speaker= speakerKey?H[speakerKey]:null;
 const speakerHead=speaker?.B.Head?.getWorldPosition(V3());
 const smooth=calm?1:1-Math.exp(-Math.max(.001,delta)*10);
 const yawToward=(h,target)=>{
  const from=h.B.Head.getWorldPosition(V3());
  const local=target.clone().sub(from).applyQuaternion(h.root.quaternion.clone().invert());
  return T.MathUtils.clamp(Math.atan2(local.x,local.z),-.52,.52);
 };
 for(const n in H){
  const h=H[n],isKid=['selim','mariam','youssef'].includes(n),isChild=n===kidKey,isAdult=n===adult,isReceptionist=n==='receptionist';
  if(h.transition)updateRigTransition(h,performance.now());
  else if(h.walking){h.base=cloneRigPose(h.standingBase);}
  else if(h.poseMode==='standing'||(n==='roro'&&logicalRoom==='walk')){h.base=cloneRigPose(h.standingBase);}
  const receptionVisible=isReceptionist&&['lobby3d','walk','journey'].includes(logicalRoom);
  const activeJourney=clinicJourney?.phase&&clinicJourney.phase!=='idle'&&clinicJourney.phase!=='finished';
  const patientVisible=!speechModeActive&&(isChild||isAdult)&&activeJourney&&
   ['arrival','checkin','waiting','walking-to-session','consultation','inviting-caregiver'].includes(clinicJourney.phase)&&
   (!isAdult||clinicJourney.phase!=='consultation'||clinicJourney.adultInOffice||logicalRoom==='lobby3d');
  const speechCharactersVisible=speechModeActive&&speechCaseSelected&&(isChild||isAdult);
   const roroVisible=n==='roro'&&['psych','office','speech','walk'].includes(logicalRoom);
  const psychCharactersVisible=!speechModeActive&&logicalRoom==='psych'&&(isChild||isAdult);
  h.root.visible=receptionVisible||roroVisible||patientVisible||speechCharactersVisible||psychCharactersVisible;
  if(!h.root.visible)continue;
  for(const b in h.base){h.B[b].quaternion.copy(h.base[b].q);h.B[b].position.copy(h.base[b].p);}
  if(h.walking)rigWalkFrame(h,performance.now(),delta);
  else if(n==='roro'&&logicalRoom==='walk'&&walkPlayerSpeed>.025)applyWalkGait(h,walkCycleDistance/1.45*Math.PI*2,T.MathUtils.clamp(walkPlayerSpeed/1.4,0,1));
  const isDoctorSpeaking=activeSpeaker==='roro'&&n==='roro';
  const isReceptionistSpeaking=activeSpeaker==='receptionist'&&isReceptionist;
  const isCurrentCharacter=
   (currentActor==='child'&&n===kidKey&&activeSpeaker==='child')||
   (['family','school','caregiver','teacher'].includes(currentActor)&&n===adult&&activeSpeaker==='adult');
  const speaking=isDoctorSpeaking||isReceptionistSpeaking||isCurrentCharacter;
  const phase=n.length*.71+(isKid?0.4:n==='roro'?1.9:isReceptionist?2.6:3.1);
  if(n==='roro'){
   const face=h.model.getObjectByName('RoroReferenceFacePatch');
   const voiceMouth=speaking&&!calm?.12+Math.abs(Math.sin(t*9.5+phase))*.88:0;
   face?.userData?.setSpeechAmount?.(voiceMouth);
  }
  const toyGazeActive=lastToyPos&&(performance.now()-lastToyFocusTime)<2600;
  if(isReceptionist&&!calm&&clinicJourney?.phase!=='idle'){
   turnBone(h,'Head',AX,Math.sin(t*.8+phase)*.022);
   turnBone(h,'Head',AY,.05+Math.sin(t*.45+phase)*.035);
   if(!isReceptionistSpeaking){
    turnBone(h,'RForearm',AX,-.10);
    turnBone(h,'RHand',AZ,.025);
   }
  }
  // Organic breathing (spine + clavicle lift) and natural idle glance/posture shift, disabled by reduced motion.
  if(!calm){
   const breathWave=Math.sin(t*1.45+phase);
   turnBone(h,'Spine1',AX,breathWave*.020);
   turnBone(h,'LClavicle',AZ,breathWave*.016);
   turnBone(h,'RClavicle',AZ,-breathWave*.016);
   turnBone(h,'Head',AX,Math.sin(t*.75+phase)*.032);
   turnBone(h,'Head',AZ,Math.sin(t*.52+phase)*.024);
   turnBone(h,'Head',AY,Math.sin(t*.38+phase)*.085);
   if(isChild){
    turnBone(h,'RForearm',AX,-.06-Math.sin(t*1.1+phase)*.045);
   }
  }
  // Natural gaze tracking: look at toy when touched, otherwise track the speaker or Dr. Roro.
  if(isReceptionist&&!speaking&&activeSpeaker==='child'&&H[kidKey]){
   turnBone(h,'Head',AY,yawToward(h,H[kidKey].B.Head.getWorldPosition(V3()))*.82);
  }else if(toyGazeActive&&(isChild||n==='roro')){
   turnBone(h,'Head',AY,yawToward(h,lastToyPos)*.78);
   turnBone(h,'Head',AX,.14);
  }else if(speakerHead&&!speaking){
   turnBone(h,'Head',AY,yawToward(h,speakerHead)*.78);
  }else if(n==='roro'&&H[kidKey]){
   turnBone(h,'Head',AY,yawToward(h,H[kidKey].B.Head.getWorldPosition(V3()))*.62);
  }else if((isChild||isAdult)&&H.roro&&!speaking){
   turnBone(h,'Head',AY,yawToward(h,H.roro.B.Head.getWorldPosition(V3()))*.45);
  }
  // Trust-responsive posture for the child when idle or listening.
  if(isChild&&!speaking&&cue!=='pressure'&&cue!=='hesitant'){
   if(activeTrust<.38){
    turnBone(h,'Head',AX,.09);
    turnBone(h,'LUpperArm',AZ,-.07);turnBone(h,'RUpperArm',AZ,.07);
   }else if(activeTrust>=.58){
    turnBone(h,'Head',AX,-.04);
    turnBone(h,'LMouthCorner',AX,-.018);turnBone(h,'RMouthCorner',AX,.018);
   }
  }
  // Doctor listens warmly with head tilt, empathetic nod, and gentle smile as trust builds.
  if(n==='roro'){
   if(roroInteractPulse>0){
    roroInteractPulse=Math.max(0,roroInteractPulse-delta*1.3);
    turnBone(h,'Head',AX,.14*Math.sin(roroInteractPulse*Math.PI));
    turnBone(h,'Head',AZ,.06*Math.sin(roroInteractPulse*Math.PI));
   }
  }
  if(n==='roro'&&!isDoctorSpeaking){
   if(['child','adult'].includes(activeSpeaker)&&!calm){
    turnBone(h,'Head',AX,.045+Math.sin(t*3.8)*.025);
    turnBone(h,'Head',AZ,.045);
    turnBone(h,'Spine1',AX,-.03);
   }
   if(activeTrust>=.55){
    turnBone(h,'LMouthCorner',AX,-.022);turnBone(h,'RMouthCorner',AX,.022);
   }
  }
  // A compassionate response: head lifted toward the clinician and a small forward lean.
  if(isChild&&cue==='empathetic'){
   if(H.roro)turnBone(h,'Head',AY,yawToward(h,H.roro.B.Head.getWorldPosition(V3()))*.9);
   turnBone(h,'Head',AX,-.09);
   turnBone(h,'Spine1',AX,-.105);
   turnBone(h,'LUpperArm',AZ,-.06);
   turnBone(h,'RUpperArm',AZ,.06);
  }
  // Pressure: head lowers and turns away, with forearms drawing inward across the torso.
  if(isChild&&cue==='pressure'){
   turnBone(h,'Head',AX,.22);
   turnBone(h,'Head',AY,-.30);
   turnBone(h,'LUpperArm',AZ,-.36);
   turnBone(h,'RUpperArm',AZ,.36);
   turnBone(h,'LForearm',AZ,-.58);
   turnBone(h,'RForearm',AZ,.58);
  }
  // Hesitation: child seeks the caregiver's eyes; the caregiver looks back and offers a calm nod.
  if(isChild&&cue==='hesitant'&&H[adult]){
   turnBone(h,'Head',AY,yawToward(h,H[adult].B.Head.getWorldPosition(V3())));
   turnBone(h,'Head',AX,.06);
   turnBone(h,'RHand',AZ,.10);
  }
  if(isAdult&&cue==='hesitant'&&H[kidKey]){
   turnBone(h,'Head',AY,yawToward(h,H[kidKey].B.Head.getWorldPosition(V3())));
   turnBone(h,'Head',AX,.035+(!calm?Math.sin(t*3.8)*.018:0));
   turnBone(h,'RUpperArm',AZ,-.08);
   turnBone(h,'RForearm',AX,-.12);
  }
  if(speaking){
   const pulse=calm?0:Math.abs(Math.sin(t*9.5+phase));
   turnBone(h,'MJaw',V3(1,0,0).applyQuaternion(h.root.quaternion),.025+pulse*.068);
   if(isReceptionistSpeaking){
    turnBone(h,'Spine1',AX,-.025);
    turnBone(h,'RUpperArm',AZ,-.18-pulse*.035);
    turnBone(h,'RForearm',AX,-.24-(!calm?Math.sin(t*2.2)*.035:0));
    turnBone(h,'RHand',AZ,.05);
    turnBone(h,'Head',AX,.015+(!calm?Math.sin(t*3)*.012:0));
   }else if(isDoctorSpeaking){
    if(H[currentActor==='child'?kidKey:adult]){
     const listener=H[currentActor==='child'?kidKey:adult];
     turnBone(h,'Head',AY,yawToward(h,listener.B.Head.getWorldPosition(V3()))*.72);
    }
    turnBone(h,'Spine1',AX,-.045);
    turnBone(h,'RUpperArm',AZ,-.09-pulse*.045);
    turnBone(h,'RForearm',AX,-.12-(!calm?Math.sin(t*2.6)*.045:0));
    turnBone(h,'LForearm',AX,-.05-(!calm?Math.cos(t*2.1)*.025:0));
    turnBone(h,'Head',AX,.02+(!calm?Math.sin(t*3.2)*.018:0));
    turnBone(h,'LMouthCorner',AX,-.018);turnBone(h,'RMouthCorner',AX,.018);
   }else if(gesture==='look_away'&&!isChild){
    turnBone(h,'Head',AY,-.20);
   }
   if(isCurrentCharacter&&cue!=='pressure'&&cue!=='hesitant'){
    if(isCurrentCharacter&&gesture==='look_away')turnBone(h,'Head',AY,isKid?-.25:.18);
    if(gesture==='nod'&&!calm)turnBone(h,'Head',AX,Math.sin(t*5.4)*.07);
    if(gesture==='lean_forward')turnBone(h,'Spine1',AX,-.09);
    if(gesture==='lean_back')turnBone(h,'Spine1',AX,.08);
    if(isCurrentCharacter&&gesture==='fidget'){
     if(!calm){
      turnBone(h,'RForearm',AX,-.24-Math.sin(t*6.5)*.12);
      turnBone(h,'RHand',AZ,Math.sin(t*7.5)*.18);
     }
    }else if(gesture==='open_hands'){
     turnBone(h,'LUpperArm',AZ,-.10);turnBone(h,'RUpperArm',AZ,.10);
     turnBone(h,'LForearm',AX,-.10);turnBone(h,'RForearm',AX,-.10);
    }else if(gesture==='shrug'){
     turnBone(h,'LUpperArm',AX,-.10);turnBone(h,'RUpperArm',AX,-.10);
     turnBone(h,'LForearm',AZ,-.10);turnBone(h,'RForearm',AZ,.10);
    }
   }
   if(isCurrentCharacter&&(emotion==='worried'||emotion==='sad')){
    turnBone(h,'LInnerEyebrow',AX,-.045);turnBone(h,'RInnerEyebrow',AX,.045);
   }else if(isCurrentCharacter&&emotion==='curious'){
    turnBone(h,'MMiddleEyebrow',AX,.035);
   }else if(isCurrentCharacter&&emotion==='frustrated'){
    turnBone(h,'LInnerEyebrow',AX,.035);turnBone(h,'RInnerEyebrow',AX,-.035);
   }else if(isCurrentCharacter&&emotion==='relieved'){
    turnBone(h,'LMouthCorner',AX,-.02);turnBone(h,'RMouthCorner',AX,.02);
   }
  }
  // Rocketbox supplies eyelid, jaw, lip-corner and eyebrow bones, but no morph targets.
  const blinkPhase=(t+phase*1.7)%4.2;
  if(!calm&&blinkPhase<.14){
   const blink=1-Math.abs(blinkPhase-.07)/.07;
   for(const side of['L','R']){
    const lid=h.B[side+'EyeBlinkTop'];
    if(lid)lid.position.y=h.base[side+'EyeBlinkTop'].p.y-.010*Math.max(0,blink);
   }
  }
  // Smooth every animated joint back to the actual seated rest pose instead of snapping to it.
  for(const boneName in h.base){
   const bone=h.B[boneName],target=bone.quaternion.clone();
   const current=h.motionQ[boneName]||h.base[boneName].q.clone();
   current.slerp(target,smooth);bone.quaternion.copy(current);h.motionQ[boneName]=current.clone();
  }
 }
}
// Building room navigation + Free-Walk Exploration + Camera presets + floating 3D head bubbles
let buildingRoom='walk';window.__clinicRoom='walk';
let walkPos=V3(-9.2,.045,.45),walkYaw=0,walkPitch=-.08,walkTarget=null,walkVelocityX=0,walkVelocityZ=0,walkPlayerYaw=0,walkCycleDistance=0,walkPlayerSpeed=0;
const walkKeys={fwd:false,back:false,left:false,right:false};
const walkPadEl=document.getElementById('walkPad');
if(walkPadEl){
 walkPadEl.querySelectorAll('button').forEach(b=>{
  const dir=b.dataset.dir;
  const set=(v)=>{if(dir)walkKeys[dir]=v;walkTarget=null};
  b.addEventListener('click',()=>{if(b.dataset.action==='reset-camera'){walkYaw=0;walkPitch=-.08;walkTarget=null;walkVelocityX=0;walkVelocityZ=0;camTargetYaw=0;camTargetPitch=0}});
  b.addEventListener('pointerdown',event=>{if(b.dataset.action==='reset-camera')return;set(true);try{b.setPointerCapture(event.pointerId)}catch(_){}});
  b.addEventListener('pointerup',()=>set(false));
  b.addEventListener('pointercancel',()=>set(false));
  b.addEventListener('lostpointercapture',()=>set(false));
 });
 walkPadEl.classList.add('visible');
}
window.addEventListener('keydown',e=>{
 if(buildingRoom!=='walk'||['TEXTAREA','INPUT'].includes(document.activeElement?.tagName))return;
 const k=e.key.toLowerCase();
 if(e.key.startsWith('Arrow'))e.preventDefault();
 if(k==='w'||e.key==='ArrowUp')walkKeys.fwd=true;
 if(k==='s'||e.key==='ArrowDown')walkKeys.back=true;
 if(k==='a'||e.key==='ArrowLeft')walkKeys.left=true;
 if(k==='d'||e.key==='ArrowRight')walkKeys.right=true;
 walkTarget=null;
});
window.addEventListener('keyup',e=>{
 const k=e.key.toLowerCase();
 if(k==='w'||e.key==='ArrowUp')walkKeys.fwd=false;
 if(k==='s'||e.key==='ArrowDown')walkKeys.back=false;
 if(k==='a'||e.key==='ArrowLeft')walkKeys.left=false;
 if(k==='d'||e.key==='ArrowRight')walkKeys.right=false;
});
window.addEventListener('blur',()=>{Object.keys(walkKeys).forEach(key=>{walkKeys[key]=false});walkTarget=null});
const roomBarEl=document.getElementById('roomBar');
function enterBuildingRoom(room){
 const previousRoom=window.__clinicRoom,previousPlayer=H.roro?.root.position.clone(),previousYaw=H.roro?.root.rotation.y||walkYaw;
 if(camPreset==='roro360'&&room!=='office'){camPreset='auto';setRoroInspectionMode(false);}
 if(room!=='speech'){speechModeActive=false;speechCaseSelected=false;speechArticulationZoom=false;speechSetHud(true);}
 if(room==='speech'){speechModeActive=true;setClinicRoom('speech');speechLobby();return}
 setClinicRoom(room);
 if(roomBarEl)roomBarEl.querySelectorAll('.room-btn').forEach(b=>b.classList.toggle('active',b.dataset.room===room));
 if(walkPadEl)walkPadEl.classList.toggle('visible',room==='walk');
 if(room==='walk'){
  if(previousRoom!=='walk'&&previousPlayer){walkPos.set(previousPlayer.x,.045,previousPlayer.z);walkYaw=previousYaw;walkPlayerYaw=previousYaw;walkCycleDistance=0;}
  walkTarget=null;walkVelocityX=0;walkVelocityZ=0;
  walkPlayerSpeed=0;
  if(H.roro){const doctor=H.roro;doctor.root.position.set(walkPos.x,doctor.standingRootY,walkPos.z);doctor.model.position.copy(doctor.standingModelPosition);doctor.root.rotation.set(0,walkPlayerYaw,0);doctor.base=cloneRigPose(doctor.standingBase);applyRigPose(doctor,doctor.base);doctor.transition=null;doctor.walking=null;doctor.poseMode='standing';doctor.motionQ={};for(const name in doctor.base)doctor.motionQ[name]=doctor.base[name].q.clone();}
  screen('🚶 وضع التجوّل الحر في مركز د. رورو','المركز مبنى واحد متصل. اسحبي المشهد لتلفّي الكاميرا، واضغطي على الأرضية للمشي، أو استخدمي الأسهم. هتوصلي للاستقبال وغرف الجلسات والمكتب وجناح التخاطب عبر الممر الداخلي من غير قفز بين مشاهد.');
  btn('🏛️ بهو المركز',()=>enterBuildingRoom('lobby3d'));
  btn('🧠 غرفة العلاج النفسي',()=>enterBuildingRoom('psych'));
  btn('🗣️ جناح التخاطب والنطق',()=>enterBuildingRoom('speech'));
  btn('💼 مكتب د. رورو الإداري',()=>enterBuildingRoom('office'));
  return;
 }
 if(room==='lobby3d'){
  screen('🏛️ بهو مركز رورو الصغير','أهلاً بيكي في مركزك الخيالي يا رورو. المناطق كلها متصلة، وبتوصلي لها بالمشي عبر الممر الداخلي:\n• غرفة اللعب ومساندة المشاعر\n• غرفة التخاطب والكلام\n• مكتبك وكعكة عيد ميلادك 🎂\n\nدي لعبة خيالية من هديتك، مش عيادة حقيقية.');
  btn('🧠 ادخلي غرفة العلاج النفسي',()=>enterBuildingRoom('psych'));
  btn('🗣️ امشي إلى جناح التخاطب والنطق',()=>enterBuildingRoom('speech'));
  btn('💼 ادخلي مكتب د. رورو الإداري',()=>enterBuildingRoom('office'));
  btn('🧾 ابدئي استقبال حالة',lobby);
 }else if(room==='office'){
  speechModeActive=false;speechCaseSelected=false;speechSetHud(true);
  const completedCount=CASES.filter((_,idx)=>done[idx]!=null).length;
  screen('💼 مكتب د. رورو الإداري والتنفيذي','مكتبك الخاص لإدارة الحالات ومتابعة التقارير الإكلينيكية:\n• الحالات المكتملة: '+completedCount+' من '+CASES.length+'\n• تقدري تراجعي إنجازاتك أو ترجعي لبهو المركز أو غرفة الجلسات.');
  btn('🏅 عرض الإنجازات والتقارير',openAchievements);
  btn('🧠 العودة لغرفة العلاج النفسي',()=>enterBuildingRoom('psych'));
  btn('🏛️ الخروج إلى بهو المركز',()=>enterBuildingRoom('lobby3d'));
 }else if(room==='psych'){
  speechModeActive=false;speechCaseSelected=false;speechSetHud(true);
  screen('غرفة العلاج النفسي','وصلتي لغرفة العلاج النفسي داخل نفس المبنى. يمكنك بدء استقبال حالة جديدة أو العودة إلى الممر الداخلي.');
  btn('🧾 ابدئي استقبال حالة',lobby);
  btn('الممر الداخلي',()=>enterBuildingRoom('walk'));
 }else{
  lobby();
 }
}
if(roomBarEl){
 roomBarEl.querySelectorAll('.room-btn').forEach(btnEl=>{
  btnEl.onclick=()=>enterBuildingRoom(btnEl.dataset.room||'psych');
 });
}
let camPreset='auto';
const speechWingBtn=document.getElementById('speechWingBtn');
if(speechWingBtn)speechWingBtn.addEventListener('click',()=>enterBuildingRoom('speech'));
let roroOrbitYaw=0,roroOrbitPitch=0;
let roroInspectionSavedChildren=null;
let roroInspectionKeep=null;
let roroInspectionFloor=null;
let roroInspectionBackground=null;
let roroInspectionFog=null;
function setRoroInspectionMode(active){
 if(active){
  if(roroInspectionSavedChildren)return;
  const doctor=H.roro;
  const chair=doctor?.chair||doctorChair;
  const keep=new Set(S.children.filter(object=>object.isLight));
  if(doctor?.root)keep.add(doctor.root);
  roroInspectionKeep=keep;
  if(chair){
   if(chair.seat)keep.add(chair.seat);
   if(chair.back)keep.add(chair.back);
   if(Array.isArray(chair.parts))chair.parts.forEach(part=>keep.add(part));
  }
  roroInspectionSavedChildren=S.children.map(object=>({object,visible:object.visible}));
  S.children.forEach(object=>{object.visible=keep.has(object)});
  roroInspectionBackground=S.background;
  roroInspectionFog=S.fog;
  S.background=new T.Color('#dce2eb');
  S.fog=null;
  if(!roroInspectionFloor){
   roroInspectionFloor=new T.Mesh(
    new T.PlaneGeometry(8,8),
    new T.MeshStandardMaterial({color:'#c5cbd5',roughness:.92,metalness:0})
   );
   roroInspectionFloor.name='Roro360InspectionFloor';
   roroInspectionFloor.rotation.x=-Math.PI/2;
   roroInspectionFloor.receiveShadow=true;
   S.add(roroInspectionFloor);
  }
  if(doctor?.root)roroInspectionFloor.position.set(doctor.root.position.x,-.14,doctor.root.position.z);
  else roroInspectionFloor.position.set(9.2,-.14,0);
  roroInspectionFloor.visible=true;
 }else if(roroInspectionSavedChildren){
  for(const entry of roroInspectionSavedChildren)entry.object.visible=entry.visible;
  if(roroInspectionFloor)roroInspectionFloor.visible=false;
  S.background=roroInspectionBackground;
  S.fog=roroInspectionFog;
  roroInspectionSavedChildren=null;
  roroInspectionKeep=null;
  roroInspectionBackground=null;
  roroInspectionFog=null;
 }
}

const camBarEl=document.getElementById('camBar');
if(camBarEl){
 camBarEl.querySelectorAll('.cam-btn').forEach(btnEl=>{
  btnEl.onclick=()=>{
   camPreset=btnEl.dataset.cam||'auto';
   if(camPreset==='roro360'){
    roroOrbitYaw=0;roroOrbitPitch=0;R.domElement.style.touchAction='none';
    if(!['psych','office','speech'].includes(buildingRoom))enterBuildingRoom('office');
    setRoroInspectionMode(true);
   }else{R.domElement.style.touchAction='manipulation';setRoroInspectionMode(false);}
   camBarEl.querySelectorAll('.cam-btn').forEach(x=>x.classList.toggle('active',x===btnEl));
  };
 });
}
const stageBubblesEl=document.getElementById('stageBubbles');
let headBubbleEl=null;
function updateFloatingHeadBubble(){
 if(!stageBubblesEl)return;
 const now=performance.now();
 if(!floatingBubbleState.text||now>floatingBubbleState.until){
  if(headBubbleEl)headBubbleEl.style.opacity='0';
  return;
 }
 const speechItem=speechModeActive&&speechCaseSelected?SPEECH_CASES[speechCaseIndex]:null;
 const name=speechItem?.n||(c?c.n:'سليم');
 const kidKey=speechItem?.model||c?.model||(name==='مريم'?'mariam':name==='يوسف'?'youssef':'selim');
 const adultKey=speechItem?.adultModel||c?.adultModel||(name==='يوسف'?'father':'parent');
 const key=floatingBubbleState.actor==='roro'?'roro':floatingBubbleState.actor==='receptionist'?'receptionist':floatingBubbleState.actor==='adult'?adultKey:kidKey;
 const rig=H[key];
 if(!rig?.B?.Head){
  if(headBubbleEl)headBubbleEl.style.opacity='0';
  return;
 }
 const wp=rig.B.Head.getWorldPosition(V3()).add(V3(0,.34,0));
 wp.project(C);
 const rect=v.getBoundingClientRect();
 const sx=(wp.x*.5+.5)*rect.width;
 const sy=(-wp.y*.5+.5)*rect.height;
 if(wp.z>1||sx<20||sx>rect.width-20||sy<20||sy>rect.height-20){
  if(headBubbleEl)headBubbleEl.style.opacity='0';
  return;
 }
 if(!headBubbleEl){
  headBubbleEl=document.createElement('div');
  stageBubblesEl.append(headBubbleEl);
 }
 headBubbleEl.className='head-bubble '+(floatingBubbleState.actor==='receptionist'?'receptionist':floatingBubbleState.kind==='doctor'?'doctor':'patient');
 headBubbleEl.innerHTML='';
 const st=document.createElement('strong');st.textContent=floatingBubbleState.who;
 headBubbleEl.append(st,document.createTextNode(floatingBubbleState.text));
 headBubbleEl.style.left=Math.round(sx)+'px';
 headBubbleEl.style.top=Math.round(sy)+'px';
 headBubbleEl.style.opacity='1';
}
cinematicClinic=createCinematicClinic(T,{scene:S,renderer:R,lowPower:mobileGraphics,reducedMotion:calm});
cinematicClinic.setRoom(window.__clinicRoom||'walk');
window.__clinicCinematicReady=true;
let curCamX=-9.2,curCamY=2.05,curCamZ=3.0,curLookX=-9.2,curLookY=1.20,curLookZ=.45;
R.setAnimationLoop(()=>{const d=Math.min(clock.getDelta(),.05),t=clock.elapsedTime,e=Math.min(d*3,1);mixer?.update(d);talk-=d;
 L.intensity=2.08+Math.sin(t*.12)*.08;
 const doorAngle=Math.abs(walkPos.x+9.2)<1.7&&walkPos.z>2.25?1.02:.62,doorEase=calm?1:Math.min(d*2.4,1);
 entryLeft.rotation.y+=(doorAngle-entryLeft.rotation.y)*doorEase;
 entryRight.rotation.y+=(-doorAngle-entryRight.rotation.y)*doorEase;
 if(!calm)for(const motion of clinicLeafAnimations){
  const sway=Math.sin(t*.72+motion.phase)*.018;
  motion.leaf.rotation.z=motion.baseZ+sway;
  motion.leaf.rotation.x=motion.baseX+Math.sin(t*.58+motion.phase)*.012;
 }
 const trustWarmth=T.MathUtils.clamp((trust-.3)/.55,0,1);
 pendantGlow.intensity=.95+trustWarmth*.45+(!calm?Math.sin(t*1.6)*.04:0);
 warmLight.intensity=.82+trustWarmth*.28;
 if(!calm&&dustMotes){
  const pos=dustMotes.geometry.attributes.position;
  for(let i=0;i<moteCount;i++){
   let py=pos.getY(i)+d*.045;
   if(py>3.8)py=.4;
   pos.setY(i,py);
   pos.setX(i,pos.getX(i)+Math.sin(t*.4+i)*.0006);
  }
  pos.needsUpdate=true;
 }
 head.rotation.x+=((mood<0?-mood*.4:(1-trust)*.15)+(mood>0&&talk>0&&!calm?Math.sin(t*6)*.07:0)-head.rotation.x)*e;
 head.rotation.y+=((mood<0?-.7*-mood:.25*trust)-head.rotation.y)*e;
 caregiverHead.rotation.x+=((mood<0?.035:mood>0?-.018:0)-caregiverHead.rotation.x)*e;
 caregiverHead.rotation.y+=((mood<0?-.04:mood>0?.03:0)-caregiverHead.rotation.y)*e;
 body.rotation.x+=((mood<0?.1:0)-body.rotation.x)*e;body.scale.y+=(1+breath*.05+Math.sin(t*2)*.005-body.scale.y)*e;
 eyes.forEach(x=>x.scale.y=t%3.6<.12?.004:.035);mouth.scale.y=talk>0?.015+Math.abs(Math.sin(t*14))*.03:.014;mouth.scale.x=mood>0?.11:mood<0?.045:.075;
 toys.forEach(o=>{const u=o.userData;u.y??=o.position.y;u.hop=Math.max(0,(u.hop||0)-d);o.position.y=u.y+Math.sin(u.hop*Math.PI)*.3});
 S.children.forEach(o=>{if(o.userData.fall){o.position.y-=o.userData.fall*d;if(o.position.y<0)o.visible=false}});
 walk+=(enter-walk)*Math.min(d*1.2,1);const narrowViewport=matchMedia('(max-width: 430px)').matches;const fitDistance=5.2/Math.max(C.aspect,.1);const mobileFar=Math.sqrt(Math.max(.1,fitDistance*fitDistance-.94*.94))-.5;const far=narrowViewport?Math.max(4,mobileFar):Math.max(4.85,5.1/C.aspect)+(calm?0:(1-walk)*.45);
 camYaw+=(camTargetYaw-camYaw)*Math.min(d*4.5,1);camPitch+=(camTargetPitch-camPitch)*Math.min(d*4.5,1);
 const activeSpeechCase=speechModeActive&&speechCaseSelected?SPEECH_CASES[speechCaseIndex]:null;
 const name=activeSpeechCase?.n||(c?c.n:'سليم');
 const kidKey=activeSpeechCase?.model||c?.model||(name==='مريم'?'mariam':name==='يوسف'?'youssef':'selim');
 const adultKey=activeSpeechCase?.adultModel||c?.adultModel||(name==='يوسف'?'father':'parent');
 const activeCam=camPreset==='auto'?(activeSpeaker==='roro'?'roro':activeSpeaker==='child'?'child':activeSpeaker==='adult'?'adult':'wide'):camPreset;
 const logicalRoom=window.__clinicRoom||'psych';
 const lobbyFov=logicalRoom==='lobby3d'?58:logicalRoom==='speech'?(speechArticulationZoom?31:46):logicalRoom==='walk'?52:40;
 if(Math.abs(C.fov-lobbyFov)>.01){C.fov=lobbyFov;C.updateProjectionMatrix();}
 let tCamX=-.42,tCamY=narrowViewport?2.12:2.05,tCamZ=far,tLookX=-.42,tLookY=1.18,tLookZ=-.5;
 if(buildingRoom==='speech'&&speechArticulationZoom&&speechCaseSelected&&H[kidKey]?.B?.Head){
  const speechHead=H[kidKey].B.Head.getWorldPosition(V3());
  tCamX=speechHead.x;tCamY=speechHead.y+.10;tCamZ=speechHead.z+1.35;
  tLookX=speechHead.x;tLookY=speechHead.y-.16;tLookZ=speechHead.z;
 }else if(buildingRoom==='walk'){
  const previousX=walkPos.x,previousZ=walkPos.z;
  const speed=2.05*d,fwdX=-Math.sin(walkYaw),fwdZ=-Math.cos(walkYaw),rightX=Math.cos(walkYaw),rightZ=-Math.sin(walkYaw);
  let desiredX=(walkKeys.fwd?fwdX:0)-(walkKeys.back?fwdX:0)+(walkKeys.right?rightX:0)-(walkKeys.left?rightX:0);
  let desiredZ=(walkKeys.fwd?fwdZ:0)-(walkKeys.back?fwdZ:0)+(walkKeys.right?rightZ:0)-(walkKeys.left?rightZ:0);
  if(walkTarget){
   const toT=walkTarget.clone().sub(walkPos);toT.y=0;
   if(toT.length()<.16)walkTarget=null;
   else{
    toT.normalize();desiredX=toT.x;desiredZ=toT.z;
    const desiredYaw=Math.atan2(-toT.x,-toT.z),turnDelta=Math.atan2(Math.sin(desiredYaw-walkYaw),Math.cos(desiredYaw-walkYaw));
    walkYaw+=turnDelta*(1-Math.exp(-d*5.5));
   }
  }
  const inputLength=Math.hypot(desiredX,desiredZ);
  if(inputLength>1){desiredX/=inputLength;desiredZ/=inputLength;}
  const moveEase=1-Math.exp(-d*(inputLength>.001?8:12));
  walkVelocityX+=(desiredX-walkVelocityX)*moveEase;walkVelocityZ+=(desiredZ-walkVelocityZ)*moveEase;
  walkPos.x+=walkVelocityX*speed;walkPos.z+=walkVelocityZ*speed;
  let nextWalkX=T.MathUtils.clamp(walkPos.x,-13.05,23.05);
  let nextWalkZ=T.MathUtils.clamp(walkPos.z,-3.08,5.45);
  if(nextWalkX!==walkPos.x)walkVelocityX=0;
  if(nextWalkZ!==walkPos.z)walkVelocityZ=0;
  // Keep the camera inside the building shell. Only the reception's double entrance is passable.
  const crossesFront=(previousZ<=3.42&&nextWalkZ>3.42)||(previousZ>3.42&&nextWalkZ<=3.42);
  const throughMainEntrance=nextWalkX>=-10.55&&nextWalkX<=-7.85;
  if(crossesFront&&!throughMainEntrance){nextWalkZ=previousZ;walkVelocityZ=0;}
  // Internal partitions contain wide physical openings at the front-side circulation spine.
  const partitionCross=[-4.42,4.42,13.98,22.82].find(boundary=>(previousX-boundary)*(nextWalkX-boundary)<0);
  if(partitionCross){
   const withinOpening=partitionCross===13.98
    ? nextWalkZ>=-.20&&nextWalkZ<=3.55
    : partitionCross===22.82?false:nextWalkZ>=-.28;
   if(!withinOpening){nextWalkX=previousX;walkVelocityX=0;}
  }
  walkPos.x=nextWalkX;walkPos.z=nextWalkZ;
  walkPlayerSpeed=Math.hypot(walkVelocityX,walkVelocityZ)*2.05;
  if(H.roro){
   const doctor=H.roro;
   doctor.root.position.set(walkPos.x,doctor.standingRootY,walkPos.z);
   if(walkPlayerSpeed>.08){
    const desiredYaw=Math.atan2(walkVelocityX,walkVelocityZ),turnDelta=Math.atan2(Math.sin(desiredYaw-walkPlayerYaw),Math.cos(desiredYaw-walkPlayerYaw));
    walkPlayerYaw+=turnDelta*(1-Math.exp(-d*7));walkCycleDistance+=walkPlayerSpeed*d;
    doctor.poseMode='walking';
   }else doctor.poseMode='standing';
   doctor.root.rotation.set(0,walkPlayerYaw,0);
  }
  else walkPlayerSpeed=0;
  const orbitElevation=.34+walkPitch,orbitDistance=3.05*Math.cos(orbitElevation);
  tCamX=walkPos.x+Math.sin(walkYaw)*orbitDistance;
  tCamY=walkPos.y+1.15+3.05*Math.sin(orbitElevation);
  tCamZ=walkPos.z+Math.cos(walkYaw)*orbitDistance;
  tLookX=walkPos.x;tLookY=walkPos.y+1.15;tLookZ=walkPos.z;
 }else if(buildingRoom==='lobby3d'&&clinicJourney?.phase!=='idle'&&camPreset==='child'&&childRigForCase()?.B?.Head){
  const hp=childRigForCase().B.Head.getWorldPosition(V3());
  tCamX=hp.x+.2;tCamY=hp.y+.18;tCamZ=Math.min(3.15,hp.z+1.3);tLookX=hp.x;tLookY=hp.y-.12;tLookZ=hp.z;
 }else if(buildingRoom==='lobby3d'&&clinicJourney?.phase!=='idle'&&camPreset==='adult'&&adultRigForCase()?.B?.Head){
  const hp=adultRigForCase().B.Head.getWorldPosition(V3());
  tCamX=hp.x+.2;tCamY=hp.y+.18;tCamZ=Math.min(3.15,hp.z+1.3);tLookX=hp.x;tLookY=hp.y-.12;tLookZ=hp.z;
 }else if(buildingRoom==='lobby3d'){
  if(clinicJourney?.phase==='arrival'||clinicJourney?.phase==='checkin'){
   const lobbyActors=[H.receptionist,childRigForCase(),adultRigForCase()].filter(h=>h?.root?.visible!==false&&h?.root?.position);
   let centerX=-11.75,centerZ=1.85;
   if(lobbyActors.length){
    const xs=lobbyActors.map(h=>h.root.position.x),zs=lobbyActors.map(h=>h.root.position.z);
    centerX=(Math.min(...xs)+Math.max(...xs))/2;
    centerZ=(Math.min(...zs)+Math.max(...zs))/2;
   }
   tCamX=centerX;tCamY=2.75;tCamZ=3.05;
   tLookX=centerX;tLookY=1.25;tLookZ=Math.max(-.2,centerZ-.6);
  }else if(clinicJourney?.phase==='waiting'){
   tCamX=-7.0;tCamY=2.65;tCamZ=3.1;
   tLookX=-7.0;tLookY=1.15;tLookZ=.78;
  }else{
   tCamX=-9.2;tCamY=2.8;tCamZ=3.05;tLookX=-9.2;tLookY=1.45;tLookZ=-1.35;
  }
 }else if(buildingRoom==='journey'){
  const movingRig=clinicJourney?.phase==='inviting-caregiver'?adultRigForCase():childRigForCase();
  if(movingRig){tCamX=movingRig.root.position.x-.15;tCamY=2.35;tCamZ=Math.min(3.05,movingRig.root.position.z+3.0);tLookX=movingRig.root.position.x;tLookY=1.25;tLookZ=movingRig.root.position.z-.2;}
 }else if(['psych','office','speech'].includes(buildingRoom)&&camPreset==='roro360'&&H.roro?.B?.Pelvis){
  const pelvis=H.roro.B.Pelvis.getWorldPosition(V3()),targetY=pelvis.y+.68,radius=5.0,elevation=roroOrbitPitch;
  tCamX=pelvis.x+Math.sin(roroOrbitYaw)*radius*Math.cos(elevation);tCamY=targetY+Math.sin(elevation)*radius;tCamZ=pelvis.z+Math.cos(roroOrbitYaw)*radius*Math.cos(elevation);
  tLookX=pelvis.x;tLookY=targetY;tLookZ=pelvis.z;
 }else if(['psych','office','speech'].includes(buildingRoom)&&camPreset==='roro'&&H.roro?.B?.Head){
  const doctor=H.roro,hp=doctor.B.Head.getWorldPosition(V3());
  const nose=doctor.B.MNose?.getWorldPosition(V3());
  const forward=nose?nose.sub(hp):V3(0,0,1);
  forward.y=0;
  if(forward.lengthSq()<.0001)forward.set(0,0,1);
  forward.normalize();
  const distance=Math.max(3.85,3.05/Math.max(C.aspect,.45));
  // Frame the seated clinician, hands and desk together instead of cropping to a face close-up.
  tCamX=hp.x+forward.x*distance-forward.z*.08;
  tCamY=hp.y+.42;
  tCamZ=hp.z+forward.z*distance+forward.x*.08;
  tLookX=hp.x-forward.x*.42;
  tLookY=hp.y-.50;
  tLookZ=hp.z-forward.z*.42;
 }else if(buildingRoom==='office'){
  tCamX=9.2;tCamY=2.48;tCamZ=3.75;tLookX=9.2;tLookY=1.34;tLookZ=-.55;
 }else if(buildingRoom==='speech'){
  tCamX=18.4;tCamY=2.48;tCamZ=3.65;tLookX=18.4;tLookY=1.30;tLookZ=-.48;
 }else if(buildingRoom==='psych'){
  tCamX=-.42;tCamY=2.18;tCamZ=2.45;tLookX=-.42;tLookY=1.18;tLookZ=-.70;
 }else if(activeCam==='child'&&H[kidKey]?.B?.Head){
  const hp=H[kidKey].B.Head.getWorldPosition(V3());
  tCamX=hp.x+.25;tCamY=hp.y+.12;tCamZ=hp.z+2.25;tLookX=hp.x;tLookY=hp.y-.12;tLookZ=hp.z;
 }else if(activeCam==='roro'&&H.roro?.B?.Head){
  const hp=H.roro.B.Head.getWorldPosition(V3());
  tCamX=hp.x-.25;tCamY=hp.y+.12;tCamZ=hp.z+2.45;tLookX=hp.x;tLookY=hp.y-.12;tLookZ=hp.z;
 }else if(activeCam==='adult'&&H[adultKey]?.B?.Head){
  const hp=H[adultKey].B.Head.getWorldPosition(V3());
  tCamX=hp.x+.15;tCamY=hp.y+.12;tCamZ=hp.z+2.35;tLookX=hp.x;tLookY=hp.y-.12;tLookZ=hp.z;
 }
 const camK=1-Math.exp(-d*4.8);
 curCamX+=(tCamX+camYaw*1.4-curCamX)*camK;curCamY+=(tCamY+camPitch*.8-curCamY)*camK;curCamZ+=(tCamZ-curCamZ)*camK;
 curLookX+=(tLookX+camYaw*.4-curLookX)*camK;curLookY+=(tLookY+camPitch*.35-curLookY)*camK;curLookZ+=(tLookZ-curLookZ)*camK;
 C.position.set(curCamX+(calm?0:Math.sin(t*.12)*.022),curCamY+(buildingRoom==='walk'&&!calm?Math.sin(walkCycleDistance*5.6)*.014:0),curCamZ);
 C.lookAt(curLookX,curLookY,curLookZ);cinematicClinic?.update(t,d);liveHumans(t,d);if(roroInspectionKeep){for(const object of S.children)if(object!==roroInspectionFloor)object.visible=roroInspectionKeep.has(object);}updateFloatingHeadBubble();R.render(S,C);
 if(!window.__clinicHasRendered){
  window.__clinicHasRendered=true;document.body.dataset.clinicRenderMode='webgl';updateClinicModelStatus();
 }
});
window.__clinicReady=true;
const requestedClinicRoom=new URLSearchParams(location.search).get('room');
if(requestedClinicRoom==='speech')requestAnimationFrame(()=>enterBuildingRoom('speech'));
}catch(startupError){console.error('Clinic 3D startup failed:',startupError);window.__clinicShow3DError(startupError)}
