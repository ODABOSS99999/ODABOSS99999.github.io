import * as T from 'three';
import { blendLight } from './roomLighting';
import type { LightingWeights } from './roomLighting';

export type RoomResources={geometries:T.BufferGeometry[];materials:T.Material[]};
const stairX=5.45,stairZ=.95;
const stairLandingHeight=8.34;
export function addLuxuryDetails(scene:T.Scene,resources:RoomResources){
 const {geometries,materials}=resources;
 function mat(color:string,metalness=0,roughness=.65){const m=new T.MeshStandardMaterial({color,metalness,roughness});materials.push(m);return m;}
 const thread=mat('#a9905e',0,.98);
 const gold=mat('#b99a58',.7,.28),ivory=mat('#d8cfb4'),plaster=mat('#bfb79f'),walnut=mat('#39291f'),velvet=mat('#243a32');
 function mesh(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene){geometries.push(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z);}
 function ring(x:number,y:number,z:number,r:number,tube:number,m:T.Material,parent:T.Object3D=scene){const o=mesh(new T.TorusGeometry(r,tube,6,64),m,x,y,z,parent);o.rotation.x=Math.PI/2;return o;}
 function rod(a:T.Vector3,b:T.Vector3,r:number,m:T.Material,parent:T.Object3D=scene){const d=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,0,0,0,parent);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 // A taller coffered plaster ceiling opens the room above the gallery walls.
 const opening={left:stairX-1.44,right:6.9,back:stairZ-1.44,front:stairZ+1.44};
 // The stair and shaft rise through a framed opening into the landing above.
 const ceiling=(left:number,right:number,back:number,front:number)=>box((left+right)/2,stairLandingHeight+.08,(back+front)/2,right-left,.16,front-back,ivory);
 ceiling(-7,opening.left,-5,13);
 ceiling(opening.right,7,-5,13);
 ceiling(opening.left,opening.right,-5,opening.back);
 ceiling(opening.left,opening.right,opening.front,13);
 const openingWidth=opening.right-opening.left,openingCenterX=(opening.left+opening.right)/2;
 for(const x of [opening.left,opening.right])box(x,8.39,stairZ,.12,.20,2.96,walnut);
 for(const z of [opening.back,opening.front])box(openingCenterX,8.39,z,openingWidth,.20,.12,walnut);
 for(const x of [opening.left,opening.right])box(x,9.10,stairZ,.10,1.30,2.90,plaster);
 box(openingCenterX,9.10,opening.back,openingWidth,1.30,.10,plaster);
 box(openingCenterX,9.80,stairZ,openingWidth,.12,2.94,plaster);
 // One closed profile per band keeps the wall corners joined without exposed
 // rectangular ends or overlapping faces at the ceiling returns.
 function crown(y:number,inset:number,width:number,height:number,m:T.Material){
  const outer=new T.Shape();outer.moveTo(-7+inset,-5+inset);outer.lineTo(7-inset,-5+inset);outer.lineTo(7-inset,13-inset);outer.lineTo(-7+inset,13-inset);outer.closePath();
  const hole=new T.Path(),innerX=7-inset-width,back=-5+inset+width,front=13-inset-width;
  hole.moveTo(-innerX,back);hole.lineTo(-innerX,front);hole.lineTo(innerX,front);hole.lineTo(innerX,back);hole.closePath();outer.holes.push(hole);
  const geometry=new T.ExtrudeGeometry(outer,{depth:height,bevelEnabled:false});
  geometry.rotateX(Math.PI/2);
  return mesh(geometry,m,0,y+height/2,0);
 }
 for(const [y,width] of [[8.02,.2],[8.16,.25],[8.29,.3]] as const)crown(y,0,width,.09,plaster);
 crown(7.99,.335,.035,.025,gold);
 for(const x of [-5,-2,1,4])box(x,8.29,4,.12,.16,17.5,plaster);
 for(const z of [-3,3,6,9,12])box(0,8.29,z,13.5,.16,.12,plaster);
 box((opening.left-6.75)/2,8.29,0,opening.left+6.75,.16,.12,plaster);
 for(const x of [-5,-2,1,4])for(const z of [-3,0,3,6,9,12]){
  if(x===4&&z===0)continue;
  box(x+1.43,8.32,z+1.44,2.65,.025,.025,gold);
  box(x+.1,8.32,z+1.4,.025,.025,2.65,gold);
 }
 // Build each wall in local coordinates so rails and closed panel frames share
 // the same heights and profile, including where the walls meet at the corners.
 function wainscot(length:number,x:number,z:number,rotation:number,gap?:readonly [number,number]){
  const wall=new T.Group();wall.position.set(x,0,z);wall.rotation.y=rotation;scene.add(wall);
  const trim=(u:number,y:number,depth:number,w:number,h:number,d:number,m:T.Material)=>{
   // Rails terminate at masonry instead of passing through the firebox.
   const spans=gap?[[u-w/2,Math.min(u+w/2,gap[0])],[Math.max(u-w/2,gap[1]),u+w/2]]:[[u-w/2,u+w/2]];
   for(const [left,right] of spans)if(right>left)mesh(new T.BoxGeometry(right-left,h,d),m,(left+right)/2,y,depth,wall);
  };
  // Close the wall-to-floor gap beneath the baseboard.
  trim(0,.145,0,length,.29,.12,walnut);
  trim(0,.35,.015,length,.07,.1,walnut);
  trim(0,1.65,.015,length,.07,.1,walnut);
  trim(0,1.78,.025,length,.035,.08,gold);
  const count=Math.round(length/1.15),pitch=length/count;
  for(let i=0;i<count;i++){
   const center=-length/2+(i+.5)*pitch,width=pitch-.18;
   if(gap&&center+width/2>gap[0]&&center-width/2<gap[1])continue;
   for(const u of [center-width/2,center+width/2])trim(u,.995,.04,.025,1.145,.05,gold);
   for(const y of [.435,1.555])trim(center,y,.04,width,.025,.05,gold);
  }
 }
 wainscot(13.8,0,-4.84,0,[-6.36,1.16]);
 wainscot(13.8,0,12.84,Math.PI);
 wainscot(17.84,-6.84,4.08,Math.PI/2,[4.8,7.36]);
 wainscot(17.84,6.84,4.08,-Math.PI/2);
 // Minecraft-inspired night sky, built from crisp square geometry.
 const sky=new T.MeshBasicMaterial({color:'#101a39'});materials.push(sky);
 box(4.3,4.12,-4.71,3.45,2.16,.1,walnut);box(4.3,4.12,-4.64,3.2,1.94,.035,sky);
 const pixelMaterial=(color:string)=>{const m=new T.MeshBasicMaterial({color});materials.push(m);return m;};
 const moonPalette=['#eeeee5','#d7d9d1','#b5bbb6','#959f9c'].map(pixelMaterial);
 const moonPixels=['11111111','10000001','10022001','10233001','10022001','12000111','12200121','11111111'];
 const pixel=.065;
 moonPixels.forEach((row,y)=>[...row].forEach((shade,x)=>{
  box(5.04+(x-3.5)*pixel,4.63+(3.5-y)*pixel,-4.58,pixel,pixel,.012,moonPalette[Number(shade)]);
 }));
 const star=pixelMaterial('#c9d6e5');
 for(const [x,y,size] of [[2.89,4.9,.022],[3.17,4.55,.03],[3.48,4.99,.025],[3.76,4.69,.018],[4.04,4.88,.025],[4.49,4.96,.018],[4.62,4.47,.024],[5.51,4.95,.024],[5.75,4.49,.02],[3.56,4.27,.022],[4.41,4.29,.018]])box(x,y,-4.61,size,size,.008,star);
 const cloud=pixelMaterial('#29364e');
 for(const [x,y,w,h] of [[3.28,4.09,.78,.11],[3.51,4.2,.44,.11],[5.38,3.94,.92,.1],[5.62,4.04,.44,.1]])box(x,y,-4.6,w,h,.012,cloud);
 const hills=pixelMaterial('#142b2c');
 for(const [x,height] of [[2.9,.22],[3.3,.34],[3.7,.28],[4.1,.4],[4.5,.3],[4.9,.22],[5.3,.35],[5.7,.26]])box(x,3.15+height/2,-4.57,.4,height,.02,hills);
 for(const x of [2.7,4.3,5.9])box(x,4.12,-4.51,.065,2,.07,gold);box(4.3,4.12,-4.5,3.2,.065,.07,gold);
 box(4.3,5.32,-4.35,3.8,.065,.08,gold);
 const drapes=[new T.Group(),new T.Group()];drapes.forEach((g,i)=>{scene.add(g);g.position.set(i?6.04:2.56,4.02,-4.34);for(let j=0;j<8;j++){const fold=mesh(new T.CylinderGeometry(.075,.09,2.48,8),velvet,(i?-1:1)*j*.075,0,Math.sin(j)*.035,g);fold.scale.z=.7;}});
 const daySky=new T.Color('#1b2c50'),nightSky=new T.Color('#080d20');
 // Ornamental rug border and central woven medallion.
 for(const x of [-3.15,3.15])box(x,.035,4,.04,.006,10.3,thread);
 for(const z of [-1.15,9.15])box(0,.035,z,6.3,.006,.04,thread);
 for(let i=0;i<19;i++)for(const z of [-1,9]){const o=box(-2.9+i*.32,.039,z,.075,.005,.075,thread);o.rotation.y=Math.PI/4;}
 const medallion=ring(0,.033,4,1,.018,thread);medallion.scale.set(1,1.4,.08);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const petal=ring(Math.cos(a)*.5,.034,4+Math.sin(a)*.7,.18,.01,thread);petal.scale.set(.8,1.3,.08);}
 // A chandelier with curved brass arms, candle bulbs, and faceted crystal drops.
 const chandelier=new T.Group();chandelier.position.set(.75,1.2,-1.4);scene.add(chandelier);
 const cx=.75,cz=-1.4;ring(0,5.92,0,.65,.055,plaster,chandelier);ring(0,5.90,0,.43,.02,gold,chandelier);
 rod(new T.Vector3(0,5.92,0),new T.Vector3(0,5.08,0),.025,gold,chandelier);
 ring(0,4.78,0,.78,.035,gold,chandelier);ring(0,4.49,0,.45,.027,gold,chandelier);
 const glow=new T.MeshStandardMaterial({color:'#fff1c7',emissive:'#ffd691',emissiveIntensity:2.3,roughness:.4});materials.push(glow);
 const crystal=new T.MeshPhysicalMaterial({color:'#e6e8d8',metalness:.12,roughness:.12,transparent:true,opacity:.65});materials.push(crystal);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
  const points=[new T.Vector3(0,5.05,0),new T.Vector3(dx*.4,4.7,dz*.4),new T.Vector3(dx*.94,4.74,dz*.94),new T.Vector3(dx*1.05,5,dz*1.05)];
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.026,6,false),gold,0,0,0,chandelier);
  mesh(new T.CylinderGeometry(.12,.075,.04,16),gold,dx*1.05,5,dz*1.05,chandelier);
  mesh(new T.CylinderGeometry(.034,.041,.2,10),ivory,dx*1.05,5.12,dz*1.05,chandelier);
  const flame=mesh(new T.SphereGeometry(.06,10,8),glow,dx*1.05,5.26,dz*1.05,chandelier);flame.scale.y=1.7;
  rod(new T.Vector3(dx*.76,4.78,dz*.76),new T.Vector3(dx*.76,4.5,dz*.76),.008,gold,chandelier);
  const drop=mesh(new T.OctahedronGeometry(.09),crystal,dx*.76,4.45,dz*.76,chandelier);drop.scale.y=1.8;
 }
 const pendant=mesh(new T.OctahedronGeometry(.16),crystal,0,4.28,0,chandelier);pendant.scale.y=1.8;
 const light=new T.PointLight('#ffdb9a',14,15,2);light.position.set(cx,6.1,cz);scene.add(light);
 const spiral=createSpiralElevator(scene,resources);
 return {staircase:spiral.tower,update:(weights:LightingWeights,time=0,motion=true)=>{sky.color.copy(nightSky).lerp(daySky,weights.daylight);drapes.forEach(g=>{g.scale.x=1+weights.darkroom*2.05;});light.intensity=blendLight(weights,7,14,2);glow.emissiveIntensity=blendLight(weights,1.2,2.3,.35);spiral.update(time,motion);}};
}

