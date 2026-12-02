import { createRecordVisit } from './butlerRecordVisit';
import { createShelfRoutine, type Rig } from './butlerShelfRoutine';
import { recommendations } from './recommendations';
import {followerRatingsPreferenceEvent} from './instagramLedger';
import { musicAlbums, subscribeMusicAlbums, fetchMusicFeed, publishMusicAlbums } from './musicData';
import type { RoomSound } from './audio';
import {loadStats} from './InstagramStats';
import {roomLedger} from './roomLedger';
import {followerCurve} from './followerHistory';
import type {Stats} from './InstagramStats';
import * as T from 'three';
import { bookcase, buildLibraryShelves, shelfBays, shelfLevels, shelfPoint } from './libraryShelves';
import { createButlerTour } from './butlerTour';
import {createRoomObjects} from './roomObjects3D';
import { addCurvedWall, addLuxuryDetails, ceilingHeight, createTurntable, fireplaceWall } from './luxuryRoom';
import { createFireplace } from './Fireplace';
import { loadInstagramSnapshot } from './instagramMedia';
import { pickRoomItem } from './roomHitTargets';
import { blendLight, createLightingTransition } from './roomLighting';
import type { LightingWeights } from './roomLighting';
import { advanceRoomView, clampRoomPitch, clampRoomYaw, getRoomCameraFraming, roomMotionEnabled, roomRestPitch } from './roomCamera';
type State={motion:boolean;playing:boolean;soundEnabled?:boolean;lighting:string;covered?:boolean};
const svg=(body:string,w=320,h=240)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
export function createPaperRoom(host:HTMLElement,state:()=>State,hover:(id:string|null)=>void,activate:(id:string)=>void,sound:(effect:RoomSound)=>void=()=>{}){
 const renderer=new T.WebGLRenderer({antialias:true});renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor('#252d28');host.appendChild(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.1,60);camera.position.set(0,1.65,0);camera.rotation.order='YXZ';camera.rotation.x=roomRestPitch;
 const textures:T.Texture[]=[],materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],paperTints:T.MeshBasicMaterial[]=[];
 let disposed=false,needsRender=true,needsPick=true,needsHighlight=true,sceneChanged=true;
 const refreshScene=()=>{needsRender=needsPick=needsHighlight=sceneChanged=true;};
 const texture=(markup:string)=>{const canvas=document.createElement('canvas');canvas.width=768;canvas.height=576;const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);const img=new Image();img.onload=()=>{if(disposed)return;const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0,canvas.width,canvas.height);tex.userData.hitPixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;tex.needsUpdate=true;refreshScene();};img.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;return tex;};
 const material=(color:string)=>{const m=new T.MeshLambertMaterial({color});materials.push(m);return m;};
 const wood=material('#61432f'),edge=material('#362a22'),wall=material('#354b40'),paper=material('#c9ba95'),ink=material('#303e36'),rug=material('#77534d');
 const millwork=material('#503829'),brassTrim=material('#ad8955');
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent:T.Object3D=scene){const geo=new T.BoxGeometry(w,h,d);geometries.push(geo);const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
 const items=new Map<string,T.Group>();
 function card(id:string,markup:string,x:number,y:number,z:number,w:number,h:number){const g=new T.Group();g.position.set(x,y,z);g.userData.id=id;g.userData.paper=true;const m=new T.MeshBasicMaterial({map:texture(markup),transparent:true,side:T.DoubleSide,depthWrite:false});materials.push(m);paperTints.push(m);const geo=new T.PlaneGeometry(w,h);geometries.push(geo);const mesh=new T.Mesh(geo,m);g.add(mesh);scene.add(g);items.set(id,g);return g;}
 // Full room, seen at eye height.
 box(0,-.12,0,14,.2,28,wood);
 for(const z of [-5,13])box(0,ceilingHeight/2,z,14,ceilingHeight,.18,wall);
 for(const x of [-7,7])box(x,ceilingHeight/2,4,.18,ceilingHeight,18,wall);
 addCurvedWall(scene,{geometries,materials},wall);
 for(let x=-7;x<7;x+=.7)box(x,.001,0,.018,.008,27,edge);
 const weave=document.createElement('canvas');weave.width=weave.height=32;
 const yarn=weave.getContext('2d')!;
 yarn.fillStyle='#f9f4eb';yarn.fillRect(0,0,32,32);
 for(let i=0;i<32;i+=4){
  yarn.fillStyle='#ebe3d9';yarn.fillRect(i,0,1,32);yarn.fillRect(0,i,32,1);
  yarn.fillStyle='#fffaf2';yarn.fillRect(i+1,0,1,32);yarn.fillRect(0,i+1,32,1);
 }
 const rugWeave=new T.CanvasTexture(weave);rugWeave.colorSpace=T.SRGBColorSpace;
 rugWeave.wrapS=rugWeave.wrapT=T.RepeatWrapping;rugWeave.repeat.set(23,36);
 rugWeave.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 textures.push(rugWeave);
 const wovenRug=rug.clone();wovenRug.map=rugWeave;materials.push(wovenRug);
 box(0,.012,4,7,.018,11,wovenRug);for(const x of [-3.3,3.3])box(x,.025,4,.045,.012,10.6,paper);
 for(const z of [-1.3,9.3])box(0,.025,z,6.6,.012,.045,paper);
 const fireplace=createFireplace(scene,{geometries,materials});
 const luxury=addLuxuryDetails(scene,{geometries,materials});
 // The recommendation frame fits the recessed panel above the fireplace.
 const letter=new T.Group();letter.name='Framed recommendation letter';letter.position.set(fireplaceWall.x,3.83,fireplaceWall.z+.41);letter.scale.setScalar(.81);scene.add(letter);
 const letterCanvas=document.createElement('canvas');letterCanvas.width=900;letterCanvas.height=1200;
 const pen=letterCanvas.getContext('2d')!;
 pen.fillStyle='#eee5cf';pen.fillRect(0,0,900,1200);
 pen.strokeStyle='#b79a67';pen.lineWidth=2;pen.strokeRect(38,38,824,1124);
 pen.fillStyle='#303e36';pen.font='20px serif';pen.fillText('MCGOWEN MEDIA',80,105);
 pen.font='italic 46px Georgia';pen.fillText('Letters of',80,186);pen.fillText('recommendation',80,242);
 let lineY=320;
 for(const item of recommendations){
  pen.font='20px Georgia';
  if(item.rating){pen.fillText(item.rating,80,lineY);lineY+=28;}
  const paragraphs=(item.quote?'“'+item.text+'”':item.text).split('\n\n');
  for(const paragraph of paragraphs){
   let line='';
   for(const word of paragraph.split(' ')){const next=line?line+' '+word:word;if(pen.measureText(next).width>740){pen.fillText(line,80,lineY);lineY+=28;line=word;}else line=next;}
   pen.fillText(line,80,lineY);lineY+=40;
  }
  pen.font='bold 20px Georgia';pen.fillText(item.name,80,lineY);lineY+=26;
  pen.font='18px Georgia';pen.fillText(item.brand,80,lineY);lineY+=50;
 }
 const letterTexture=new T.CanvasTexture(letterCanvas);letterTexture.colorSpace=T.SRGBColorSpace;letterTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(letterTexture);
 const letterMaterial=new T.MeshLambertMaterial({map:letterTexture});materials.push(letterMaterial);
 box(0,0,0,1.85,2.45,.10,edge,letter);
 box(0,0,.061,1.65,2.25,.025,letterMaterial,letter);
 for(const x of [-.9,.9])box(x,0,.07,.10,2.5,.12,wood,letter);
 for(const y of [-1.2,1.2])box(0,y,.07,1.9,.10,.12,wood,letter);
 for(const x of [-.83,.83])box(x,0,.094,.018,2.27,.035,brassTrim,letter);
 for(const y of [-1.13,1.13])box(0,y,.094,1.67,.018,.035,brassTrim,letter);
 letter.userData.id='recommendations';items.set('recommendations',letter);
 // Two straight cabinets share their plinth and shelf levels with the curved bay.
 const books=buildLibraryShelves(scene,geometries,box,{wood,millwork,trim:brassTrim,backing:material('#494139')});
 const bookColors=['#576351','#774940','#756344','#3d555b','#8b7855','#4d414d'].map(material);
 for(let row=0;row<2;row++)for(const start of [-2.30,-1.04,.14,1.30]){
  let x=start;
  for(let spine=0;spine<5;spine++){
   const width=.115+((row*5+spine*3)%6)*.021,height=.40+((row*3+spine*5)%7)*.063;
   const y=shelfLevels[row]+.07+height/2;
   box(x+width/2,y,-.25,width,height,.39,bookColors[(row*2+spine)%bookColors.length],books);
   box(x+width/2,y+height*.31,-.049,width*.69,.019,.008,brassTrim,books);
   x+=width+.027+(spine===4?.105:0);
  }
 }
 const shelfDiffuser=new T.MeshStandardMaterial({color:'#c0a780',emissive:'#ffd79d',emissiveIntensity:0,roughness:.74});
 materials.push(shelfDiffuser);
 const displayLights:T.SpotLight[]=[];
 for(let bay=0;bay<3;bay++)for(const y of [5.055,3.455]){
  const lip=shelfPoint(bay,0,y,-.025);
  const housing=box(lip.x,lip.y,lip.z,.75,.056,.12,brassTrim);
  housing.rotation.y=shelfBays[bay].yaw;
  const diffuser=box(lip.x,lip.y-.032,lip.z,.65,.015,.08,shelfDiffuser);
  diffuser.rotation.y=shelfBays[bay].yaw;
  const light=new T.SpotLight('#ffdcab',0,2.35,.83,.9,2);
  light.position.copy(shelfPoint(bay,0,y-.06,.15));
  light.target.position.copy(shelfPoint(bay,0,y-1.25,-.39));
  displayLights.push(light);
  scene.add(light,light.target);
 }
 box(fireplaceWall.x,4.95,fireplaceWall.z+.455,.86,.06,.23,brassTrim);
 box(fireplaceWall.x,4.913,fireplaceWall.z+.48,.75,.018,.14,shelfDiffuser);
 const pictureLight=new T.SpotLight('#ffdcab',0,2.35,.71,.88,2);
 pictureLight.position.set(fireplaceWall.x,4.895,fireplaceWall.z+.76);
 pictureLight.target.position.set(fireplaceWall.x,3.82,fireplaceWall.z+.46);
 scene.add(pictureLight,pictureLight.target);
 const modeled=createRoomObjects(scene,{geometries,materials,textures});
 function placeItem(item:T.Group,bay:number,across:number,forward:number){
  item.position.copy(shelfPoint(bay,across,item.position.y,forward));
  item.rotation.y+=shelfBays[bay].yaw;
 }
 for(const [id,bay,forward] of [['photography',0,-.11],['published',0,-.10],['clothbound-book',1,-.20],['about',1,-.23],['engineering',1,-.10],['favorites',2,-.25]] as const)
  placeItem(modeled.get(id)!,bay,0,forward);
 modeled.get('engineering')!.scale.setScalar(.87);
 const radio=modeled.get('idle-radio')!;radio.position.y=2.02;placeItem(radio,2,1.01,-.16);
 modeled.forEach((group,id)=>items.set(id,group));
 const receiver=modeled.get('receiver')!;
 const receiverRestY=receiver.position.y;
 // The graphs are actual raised strokes, separate from the printed ledger face.
 const board=card('stats',svg(''),0,4.22,0,2.08,1.42);
 placeItem(board,2,0,-.20);
 // Rest the frame on the shelf with breathing room above and beside it.
 board.scale.setScalar(.8);
 const boardMaterial=(board.children[0] as T.Mesh).material as T.MeshBasicMaterial;
 box(0,0,-.07,2.1,1.44,.13,wood,board);for(const x of [-1.04,1.04])box(x,0,.02,.055,1.47,.14,paper,board);for(const y of [-.72,.72])box(0,y,.02,2.12,.055,.14,paper,board);
 const graphLayer=new T.Group();graphLayer.name='raised-ledger-graphs';graphLayer.position.z=.025;board.add(graphLayer);
 const graphInk=new T.MeshBasicMaterial({color:'#385347'}),exportInk=new T.MeshBasicMaterial({color:'#90724a'});
 materials.push(graphInk,exportInk);
 let boardStats:Stats|undefined;
 const renderBoard=(stats?:Stats)=>{
  boardStats=stats;
  const data=roomLedger(stats);
  for(const child of [...graphLayer.children]){const geometry=(child as T.Mesh).geometry;geometry.dispose();const index=geometries.indexOf(geometry);if(index>=0)geometries.splice(index,1);graphLayer.remove(child);}
  const drawPath=(path:T.CurvePath<T.Vector3>,color:T.Material)=>{
   if(!path.curves.length)return;
   const geometry=new T.TubeGeometry(path,Math.max(2,path.curves.length*4),.009,5,false);
   geometries.push(geometry);graphLayer.add(new T.Mesh(geometry,color));
  };
  const strokes=(points:T.Vector3[],color:T.Material)=>{const path=new T.CurvePath<T.Vector3>();for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));drawPath(path,color);};
  data.rows.forEach((row,index)=>{
   const floor=.11-index*.38;
   strokes([new T.Vector3(-.87,floor,0),new T.Vector3(.87,floor,0)],exportInk);
   if(!row.points.length)return;
   const first=Date.parse(row.points[0].date),span=Math.max(1,Date.parse(row.points.at(-1)!.date)-first),max=Math.max(1,...row.points.map(point=>point.count));
   const vertex=(time:number,count:number)=>new T.Vector3(-.87+(time-first)/span*1.74,floor+count/max*.19,0);
   if(row.label==='Followers'){
    const estimate=new T.CurvePath<T.Vector3>(),recorded=new T.CurvePath<T.Vector3>();
    for(const part of followerCurve(row.points)){
     const step=(part.end-part.start)/3;
     const path=part.from.source==='export'?estimate:recorded;
     path.add(new T.CubicBezierCurve3(
      vertex(part.start,part.from.count),vertex(part.start+step,part.control1),
      vertex(part.end-step,part.control2),vertex(part.end,part.point.count),
     ));
    }
    drawPath(estimate,exportInk);
    drawPath(recorded,graphInk);
    return;
   }
   const sample=row.points.filter((_,i)=>i===0||i===row.points.length-1||i%Math.max(1,Math.floor(row.points.length/40))===0);
   strokes(sample.map(point=>vertex(Date.parse(point.date),point.count)),graphInk);
  });
  const labels=data.rows.map((row,index)=>{const label=row.label==='Followers'?`Follows${row.archived?'':' · live'}`:`${row.label} · ${row.archived?'dated archive':'current archive'}`;return `<text x="27" y="${64+index*64}" fill="#34443e" font-size="13">${label}</text><text x="293" y="${64+index*64}" fill="#34443e" text-anchor="end" font-size="15">${row.count.toLocaleString()}</text>`;}).join('');
  const old=boardMaterial.map;boardMaterial.map=texture(svg(`<rect x="8" y="8" width="304" height="224" fill="#ded3b5" stroke="#8b6945" stroke-width="12"/><text x="27" y="33" fill="#34443e" font-family="serif" font-size="17">THE SOCIAL LEDGER</text>${labels}`));
  if(old){old.dispose();const index=textures.indexOf(old);if(index>=0)textures.splice(index,1);}boardMaterial.needsUpdate=true;refreshScene();
 };
 renderBoard();
 const refreshRatingPreference=()=>{if(!disposed)renderBoard(boardStats);};
 window.addEventListener(followerRatingsPreferenceEvent,refreshRatingPreference);
 const updateBoard=async()=>{try{const stats=await loadStats();if(!disposed)renderBoard(stats);}catch{/* Keep the dated graphs visible when the live source is unavailable. */}};
 const refreshBoard=()=>{if(!document.hidden)void updateBoard();};window.addEventListener('focus',refreshBoard);document.addEventListener('visibilitychange',refreshBoard);queueMicrotask(refreshBoard);const statsTimer=setInterval(refreshBoard,60000);
 // Record sleeves share the lower straight bay with verified album artwork.
 const records=new T.Group(),recordBays:T.Group[]=[];records.userData.id='music';records.userData.highlightObjects=recordBays;scene.add(records);items.set('music',records);
 const recordFaces:{face:T.Mesh;fallback:T.Group;material:T.MeshLambertMaterial;source?:string;version:number}[]=[];
 {
  const recordBay=new T.Group();placeItem(recordBay,2,0,.15);records.add(recordBay);recordBays.push(recordBay);
  for(let j=0;j<9;j++){const sleeve=box(-.88+j*.085,.96,-.40,.055,1.04,.68,[ink,rug,paper][j%3],recordBay);sleeve.rotation.z=-.08;}
  const front=box(.35,1,-.19,1.03,1.03,.055,edge,recordBay);
  const faceMaterial=new T.MeshLambertMaterial({color:'#ffffff'});materials.push(faceMaterial);
  const face=box(0,0,.037,.94,.94,.015,faceMaterial,front);face.visible=false;
  const fallback=new T.Group();recordBay.add(fallback);
  box(.35,1,-.152,.94,.94,.015,paper,fallback);
  const vinylGeo=new T.CylinderGeometry(.34,.34,.018,48);geometries.push(vinylGeo);const vinyl=new T.Mesh(vinylGeo,ink);vinyl.rotation.x=Math.PI/2;vinyl.position.set(.35,1,-.13);fallback.add(vinyl);
  const labelGeo=new T.CylinderGeometry(.105,.105,.02,32);geometries.push(labelGeo);const label=new T.Mesh(labelGeo,rug);label.rotation.x=Math.PI/2;label.position.set(.35,1,-.11);fallback.add(label);
  recordFaces.push({face,fallback,material:faceMaterial,version:0});
 }
 const releaseRecordTexture=(map:T.Texture|null)=>{if(map){map.dispose();const index=textures.indexOf(map);if(index>=0)textures.splice(index,1);}};
 const updateRecords=()=>recordFaces.forEach((slot,index)=>{
  const source=musicAlbums[index]?.cover;if(slot.source===source)return;
  slot.source=source;const version=++slot.version;slot.face.visible=false;slot.fallback.visible=true;
  releaseRecordTexture(slot.material.map);slot.material.map=null;slot.material.needsUpdate=true;refreshScene();
  if(!source)return;
  new T.TextureLoader().load(source,art=>{
   if(disposed||slot.version!==version){art.dispose();return;}
   art.colorSpace=T.SRGBColorSpace;textures.push(art);slot.material.map=art;slot.material.needsUpdate=true;slot.face.visible=true;slot.fallback.visible=false;refreshScene();
  },undefined,()=>{/* Keep the record sleeve visible if artwork fails. */});
 });
 const unsubscribeRecords=subscribeMusicAlbums(updateRecords);
 let musicRequest:AbortController|undefined;
 const refreshRecords=async()=>{
  if(document.hidden||document.querySelector('.section-music'))return;
  musicRequest?.abort();const operation=new AbortController();musicRequest=operation;
  const timeout=setTimeout(()=>operation.abort(),12000);
  try{const feed=await fetchMusicFeed(operation.signal);if(!disposed&&musicRequest===operation)publishMusicAlbums(feed.albums);}
  catch{if(!disposed&&musicRequest===operation)publishMusicAlbums([]);}
  finally{clearTimeout(timeout);}
 };
 queueMicrotask(()=>{if(!disposed){updateRecords();void refreshRecords();}});
 const refreshRecordVisibility=()=>{if(!document.hidden)void refreshRecords();};
 window.addEventListener('focus',refreshRecordVisibility);document.addEventListener('visibilitychange',refreshRecordVisibility);
 const musicTimer=setInterval(()=>void refreshRecords(),60000);
 // The shorter writing desk leaves a clear aisle between the displays and bookcase.
 box(-.30,1.16,-2.55,3.6,.16,1.2,wood);
 box(-.30,.59,-2.02,3.43,1.09,.17,millwork);
 box(-.30,.08,-1.98,3.52,.16,.24,edge);
 box(-.30,1.024,-1.93,3.48,.048,.052,brassTrim);
 for(const x of [-1.83,1.23])box(x,.57,-2.57,.16,1.08,1.04,millwork);
 for(const x of [-1.39,-.30,.79]){
  box(x,.55,-1.918,.95,.69,.04,edge);
  box(x,.55,-1.892,.84,.58,.028,wood);
 }
 const turntable=createTurntable(scene,{geometries,materials});
 turntable.body.position.y=.59;
 placeItem(turntable.body,0,0,-.17);
 turntable.body.scale.setScalar(.76);items.set('record',turntable.body);
 const notes=card('notes',svg('<text x="90" y="140" fill="#e4d3a4" font-size="90">&#9834;</text>'),0,1.2,0,1.2,.8);
 placeItem(notes,0,0,.17);
 notes.visible=false;
 const railZ=bookcase.ladderZ-.23,railY=5.29;
 const trackGeometry=new T.CylinderGeometry(.042,.042,bookcase.railEnd-bookcase.railStart,20);
 geometries.push(trackGeometry);
 const track=new T.Mesh(trackGeometry,brassTrim);track.rotation.z=Math.PI/2;
 track.position.set((bookcase.railEnd+bookcase.railStart)/2,railY,railZ);scene.add(track);
 for(const x of [bookcase.railStart,-2.8,bookcase.railEnd]){
  box(x,railY,-4.18,.15,.14,.07,brassTrim);
  box(x,railY,(railZ-4.18)/2,.075,.07,railZ+4.18,brassTrim);
 }
 let pickup:number|null=null;

 function photoInFrame(id:string,src:string,x:number,_y:number,w:number,h:number,_angle:number){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);const context=canvas.getContext('2d')!;context.fillStyle='#30251f';context.fillRect(0,0,canvas.width,canvas.height);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(tex);
  const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});materials.push(m);const geometry=new T.PlaneGeometry(w,h);geometries.push(geometry);const photo=new T.Mesh(geometry,m);photo.position.set(0,0,.097);const mounts=items.get(id)?.userData.photoMounts as T.Group[]|undefined;const mount=mounts?.[id==='favorites'&&x>0?1:0];if(mount)photo.scale.setScalar(mount.userData.photoScale??1);(mount??items.get(id))?.add(photo);
  refreshScene();
  const image=new Image();image.onload=()=>{if(disposed)return;const scale=Math.max(canvas.width/image.width,canvas.height/image.height),iw=image.width*scale,ih=image.height*scale;context.drawImage(image,(canvas.width-iw)/2,(canvas.height-ih)/2,iw,ih);tex.needsUpdate=true;needsRender=true;};image.src=src;
 }
 loadInstagramSnapshot().then(snapshot=>{if(disposed)return;const source=(id:string)=>snapshot.posts.find(p=>p.id===id)?.image.src;const first=source('18151133245558753'),second=source('18117687656072162');if(first)photoInFrame('favorites',first,-.386,-.006,.601,.7,Math.PI/45);if(second)photoInFrame('favorites',second,.4,-.177,.538,.49,-Math.PI/45);}).catch(()=>{});
 photoInFrame('about','/instagram/profile.jpg',0,-.05,.93,.93,-Math.PI/45);
 const ambient=new T.HemisphereLight('#eee3c8','#3b2920',2.4);scene.add(ambient);const sun=new T.DirectionalLight('#ffe0ad',1.4);sun.position.set(-4,7,5);scene.add(sun);
 const bulb=modeled.get('lamp')?.userData.bulb as T.MeshStandardMaterial|undefined;
 const lampLight=new T.PointLight('#ffd89c',2,7,2);lampLight.position.set(.94,2.13,-2.54);scene.add(lampLight);
 const ray=new T.Raycaster(),pointer=new T.Vector2();let focus:string|null=null,over:ReturnType<typeof pickRoomItem>=null,yaw=0,pitch=roomRestPitch,targetYaw=0,targetPitch=roomRestPitch,down:{id:number;x:number;y:number;yaw:number;pitch:number;scale:number}|null=null,moved=false,previousFrame:number|null=null,motionTime=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lighting=createLightingTransition(state().lighting);
 const palette=(day:string,lamp:string,dark:string)=>[new T.Color(day),new T.Color(lamp),new T.Color(dark)] as const;
 const ambientColors=palette('#eee3c8','#eee3c8','#ff3730'),sunColors=palette('#ffe0ad','#ffe0ad','#ff241c'),paperColors=palette('#ffffff','#ffe8c5','#e56e63'),backgroundColors=palette('#889381','#394238','#292329');
 const paperColor=new T.Color(),backgroundColor=new T.Color();
 const blendColor=(out:T.Color,colors:readonly T.Color[],weights:LightingWeights)=>out.setRGB(blendLight(weights,colors[0].r,colors[1].r,colors[2].r),blendLight(weights,colors[0].g,colors[1].g,colors[2].g),blendLight(weights,colors[0].b,colors[1].b,colors[2].b));
 const contentTargets=new Set(['photography','about','favorites','published','engineering','stats','music','shelf-books','recommendations','butler','contact','receiver','lamp','ladder','record']);
 const butler=modeled.get('butler')!;
 const routine=createShelfRoutine(butler,butler.userData as Rig,name=>{
  const bay=name==='radio'?2:name==='gameboy'||name==='model-rocket'?1:0;
  const yaw=shelfBays[bay].yaw;
  return new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 });
 const waypoint=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const floor=butler.position.y;
 const approach=2.31,aisle=-1.12,climbFace=Math.PI,ladderX=bookcase.ladderX,ladderZ=bookcase.ladderZ+.26;
 const tour=createButlerTour(butler,[
  {point:waypoint(-.36,floor,-3.95),face:Math.PI/2},
  {point:waypoint(ladderX+.59,floor,-3.95),face:Math.PI/2},
  {point:waypoint(ladderX+.49,floor,ladderZ-.17),face:-Math.PI/2},
  {point:waypoint(bookcase.exhibitX+.49,floor,ladderZ-.17),face:-Math.PI/2,slideTo:bookcase.exhibitX},
  {point:waypoint(bookcase.exhibitX,floor,ladderZ),face:climbFace},
  {point:waypoint(bookcase.exhibitX,floor+2.24,ladderZ-.17),face:climbFace,climb:true,pause:800,exhibit:shelfPoint(2,0,4.22,-.20)},
  {point:waypoint(bookcase.exhibitX,floor,ladderZ),face:climbFace,climb:true},
  {point:waypoint(bookcase.exhibitX+.49,floor,ladderZ-.17),face:-Math.PI/2},
  {point:waypoint(ladderX+.49,floor,ladderZ-.17),face:-Math.PI/2,slideTo:ladderX},
  {point:waypoint(approach,floor,aisle),face:-Math.PI/2},
  {point:waypoint(-2.48,floor,aisle),face:-Math.PI/2},
  ...([
   [2,.35,4.22], [2,-.33,2.48], [2,-.53,1.02],
   [1,.45,3.98], [1,.14,2.53], [1,-.34,2.64], [1,-.46,1.02],
   [0,.46,4.05], [0,.05,2.66], [0,-.48,.72],
  ] as const).map(([bay,across,height])=>({
   point:shelfPoint(bay,across,floor,.96),
   face:shelfBays[bay].yaw+Math.PI,
   pause:610,
   exhibit:shelfPoint(bay,across,height,-.10),
  })),
  {point:waypoint(-2.30,floor,aisle),face:Math.PI/2},
  {point:waypoint(approach,floor,aisle),face:Math.PI},
  {point:waypoint(ladderX+.59,floor,-3.95),face:-Math.PI/2},
  {point:waypoint(-.36,floor,-3.95),face:0},
 ],butler.userData.updateWalk,modeled.get('ladder'));
 const recordVisit=createRecordVisit(butler,butler.userData as Rig,shelfPoint(0,0,floor,.42),shelfBays[0].yaw+Math.PI,turntable.grip,turntable.lid);
 const soundOn=()=>state().soundEnabled??state().playing;
 recordVisit.settle(soundOn());
 const interactiveItems=new Map([...items].filter(([id])=>contentTargets.has(id)));
 const aliases=(id:string)=>id==='butler'||id==='receiver'?'contact':id==='shelf-books'?'music':id;
 scene.updateMatrixWorld(true);
 let lastPointer:{clientX:number;clientY:number}|null=null;
 const variants=new WeakMap<T.Material,T.Material>();
 const highlighted=new Map<T.Mesh,T.Material>();
 const gold=new T.Color('#ffc57a').multiplyScalar(.15),paperGlow=new T.Color().setRGB(1.55,1.31,1.03);
 function updateHighlight(){
  for(const [mesh,material] of highlighted)mesh.material=material;
  highlighted.clear();
  const selected=focus?items.get(focus):undefined;
  const parts:T.Object3D[]=over?[over.part]:selected?(selected.userData.highlightObjects??[selected]):[];
  for(const part of parts)part.traverse(object=>{
   if(!(object instanceof T.Mesh)||Array.isArray(object.material))return;
   const material=object.material;
   if(!(material instanceof T.MeshStandardMaterial||material instanceof T.MeshLambertMaterial||material instanceof T.MeshBasicMaterial))return;
   let variant=variants.get(material) as typeof material|undefined;
   if(!variant){
    variant=material.clone();
    variants.set(material,variant);
    materials.push(variant);
   }
   if(variant.map!==material.map)variant.needsUpdate=true;
   variant.copy(material);
   if(variant instanceof T.MeshBasicMaterial)variant.color.multiply(paperGlow);
   else{variant.emissive.multiplyScalar(variant.emissiveIntensity).add(gold);variant.emissiveIntensity=1;}
   highlighted.set(object,material);
   object.material=variant;
  });
  host.dataset.highlighted=over?.id||focus||'';
  needsHighlight=false;
 }
 function pick(e:{clientX:number;clientY:number}){
  const r=renderer.domElement.getBoundingClientRect();
  if(!r.width||!r.height||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;
  if(sceneChanged){scene.updateMatrixWorld();sceneChanged=false;}
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  camera.updateMatrixWorld();ray.setFromCamera(pointer,camera);
  const hit=pickRoomItem(ray,scene,interactiveItems);
  return hit?.id==='ladder'&&!roomMotionEnabled(state().motion,reduced.matches,!document.hidden)?null:hit;
 }
 const setHover=(hit:ReturnType<typeof pickRoomItem>)=>{
  if(hit?.part===over?.part)return;
  const previous=over?.id;
  over=hit;needsRender=needsHighlight=true;
  if(hit?.id===previous)return;
  if(hit?.id==='butler'&&roomMotionEnabled(state().motion,reduced.matches,!document.hidden))sound('ring');
  hover(hit?aliases(hit.id):null);
  renderer.domElement.style.cursor=hit?'pointer':'grab';
 };
 function action(raw:string){
  const id=aliases(raw),motion=roomMotionEnabled(state().motion,reduced.matches,!document.hidden);
  if(id==='record'){
   const open=!soundOn();
   if(motion){
    if(recordVisit.phase==='idle'){
     const position=butler.position.clone(),heading=butler.rotation.y;
     routine.reset();tour.cancel(motionTime);
     butler.position.copy(position);butler.rotation.y=heading;
    }
    recordVisit.request(motionTime,open);
   }else recordVisit.settle(open);
   activate('ambience');refreshScene();return;
  }
  if(id==='ladder'){if(motion){recordVisit.settle(soundOn());routine.reset();tour.start(motionTime);}return;}
  if(id==='contact'){if(pickup!==null)return;sound('ring');sound('pickup');if(motion){pickup=motionTime;return;}}activate(id);
 }
 const press=(e:PointerEvent)=>{
  if(e.button!==0||down)return;
  if(e.pointerType==='touch'){lastPointer=null;setHover(null);}
  const shortSide=Math.max(1,Math.min(host.clientWidth,host.clientHeight));
  down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,pitch:targetPitch,scale:Math.PI*.7/shortSide};
  moved=false;
  renderer.domElement.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent)=>{
  if(down&&e.pointerId!==down.id)return;
  lastPointer=e.pointerType==='touch'?null:{clientX:e.clientX,clientY:e.clientY};
  if(!down){needsPick=!!lastPointer;return;}
  const dx=e.clientX-down.x,dy=e.clientY-down.y;
  if(!moved&&Math.hypot(dx,dy)<=6)return;
  moved=true;
  if(focus){focus=null;hover(null);needsRender=needsHighlight=true;}
  setHover(null);
  renderer.domElement.style.cursor='grabbing';
  targetYaw=clampRoomYaw(down.yaw-dx*down.scale);
  targetPitch=clampRoomPitch(down.pitch+dy*down.scale);
 };
 const release=(e:PointerEvent)=>{
  if(down?.id!==e.pointerId)return;
  down=null;
  renderer.domElement.style.cursor=over?'pointer':'grab';
  needsPick=!!lastPointer;
  if(!moved){const hit=pick(e);if(hit)action(hit.id);}
 };
 const leave=()=>{lastPointer=null;setHover(null);};
 const cancel=(e:PointerEvent)=>{if(down?.id===e.pointerId){down=null;leave();renderer.domElement.style.cursor='grab';}};
 renderer.domElement.addEventListener('pointerdown',press);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('lostpointercapture',cancel);
 const resize=()=>{
  const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1),aspect=w/h;
  const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(2_500_000/(w*h)));
  renderer.setDrawingBufferSize(w,h,ratio);
  camera.aspect=aspect;
  const framing=getRoomCameraFraming(aspect);
  camera.fov=framing.fov;camera.position.z=framing.z;camera.updateProjectionMatrix();
  refreshScene();
 };
 const observer=new ResizeObserver(resize);observer.observe(host);resize();

 let previousState:State|undefined,wasMoving=false;
 renderer.setAnimationLoop(time=>{
  if(disposed)return;
  const s=state();
  if(document.hidden||s.covered){previousFrame=null;return;}
  const elapsed=previousFrame===null?0:Math.min(Math.max((time-previousFrame)/1000,0),.05);
  previousFrame=time;
  const motion=roomMotionEnabled(s.motion,reduced.matches,true);
  if(motion)motionTime+=elapsed*1000;
  const t=motionTime/1000;
  const view=advanceRoomView({yaw,pitch},{yaw:targetYaw,pitch:targetPitch},elapsed,motion);
  const nextYaw=Math.abs(view.yaw-targetYaw)<.0001?targetYaw:view.yaw;
  const nextPitch=Math.abs(view.pitch-targetPitch)<.0001?targetPitch:view.pitch;
  if(nextYaw!==yaw||nextPitch!==pitch){
   yaw=nextYaw;pitch=nextPitch;camera.rotation.set(pitch,-yaw,0);
   needsPick=needsRender=true;
  }
  if(needsPick&&lastPointer&&!down){
   if(focus){focus=null;hover(null);needsRender=needsHighlight=true;}
   setHover(pick(lastPointer));
   needsPick=false;
  }
  const stateChanged=previousState?.lighting!==s.lighting||previousState?.playing!==s.playing||previousState?.soundEnabled!==s.soundEnabled||wasMoving!==motion;
  if(!motion&&!needsRender&&!stateChanged)return;
  previousState=s;wasMoving=motion;needsRender=false;
  if(needsHighlight)updateHighlight();
  const active=over?.id||focus;
  receiver.position.y=receiverRestY;
  receiver.rotation.z=0;
  fireplace.update(motionTime,motion);
  turntable.update(motionTime,s.playing,motion);
  modeled.get('engineering')?.userData.updateScreen?.(motionTime,motion);
  if(!motion||recordVisit.phase==='idle')recordVisit.settle(s.soundEnabled??s.playing);
  recordVisit.update(motionTime);
  const tourState=recordVisit.phase!=='idle'?'record-'+recordVisit.phase:tour.update(motionTime,motion,pickup===null&&!routine.busy);
  if(tourState==='idle'){
   if(motion&&pickup===null)routine.update(motionTime);
   else {routine.reset();butler.userData.updateIdle(0,false);}

  }
  if(host.dataset.butlerTour!==tourState)host.dataset.butlerTour=tourState;
  notes.visible=s.playing;notes.position.y=1.2+(motion?(t%2)*.15:0);
  if(pickup!==null&&!motion){pickup=null;activate('contact');}
  else if(pickup!==null){const p=Math.min((motionTime-pickup)/650,1);receiver.position.y+=p*.4;receiver.rotation.z=p*.28;if(p===1){pickup=null;activate('contact');}}
  else if(motion&&active==='butler')receiver.rotation.z=Math.sin(t*22)*.025;
  const light=lighting.update(s.lighting,motionTime,motion);blendColor(ambient.color,ambientColors,light);blendColor(sun.color,sunColors,light);ambient.intensity=blendLight(light,2.8,1.8,.7);sun.intensity=blendLight(light,1.6,1,.3);
  const displayIntensity=blendLight(light,2.4,4.6,0);
  displayLights.forEach(lamp=>{lamp.intensity=displayIntensity;});
  pictureLight.intensity=displayIntensity*.65;
  shelfDiffuser.emissiveIntensity=blendLight(light,.46,1.15,0);
  // Tint only the illustrated cards; actual photographs retain their source colors.
  blendColor(paperColor,paperColors,light);paperTints.forEach(material=>material.color.copy(paperColor));renderer.setClearColor(blendColor(backgroundColor,backgroundColors,light));luxury.update(light,t);lampLight.intensity=blendLight(light,.4,4.2,0);if(bulb)bulb.emissiveIntensity=blendLight(light,.4,1.5,0);renderer.render(scene,camera);
 });
 return{activate:action,focus:(id:string|null)=>{if(id==='contact'&&roomMotionEnabled(state().motion,reduced.matches,!document.hidden))sound('ring');focus=id==='contact'?'butler':id;lastPointer=null;over=null;needsRender=needsHighlight=true;renderer.domElement.style.cursor='grab';hover(id);},look:(delta:number)=>{targetYaw=clampRoomYaw(targetYaw+delta);},reset:()=>{targetYaw=0;targetPitch=roomRestPitch;},dispose:()=>{disposed=true;unsubscribeRecords();musicRequest?.abort();clearInterval(musicTimer);window.removeEventListener('focus',refreshRecordVisibility);document.removeEventListener('visibilitychange',refreshRecordVisibility);clearInterval(statsTimer);window.removeEventListener(followerRatingsPreferenceEvent,refreshRatingPreference);window.removeEventListener('focus',refreshBoard);document.removeEventListener('visibilitychange',refreshBoard);renderer.setAnimationLoop(null);observer.disconnect();renderer.domElement.removeEventListener('pointerdown',press);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',release);renderer.domElement.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('pointercancel',cancel);renderer.domElement.removeEventListener('lostpointercapture',cancel);textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());scene.traverse(object=>{if(object instanceof T.InstancedMesh)object.dispose();});renderer.dispose();renderer.domElement.remove();}};
}
