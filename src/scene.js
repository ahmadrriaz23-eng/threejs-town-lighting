import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const rr=(a,b)=>a+rnd()*(b-a);

const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1080,1920); renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
document.body.appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x35406e,0.0040);
const camera=new THREE.PerspectiveCamera(42,1080/1920,0.1,600);
camera.position.set(35,39,122); camera.lookAt(-3,16,-16);

function canvasTex(w,h,draw,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const roofTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#8f3a22';g.fillRect(0,0,w,h);
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const v=rr(-18,22);
    g.fillStyle=`rgb(${196+v},${92+v*0.6},${48+v*0.4})`;
    g.beginPath();g.roundRect(x*32+1,y*32,30,34,9);g.fill();
    g.fillStyle='rgba(60,18,8,.45)';g.fillRect(x*32,y*32+28,32,4);
    g.fillStyle='rgba(255,190,140,.18)';g.fillRect(x*32+4,y*32+3,5,24);
  }
},2,2);
const roofBump=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#666';g.fillRect(0,0,w,h);
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle='#bbb';g.beginPath();g.roundRect(x*32+2,y*32,28,30,9);g.fill();g.fillStyle='#222';g.fillRect(x*32,y*32+28,32,4);}
},2,2); roofBump.colorSpace=THREE.NoColorSpace;
function plaster(base){return canvasTex(256,256,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()<.5?40:255},${rnd()<.5?30:240},220,${rr(.02,.07)})`;g.fillRect(rnd()*w,rnd()*h,rr(1,3),rr(1,3));}
  for(let i=0;i<14;i++){g.fillStyle=`rgba(70,55,45,${rr(.015,.045)})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,rr(10,44),rr(6,20),rnd()*3,0,7);g.fill();}
});}
const stoneTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#6d6258';g.fillRect(0,0,w,h);
  const bh=32;
  for(let y=0;y<h/bh;y++){const off=(y%2)*42;
    for(let x=-1;x<4;x++){const v=rr(-16,18);
      g.fillStyle=`rgb(${138+v},${124+v},${106+v})`;
      g.beginPath();g.roundRect(x*84+off+2,y*bh+2,80,bh-4,4);g.fill();
      for(let i=0;i<40;i++){g.fillStyle=`rgba(50,42,34,${rr(.05,.16)})`;g.fillRect(x*84+off+rnd()*80,y*bh+rnd()*bh,2,2);}
    }}
},3,5);
const stoneBump=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#333';g.fillRect(0,0,w,h);const bh=32;
  for(let y=0;y<h/bh;y++){const off=(y%2)*42;for(let x=-1;x<4;x++){g.fillStyle='#aaa';g.beginPath();g.roundRect(x*84+off+2,y*bh+2,80,bh-4,4);g.fill();}}
},3,5); stoneBump.colorSpace=THREE.NoColorSpace;

const sky=new THREE.Mesh(new THREE.SphereGeometry(420,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;void main(){float h=normalize(vP).y;
    vec3 top=vec3(.04,.07,.26),mid=vec3(.16,.19,.46),hor=vec3(.88,.42,.28),low=vec3(.10,.13,.30);
    vec3 c=h>0.13?mix(mid,top,smoothstep(.13,.7,h)):mix(hor,mid,smoothstep(-.02,.13,h));
    if(h<-0.02)c=mix(hor,low,smoothstep(-.02,-.3,h));
    gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);
{const n=500,p=new Float32Array(n*3);
 for(let i=0;i<n;i++){const a=rr(-1.2,1.2),e=rr(.25,1.2),R=400;
  p.set([Math.sin(a)*Math.cos(e)*R,Math.sin(e)*R,-Math.cos(a)*Math.cos(e)*R],i*3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcdd8ff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.75,fog:false})));}

const sea=new THREE.Mesh(new THREE.PlaneGeometry(700,260),
  new THREE.MeshStandardMaterial({color:0x1d3a63,roughness:.25,metalness:.1,emissive:0x16305c,emissiveIntensity:1.1}));