export function createSpiralElevator(scene:T.Scene,resources:RoomResources){
 const {geometries,materials}=resources;
 const tower=new T.Group();tower.name='spiral-staircase-elevator';tower.userData.id='staircase';tower.position.set(stairX,0,stairZ);scene.add(tower);
 function mat(color:string,metalness=0,roughness=.65,transparent=false,opacity=1){
  const m=new T.MeshStandardMaterial({color,metalness,roughness,transparent,opacity,depthWrite:!transparent});materials.push(m);return m;
 }
 function mesh(geo:T.BufferGeometry,m:T.Material,name:string,x:number,y:number,z:number,parent:T.Object3D=tower){
  geometries.push(geo);const o=new T.Mesh(geo,m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;
 }
 const stone=mat('#665643'),edge=mat('#342f28'),brass=mat('#b99a58',.72,.28),glass=mat('#a8c0b1',.1,.2,true,.15),warm=mat('#f2d89a',.15,.28);
 mesh(new T.CylinderGeometry(1.38,1.38,.22,48),edge,'stair-plinth',0,.11,0);
 const shaftBottom=.155,shaftTop=9.16;
 const shaftHeight=shaftTop-shaftBottom,shaftCenter=(shaftTop+shaftBottom)/2;
 const shaft=mesh(new T.CylinderGeometry(.39,.39,shaftHeight,32,1,true),glass,'elevator-shaft',0,shaftCenter,0);
 shaft.material.side=T.DoubleSide;
 for(let i=0;i<4;i++){
  const a=Math.PI/4+i*Math.PI/2,x=Math.cos(a)*.37,z=Math.sin(a)*.37;
  mesh(new T.CylinderGeometry(.035,.035,shaftHeight,10),brass,'shaft-post',x,shaftCenter,z);
 }
 const railPoints:T.Vector3[]=[];
 const stepCount=38,turns=2.25,radius=.93,stepRise=(stairLandingHeight-.36)/(stepCount-1);
 for(let i=0;i<stepCount;i++){
  const a=i/stepCount*Math.PI*2*turns,y=.3+i*stepRise;
  const tread=mesh(new T.BoxGeometry(.78,.13,.43),stone,'spiral-stair-step',Math.cos(a)*radius,y,Math.sin(a)*radius);
  tread.rotation.y=-a;
  const cap=mesh(new T.BoxGeometry(.8,.025,.445),brass,'stair-nosing',Math.cos(a)*radius,y+.078,Math.sin(a)*radius);
  cap.rotation.y=-a;
  railPoints.push(new T.Vector3(Math.cos(a)*1.32,y+.72,Math.sin(a)*1.32));
 }
 railPoints.push(new T.Vector3(Math.cos(Math.PI*2*turns)*1.32,stairLandingHeight+.73,Math.sin(Math.PI*2*turns)*1.32));
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(railPoints),260,.035,8,false),brass,'spiral-banister',0,0,0);
 mesh(new T.BoxGeometry(.78,.10,.38),stone,'stair-landing-tread',0,stairLandingHeight-.05,1.27);
 const car=new T.Group();car.name='elevator-car';car.position.y=.6;tower.add(car);
 mesh(new T.BoxGeometry(.7,.12,.7),edge,'elevator-platform',0,0,0,car);
 for(const [x,z] of [[-.31,-.31],[.31,-.31],[-.31,.31],[.31,.31]] as const){
  mesh(new T.BoxGeometry(.035,1.22,.035),brass,'elevator-frame',x,.65,z,car);
 }
 for(const [x,z,w,d] of [[0,-.34,.62,.018],[0,.34,.62,.018],[-.34,0,.018,.62],[.34,0,.018,.62]] as const)
  mesh(new T.BoxGeometry(w,1.18,d),glass,'elevator-glass',x,.65,z,car);
 const lamp=mesh(new T.SphereGeometry(.07,10,8),warm,'elevator-lamp',0,1.2,0,car);
 (lamp.material as T.MeshStandardMaterial).emissive=new T.Color('#d7a94d');
 const update=(time:number,motion:boolean)=>{car.position.y=motion ? .6+(Math.sin(time*.00022)+1)*2.65 : .6;};
 return {tower,car,update};
}

