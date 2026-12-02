import * as T from 'three';
import { bookcase, shelfCorner } from './libraryShelves';
import { lakePaintingMaterial } from './lakePainting';
import { blendLight } from './roomLighting';
import type { LightingWeights } from './roomLighting';

export type RoomResources={geometries:T.BufferGeometry[];materials:T.Material[]};
export const ceilingHeight=5.98;
export const fireplaceWall={x:4.53,z:-4.58};
const corner={x:-6.91,z:-4.91,r:1.55};

function curvedCorner(shape:T.Shape|T.Path,inset:number){
 const {x,z,r}=corner;
 shape.absarc(x+r,z+r,r-inset,Math.PI,Math.PI*1.5,false);
}

export function addCurvedWall(scene:T.Scene,resources:RoomResources,material:T.Material){
 const profile=new T.Shape();
 profile.moveTo(corner.x,corner.z);
 profile.lineTo(corner.x,corner.z+corner.r);
 curvedCorner(profile,0);
 profile.closePath();
 const geometry=new T.ExtrudeGeometry(profile,{depth:ceilingHeight,bevelEnabled:false,curveSegments:24});
 geometry.rotateX(Math.PI/2);
 const wall=new T.Mesh(geometry,material);
 wall.position.y=ceilingHeight;
 resources.geometries.push(geometry);
 scene.add(wall);
}