sea.rotation.x=-Math.PI/2;sea.position.set(-30,-1.5,-185);scene.add(sea);
const glintMat=new THREE.MeshBasicMaterial({color:0xffb060,transparent:true,opacity:.85,fog:false});
for(let i=0;i<70;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(rr(3,14),.35),glintMat);
  m.rotation.x=-Math.PI/2;m.position.set(rr(-190,90),-1.2,rr(-280,-105));scene.add(m);}
// layered ridge silhouettes (soft wavy tops, bluer with distance = aerial perspective)
function ridge(z,baseY,amp,color,seedOff){
  const shape=new THREE.Shape(); shape.moveTo(-340,-30);
  for(let x=-340;x<=340;x+=17){
    const y=baseY+Math.sin(x*0.011+seedOff)*amp+Math.sin(x*0.0043+seedOff*2)*amp*0.8+Math.sin(x*0.03+seedOff)*amp*0.22;
    shape.lineTo(x,y);
  }
  shape.lineTo(340,-30); shape.closePath();
  const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({color,fog:false}));
  m.position.z=z; scene.add(m); return m;
}
ridge(-300,17,14,0x7c88c0,1.7);   // far ridge, palest
ridge(-245,8,11,0x55639e,4.2);   // mid ridge
ridge(-195,-1,8,0x3d4a78,2.9);     // near ridge, sea glints show above/behind gaps
// near shoulder removed so sea band + horizon show
const cloudTex=canvasTex(256,128,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  for(let i=0;i<46;i++){const x=rr(30,226),y=rr(44,88),r=rr(16,44);
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,'rgba(255,255,255,.20)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
});
for(let i=0;i<26;i++){
  const warm=rnd()<.45;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,
    color:warm?0x7a5570:0x454a7e,opacity:rr(.35,.7)}));
  s.position.set(rr(-190,190),rr(52,118),rr(-260,-150));
  s.scale.set(rr(70,150),rr(18,36),1);scene.add(s);
}

scene.add(new THREE.HemisphereLight(0x8d9fe0,0x55402e,1.22));
const sunset=new THREE.DirectionalLight(0xff8a4a,1.65);
sunset.position.set(-70,26,-40);sunset.castShadow=true;
sunset.shadow.mapSize.set(2048,2048);
sunset.shadow.camera.left=-80;sunset.shadow.camera.right=80;
sunset.shadow.camera.top=80;sunset.shadow.camera.bottom=-40;
sunset.shadow.camera.far=260;sunset.shadow.bias=-0.0006;
scene.add(sunset);
const moon=new THREE.DirectionalLight(0x8fb0ff,0.55);
moon.position.set(60,80,60);scene.add(moon);
scene.add(new THREE.AmbientLight(0x33406e,0.5));
const towerGlow=new THREE.PointLight(0xffb45e,110,60,1.9);
towerGlow.position.set(6,38,16);scene.add(towerGlow);

const groundGeo=new THREE.PlaneGeometry(240,190,72,56);
{const p=groundGeo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);
   const d=Math.sqrt(x*x*0.7+(y+6)*(y+6));
   p.setZ(i,Math.max(-7,17-d*0.34)+Math.sin(x*0.08)*1.1+Math.cos(y*0.1)*0.9);}
 groundGeo.computeVertexNormals();}
