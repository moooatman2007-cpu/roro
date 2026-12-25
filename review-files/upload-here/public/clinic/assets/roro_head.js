// Dr. Roro: real-depth face mesh (from the reference portrait) + hijab stitched to its rim.
export async function fillRoroHead(T,head,neck,hijabMat,base,targets){
 const d=await (await fetch(new URL('roro_face3d.json',base))).json();
 const tex=new T.TextureLoader().load(new URL('roro_face3d.jpg',base).href);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const add=(parent,mesh,name)=>{mesh.name=name;mesh.castShadow=true;mesh.frustumCulled=false;mesh.userData.roroInteractive=true;targets.push(mesh);parent.add(mesh);};
 const geo=(pos,idx,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;};
 const Z=.018; // pushes the face forward from the head centre
 const pos=d.pos.map((v,i)=>i%3===2?v+Z:v);
 // the portrait already holds soft light, so part of it is emissive to keep skin tones true
 const skin=new T.MeshStandardMaterial({map:tex,color:'#8c8c8c',emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:.42,roughness:.7,metalness:0});
 add(head,new T.Mesh(geo(pos,d.idx,d.uv),skin),'RoroReferenceFacePatch');
 const rim=d.rim.map(i=>new T.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2])),n=rim.length,rows=18,P=[],I=[];
 const rx=.104,ry=.132,rz=.116;
 for(let r=0;r<=rows;r++)for(const p of rim){
  const a=Math.atan2(p.y/ry,p.x/rx),start=Math.asin(Math.min(.97,Math.hypot(p.x/rx,p.y/ry)*1.08));
  let v;
  if(r===0)v=p.clone();
  else{
   const t=(r-1)/(rows-1),phi=start+(Math.PI-start)*t,fold=1+.035*Math.sin(t*22+a*2)*Math.sin(Math.PI*t);
   v=new T.Vector3(rx*Math.sin(phi)*Math.cos(a)*fold,ry*Math.sin(phi)*Math.sin(a)*fold,rz*Math.cos(phi)*fold);
   if(r===1)v.z=Math.max(v.z,p.z+.004); // soft lip of fabric around the face
  }
  P.push(v.x,v.y,v.z);
 }
 for(let r=0;r<rows;r++)for(let k=0;k<n;k++){const a=r*n+k,b=r*n+(k+1)%n,c=a+n,e=b+n;I.push(a,c,b,b,c,e);}
 add(head,new T.Mesh(geo(P,I),hijabMat),'RoroHijabCap');
 // wrapped scarf: one continuous rippled tube from under the chin down to the shoulders
 const W=64,H=30,S=[],J=[];
 for(let r=0;r<=H;r++)for(let k=0;k<=W;k++){
  const v=r/H,a=k/W*Math.PI*2,front=Math.max(0,Math.cos(a));
  const ripple=.007*Math.sin(v*30+2.2*Math.sin(a))*Math.sin(Math.PI*v*.9+.15);
  const wide=.062+.085*v*v+ripple,deep=.070+.035*v*v+ripple;
  S.push(Math.sin(a)*wide,.085-.155*v-.035*front*v,Math.cos(a)*deep+.008);
 }
 for(let r=0;r<H;r++)for(let k=0;k<W;k++){const a=r*(W+1)+k,b=a+1,c=a+W+1,e=c+1;J.push(a,c,b,b,c,e);}
 add(neck,new T.Mesh(geo(S,J),hijabMat),'RoroHijabWrap');
}
