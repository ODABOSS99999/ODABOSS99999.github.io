import { ladderFrame, ladderTrack } from './ladderTrack';
import * as T from 'three';

type Resources={geometries:T.BufferGeometry[];materials:T.Material[];textures:T.Texture[]};

/** Small solid models, with their origins kept compatible with the room interactions. */
export function createRoomObjects(scene:T.Scene,resources:Resources){
 const items=new Map<string,T.Group>();
 const mat=(color:string,metalness=0,roughness=.65)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness});resources.materials.push(m);return m;};
 const walnut=mat('#59402d'),dark=mat('#24362f'),brass=mat('#b99a58',.72,.3),ivory=mat('#d9ceb1'),paper=mat('#e1d6b9'),red=mat('#824b40'),green=mat('#61755b'),black=mat('#172420'),skin=mat('#bc9779'),silver=mat('#a4aaa0',.65,.32);
 const glass=mat('#365d59',.4,.18);
 function mesh(g:T.Object3D,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){resources.geometries.push(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
 const box=(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(g:T.Object3D,x:number,y:number,z:number,rt:number,rb:number,h:number,m:T.Material,n=24)=>mesh(g,new T.CylinderGeometry(rt,rb,h,n),m,x,y,z);
 const ball=(g:T.Object3D,x:number,y:number,z:number,r:number,m:T.Material)=>mesh(g,new T.SphereGeometry(r,20,14),m,x,y,z);
 function rod(g:T.Object3D,a:T.Vector3,b:T.Vector3,r:number,m:T.Material){const d=b.clone().sub(a),o=cyl(g,0,0,0,r,r,d.length(),m,12);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 function group(id:string,x:number,y:number,z:number){const g=new T.Group();g.userData.id=id;g.position.set(x,y,z);scene.add(g);items.set(id,g);return g;}
 function rounded(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,r=.055){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return mesh(g,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.015,bevelThickness:.015,curveSegments:5}),m,x,y,z-d/2);}
 const pixelBox=new T.BoxGeometry();resources.geometries.push(pixelBox);
 function frame(g:T.Object3D,x:number,bottom:number,w:number,h:number){
  // Square, sixteen-pixel wooden rim and recessed backing, fixed flat to the wall.
  const size=Math.max(w,h)+.14,pixel=size/16;
  const oak=mat('#a77b43'),edge=mat('#614323'),lightOak=mat('#c49a5e'),grain=mat('#896033'),leather=mat('#79452f');
  const pivot=new T.Group();pivot.name='minecraft-item-frame';pivot.position.set(x,bottom,.02);g.add(pivot);
  const f=new T.Group();f.name='item-frame-face';pivot.add(f);f.position.y=size/2;
  box(f,0,0,-.045,size,size,.09,edge);
  box(f,0,0,.008,size-2*pixel,size-2*pixel,.025,leather);
  const pixelOak=['#c49a5e','#a77b43','#896033','#b98b50','#c49a5e','#896033','#a77b43','#c49a5e'].map(color=>mat(color));
  const pixelsByMaterial=new Map<T.Material,T.Vector2[]>();
  const addPixel=(color:T.Material,x:number,y:number)=>{
   const pixels=pixelsByMaterial.get(color)??[];pixels.push(new T.Vector2(x,y));pixelsByMaterial.set(color,pixels);
  };
  for(let i=0;i<16;i++){
   const color=pixelOak[i%pixelOak.length];
   for(const side of [-1,1]){
    const along=-size/2+pixel*(i+.5),across=side*(size/2-pixel/2);
    addPixel(color,along,across);
    addPixel(i%3?color:lightOak,across,along);
   }
  }
  const pixelMatrix=new T.Matrix4().makeScale(pixel*.94,pixel*.94,.012);
  for(const [color,positions] of pixelsByMaterial){
   const pixels=new T.InstancedMesh(pixelBox,color,positions.length);
   pixels.name='item-frame-pixels';
   positions.forEach(({x,y},i)=>pixels.setMatrixAt(i,pixelMatrix.setPosition(x,y,.093)));
   f.add(pixels);
  }
  for(const side of [-1,1]){
   box(f,side*(size-pixel)/2,0,.035,pixel,size,.10,oak);
   box(f,0,side*(size-pixel)/2,.035,size-2*pixel,pixel,.10,oak);
   box(f,side*(size/2-pixel*1.15),0,.087,pixel*.3,size-2*pixel,.008,side<0?lightOak:edge);
   box(f,0,side*(size/2-pixel*1.15),.087,size-2*pixel,pixel*.3,.008,side>0?lightOak:edge);
   for(let i=0;i<8;i++){
    const along=(-6.5+i*1.8)*pixel;
    box(f,along,side*(size-pixel)/2,.089,pixel*(i%3===0?1.4:.7),pixel*.4,.008,i%2?grain:lightOak);
    box(f,side*(size-pixel)/2,along,.089,pixel*.4,pixel*(i%3===0?1.4:.7),.008,i%2?lightOak:grain);
   }
  }
  f.userData.photoScale=(size-5*pixel)/Math.max(w,h);
  const mounts=(g.userData.photoMounts??=[]) as T.Group[];mounts.push(f);
 }
 // Mirrorless-camera proportions: wider, but about two thirds the handheld's height.
 const camera=group('photography',-5.02,3.62,-4.22);
 const graphite=mat('#59635e',.3,.46),rubber=mat('#29352f',0,.92),lensMetal=mat('#87928a',.7,.32);
 const lensCoating=mat('#386a75',.4,.19),opticDark=mat('#101e26',.25,.22);
 rounded(camera,0,-.1,0,1.3,.73,.4,graphite,.075);
 rounded(camera,.48,-.12,.065,.32,.77,.54,rubber,.095);
 rounded(camera,-.45,-.12,.215,.27,.55,.025,rubber,.035);
 box(camera,0,-.45,.015,1.28,.045,.38,rubber);
 // Stepped viewfinder housing and a recessed eyepiece, with physical top controls.
 rounded(camera,-.045,.28,-.04,.39,.22,.35,graphite,.035);
 box(camera,-.045,.325,-.225,.21,.095,.035,rubber);
 box(camera,-.045,.325,-.247,.15,.055,.008,glass);
 box(camera,-.045,.402,-.025,.18,.014,.16,lensMetal);
 for(const x of [-.49,.36]){cyl(camera,x,.3,-.045,.095,.095,.055,rubber,32);cyl(camera,x,.331,-.045,.079,.079,.008,lensMetal,32);}
 const shutter=cyl(camera,.51,.291,.18,.062,.062,.032,silver,24);shutter.rotation.x=.1;
 box(camera,.36,.18,.218,.12,.045,.012,ivory);
 ball(camera,.35,.08,.222,.017,red);
 // Lens mount, matte barrel, knurled focus ring and a thin protective rim.
 const lensPart=(z:number,r:number,depth:number,material:T.Material)=>{const part=cyl(camera,-.07,-.08,z,r,r,depth,material,48);part.rotation.x=Math.PI/2;return part;};
 lensPart(.225,.294,.045,lensMetal);lensPart(.365,.277,.26,rubber);
 lensPart(.34,.287,.11,graphite);lensPart(.488,.267,.13,graphite);
 for(let i=0;i<40;i++){const angle=i*Math.PI/20;const ridge=box(camera,-.07+Math.sin(angle)*.286,-.08+Math.cos(angle)*.286,.35,.012,.012,.09,rubber);ridge.rotation.z=-angle;}
 lensPart(.557,.277,.026,rubber);lensPart(.574,.254,.012,lensMetal);
 lensPart(.583,.231,.009,lensCoating);lensPart(.591,.172,.008,opticDark);
 lensPart(.598,.083,.006,black);
 // Small off-center reflections read as coated glass without a glowing target.
 const reflection=ball(camera,-.17,.025,.601,.046,silver);reflection.scale.set(.6,1,.09);reflection.rotation.z=-.45;
 const blueReflection=ball(camera,.015,-.15,.601,.067,lensCoating);blueReflection.scale.set(1,.26,.06);blueReflection.rotation.z=-.4;
 for(const x of [-.67,.66]){const lug=mesh(camera,new T.TorusGeometry(.034,.011,8,16),lensMetal,x,.15,-.015);lug.rotation.y=Math.PI/2;}
 const cameraBody=new T.Group();cameraBody.name='camera-body';cameraBody.rotation.y=.24;cameraBody.scale.setScalar(.64);
 for(const child of [...camera.children])cameraBody.add(child);camera.add(cameraBody);
 camera.updateWorldMatrix(true,true);
 cameraBody.position.y=3.62-new T.Box3().setFromObject(cameraBody).min.y;
 // Two display levels use the height of the bay; all gear shares Photography's hit target.
 cameraBody.position.x=-.46;
 const displayWood=mat('#795638');
 box(camera,0,.75,-.02,2.12,.055,.53,displayWood);
 for(const x of [-.97,.97])box(camera,x,.36,-.21,.045,.72,.07,brass);
 const digicam=new T.Group();digicam.name='compact-digicam';camera.add(digicam);
 digicam.scale.setScalar(.84);digicam.position.set(.96,-1.6+(.175+.015)*.84,-.04);digicam.rotation.y=.12;
 rounded(digicam,0,0,0,.69,.35,.19,silver,.035);
 rounded(digicam,.265,0,.045,.11,.32,.14,graphite,.025);
 const flashLens=mat('#e6daba');flashLens.emissive.set('#fff7cf');flashLens.emissiveIntensity=0;
 box(digicam,-.22,.105,.103,.16,.065,.016,flashLens);
 box(digicam,.12,.105,.103,.075,.045,.016,opticDark);
 cyl(digicam,.21,.19,0,.035,.035,.025,lensMetal,20);
 for(const [z,r,d,m] of [[.12,.125,.06,graphite],[.158,.104,.02,lensMetal],[.172,.085,.012,lensCoating],[.181,.052,.008,opticDark]] as const){
  const ring=cyl(digicam,-.04,-.025,z,r,r,d,m,32);ring.rotation.x=Math.PI/2;
 }
 const standingLens=(x:number,bottom:number,height:number,radius:number,pale=false)=>{
  const g=new T.Group();g.name='upright-lens';g.position.set(x,bottom,.04);camera.add(g);
  const shell=pale?ivory:graphite;
  cyl(g,0,height/2,0,radius*.9,radius,height,shell,32);
  for(const y of [.08,height*.48,height-.07])cyl(g,0,y,0,radius*1.025,radius*1.025,.065,rubber,32);
  cyl(g,0,.025,0,radius*1.04,radius*1.04,.04,lensMetal,32);
  cyl(g,0,height+.009,0,radius*.91,radius*.91,.025,rubber,32);
  cyl(g,0,height+.024,0,radius*.75,radius*.75,.009,lensCoating,32);
  box(g,0,height*.7,radius*.94,.09,.035,.012,ivory);
 };
 standingLens(.30,0,.62,.19,true);
 standingLens(.78,0,.43,.17);
 standingLens(.28,.78,.34,.16);
 standingLens(.76,.78,.51,.18);
 camera.userData.highlightObjects=camera.children.filter(child=>child instanceof T.Group);
 const books=group('about',-2.6,3.62,-4.84);
 frame(books,0,0,.93,.93);
 const favorites=group('favorites',-.17,2.02,-4.84);
 frame(favorites,-.4,0,.601,.7);frame(favorites,.4,0,.538,.49);
 favorites.userData.highlightObjects=[...favorites.children];
 // A printed front page: clean column gutters and a quiet center fold.
 const news=group('published',-5.02,2.02,-3.98);
 // A sloping reading stand supports the paper along its spine and bottom edge.
 const easel=new T.Group();easel.position.x=-.17;news.add(easel);
 const stand=box(easel,0,.045,-.17,1.61,.09,.46,walnut);stand.name='news-stand-foot';
 for(const x of [-.56,.56])rod(easel,v(x,.08,-.34),v(x,.73,-.22),.036,brass);
 const folio=new T.Group();folio.rotation.x=-.20;folio.position.set(0,.105,.015);easel.add(folio);
 box(folio,0,.57,-.054,1.59,1.16,.066,walnut);
 box(folio,0,.013,.015,1.61,.036,.13,brass);
 const newspaper=new T.Group();newspaper.name='newspaper';folio.add(newspaper);
 for(let page=3;page>=0;page--)box(newspaper,page*.007,.597-page*.005,-page*.009,1.53,1.12,.012,page%2?ivory:paper);
 const newsCanvas=document.createElement('canvas');newsCanvas.width=1536;newsCanvas.height=1120;
 const print=newsCanvas.getContext('2d');
 // Keep the paper model usable when canvas drawing is unavailable.
 if(print){
 print.fillStyle='#e6dcc3';print.fillRect(0,0,1536,1120);
 // Deterministic fine fibers keep the stock tactile without noisy animation.
 for(let i=0;i<5500;i++){const x=(i*719)%1536,y=(i*397)%1120;print.fillStyle=i%2?'rgba(89,65,35,.035)':'rgba(255,255,255,.12)';print.fillRect(x,y,1+i%3,1);}
 const rule=(x:number,y:number,w:number,h=2)=>{print.fillStyle='#394038';print.fillRect(x,y,w,h);};
 const type=(text:string,x:number,y:number,size:number,bold=false)=>{print.fillStyle='#29372f';print.font=`${bold?'bold ':''}${size}px Georgia, serif`;print.fillText(text,x,y);};
 rule(76,70,1384,5);type('THE McGOWEN',204,215,132,true);type('PHOTOGRAPHY  /  ENGINEERING  /  CREATIVE WORK',310,273,28);
 rule(76,306,1384,6);rule(76,320,1384);
 type('PUBLISHED WORK',76,425,82,true);type('Photography & selected credits',80,479,35);
 rule(76,513,1384,3);
 // An ink camera engraving, deliberately an illustration rather than a portfolio image.
 print.fillStyle='#c5c7b2';print.fillRect(76,550,858,310);
 print.strokeStyle='#536050';print.lineWidth=2;
 for(let i=0;i<34;i++){print.beginPath();print.moveTo(76,560+i*9);print.lineTo(934,560+i*9);print.stroke();}
 print.fillStyle='#344339';print.fillRect(288,622,420,173);print.fillRect(370,591,116,42);
 print.fillStyle='#adb39b';print.fillRect(310,646,72,105);print.fillRect(620,642,55,25);
 for(const [r,c] of [[105,'#d8d5bb'],[91,'#344339'],[72,'#929d86'],[59,'#344339'],[34,'#657662']] as const){print.beginPath();print.arc(506,710,r,0,Math.PI*2);print.fillStyle=c;print.fill();}
 rule(76,881,858);type('SELECTED PHOTOGRAPHY',76,918,26,true);
 const column=(x:number,y:number,w:number,rows:number)=>{for(let row=0;row<rows;row++){const width=row===rows-1?w*.61:w-((row*17)%4)*7;rule(x,y+row*16,width,3);}};
 type('IN PRINT',989,583,37,true);rule(989,606,471,3);column(989,634,216,13);column(1244,634,216,13);
 rule(989,865,471);type('SELECTED CREDITS',989,909,28,true);
 column(76,955,252,5);column(378,955,252,5);column(682,955,252,5);column(989,943,216,6);column(1244,943,216,6);
 rule(76,1060,1384,3);
 const fold=print.createLinearGradient(748,0,788,0);fold.addColorStop(0,'rgba(80,65,40,0)');fold.addColorStop(.48,'rgba(80,65,40,.06)');fold.addColorStop(.52,'rgba(255,255,255,.15)');fold.addColorStop(1,'rgba(80,65,40,0)');print.fillStyle=fold;print.fillRect(748,0,40,1120);
 const newsTexture=new T.CanvasTexture(newsCanvas);newsTexture.colorSpace=T.SRGBColorSpace;newsTexture.anisotropy=8;resources.textures.push(newsTexture);
 const newsPrint=new T.MeshStandardMaterial({map:newsTexture,roughness:1});resources.materials.push(newsPrint);
 mesh(newspaper,new T.PlaneGeometry(1.53,1.12),newsPrint,0,.597,.009);
 }
 // A standing clothbound volume with inset boards, sewn signatures and a ribbon.
 const book=group('clothbound-book',0,.42,0);
 book.rotation.y=-.22;
 const cloth=mat('#375b55'),binding=mat('#283e39'),foil=mat('#c1a16b',.40,.54);
 for(const z of [-.121,.121])box(book,0,.56,z,.81,1.12,.042,cloth);
 box(book,.016,.56,0,.745,1.064,.20,ivory).name='book-pages';
 box(book,-.378,.56,0,.059,1.12,.247,binding).name='book-spine';
 for(const y of [.19,.25,.87,.93])box(book,-.378,y,0,.067,.022,.258,cloth);
 for(let i=0;i<8;i++)box(book,.389,.56,(i-3.5)*.024,.003,1.052,.003,paper);
 for(const x of [-.27,.309])box(book,x,.56,.144,.008,.89,.003,foil);
 for(const y of [.115,1.005])box(book,.0195,y,.144,.587,.008,.003,foil);
 for(const r of [.117,.087]){
  const emblem=mesh(book,new T.TorusGeometry(r,.006,6,4),foil,.02,.62,.146);
  emblem.rotation.z=Math.PI/2;
 }
 box(book,.02,.36,.145,.22,.012,.005,foil);
 box(book,.02,.327,.145,.13,.007,.005,foil);
 box(book,.222,1.095,.009,.052,.015,.21,red);
 box(book,.222,1.029,.108,.052,.135,.012,red);
 const engineering=group('engineering',-2.6,2.61,-3.98),rocket=new T.Group();rocket.name='model-rocket';engineering.add(rocket);rocket.position.set(-.5,-.03,0);
 cyl(rocket,0,-.05,0,.17,.17,.86,ivory);cyl(rocket,0,.48,0,0,.17,.24,red);cyl(rocket,0,-.51,0,.15,.12,.12,brass);
 for(let i=0;i<3;i++){const fin=box(rocket,Math.cos(i*2.094)*.18,-.36,Math.sin(i*2.094)*.18,.12,.36,.19,red);fin.rotation.y=-i*2.094;fin.rotation.z=i===0?-.3:0;}
 const port=cyl(rocket,0,.12,.173,.09,.09,.025,brass);port.rotation.x=Math.PI/2;const window=cyl(rocket,0,.12,.19,.064,.064,.015,glass);window.rotation.x=Math.PI/2;
 const device=new T.Group();device.name='handheld-body';engineering.add(device);device.position.set(.43,-.07,.02);device.rotation.z=-.06;rounded(device,0,0,0,.58,.98,.18,ivory);rounded(device,0,.18,.107,.46,.36,.025,dark,.025);box(device,0,.18,.127,.32,.23,.015,green);box(device,-.14,-.19,.13,.19,.055,.025,black);box(device,-.14,-.19,.13,.055,.19,.025,black);for(const [x,y] of [[.14,-.17],[.22,-.27]]){const b=cyl(device,x,y,.14,.045,.045,.028,red);b.rotation.x=Math.PI/2;}for(let i=0;i<4;i++)box(device,.1+i*.035,-.39,.12,.015,.09,.01,dark);
 engineering.userData.highlightObjects=[rocket,device];
 // A readable lit LCD with a tiny moving pixel scene, rather than a blank slab.
 const lcd=new T.MeshBasicMaterial({color:'#9eae6a'}),pixel=new T.MeshBasicMaterial({color:'#344d37'});resources.materials.push(lcd,pixel);
 const screen=box(device,0,.18,.14,.32,.23,.006,lcd);screen.name='handheld-screen';
 const game=new T.Group();game.name='handheld-game';device.add(game);
 for(let i=0;i<8;i++)box(game,-.14+i*.04,.085,.146,.034,.014,.004,pixel);
 const player=new T.Group();player.name='handheld-player';game.add(player);
 for(const [x,y,w,h] of [[0,0,.024,.024],[0,-.025,.04,.027],[-.018,-.047,.014,.02],[.018,-.047,.014,.02]])box(player,x,y,.147,w,h,.004,pixel);
 player.position.set(-.08,.16,0);
 for(let i=0;i<3;i++)box(game,.02+i*.038,.235+(i%2)*.018,.147,.018,.018,.004,pixel);
 const power=box(device,-.205,.18,.13,.014,.014,.008,red);power.name='handheld-power';
 engineering.userData.updateScreen=(time:number,motion:boolean)=>{const step=motion?Math.floor(time/350)%8:0;player.position.x=-.08+step*.021;player.position.y=.16+(motion&&step%4===2?.025:0);};
 const phone=group('contact',-1.44,1.51,-2.34);rounded(phone,0,-.27,0,1,.29,.63,dark,.12);const dial=cyl(phone,0,-.08,.1,.25,.25,.045,brass,40);dial.rotation.x=.28;for(let i=0;i<10;i++){const a=i*Math.PI/5;cyl(phone,Math.sin(a)*.18,-.047,.1+Math.cos(a)*.18,.038,.038,.013,black,12);}for(const x of [-.37,.37])cyl(phone,x,.02,-.12,.045,.065,.3,brass);
 const receiver=group('receiver',-1.44,1.51,-2.34);rod(receiver,v(-.35,.21,-.12),v(.35,.21,-.12),.075,dark);for(const x of [-.4,.4]){const ear=ball(receiver,x,.12,-.12,.145,dark);ear.scale.set(1,1,.9);cyl(receiver,x,.005,-.12,.12,.13,.04,brass);}const cordPoints=Array.from({length:81},(_,i)=>v(.45+.04*Math.sin(i*.9),.1-i*.008,-.1+.04*Math.cos(i*.9)));mesh(phone,new T.TubeGeometry(new T.CatmullRomCurve3(cordPoints),100,.016,6,false),black);
 const butler=group('butler',-.36,1.76,-3.56);
 const upperBody=new T.Group();upperBody.name='butler-idle-body';butler.add(upperBody);
 const torso=cyl(upperBody,0,-.35,0,.33,.44,1.22,dark);torso.scale.z=.65;
 const shirt=box(upperBody,0,-.24,.266,.29,.73,.03,ivory);shirt.rotation.x=-.11;
 const arms:T.Group[]=[],legs:T.Group[]=[],sleeves:T.Mesh[]=[],forearms:T.Mesh[]=[],gloves:T.Mesh[]=[];
 const knees:T.Group[]=[],feet:T.Mesh[]=[];
 for(const x of [-1,1]){
  const arm=new T.Group();arm.name=x===1?'butler-wave-arm':'butler-left-arm';arm.position.set(x*.31,.10,0);upperBody.add(arm);arms.push(arm);
  sleeves.push(cyl(arm,0,0,0,.115,.10,1,dark));
  forearms.push(cyl(arm,0,0,0,.10,.079,1,dark));
  const glove=ball(arm,0,0,0,.115,ivory);glove.name='butler-glove';gloves.push(glove);
  const leg=new T.Group();leg.position.set(x*.21,-.77,0);butler.add(leg);legs.push(leg);
  rod(leg,v(0,0,0),v(0,-.43,0),.125,dark);
  const knee=new T.Group();knee.position.y=-.43;leg.add(knee);knees.push(knee);
  rod(knee,v(0,0,0),v(0,-.43,0),.12,dark);
  const ankle=new T.Group();ankle.position.y=-.43;knee.add(ankle);
  feet.push(rounded(ankle,0,-.046,.075,.24,.14,.38,black,.045));
  const bow=mesh(upperBody,new T.ConeGeometry(.1,.15,3),red,x*.073,.02,.28);bow.rotation.z=x*Math.PI/2;
 }
 cyl(upperBody,0,.32,0,.115,.13,.24,skin);
 const butlerHead=new T.Group();butlerHead.position.y=.32;butlerHead.name='butler-idle-head';upperBody.add(butlerHead);
 const head=ball(butlerHead,0,.34,0,.28,skin);head.scale.y=1.25;
 const hair=ball(butlerHead,0,.52,-.04,.28,silver);hair.scale.set(1,.65,.85);
 const eyes=[-.1,.1].map(x=>ball(butlerHead,x,.36,.252,.025,black));
 eyes[0].name='butler-eye';
 const nose=ball(butlerHead,0,.27,.275,.045,skin);nose.scale.y=1.4;
 rod(butlerHead,v(-.08,.16,.25),v(.08,.16,.25),.012,dark);
 const radioShelf=group('idle-radio',0,.42,0);
 const radio=new T.Group();radio.name='radio';radio.position.y=.175;radioShelf.add(radio);
 rounded(radio,0,0,0,.63,.32,.16,walnut,.035);
 for(let i=0;i<6;i++)box(radio,-.23+i*.046,0,.09,.018,.21,.02,brass);
 box(radio,.16,.06,.092,.18,.047,.02,ivory);
 const tuningDial=ball(radio,.16,-.059,.093,.055,black);
 box(tuningDial,0,.025,.048,.013,.036,.012,ivory);
 rod(radio,v(.21,.14,0),v(.35,.43,0),.009,silver);
 const shelfProps=[
  {name:'newspaper',object:newspaper,grip:v(0,.55,0)},
  {name:'camera',object:digicam,grip:v(0,0,0)},
  {name:'model-rocket',object:rocket,grip:v(0,-.08,0)},
  {name:'gameboy',object:device,grip:v(0,-.10,0)},
  {name:'radio',object:radio,grip:v(0,0,0)},
 ];
 butler.userData.shelfProps=shelfProps;
 const handAnchor=new T.Group();handAnchor.name='butler-hand-anchor';upperBody.add(handAnchor);
 butler.userData.handAnchor=handAnchor;
 const origin=v(0,0,0),up=v(0,1,0),elbow=v(0,0,0),bend=v(0,0,0),axis=v(0,0,0);
 const hand=v(0,0,0),rightHand=v(0,0,0),segment=v(0,0,0),target=v(0,0,0);
 function boneBetween(bone:T.Mesh,a:T.Vector3,b:T.Vector3){
  segment.subVectors(b,a);
  bone.scale.y=segment.length();
  bone.position.copy(a).lerp(b,.5);
  bone.quaternion.setFromUnitVectors(up,segment.normalize());
 }
 function poseArm(index:number,point:T.Vector3){
  const arm=arms[index],side=index*2-1;
  hand.subVectors(point,arm.position).clampLength(.01,.86);
  axis.copy(hand).normalize();
  // Two equal arm segments meet at an outward, lowered elbow.
  bend.set(side*.7,-.7,-.45).addScaledVector(axis,-bend.dot(axis)).normalize();
  elbow.copy(hand).multiplyScalar(.5).addScaledVector(bend,Math.sqrt(Math.max(0,.43**2-hand.lengthSq()/4)));
  boneBetween(sleeves[index],origin,elbow);
  boneBetween(forearms[index],elbow,hand);
  gloves[index].position.copy(hand);
 }
 function centerAnchor(){
  handAnchor.position.copy(gloves[0].position).applyQuaternion(arms[0].quaternion).add(arms[0].position);
  rightHand.copy(gloves[1].position).applyQuaternion(arms[1].quaternion).add(arms[1].position);
  handAnchor.position.lerp(rightHand,.5);
 }
 function restingArms(){
  for(let i=0;i<2;i++)poseArm(i,target.set((i*2-1)*.49,-.68,.12));
 }
 function resetUpperBody(){
  flashLens.emissiveIntensity=0;
  upperBody.position.set(0,0,0);upperBody.rotation.set(0,0,0);
  butlerHead.rotation.set(0,0,0);handAnchor.rotation.set(0,0,0);
  for(const arm of arms)arm.rotation.set(0,0,0);
  for(const eye of eyes)eye.scale.y=1;
 }
 function poseHands(x:number,y:number,z:number,spread:number,tap=0){
  for(let i=0;i<2;i++){
   const side=i*2-1;
   poseArm(i,target.set(x+side*spread,y+side*tap,z));
  }
  centerAnchor();
 }
 butler.userData.poseReach=(localPoint:T.Vector3)=>{
  resetUpperBody();
  poseHands(localPoint.x,localPoint.y,localPoint.z,.105);
  butlerHead.rotation.x=T.MathUtils.clamp((.55-localPoint.y)*.24,-.25,.45);
  butlerHead.rotation.y=T.MathUtils.clamp(localPoint.x*.35,-.32,.32);
 };
 butler.userData.poseActivity=(name:string,seconds:number)=>{
  resetUpperBody();
  const sway=Math.sin(seconds*2.1),tap=Math.sin(seconds*8);
  switch(name){
   case 'camera': {
    const shutter=Math.max(0,1-Math.abs(seconds-1.9)/.15);
    flashLens.emissiveIntensity=shutter*2;
    poseHands(.045*sway,.56-.018*shutter,.52,.245,.024*shutter);
    handAnchor.rotation.y=.14*sway;butlerHead.rotation.y=.14*sway;
    break;
   }
   case 'model-rocket':
    poseHands(.28*sway,.22+.18*Math.cos(seconds*2.1),.56,.14);
    handAnchor.rotation.z=-.42*sway;butlerHead.rotation.y=.25*sway;
    break;
   case 'gameboy':
    poseHands(0,.04,.51,.21,.022*tap);
    handAnchor.rotation.x=-1.98;butlerHead.rotation.x=.32;
    break;
   case 'radio':
    poseHands(.06,.16,.5,.23,.022*tap);
    tuningDial.rotation.z=.9*Math.sin(seconds*3);
    butlerHead.rotation.z=.09*sway;butlerHead.rotation.x=.22;
    break;
   default:
    poseHands(0,.05,.52,.54);
    handAnchor.rotation.x=-.12;butlerHead.rotation.y=.12*sway;butlerHead.rotation.x=.23;
  }
 };
 butler.userData.updateIdle=(time:number,motion:boolean)=>{
  resetUpperBody();restingArms();
  const t=motion?time/1000:0;
  upperBody.position.y=.018*(1-Math.cos(t*1.65));
  butlerHead.rotation.y=.09*Math.sin(t*.82);
  const blink=Math.max(0,1-Math.abs((t%5.7)-2.7)/.105);
  for(const eye of eyes)eye.scale.y=1-.94*blink;
  centerAnchor();
 };
 // Bend both segments equally so lowering the hips keeps the ankles on the floor.
 butler.userData.poseCrouch=(drop:number)=>{
  const angle=Math.acos(T.MathUtils.clamp(1-drop/.86,0,1));
  for(let i=0;i<legs.length;i++){
   legs[i].rotation.x=-angle;knees[i].rotation.x=2*angle;
   feet[i].parent!.rotation.x=-angle;
  }
 };
 butler.userData.updateWalk=(time:number,stride:number,climb:boolean,sliding=false)=>{
  resetUpperBody();restingArms();
  const step=Math.sin(time*(climb?.011:.012))*stride;
  for(let i=0;i<2;i++){
   const phase=(i===0?1:-1)*step;
   if(sliding)poseArm(i,target.set(0,-.12+(i===0?-.16:.16),.58));
   arms[i].rotation.x=sliding?0:(climb?-1.72*stride:0)-phase*(climb?.55:.38);
   arms[i].rotation.z=(i===0?-1:1)*(climb?.13*stride:0);
   knees[i].rotation.x=0;feet[i].parent!.rotation.x=0;
   legs[i].rotation.x=phase*(climb?.72:.46);
   legs[i].position.y=-.77+Math.max(0,phase)*(climb?.24:.06);
  }
  centerAnchor();
 };
 butler.userData.updateIdle(0,false);
 const lamp=group('lamp',.94,1.76,-2.54);cyl(lamp,0,-.49,0,.27,.32,.065,brass);cyl(lamp,0,-.14,0,.027,.04,.7,brass);const shadeMaterial=mat('#d6c49a');shadeMaterial.side=T.DoubleSide;mesh(lamp,new T.CylinderGeometry(.27,.49,.52,40,1,true),shadeMaterial,0,.37,0);for(const y of [.11,.63]){const rim=mesh(lamp,new T.TorusGeometry(y===.11?.49:.27,.015,8,40),brass,0,y,0);rim.rotation.x=Math.PI/2;}const glow=mat('#fff0c4');glow.emissive=new T.Color('#ffc679');glow.emissiveIntensity=1.5;ball(lamp,0,.29,0,.095,glow);rod(lamp,v(.13,.2,0),v(.13,-.03,0),.008,brass);ball(lamp,.13,-.045,0,.024,brass);lamp.userData.switchPosition=v(.13,-.045,0);lamp.userData.bulb=glow;
 const parked=ladderFrame(ladderTrack.parked);
 const ladder=group('ladder',parked.x,2.48,parked.z);
 const rollerY=ladderTrack.height+ladderTrack.tubeRadius+ladderTrack.rollerRadius-ladder.position.y;
 const wheelRadius=.105,wheelY=-.02+wheelRadius-ladder.position.y;
 for(const x of [-ladderTrack.halfSpan,ladderTrack.halfSpan]){
  const rail=box(ladder,x,0,0,.065,4.65,.12,walnut);rail.rotation.x=-.085;
  const strip=box(ladder,x,0,.07,.018,4.65,.012,brass);strip.rotation.x=rail.rotation.x;
  // The wheels rest on the floor beneath the parked ladder.
  const wheel=cyl(ladder,x,wheelY,.20,wheelRadius,wheelRadius,.07,black,24);wheel.rotation.x=Math.PI/2;wheel.name='ladder-wheel';
  const hub=cyl(ladder,x,wheelY,.20,.035,.035,.08,brass);hub.rotation.x=Math.PI/2;
  rod(ladder,v(x,wheelY,.20),v(x,-2.23,.19),.022,brass);
  rod(ladder,v(x,2.22,-.18),v(x,rollerY,ladderTrack.rollerZ),.035,brass);
  const roller=cyl(ladder,x,rollerY,ladderTrack.rollerZ,ladderTrack.rollerRadius,ladderTrack.rollerRadius,.084,brass);
  roller.rotation.x=Math.PI/2;
  roller.name='ladder-track-roller';
 }
 for(let i=0;i<10;i++){const y=-2.1+i*.45;box(ladder,0,y,-y*.085,.64,.065,.21,walnut);box(ladder,0,y+.037,-y*.085+.06,.58,.009,.055,brass);}
 return items;
}