const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({
  map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#6d7286';g.fillRect(0,0,w,h);
    for(let i=0;i<3200;i++){g.fillStyle=`rgba(${rr(70,125)|0},${rr(75,115)|0},${rr(70,105)|0},.5)`;g.fillRect(rnd()*w,rnd()*h,3,3);}
    for(let i=0;i<26;i++){g.fillStyle='rgba(120,110,95,.25)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,rr(8,30),rr(4,12),rnd()*3,0,7);g.fill();}
  },10,8),roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.z=-14;ground.receiveShadow=true;scene.add(ground);
const hillH=(x,z)=>{const y=-(z+14);const d=Math.sqrt(x*x*0.7+(y+6)*(y+6));
  return Math.max(-7,17-d*0.34)+Math.sin(x*0.08)*1.1+Math.cos(y*0.1)*0.9;};


// ---- streets: winding main street + two ring streets, cobble ribbons on the hill
const cobbleTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#7a7f92';g.fillRect(0,0,w,h);
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=rr(-14,20);
    g.fillStyle=`rgb(${158+v},${150+v},${158+v})`;
    g.beginPath();g.roundRect(x*32+2+(y%2)*8-8,y*32+2,28,28,8);g.fill();
    g.fillStyle='rgba(255,180,120,.10)';g.fillRect(x*32+5,y*32+4,20,5);}
},1,1);
const streetMat=new THREE.MeshStandardMaterial({map:cobbleTex,roughness:.95,emissive:0x2a2438,emissiveIntensity:.55});
const mainStreetX=z=>16*Math.sin(z*0.042)+7*Math.sin(z*0.013+1.2)-4;
function ribbon(pts,width){
  const pos=[],uv=[],idx=[];
  pts.forEach(([x,z],i)=>{
    const [nx,nz]=pts[Math.min(i+1,pts.length-1)],[px,pz]=pts[Math.max(i-1,0)];
    let dx=nx-px,dz=nz-pz;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
    const ox=-dz*width/2,oz=dx*width/2;
    pos.push(x+ox,hillH(x+ox,z+oz)+0.09,z+oz, x-ox,hillH(x-ox,z-oz)+0.09,z-oz);
    uv.push(0,i*0.55, 1.6,i*0.55);
    if(i>0){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,streetMat);m.receiveShadow=true;scene.add(m);
}
{const pts=[];for(let z=62;z>=-78;z-=4)pts.push([mainStreetX(z),z]);ribbon(pts,6.2);}
[30,49].forEach(R=>{const pts=[];
  for(let a=0;a<=Math.PI*2+0.01;a+=0.09)pts.push([Math.cos(a)*R*1.18,Math.sin(a)*R*0.82-12]);
  ribbon(pts,5.2);});
{const pts=[];for(let t=-70;t<=70;t+=5)pts.push([t,-12+t*0.34]);ribbon(pts,4.8);} // diagonal alley
const onStreet=(x,z)=>{
  if(z<64&&z>-80&&Math.abs(x-mainStreetX(z))<3.6)return true;
  const rad=Math.hypot(x/1.18,(z+12)/0.82);
  if(Math.abs(rad-30)<3||Math.abs(rad-49)<3)return true;
  if(Math.abs((z+12)-x*0.34)<2.8&&Math.abs(x)<72)return true;
  return false;
};

const wallMats=['#e8ddc9','#dcc7a8','#cfd4d8','#e3cdb4','#d8c9c0','#c9d2dc','#ecd9b8'].map(c=>
  new THREE.MeshStandardMaterial({map:plaster(c),roughness:.92,bumpMap:roofBump,bumpScale:.15}));
const roofMat=new THREE.MeshStandardMaterial({map:roofTex,bumpMap:roofBump,bumpScale:.6,roughness:.85});
const roofMat2=new THREE.MeshStandardMaterial({map:roofTex,color:0xc9a08a,bumpMap:roofBump,bumpScale:.6,roughness:.85});
const roofMats=[roofMat,roofMat2,
  new THREE.MeshStandardMaterial({map:roofTex,color:0x9a7a68,bumpMap:roofBump,bumpScale:.6,roughness:.9}),
  new THREE.MeshStandardMaterial({map:roofTex,color:0xd8b498,bumpMap:roofBump,bumpScale:.6,roughness:.85}),
  new THREE.MeshStandardMaterial({map:roofTex,color:0x8a8fa8,bumpMap:roofBump,bumpScale:.6,roughness:.8})];
const winGeo=new THREE.PlaneGeometry(.62,.85);
const winLit=new THREE.MeshStandardMaterial({color:0x442200,emissive:0xffb84e,emissiveIntensity:2.3,roughness:.4});
const winLit2=new THREE.MeshStandardMaterial({color:0x442200,emissive:0xffd98a,emissiveIntensity:2.4,roughness:.4});
const winDark=new THREE.MeshStandardMaterial({color:0x141c30,roughness:.25,metalness:.3});
const winMats=[winLit,winLit2,
  new THREE.MeshStandardMaterial({color:0x442200,emissive:0xff9a3e,emissiveIntensity:2.0,roughness:.4}),
  new THREE.MeshStandardMaterial({color:0x443311,emissive:0xffe6b0,emissiveIntensity:2.6,roughness:.4}),
  new THREE.MeshStandardMaterial({color:0x332211,emissive:0xffc98a,emissiveIntensity:1.5,roughness:.4})];
const curtainMat=new THREE.MeshStandardMaterial({color:0xf2e4cc,roughness:.95});
const shutterMats=[0x3e5a4c,0x5a4632,0x44506e,0x6e3e3e].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,side:THREE.DoubleSide}));
const aoTex=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,8,64,64,62);
  gr.addColorStop(0,'rgba(8,10,24,.55)');gr.addColorStop(.7,'rgba(8,10,24,.28)');gr.addColorStop(1,'rgba(8,10,24,0)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);});
const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false});
const aoGeo=new THREE.PlaneGeometry(1,1);
const frameMat=new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.9});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function prismGeo(w,h,d){
  const hw=w/2,hd=d/2;
  const v=[[-hw,0,-hd],[hw,0,-hd],[0,h,-hd],[-hw,0,hd],[hw,0,hd],[0,h,hd]];
  const faces=[[0,2,1],[3,4,5],[0,3,5,2],[1,2,5,4],[0,1,4,3]];
  const pos=[],uv=[];
  for(const f of faces){const idx=f.length===3?[0,1,2]:[0,1,2,0,2,3];
    for(const i of idx){const p=v[f[i]];pos.push(...p);uv.push((p[0]/w+.5)*2,(p[1]/h+p[2]/d+.5)*1.4);}}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();return g;
}
const town=new THREE.Group();scene.add(town);
function makeHouse(x,z,scale=1,forceRot=null){
  const y=hillH(x,z);
  const w=rr(3.4,6.6)*scale,d=rr(3.4,6.2)*scale,h=rr(3,7.8)*scale;
  const rot=forceRot!==null?forceRot:rr(-.38,.38)+(rnd()<.22?Math.PI/2:0);
  const house=new THREE.Group();
  const ao=new THREE.Mesh(aoGeo,aoMat); // fake contact AO grounding
  ao.rotation.x=-Math.PI/2;ao.scale.set(w*1.75,d*1.75,1);ao.position.y=0.06;house.add(ao);
  const body=new THREE.Mesh(boxGeo,wallMats[(rnd()*wallMats.length)|0]);
  body.scale.set(w,h,d);body.position.y=h/2;body.castShadow=body.receiveShadow=true;house.add(body);
  const roofH=rr(1.4,3.1)*scale;
  const roof=new THREE.Mesh(prismGeo(w*1.16,roofH,d*1.16),roofMats[(rnd()*roofMats.length)|0]);
  roof.position.y=h;roof.castShadow=true;house.add(roof);
  if(rnd()<.62){const ch=new THREE.Mesh(boxGeo,frameMat); // chimney
    ch.scale.set(.5*scale,rr(.9,1.6)*scale,.5*scale);
    ch.position.set(rr(-w/4,w/4),h+roofH*.72,rr(-d/5,d/5));ch.castShadow=true;house.add(ch);
    const cap=new THREE.Mesh(boxGeo,frameMat);cap.scale.set(.72*scale,.16*scale,.72*scale);
    cap.position.copy(ch.position);cap.position.y+=ch.scale.y/2;house.add(cap);}
  if(rnd()<.34){ // dormer with lit window on front roof slope
    const dorm=new THREE.Group();
    const db=new THREE.Mesh(boxGeo,wallMats[(rnd()*wallMats.length)|0]);
    db.scale.set(1.05*scale,1.15*scale,.9*scale);dorm.add(db);
    const dr=new THREE.Mesh(prismGeo(1.3*scale,.62*scale,1.1*scale),roofMats[(rnd()*roofMats.length)|0]);
    dr.position.y=.58*scale;dorm.add(dr);
    const dw=new THREE.Mesh(winGeo,winMats[(rnd()*winMats.length)|0]);
    dw.scale.setScalar(.8*scale);dw.position.z=.47*scale;dorm.add(dw);
    dorm.position.set(rr(-w/4,w/4),h+roofH*.34,d*.30);house.add(dorm);}
  const cols=Math.max(1,Math.round(w/1.9)),rows=Math.max(1,Math.round(h/2.4));
  for(let cx=0;cx<cols;cx++)for(let ry=0;ry<rows;ry++){
    if(rnd()<.14)continue;
    const lit=rnd()<.74;
    const px=(cx-(cols-1)/2)*(w/(cols+.4)),py=1.15*scale+ry*(h-1.4*scale)/Math.max(1,rows);
    const fr=new THREE.Mesh(new THREE.PlaneGeometry(.8*scale,1.02*scale),frameMat);
    fr.position.set(px,py,d/2+.012);house.add(fr);
    const win=new THREE.Mesh(winGeo,lit?winMats[(rnd()*winMats.length)|0]:winDark);
    win.scale.setScalar(scale);win.position.set(px,py,d/2+.03);house.add(win);
    if(lit&&rnd()<.4){const cu=new THREE.Mesh(new THREE.PlaneGeometry(.3*scale,.82*scale),curtainMat);
      cu.position.set(px+(rnd()<.5?-.16:.16)*scale,py,d/2+.045);house.add(cu);} // curtain half
    if(rnd()<.42){const sm=shutterMats[(rnd()*shutterMats.length)|0]; // shutters
      [-.58,.58].forEach(o=>{const sh=new THREE.Mesh(new THREE.PlaneGeometry(.34*scale,.95*scale),sm);
        sh.position.set(px+o*scale,py,d/2+.02);house.add(sh);});}
    if(ry===0&&rnd()<.3){const fb=new THREE.Mesh(boxGeo,shutterMats[0]); // flower box
      fb.scale.set(.95*scale,.22*scale,.3*scale);fb.position.set(px,py-.62*scale,d/2+.16*scale);house.add(fb);}
    if(rnd()<.4){const w2=new THREE.Mesh(winGeo,lit?winMats[(rnd()*winMats.length)|0]:winDark);
      w2.scale.setScalar(scale);w2.rotation.y=Math.PI/2;w2.position.set(w/2+.03,py,rr(-d/4,d/4));house.add(w2);}
  }
  if(rnd()<.3){ // balcony: slab + railing bars + awning
    const by=h*rr(.45,.65);
    const slab=new THREE.Mesh(boxGeo,frameMat);
    slab.scale.set(w*.62,.16*scale,1.0*scale);slab.position.set(0,by,d/2+.5*scale);house.add(slab);
    for(let i=0;i<7;i++){const bar=new THREE.Mesh(boxGeo,frameMat);
      bar.scale.set(.06*scale,.75*scale,.06*scale);
      bar.position.set(-w*.29+i*w*.097,by+.42*scale,d/2+.95*scale);house.add(bar);}
    const rail=new THREE.Mesh(boxGeo,frameMat);
    rail.scale.set(w*.62,.08*scale,.08*scale);rail.position.set(0,by+.8*scale,d/2+.95*scale);house.add(rail);
    const awn=new THREE.Mesh(new THREE.PlaneGeometry(w*.66,1.15*scale),
      shutterMats[(rnd()*shutterMats.length)|0]);
    awn.rotation.x=-.62;awn.position.set(0,by+1.75*scale,d/2+.55*scale);house.add(awn);
  }
  house.position.set(x,y-.25,z);house.rotation.y=rot;
  town.add(house);return house;
}
let placed=0,tries=0;
while(placed<720&&tries<9000){tries++;
  const a=rnd()*Math.PI*2,rad=8+Math.pow(rnd(),.62)*72;
  const x=Math.cos(a)*rad*1.22,z=Math.sin(a)*rad*.86-12;
  if(Math.abs(x)<9.5&&z>-25&&z<9)continue;
  if(onStreet(x,z))continue;
  if(hillH(x,z)<-3.6)continue;
  makeHouse(x,z,rad<24?1.12:rad>58?.82:1);placed++;
}
// foreground framing: big roofs cropping bottom corners/edges
[[-38,48,1.55,.4],[-20,56,1.7,-.25],[24,55,1.65,.3],[40,46,1.5,-.45],[-52,36,1.45,.7],[54,34,1.45,-.7]]
  .forEach(([x,z,sc,rot])=>makeHouse(x,z,sc,rot));