export function createTurntable(scene:T.Scene,resources:RoomResources){
 const {geometries,materials}=resources;
 const body=new T.Group();body.position.set(-4.4,1,.2);body.userData.id='record';scene.add(body);
 function mat(c:string,metalness=0,roughness=.5){const m=new T.MeshStandardMaterial({color:c,metalness,roughness});materials.push(m);return m;}
 const walnut=mat('#62432d'),metal=mat('#bba779',.75,.24),black=mat('#161c19'),rubber=mat('#242925'),label=mat('#8c493e'),ivory=mat('#d0c4a5');
 function mesh(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=body){geometries.push(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent:T.Object3D=body){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);}
 function cylinder(x:number,y:number,z:number,r:number,h:number,m:T.Material,parent:T.Object3D=body){return mesh(new T.CylinderGeometry(r,r,h,48),m,x,y,z,parent);}
 box(0,0,0,1.85,.21,1.35,walnut);box(0,.112,0,1.78,.025,1.28,black);
 for(const x of [-.72,.72])for(const z of [-.48,.48])cylinder(x,-.14,z,.085,.09,rubber);
 cylinder(-.25,.14,0,.56,.04,metal);
 const platter=new T.Group();platter.name='record-platter';platter.position.set(-.25,.171,0);body.add(platter);
 cylinder(0,0,0,.525,.022,black,platter);
 for(let r=.18;r<.5;r+=.026){const groove=mesh(new T.TorusGeometry(r,.0019,3,64),rubber,0,.013,0,platter);groove.rotation.x=Math.PI/2;}
 cylinder(0,.015,0,.145,.005,label,platter);box(.035,.019,0,.035,.002,.16,ivory,platter);cylinder(0,.033,0,.015,.04,metal,platter);
 const arm=new T.Group();arm.name='record-tonearm';arm.position.set(.62,.2,-.4);body.add(arm);cylinder(0,0,0,.075,.08,metal,arm);box(0,.07,.19,.025,.025,.38,metal,arm);const bend=box(-.105,.07,.44,.025,.025,.29,metal,arm);bend.rotation.y=-.8;box(-.21,.052,.54,.075,.035,.13,black,arm);cylinder(-.21,.015,.57,.005,.06,metal,arm);box(.015,.07,-.1,.1,.1,.13,black,arm);
 cylinder(.64,.153,.43,.065,.025,metal);box(.32,.151,.46,.17,.01,.1,ivory);
 const ledMat=new T.MeshStandardMaterial({color:'#779775',emissive:'#91ba6c',emissiveIntensity:0});materials.push(ledMat);mesh(new T.SphereGeometry(.018,8,6),ledMat,.7,.025,.684);
 const lid=new T.Group();lid.position.set(0,.13,-.67);lid.rotation.x=-1.22;body.add(lid);
 const acrylic=new T.MeshPhysicalMaterial({color:'#b7c1b4',transparent:true,opacity:.13,roughness:.15,metalness:.05,side:T.DoubleSide,depthWrite:false});materials.push(acrylic);
 box(0,0,.67,1.88,.025,1.36,acrylic,lid);for(const x of [-.94,.94])box(x,0,.67,.018,.022,1.36,metal,lid);box(0,0,1.35,1.88,.02,.018,metal,lid);
 let speed=0,cue=0,last=0;
 return{body,update:(time:number,playing:boolean,motion:boolean)=>{const dt=Math.min((time-last)/1000,.05);last=time;speed=motion?T.MathUtils.damp(speed,playing?1:0,3,dt):(playing?1:0);cue=motion?T.MathUtils.damp(cue,playing?1:0,4,dt):(playing?1:0);if(motion)platter.rotation.y-=dt*speed*Math.PI*2*33.333/60;arm.rotation.y=.2-cue*.98;arm.position.y=.2+(1-cue)*.07;ledMat.emissiveIntensity=playing?1.5:0;}};
}
