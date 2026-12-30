import * as T from 'three';

type Model = {scene:T.Scene; geo:T.BufferGeometry[]; mats:T.Material[]; textures:T.Texture[]};
/**
 * Layer the agency's architectural finish over the original studio shell and existing
 * interactive exhibits. All artwork and exhibit hit targets remain untouched.
 */
export function enhanceBusinessArchitecture({scene,geo,mats,textures}:Model) {
 const materials:Record<string,T.MeshStandardMaterial>={};
 const make=(key:string,color:number,roughness=.78,metalness=0,emissive=0)=> {
  const m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.22:0});mats.push(m);materials[key]=m;return m;
 };
 const M= {
  oak:make('warm white oak',0x997353,.62), walnut:make('smoked walnut',0x5c3c2b,.60),edge:make('espresso joinery',0x352820,.72),
  plaster:make('limewashed warm plaster',0xc6b59e,.96), ivory:make('soft ceiling',0xe5d4b6,1,0,0x544331), taupe:make('mushroom travertine',0xaa9681,.9),
  teal:make('petrol lacquer',0x345450,.55),felt:make('sage upholstery',0x637b6a,.98),brass:make('satin brass',0xb08a55,.55,.64),
  black:make('graphite metal',0x282c2c,.53,.36), light:make('warm diffuser',0xffdab8,.85,0,0xffc07c), terracotta:make('fired terracotta',0x975941,.92),
  leaf:make('olive leaves',0x556e45,.81),leafLite:make('soft leaf green',0x789466,.86), leafDark:make('deep leaf',0x3a503a,.81),
  rug:make('woven natural wool',0x8d8d7c,1),white:make('soft ceramic',0xe8d8bb,.75)
 };
 const old=(name:string)=>scene.getObjectByName(name);
 const removeNamed=(names:Set<string>)=>{const gone:T.Object3D[]=[];scene.traverse(o=>{if(names.has(o.name))gone.push(o)});gone.forEach(o=>o.removeFromParent());};
 const light=new T.MeshBasicMaterial({color:0xffd6ab,toneMapped:false});mats.push(light);
 const add=(name:string,g:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene)=>{geo.push(g);let o=new T.Mesh(g,material);o.name=name;o.position.set(x,y,z);parent.add(o);return o;};
 const box=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,p:T.Object3D=scene)=>add(n,new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const cylinder=(n:string,x:number,y:number,z:number,r1:number,r2:number,h:number,m:T.Material,p:T.Object3D=scene)=>add(n,new T.CylinderGeometry(r1,r2,h,20),m,x,y,z,p);
 const group=(n:string,x:number,y:number,z:number)=>{let o=new T.Group();o.name=n;o.position.set(x,y,z);scene.add(o);return o;};
 const materialFor=(name:string,material:T.Material)=>{const ob=old(name);if(ob instanceof T.Mesh)ob.material=material;};
 // Deterministic hand-crafted texture, no network, photos or canvas dependency.
 function surface(kind:'plaster'|'wool'|'wood'){
  const size=256,px=new Uint8Array(size*size*4);let r=9271;
  const rng=()=>((r=(r*1664525+1013904223)>>>0)/4294967296);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let f=0;
   if(kind==='plaster') f= 6*Math.sin((x+7*Math.sin(y*.07))*.034)+5*Math.cos(y*.051)+9*(rng()-.5);
   if(kind==='wool') f= (x%4===0?9:-2)+(y%4===0?7:-1)+9*(rng()-.5);
   if(kind==='wood') f= 6*Math.sin(y*.42+Math.sin(x*.025)*1.6)+5*Math.sin(y*1.14+x*.009)+8*(rng()-.5);
   const i=(y*size+x)*4;
   px[i]=px[i+1]=px[i+2]=Math.max(0,Math.min(255,230+f));px[i+3]=255;
  }
  const tex=new T.DataTexture(px,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;textures.push(tex);return tex;
 }
 M.plaster.map=surface('plaster');M.plaster.map.repeat.set(4,2);
 M.rug.map=surface('wool');M.rug.map.repeat.set(3,3);
 M.oak.map=surface('wood');M.oak.map.repeat.set(2,1);
 materialFor('room floor',M.walnut);materialFor('rear wall',M.plaster);materialFor('left wall',M.taupe);materialFor('right wall',M.plaster);materialFor('ceiling',M.ivory);
 // Replace repeated harsh floor lines and cheap slats/fixtures. Existing exhibits remain.
 removeNamed(new Set(['walnut floor seam','walnut acoustic wall slat','linear pendant light','warm light diffuser']));
 const floorGeom=new T.BoxGeometry(.76,.034,3.05);geo.push(floorGeom);
 const count=20*7, planks=new T.InstancedMesh(floorGeom,M.oak,count);planks.name='staggered oak flooring';
 const transform=new T.Matrix4();let i=0;
 for(let row=0;row<20;row++)for(let col=0;col<7;col++){
  const x=-7.39+row*.78,z=-6+col*3.07+((row&1)?1.52:0);
  transform.makeTranslation(x,.017,z);planks.setMatrixAt(i,transform);
  const hue=.93+((row*13+col*7)%9)*.011;planks.setColorAt(i,new T.Color(hue,hue*.984,hue*.960));i++;
 }
 planks.instanceMatrix.needsUpdate=true;scene.add(planks);
 // A single rear architectural facade: vertical rich walnut bays and plaster show wall.
 box('studio left walnut backplate',-4.8,3.32,-5.75,5.35,6.25,.09,M.edge);
 for(let x=-7.33;x<-2.1;x+=.21)box('studio walnut rib',x,3.32,-5.67,.13,6.22,.11,M.walnut);
 box('travertine show-wall inset',1.9,3.31,-5.75,7.8,5.98,.09,M.plaster);
 for(const x of [-1.96,5.79])box('satin brass inset border',x,3.31,-5.704,.031,5.98,.055,M.brass);
 box('continuous walnut presentation ledge',0,2.16,-5.30,15.35,.15,.58,M.walnut);
 box('warm art wash line',0,5.79,-5.48,15.25,.05,.052,light);
 box('concealed gallery light hood',0,5.88,-5.45,15.4,.16,.25,M.walnut);
 // Ceiling features with warm linear illumination and restrained visible detailing.
 for(const z of [-4.6,0.85,5.3]) {
  box('studio timber coffer',0,6.31,z,15.45,.28,.25,M.walnut);
  box('hidden coffer backlight',0,6.15,z+.16,14.8,.025,.035,light);
 }
 for(const x of [-4.2,.0,4.2]) {
  for(const dx of [-1.05,1.05])cylinder('pendant suspension',x+dx,6.04,-1.25,.013,.013,.63,M.brass);
  box('floating brushed pendant',x,5.70,-1.25,2.65,.17,.43,M.black);
  box('pendant warm luminous core',x,5.598,-1.25,2.48,.018,.285,light);
 }
 // Window surround, mullions and actual sill with a layered urban-view relief.
 const win=old('architectural agency windows');
 if(win instanceof T.Group) {
  box('window perimeter oak head',0,2.19,.19,5.55,.16,.30,M.walnut,win);
  box('window deep oak sill',0,-2.18,.30,5.55,.18,.57,M.walnut,win);
  for(const x of [-2.74,2.74])box('window brass casing',x,0,.21,.11,4.49,.25,M.brass,win);
  for(const x of [-1.40,1.4])box('slim bronze mullion',x,0,.19,.055,4.18,.15,M.brass,win);
  box('window upper inner mullion',0,1.16,.19,5.27,.065,.15,M.brass,win);
 }
 // Low integrated sideboard supports actual project display wall instead of a floating look.
 const cabinet=group('studio walnut storage credenza',-5.85,0,-3.9);
 box('credenza base',0,.48,0,2.6,.83,1.12,M.teal,cabinet);
 box('credenza top slab',0,.94,0,2.78,.15,1.25,M.walnut,cabinet);
 for(let i=0;i<3;i++){
  const x=-.86+i*.86;box('credenza flush door',x,.51,.58,.83,.74,.038,M.walnut,cabinet);box('brass cabinet pull',x,.70,.62,.20,.035,.055,M.brass,cabinet);
 }
 for(const x of [-1.0,1.0])for(const z of [-.38,.38])cylinder('credenza tapered leg',x,.06,z,.04,.055,.12,M.black,cabinet);
 // Wool rug under both primary working zones, with subtle piping.
 function rug(n:string,x:number,z:number,w:number,d:number){
  box(n,x,.049,z,w,.022,d,M.rug);for(const dx of [-w/2+.09,w/2-.09])box('rug woven border',x+dx,.063,z,.035,.007,d-.18,M.walnut);
  for(const dz of [-d/2+.09,d/2-.09])box('rug woven border',x,.063,z+dz,w-.18,.007,.035,M.walnut);
 }
 rug('woven desk zone rug',-.85,-.12,5.9,4.7);rug('meeting zone rug',4.64,1.25,4.1,4.8);
 // Procedural contact shadows make objects rest on surfaces without enabling expensive real-time shadows.
 const shadowPX=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);const j=(y*64+x)*4;shadowPX[j]=28;shadowPX[j+1]=20;shadowPX[j+2]=16;shadowPX[j+3]=Math.round(Math.max(0,1-d)**1.7*110)}
 const shadowTex=new T.DataTexture(shadowPX,64,64,T.RGBAFormat);shadowTex.colorSpace=T.SRGBColorSpace;shadowTex.needsUpdate=true;shadowTex.magFilter=T.LinearFilter;textures.push(shadowTex);
 const sh=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});mats.push(sh);
 const shadow=(x:number,z:number,w:number,d:number,y=.066)=>{const o=add('soft grounded contact shadow',new T.PlaneGeometry(w,d),sh,x,y,z);o.rotation.x=-Math.PI/2;};
 shadow(-.7,-1.4,5.5,3.45);shadow(4.4,1.4,3.8,3.5);shadow(-5.85,-3.9,3.1,1.8,.040);
 // Existing agency chair lacked a base; add a modeled swivel and arms, not a floating block.
 const chair=old('agency chair');if(chair instanceof T.Group){
  cylinder('swivel gas lift',0,.40,0,.095,.095,.70,M.black,chair);
  for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const g=new T.Group();g.position.y=.13;g.rotation.y=a;chair.add(g);box('swivel spoke',0,0,.35,.09,.075,.73,M.black,g);cylinder('chair caster',0,-.063,.68,.073,.073,.085,M.black,g);}
  for(const x of [-.7,.7]){box('armrest support',x,1.0,.1,.07,.37,.075,M.black,chair);box('chair armrest',x,1.20,.02,.16,.10,.69,M.teal,chair);}
  shadow(chair.position.x,chair.position.z,1.8,1.6);
 }
 const desk=old('creative agency desk');if(desk instanceof T.Group){
  const surface=desk.children.find(x=>x.name==='table surface');if(surface instanceof T.Mesh)surface.material=M.walnut;
  box('desk underside modesty panel',0,.93,-.78,3.0,.71,.09,M.teal,desk);
  box('desk leather work pad',.52,1.603,.35,2.5,.019,.81,M.edge,desk);
  for(let j=0;j<3;j++){box('drawer front',-1.9,1.11-j*.34,.945,1.09,.28,.035,M.teal,desk);box('drawer brass pull',-1.9,1.13-j*.34,.98,.22,.029,.045,M.brass,desk)}
 }
 // Sculptural lounge-seat forms, with a small meeting table group at right.
 function meetingChair(n:string,x:number,z:number,angle:number){
  const g=group(n,x,0,z);g.rotation.y=angle;
  box('meeting chair upholstered seat',0,.77,0,.89,.17,.86,M.felt,g);
  box('meeting chair upholstered back',0,1.17,.37,.91,.78,.17,M.felt,g);
  for(const xx of [-.34,.34])for(const zz of [-.30,.30]){
   const l=box('meeting chair frame',xx,.36,zz,.075,.72,.075,M.black,g);l.rotation.z=xx>0?-.05:.05;
  }
  shadow(x,z,1.20,1.2);
 }
 meetingChair('window-side meeting chair',5.85,2.72,-.67);
 meetingChair('inner-side meeting chair',3.2,2.9,.68);
 // Planters, ceramic materials, and discrete studio furnishings around the architecture.
 function plant(n:string,x:number,z:number,scale:number){
  const g=group(n,x,0,z);g.scale.setScalar(scale);
  cylinder('stoneware planter',0,.34,0,.34,.24,.68,M.terracotta,g);
  cylinder('planter top rim',0,.68,0,.35,.35,.065,M.terracotta,g);
  cylinder('planter soil',0,.70,0,.30,.30,.02,M.edge,g);
  for(let k=0;k<8;k++){
   const a=k*2.399,h=1.00+((k*7)%4)*.15,L=.42+((k*3)%4)*.055;
   const stem=cylinder('plant stem',Math.cos(a)*.12,.74+h/2,Math.sin(a)*.12,.015,.02,h,M.leafDark,g);
   stem.rotation.z=Math.sin(a)*.24;stem.rotation.x=Math.cos(a)*.24;
   for(let j=0;j<3;j++){const f=.72+j*.26,r=.24+j*.11;
    const leaf=add('elliptical plant leaf',new T.SphereGeometry(1,10,6),[M.leaf,M.leafLite,M.leafDark][(k+j)%3],Math.cos(a)*r,.77+h*f,Math.sin(a)*r,g);leaf.scale.set(L,.036,.14);leaf.rotation.y=-a;leaf.rotation.z=Math.sin(k)*.28+.14;
   }
  }
  shadow(x,z,.9*scale,.9*scale,.042);
 }
 plant('large olive floor planter',-6.76,-.6,1.12);
 plant('window succulent',7.10,-3.15,.74);
 box('left wall depth panel',-7.62,2.7,-.15,.18,4.55,2.75,M.walnut);
 box('left wall depth inner',-7.50,2.7,-.15,.03,4.19,2.38,M.plaster);
 // Calibrated ambient colour plus warm directional architectural grazing.
 scene.traverse(o=>{if(o instanceof T.HemisphereLight){o.intensity=1.55;o.color.set(0xffe9d2);o.groundColor.set(0x5f5142)}else if(o instanceof T.DirectionalLight){o.intensity=1.22;o.color.set(0xffe9d0);o.position.set(-3,7,4)}});
 const bounce=new T.DirectionalLight(0xc5dde3,.58);bounce.name='daylight window bounce';bounce.position.set(6,4,-2);scene.add(bounce);
 scene.background=new T.Color(0x8a877f);
 if(scene.fog instanceof T.Fog)scene.fog.color.set(0x8a877f);
}