const lampMat=new THREE.MeshStandardMaterial({color:0x331f00,emissive:0xffc06a,emissiveIntensity:4});
for(let i=0;i<64;i++){const a=rnd()*Math.PI*2,rad=rr(11,58);
  const x=Math.cos(a)*rad*1.15,z=Math.sin(a)*rad*.8-12,y=hillH(x,z);if(y<-3)continue;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,3.1,6),frameMat);
  pole.position.set(x,y+1.55,z);town.add(pole);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),lampMat);
  bulb.position.set(x,y+3.2,z);town.add(bulb);}

for(let z=54;z>=-66;z-=9){const x=mainStreetX(z)+(z%18===0?2.9:-2.9),y=hillH(x,z);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,3.2,6),frameMat);
  pole.position.set(x,y+1.6,z);town.add(pole);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.26,10,8),lampMat);
  bulb.position.set(x,y+3.3,z);town.add(bulb);}
const treeMat=new THREE.MeshStandardMaterial({color:0x1e3a30,roughness:1,flatShading:true});
for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,rad=rr(12,64);
  const x=Math.cos(a)*rad*1.2,z=Math.sin(a)*rad*.85-14,y=hillH(x,z);if(y<-3.6)continue;
  const t=new THREE.Mesh(new THREE.ConeGeometry(rr(.7,1.15),rr(3.6,6.4),7),treeMat);
  t.position.set(x,y+2.4,z);t.castShadow=true;town.add(t);}