export function addLuxuryDetails(scene:T.Scene,resources:RoomResources){
 const {geometries,materials}=resources;
 function mat(color:string,metalness=0,roughness=.65){const m=new T.MeshStandardMaterial({color,metalness,roughness});materials.push(m);return m;}
 const thread=mat('#a9905e',0,.98);
 const gold=mat('#b99a58',.7,.28),ivory=mat('#d8cfb4'),plaster=mat('#bfb79f'),walnut=mat('#39291f');
 function mesh(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene){geometries.push(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z);}
 function ring(x:number,y:number,z:number,r:number,tube:number,m:T.Material,parent:T.Object3D=scene){const o=mesh(new T.TorusGeometry(r,tube,6,64),m,x,y,z,parent);o.rotation.x=Math.PI/2;return o;}
 function rod(a:T.Vector3,b:T.Vector3,r:number,m:T.Material,parent:T.Object3D=scene){const d=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,0,0,0,parent);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 // A shallow coffer and stepped crown follow the curved library corner.
 box(0,ceilingHeight+.055,4,14,.11,18,ivory);
 function roomProfile(path:T.Shape|T.Path,inset:number){
  curvedCorner(path,inset);
  path.lineTo(6.91-inset,-4.91+inset);
  path.lineTo(6.91-inset,12.91-inset);
  path.lineTo(-6.91+inset,12.91-inset);
  path.closePath();
 }
 function band(y:number,inset:number,width:number,height:number,m:T.Material){
  const outer=new T.Shape(),inner=new T.Path();
  roomProfile(outer,inset);
  roomProfile(inner,inset+width);
  outer.holes.push(inner);
  const geometry=new T.ExtrudeGeometry(outer,{depth:height,bevelEnabled:false,curveSegments:24});
  geometry.rotateX(Math.PI/2);
  return mesh(geometry,m,0,y+height/2,0);
 }
 for(const [drop,width] of [[.25,.15],[.14,.21],[.045,.28]] as const)band(ceilingHeight-drop,0,width,.09,plaster);
 band(ceilingHeight-.295,.135,.035,.021,gold);
 for(const x of [-4.45,-1.65,1.15,3.95])box(x,ceilingHeight-.07,4,.11,.14,17.5,plaster);
 for(const z of [-2.7,.2,3.1,6,8.9,11.8])box(0,ceilingHeight-.074,z,13.5,.14,.11,plaster);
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
 // Start exposed trim at the end of each bookcase. This avoids intersecting
 // the bend, whose backing and shelf edges already finish the curved wall.
 const leftStart=corner.z+corner.r+2.62,backStart=bookcase.endX;
 const backCenter=(backStart+6.84)/2,leftCenter=(leftStart+12.84)/2;
 wainscot(6.84-backStart,backCenter,-4.84,0,[fireplaceWall.x-1.28-backCenter,fireplaceWall.x+1.28-backCenter]);
 wainscot(13.68,0,12.84,Math.PI);
 wainscot(12.84-leftStart,-6.84,leftCenter,Math.PI/2);
 wainscot(17.68,6.84,4,-Math.PI/2);
 // Solid corner stiles cap the rail joints on the three square corners.
 for(const [x,z] of [[6.84,-4.84],[6.84,12.84],[-6.84,12.84]]){
  box(x,.89,z,.17,1.8,.17,walnut);
 }
 // The glazing fits between the window-bay posts, sill and crown.
 const left=shelfCorner.x+2.62+.11,right=bookcase.endX-.22;
 const center=(left+right)/2,width=right-left,bottom=2.94,top=5.20,height=top-bottom;
 const sky=new T.MeshBasicMaterial({color:'#101a39'});materials.push(sky);
 box(center,(top+bottom)/2,-4.71,width,height,.1,walnut);
 box(center,(top+bottom)/2,-4.64,width-.13,height-.13,.035,sky);
 const pixelMaterial=(color:string)=>{const m=new T.MeshBasicMaterial({color});materials.push(m);return m;};
 const moonPalette=['#eeeee5','#d7d9d1','#b5bbb6','#959f9c'].map(pixelMaterial);
 const moonPixels=['11111111','10000001','10022001','10233001','10022001','12000111','12200121','11111111'];
 const pixel=.068;
 moonPixels.forEach((row,y)=>[...row].forEach((shade,x)=>{
  box(center+width*.24+(x-3.5)*pixel,4.62+(3.5-y)*pixel,-4.58,pixel,pixel,.012,moonPalette[Number(shade)]);
 }));
 const landscapeX=(x:number)=>center+(x-4.3)/3.2*(width-.15);
 const star=pixelMaterial('#c9d6e5');
 for(const [x,y,size] of [[2.89,4.9,.022],[3.17,4.55,.03],[3.48,4.99,.025],[3.76,4.69,.018],[4.04,4.88,.025],[4.49,4.96,.018],[4.62,4.47,.024],[5.51,4.95,.024],[5.75,4.49,.02],[3.56,4.27,.022],[4.41,4.29,.018]])box(landscapeX(x),y,-4.61,size,size,.008,star);
 const cloud=pixelMaterial('#29364e');
 const cloudBanks=[[[3.28,4.09,.78,.11],[3.51,4.2,.44,.11]],[[5.38,3.94,.92,.1],[5.62,4.04,.44,.1]]].map(parts=>{
  const bank=new T.Group();bank.name='window-cloud-bank';scene.add(bank);
  for(const [x,y,w,h] of parts)mesh(new T.BoxGeometry(w,h,.012),cloud,landscapeX(x),y,-4.6,bank);
  return bank;
 });
 const hills=pixelMaterial('#142b2c');
 const paneWidth=width-.15;
 for(const [i,h] of [.22,.34,.28,.4,.3,.22,.35,.26].entries())box(center-paneWidth/2+(i+.5)*paneWidth/8,bottom+.065+h/2,-4.57,paneWidth/8,h,.02,hills);
 // Hang the landscape above the right wall's chair rail, facing into the room.
 const painting=new T.Group();
 painting.name='Spruce lake pixel painting';
 painting.position.set(6.90,3.24,-2.98);
 painting.rotation.y=-Math.PI/2;
 scene.add(painting);
 mesh(new T.BoxGeometry(3.02,1.94,.09),walnut,0,0,.045,painting);
 const frameLip=mat('#a37850',0,.7);
 mesh(new T.BoxGeometry(2.87,1.79,.035),frameLip,0,0,.103,painting);
 const paintedCanvas=lakePaintingMaterial();
 materials.push(paintedCanvas);
 mesh(new T.PlaneGeometry(2.80,1.75),paintedCanvas,0,0,.122,painting);
 const daySky=new T.Color('#1b2c50'),nightSky=new T.Color('#080d20');
 // Ornamental rug border and central woven medallion.
 for(const x of [-3.15,3.15])box(x,.035,4,.04,.006,10.3,thread);
 for(const z of [-1.15,9.15])box(0,.035,z,6.3,.006,.04,thread);
 for(let i=0;i<19;i++)for(const z of [-1,9]){const o=box(-2.9+i*.32,.039,z,.075,.005,.075,thread);o.rotation.y=Math.PI/4;}
 const medallion=ring(0,.033,4,1,.018,thread);medallion.scale.set(1,1.4,.08);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const petal=ring(Math.cos(a)*.5,.034,4+Math.sin(a)*.7,.18,.01,thread);petal.scale.set(.8,1.3,.08);}
 // A chandelier with curved brass arms, candle bulbs, and faceted crystal drops.
 const chandelier=new T.Group();chandelier.position.set(.55,1.42,1);chandelier.scale.setScalar(.75);scene.add(chandelier);
 const mount=(ceilingHeight-chandelier.position.y-.06)/chandelier.scale.y;
 ring(0,mount,0,.38,.055,plaster,chandelier);ring(0,mount-.05,0,.26,.02,gold,chandelier);
 rod(new T.Vector3(0,mount,0),new T.Vector3(0,5.08,0),.025,gold,chandelier);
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
 const light=new T.PointLight('#ffdb9a',14,15,2);light.position.copy(chandelier.position);light.position.y=5.02;scene.add(light);
 return {update:(weights:LightingWeights,seconds:number)=>{
  // The room clock pauses for reduced motion and when the document is hidden.
  cloudBanks[0].position.x=.25*Math.sin(seconds*.14);
  cloudBanks[1].position.x=.11*Math.sin(seconds*.20);
  sky.color.copy(nightSky).lerp(daySky,weights.daylight);
  light.intensity=blendLight(weights,7,14,2);
  glow.emissiveIntensity=blendLight(weights,1.2,2.3,.35);
 }};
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
 const lid=new T.Group();lid.name='record-lid';lid.position.set(0,.36,-.67);lid.rotation.x=-1.22;body.add(lid);
 const acrylic=new T.MeshPhysicalMaterial({color:'#b7c1b4',transparent:true,opacity:.13,roughness:.15,metalness:.05,side:T.DoubleSide,depthWrite:false});materials.push(acrylic);
 const cover=box(0,0,.67,1.88,.025,1.36,acrylic,lid);cover.userData.hitSurface=true;for(const x of [-.94,.94])box(x,0,.67,.018,.022,1.36,metal,lid);const grip=box(0,0,1.35,1.88,.02,.018,metal,lid);
 box(0,-.1,1.35,1.88,.2,.014,acrylic,lid);for(const x of [-.94,.94])box(x,-.1,.67,.014,.2,1.36,acrylic,lid);
 let speed=0,cue=0,last=0;
 return{body,lid,grip,update:(time:number,playing:boolean,motion:boolean)=>{const dt=Math.min((time-last)/1000,.05);last=time;speed=motion?T.MathUtils.damp(speed,playing?1:0,3,dt):(playing?1:0);cue=motion?T.MathUtils.damp(cue,playing?1:0,4,dt):(playing?1:0);if(motion)platter.rotation.y-=dt*speed*Math.PI*2*33.333/60;arm.rotation.y=.2-cue*.98;arm.position.y=.2+(1-cue)*.07;ledMat.emissiveIntensity=playing?1.5:0;}};
}
