/**
 * Procedural cinematic enhancement layer shared by all clinic wings.
 * Lightweight environmental modelling only; character/game logic stays in clinic-main.js.
 */
export function createCinematicClinic(T, options = {}) {
  const { scene, lowPower = false, reducedMotion = false } = options;
  if (!T || !scene) throw new TypeError("createCinematicClinic requires Three.js and a scene.");
  const root = new T.Group(); root.name = "RoroCinematicWorld"; scene.add(root);
  const trim = new T.MeshStandardMaterial({color:"#34302c",roughness:.34,metalness:.62});
  const brass = new T.MeshStandardMaterial({color:"#b9915e",roughness:.32,metalness:.66});
  const lightMat = new T.MeshStandardMaterial({color:"#fff4e2",emissive:"#ffdcae",emissiveIntensity:1.25,roughness:.25,metalness:.04});
  const box = new T.BoxGeometry(1,1,1), fixtures=[], roomLights=[], screens=[];
  const rooms=[
    {id:"lobby3d",x:-9.2,title:"الاستقبال",sub:"WELCOME / RECEPTION",color:"#8debd4",displayX:-6.85,displayWidth:1.28,displayHeight:.82},
    // Psychology: the display now sits on the clear plaster strip between the framed awards and the window reveal.
    {id:"psych",x:0,title:"العلاج النفسي",sub:"CHILD & FAMILY CARE",color:"#dfbd86",displayX:.80,displayWidth:1.04,displayHeight:.64},
    {id:"office",x:9.2,title:"مكتب د. رورو",sub:"DR. RORO / OFFICE",color:"#8debd4",displayX:11.55,displayWidth:1.28,displayHeight:.82},
    // Speech: move its display to the left wall section, clear of the wide glazed window.
    {id:"speech",x:18.4,title:"التخاطب والنطق",sub:"SPEECH & LANGUAGE",color:"#e9b49c",displayX:19.10,displayWidth:1.18,displayHeight:.72}
  ];
  const addBox=(parent,material,x,y,z,sx,sy,sz)=>{
    const m=new T.Mesh(box,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;
  };
  for(const z of [-3.34,3.38]){
    addBox(root,trim,4.5,.075,z,35.5,.12,.055);
    addBox(root,brass,4.5,.145,z+(z<0?.026:-.026),35.5,.018,.018);
  }
  const route=new T.Mesh(new T.BoxGeometry(35.5,.012,.035),new T.MeshStandardMaterial({color:"#8b7a66",emissive:"#000000",emissiveIntensity:.28,roughness:.58,metalness:.16}));
  route.position.set(4.5,.006,1.72);root.add(route);
  const plaqueTextures=[];
  for(const room of rooms){
    const fixture=new T.Group();fixture.position.set(room.x,4.88,-.28);root.add(fixture);
    addBox(fixture,trim,0,0,0,2.55,.075,1.05);
    fixtures.push(addBox(fixture,lightMat.clone(),0,-.046,0,2.34,.025,.86));
    for(const side of [-1,1])addBox(fixture,brass,side*1.23,-.045,0,.035,.025,.92);
    const lamp=new T.PointLight(room.color,lowPower?.62:.92,9.5,1.8);lamp.position.set(room.x,4.35,-.18);lamp.castShadow=false;scene.add(lamp);
    roomLights.push({id:room.id,light:lamp,base:lowPower?.62:.92});

    const canvas=document.createElement("canvas");canvas.width=768;canvas.height=256;
    const ctx=canvas.getContext("2d");
    if(ctx){
      const g=ctx.createLinearGradient(0,0,768,256);g.addColorStop(0,"#102434");g.addColorStop(1,"#1c3545");
      ctx.fillStyle=g;ctx.fillRect(0,0,768,256);ctx.strokeStyle="#b9915e";ctx.lineWidth=7;ctx.strokeRect(13,13,742,230);
      ctx.fillStyle=room.color;ctx.fillRect(28,34,8,188);ctx.direction="rtl";ctx.textAlign="right";ctx.textBaseline="middle";
      ctx.fillStyle="#f4f7f5";ctx.font="700 64px Tajawal,system-ui,sans-serif";ctx.fillText(room.title,710,108,630);
      ctx.direction="ltr";ctx.fillStyle="#b8ccd3";ctx.font="600 23px Arial,sans-serif";ctx.fillText(room.sub,710,184,630);
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;plaqueTextures.push(tex);
      if(room.id!=="lobby3d"){const frame=new T.Mesh(box,brass);frame.position.set(room.x,3.91,-3.335);frame.scale.set(1.62,.58,.07);root.add(frame);
      const plaque=new T.Mesh(new T.PlaneGeometry(1.53,.49),new T.MeshBasicMaterial({map:tex,toneMapped:false}));plaque.position.set(room.x,3.91,-3.294);root.add(plaque);}
    }
  }
  for(const x of [-13.62,-4.42,4.42,13.98,22.82]){
    addBox(root,trim,x,2.52,1.72,.09,4.95,.12);
    const edge=addBox(root,lightMat.clone(),x+.052,2.52,1.72,.018,4.58,.025);edge.material.emissiveIntensity=.48;fixtures.push(edge);
  }
  rooms.forEach((room,index)=>{
    const canvas=document.createElement("canvas");canvas.width=512;canvas.height=320;const ctx=canvas.getContext("2d");if(!ctx)return;
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const screenWidth=room.displayWidth||1.28,screenHeight=room.displayHeight||.82;
    const frame=new T.Mesh(box,trim);frame.position.set(room.displayX??room.x+2.35,2.45,-3.325);frame.scale.set(screenWidth+.09,screenHeight+.09,.075);root.add(frame);
    const display=new T.Mesh(new T.PlaneGeometry(screenWidth-.09,screenHeight-.09),new T.MeshBasicMaterial({map:tex,toneMapped:false}));display.position.set(room.displayX??room.x+2.35,2.45,-3.282);root.add(display);
    const draw=time=>{
      const g=ctx.createLinearGradient(0,0,512,320);g.addColorStop(0,"#10263a");g.addColorStop(1,"#1d3c4e");ctx.fillStyle=g;ctx.fillRect(0,0,512,320);
      ctx.strokeStyle="rgba(141,235,212,.22)";for(let y=58;y<296;y+=38){ctx.beginPath();ctx.moveTo(22,y);ctx.lineTo(490,y);ctx.stroke();}
      ctx.direction="rtl";ctx.textAlign="right";ctx.textBaseline="middle";ctx.fillStyle="#dff5ee";ctx.font="700 27px Tajawal,sans-serif";ctx.fillText(index===0?"نظام الاستقبال":index===3?"مختبر النطق":"لوحة متابعة الجلسة",484,34);
      ctx.direction="ltr";ctx.textAlign="left";ctx.fillStyle="#87e4cf";ctx.font="600 13px Arial,sans-serif";ctx.fillText("LIVE SESSION / RORO CENTER",24,75);
      [0.42,.7,.52,.88,.61,.76,.49,.67].forEach((v,i)=>{const h=38+v*94+Math.sin(time*.6+i)*5;ctx.fillStyle=i%2?"rgba(141,235,212,.76)":"rgba(223,189,134,.72)";ctx.fillRect(28+i*56,270-h,29,h);});
      ctx.strokeStyle="rgba(141,235,212,.9)";ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<80;i++){const x=30+i*5.6,y=174+Math.sin(i*.2+time*1.1)*(12+5*Math.sin(time+i*.1));if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();tex.needsUpdate=true;
    };
    draw(index*.7);screens.push({draw,tex,phase:index*.7});
  });
  const count=lowPower?84:220,pos=new Float32Array(count*3),base=new Float32Array(count*3),phase=new Float32Array(count);
  for(let i=0;i<count;i++){const x=-14+((i*73)%3700)/100,y=.45+((i*137)%390)/100,z=-2.9+((i*89)%570)/100;pos.set([x,y,z],i*3);base.set([x,y,z],i*3);phase[i]=i*.71;}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(pos,3));
  const dust=new T.Points(geo,new T.PointsMaterial({color:"#d9f2ed",size:lowPower?.022:.028,transparent:true,opacity:.18,depthWrite:false,sizeAttenuation:true}));dust.frustumCulled=false;dust.visible=false;
  const colors=new Map(rooms.map(r=>[r.id,new T.Color(r.color)]));let activeRoom="walk",lastScreenTick=-1;
  const setRoom=room=>{activeRoom=rooms.some(r=>r.id===room)?room:"walk";};
  const update=(time=0,delta=0)=>{
    if(reducedMotion)return;const t=Number.isFinite(time)?time:0,dt=Math.min(Math.max(delta||0,0),.05);
    roomLights.forEach(({id,light,base:intensity})=>{const focus=activeRoom===id?1:.28,pulse=.96+Math.sin(t*.72+light.position.x*.09)*.035;light.intensity+=(intensity*focus*pulse-light.intensity)*Math.min(1,dt*2.5);light.color.copy(colors.get(id));});
    fixtures.forEach((mesh,i)=>{if(mesh.material?.emissive)mesh.material.emissiveIntensity=.92+Math.sin(t*.65+i*.4)*.08;});
    const p=geo.getAttribute("position");for(let i=0;i<count;i++){const k=i*3;p.array[k]=base[k]+Math.sin(t*.18+phase[i])*.055;p.array[k+1]=.35+((base[k+1]-.35+t*.035*(.6+(i%4)*.1))%4.05);p.array[k+2]=base[k+2]+Math.cos(t*.13+phase[i])*.035;}p.needsUpdate=true;
    if(Math.floor(t*5)!==lastScreenTick){lastScreenTick=Math.floor(t*5);screens.forEach(s=>s.draw(t+s.phase));}
  };
  const dispose=()=>{scene.remove(root);roomLights.forEach(({light})=>scene.remove(light));root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});plaqueTextures.forEach(t=>t.dispose());screens.forEach(s=>s.tex.dispose());};
  return {root,setRoom,update,dispose,get activeRoom(){return activeRoom;}};
}