// low mist banks drifting between houses (atmosphere layer)
for(let i=0;i<42;i++){
  const a=rnd()*Math.PI*2,rad=rr(14,66);
  const x=Math.cos(a)*rad*1.2,z=Math.sin(a)*rad*.85-12,y=hillH(x,z);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,
    color:0x9aa8d8,opacity:rr(.05,.13)}));
  s.position.set(x,y+rr(2.5,6),z);s.scale.set(rr(16,34),rr(4,8),1);scene.add(s);
}
// chimney smoke wisps
for(let i=0;i<26;i++){
  const a=rnd()*Math.PI*2,rad=rr(12,44);
  const x=Math.cos(a)*rad*1.18,z=Math.sin(a)*rad*.82-12,y=hillH(x,z);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,
    color:0xb8c0dc,opacity:rr(.07,.16)}));
  s.position.set(x,y+rr(8,10),z);s.scale.set(rr(2.5,4.5),rr(3,5.5),1);scene.add(s);
}
// distant birds (simple V strokes)
{const pts=[];
 for(let i=0;i<14;i++){const x=rr(-120,120),y=rr(58,92),z=rr(-190,-130),w2=rr(1.6,3);
   pts.push(x-w2,y,z, x,y-.55,z, x,y-.55,z, x+w2,y,z);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x1c2444,transparent:true,opacity:.8})));}

