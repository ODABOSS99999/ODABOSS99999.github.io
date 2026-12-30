import * as T from 'three';

/** Architectural shell only; never creates selectable targets or changes existing exhibits. */
export function addEngineeringEnvironment(scene:T.Scene,geo:T.BufferGeometry[],mats:T.Material[],textures:T.Texture[]){
 const room=new T.Group();room.name='Engineering · fabrication studio architecture';scene.add(room);
 const own=<M extends T.Material>(m:M)=>{mats.push(m);return m;};
 const metal=(color:number,roughness=.74,metalness=.12)=>own(new T.MeshStandardMaterial({color,roughness,metalness}));
 const plain=(color:number)=>own(new T.MeshBasicMaterial({color,toneMapped:false}));
 const structure=metal(0x273b40,.64,.37),gunmetal=metal(0x384a50,.53,.48),rail=metal(0x6d8083,.40,.56);
 const panelA=metal(0x40575a,.88,.07),panelB=metal(0x4c6363,.82,.10),wallInset=metal(0x283e44,.78,.10),floorJoint=metal(0x353f43,.94,0);
 const amber=metal(0xb98043,.75,.12),paint=metal(0xab884e,.92,0),pipe=metal(0x8e6951,.62,.4),glass=plain(0x789ba3),diffuser=plain(0xeaf3ee),indicator=plain(0xdfb575);
 const baseBox=new T.BoxGeometry(1,1,1);geo.push(baseBox);
 const mesh=(name:string,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{const obj=new T.Mesh(baseBox,material);obj.name=name;obj.scale.set(w,h,d);obj.position.set(x,y,z);room.add(obj);return obj};
 type Piece=[number,number,number,number,number,number];
 function batch(name:string,material:T.Material,parts:Piece[]){
  const obj=new T.InstancedMesh(baseBox,material,parts.length);obj.name=name;const m=new T.Matrix4(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
  parts.forEach(([x,y,z,w,h,d],i)=>{m.compose(pos.set(x,y,z),rot,scale.set(w,h,d));obj.setMatrixAt(i,m)});obj.instanceMatrix.needsUpdate=true;obj.computeBoundingSphere();room.add(obj);return obj;
 }
 // Deterministic mineral surface detail (not a downloaded texture; no canvas or WebGL dependency).
 const n=128,texels=new Uint8Array(n*n*4);let seed=17;
 for(let i=0;i<n*n;i++){seed=(seed*1664525+1013904223)>>>0;const r=212+(seed>>>27);texels[i*4]=texels[i*4+1]=texels[i*4+2]=r;texels[i*4+3]=255;}
 const grain=new T.DataTexture(texels,n,n,T.RGBAFormat);grain.name='Procedural concrete texture';grain.colorSpace=T.SRGBColorSpace;grain.wrapS=T.RepeatWrapping;grain.wrapT=T.RepeatWrapping;grain.repeat.set(28,32);grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;textures.push(grain);
 const floor=scene.getObjectByName('room floor') as T.Mesh|undefined;
 if(floor&&floor.material instanceof T.MeshStandardMaterial){floor.material.color.set(0x5b666a);floor.material.map=grain;floor.material.roughness=.94;floor.material.needsUpdate=true;}
 // Concrete slab joints form a cross-grid rather than long repetitive strips.
 const seams:Piece[]=[];
 for(let x=-6.5;x<7;x+=2.6)seams.push([x,.010,1.5,.022,.012,15]);
 for(let z=-5.5;z<8;z+=2.7)seams.push([0,.010,z,15.25,.012,.022]);
 batch('Recessed expansion joints',floorJoint,seams);
 const markings:Piece[]=[];
 for(const x of [-5.85,5.85])for(let z=-4.8;z<5.2;z+=1.35)markings.push([x,.016,z,.065,.012,.76]);
 markings.push([-5.85,.016,-5.35,.065,.012,.62],[5.85,.016,-5.35,.065,.012,.62]);
 batch('Subtle amber floor bay markings',paint,markings);
 // Rear wall: deep, industrial ribbed steel bays and a single warm metal trim line.
 mesh('Rear architectural inset',wallInset,0,3.25,-5.753,15.42,6.10,.018);
 const panelsA:Piece[]=[],panelsB:Piece[]=[],ribs:Piece[]=[];
 for(let x=-7;x<=7;x+=2){const p:Piece=[x,3.45,-5.737,1.91,4.93,.018];(Math.abs(x)%4===1?panelsA:panelsB).push(p);if(x<7)ribs.push([x+1,3.49,-5.706,.055,5.13,.055]);}
 batch('Rear fabrication wall panels A',panelA,panelsA);batch('Rear fabrication wall panels B',panelB,panelsB);batch('Pressed steel panel joints',rail,ribs);
 mesh('Rear lower dark kick panel',gunmetal,0,.54,-5.709,15.44,.75,.08);mesh('Amber datum strip',amber,0,1,-5.65,15.35,.041,.045);
 // Main structural uprights and ceiling truss. Keep the sign and rear exhibits unobstructed.
 const columns:Piece[]=[],columnFlanges:Piece[]=[],lowerRails:Piece[]=[];
 for(const x of [-7.45,7.45]){
  for(const z of [-5.45,-.2,5.0]){columns.push([x,3.32,z,.18,6.34,.28]);columnFlanges.push([x+Math.sign(x)*-.10,3.33,z,.10,6.34,.47]);}
  lowerRails.push([x,1.06,1.0,.12,.08,12.5]);
 }
 batch('Wide-flange vertical steel posts',structure,columns);batch('Steel post flanges',gunmetal,columnFlanges);batch('Utility wall protection rails',rail,lowerRails);
 // High frosted clerestory windows: bright but mute enough not to steal attention from projects.
 const mullions:Piece[]=[],extendsGlass:Piece[]=[],windowBorder:Piece[]=[];
 for(const x of [-7.655,7.655])for(const z of [-2.70,1.25,5.2]){
  windowBorder.push([x,4.98,z,.13,1.51,3.02]);
  extendsGlass.push([x-Math.sign(x)*.09,4.98,z,.018,1.27,2.79]);
  for(const off of [-.94,0,.94])mullions.push([x-Math.sign(x)*.11,4.98,z+off,.07,1.33,.047]);
  mullions.push([x-Math.sign(x)*.11,4.98,z,.075,.047,2.8]);
 }
 batch('Industrial clerestory frames',structure,windowBorder);batch('Frosted workshop windows',glass,extendsGlass);batch('Clerestory glazing grids',rail,mullions);
 const sidePanels:Piece[]=[],sideJoints:Piece[]=[];
 for(const x of [-7.655,7.655])for(let z=-5.1;z<7;z+=1.7){sidePanels.push([x,2.14,z,.03,2.03,1.62]);sideJoints.push([x-Math.sign(x)*.05,2.14,z+.836,.045,2.03,.025]);}
 batch('Side steel wainscot panels',panelA,sidePanels);batch('Side panel seams',gunmetal,sideJoints);
 // Exposed workshop ceiling in charcoal steel, cool lighting, understated copper feed lines.
 const beams:Piece[]=[],beamFlanges:Piece[]=[],hangers:Piece[]=[],lampBody:Piece[]=[],lampLens:Piece[]=[];
 for(const z of [-5.25,-2.5,.25,3.0,5.75]){
  beams.push([0,6.12,z,15.12,.26,.17]);beamFlanges.push([0,5.97,z,15.12,.07,.34],[0,6.26,z,15.12,.07,.34]);
  if(z===-5.25)continue;
  for(const x of [-3.5,3.5]){hangers.push([x-.85,5.72,z,.045,.43,.045],[x+.85,5.72,z,.045,.43,.045]);lampBody.push([x,5.48,z,2.65,.18,.30]);lampLens.push([x,5.37,z,2.48,.045,.225]);}
 }
 batch('Exposed I-beam ceiling webs',structure,beams);batch('Ceiling beam flanges',gunmetal,beamFlanges);batch('Suspended light hangers',structure,hangers);batch('Industrial light fixture housings',gunmetal,lampBody);batch('Soft practical light diffusers',diffuser,lampLens);
 mesh('Left overhead service duct',gunmetal,-5.93,5.81,1.25,.55,.53,13.0);mesh('Right overhead service duct',gunmetal,5.93,5.81,1.25,.55,.53,13.0);
 const collars:Piece[]=[],feed:Piece[]=[],clips:Piece[]=[];
 for(const x of [-5.93,5.93])for(const z of [-4.7,-2.0,.75,3.5,6.25]){collars.push([x,5.81,z,.60,.57,.075]);clips.push([x-.55,5.47,z,.12,.13,.06]);}
 for(const x of [-6.48,5.38])feed.push([x,5.48,1.25,.075,.075,12.6]);
 batch('Duct metal joining bands',rail,collars);batch('Exposed copper service lines',pipe,feed);batch('Conduit support clips',structure,clips);
 // A few restrained equipment/caution details stay on side walls, out of the exhibit sightlines.
 const boxes:Piece[]=[],switches:Piece[]=[],leds:Piece[]=[];
 for(const x of [-7.45,7.45])for(const z of [-.9,4.25]){boxes.push([x,2.43,z,.28,.34,.44]);switches.push([x-Math.sign(x)*.15,2.39,z,.025,.14,.19]);leds.push([x-Math.sign(x)*.166,2.52,z-.11,.012,.055,.075]);}
 batch('Closed utility switch enclosures',structure,boxes);batch('Switch panels',rail,switches);batch('Service status markers',indicator,leds);
 // Soft, fake contact-light falloff anchors existing furniture without enabling expensive real-time shadows.
 const shadowPixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);shadowPixels[i+3]=Math.round(96*Math.max(0,1-d*d)**2)}
 const shadow=new T.DataTexture(shadowPixels,64,64,T.RGBAFormat);shadow.name='Soft furniture contact shadow';shadow.magFilter=T.LinearFilter;shadow.minFilter=T.LinearFilter;shadow.needsUpdate=true;textures.push(shadow);
 const shade=own(new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,toneMapped:false}));const plane=new T.PlaneGeometry(1,1);geo.push(plane);
 for(const [x,z,w,d] of [[-2.1,-1.85,5.7,3.1],[2.85,-1.8,4.2,3.4]]){const o=new T.Mesh(plane,shade);o.name='Soft workshop furniture grounding';o.rotation.x=-Math.PI/2;o.position.set(x,.027,z);o.scale.set(w,d,1);room.add(o)}
 return room;
}