const tower=new THREE.Group();
const stoneMat=new THREE.MeshStandardMaterial({map:stoneTex,bumpMap:stoneBump,bumpScale:.8,roughness:.95});
const shaft=new THREE.Mesh(new THREE.CylinderGeometry(4.1,5.2,30,14),stoneMat);
shaft.position.y=15;shaft.castShadow=shaft.receiveShadow=true;tower.add(shaft);
const collar=new THREE.Mesh(new THREE.CylinderGeometry(5.3,4.7,2.2,14),stoneMat);
collar.position.y=29.4;collar.castShadow=true;tower.add(collar);
for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
  const arch=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.9),winLit);
  arch.position.set(Math.sin(a)*5.16,29.5,Math.cos(a)*5.16);arch.rotation.y=a;tower.add(arch);
  const post=new THREE.Mesh(boxGeo,stoneMat);
  post.scale.set(.55,2.3,.55);
  const a2=a+Math.PI/10;
  post.position.set(Math.sin(a2)*5.05,29.5,Math.cos(a2)*5.05);tower.add(post);}

// balcony ring under gallery with railing posts + double rail
const balcony=new THREE.Mesh(new THREE.CylinderGeometry(6.15,5.5,.55,18),stoneMat);
balcony.position.y=27.9;balcony.castShadow=true;tower.add(balcony);
for(let i=0;i<26;i++){const a=i/26*Math.PI*2;
  const post=new THREE.Mesh(boxGeo,frameMat);post.scale.set(.11,1.05,.11);
  post.position.set(Math.sin(a)*5.95,28.7,Math.cos(a)*5.95);tower.add(post);}
[29.22,28.75].forEach(y=>{const rail=new THREE.Mesh(new THREE.TorusGeometry(5.95,.07,6,40),frameMat);
  rail.rotation.x=Math.PI/2;rail.position.y=y;tower.add(rail);});
// stone trim rings up the shaft
[6,13,20,26.2].forEach(y=>{const r=5.2-(y/30)*1.1;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r+.06,.17,6,28),stoneMat);
  ring.rotation.x=Math.PI/2;ring.position.y=y;tower.add(ring);});
// buttresses at base
for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.26;
  const b=new THREE.Mesh(boxGeo,stoneMat);b.scale.set(1.15,7.5,1.7);
  b.position.set(Math.sin(a)*5.35,3.4,Math.cos(a)*5.35);b.rotation.y=a;b.rotation.x=.1;
  b.castShadow=true;tower.add(b);}
// cornice under cone
const cornice=new THREE.Mesh(new THREE.CylinderGeometry(6.0,5.45,.7,18),stoneMat);
cornice.position.y=30.85;tower.add(cornice);
const cone=new THREE.Mesh(new THREE.ConeGeometry(5.9,9.5,14),
  new THREE.MeshStandardMaterial({color:0x2e3a52,roughness:.55,metalness:.25,bumpMap:stoneBump,bumpScale:.3}));
cone.position.y=36.2;cone.castShadow=true;tower.add(cone);
const finial=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),
  new THREE.MeshStandardMaterial({color:0x8a6a2a,roughness:.35,metalness:.8,emissive:0x442a00,emissiveIntensity:.5}));
finial.position.y=41.3;tower.add(finial);
const flag=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.15,8,1),
  new THREE.MeshStandardMaterial({color:0xb83a2e,side:THREE.DoubleSide,roughness:.8}));
{const p=flag.geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*2.2)*.22*(p.getX(i)/2.6+.5));
 flag.geometry.computeVertexNormals();}
flag.position.set(1.45,41.9,0);tower.add(flag);
const poleTop=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,3.4,6),frameMat);
poleTop.position.y=42;tower.add(poleTop);
for(let i=0;i<13;i++){const a=i*2.35,y=4.5+i*1.95,r=5.05-y*0.028;
  const fr=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.45),frameMat);
  fr.position.set(Math.sin(a)*(r-.02),y,Math.cos(a)*(r-.02));fr.rotation.y=a;tower.add(fr);
  const win=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.25),i%4===3?winDark:winLit);
  win.position.set(Math.sin(a)*r,y,Math.cos(a)*r);win.rotation.y=a;tower.add(win);}
const door=new THREE.Mesh(new THREE.PlaneGeometry(1.9,3.1),
  new THREE.MeshStandardMaterial({color:0x3a2818,roughness:.9}));
door.position.set(0,1.6,5.22);tower.add(door);
[-1.7,1.7].forEach(x=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),lampMat);
  l.position.set(x,3.3,5.0);tower.add(l);});
tower.position.set(0,hillH(0,-8)-.3,-8);
scene.add(tower);

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(1080,1920),0.38,0.65,0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.render();
window.__done=true; window.__placed=placed;
