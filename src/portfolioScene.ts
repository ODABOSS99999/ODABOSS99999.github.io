import * as T from 'three';
import type { RoomId } from './portfolioRoomConfig';
export const ownPhotos={
 gallery:['/instagram/curated/DVvxzPWDThf.webp','/instagram/curated/DbvrBR1IA7R.webp','/instagram/curated/DbCwPkxjTL0.webp','/instagram/curated/DY8YYQjjYy0.webp','/instagram/curated/DX5Ub9wDT0H.webp'],
 brand:['/instagram/curated/DZGeb-jNb_s.webp','/instagram/curated/DaX1fHWjro4.webp','/instagram/curated/DalBI6toBeB.webp'],
 projects:['/projects/gameboy-learntobot-reel.jpg','/projects/science-fair.webp','/projects/cprintabl3-profile.jpg']
};
const palettes={
 engineering:{wall:0x566c70,side:0x34434a,floor:0x53585a,ceiling:0x879498,trim:0x26383f},
 photography:{wall:0x292b30,side:0x171b21,floor:0x362e28,ceiling:0x1b1b1e,trim:0x14181b},
 business:{wall:0xd9d1bc,side:0xacb8ac,floor:0x8c715b,ceiling:0xe7e1d4,trim:0x43534c}
};
export function buildPortfolioScene(id:RoomId, loadPhoto?:(url:string, mat:T.MeshBasicMaterial)=>void,labels=true){
 const scene=new T.Scene();scene.name=id+'-room';
 const p=palettes[id];
 scene.background=new T.Color(p.side);scene.fog=new T.Fog(p.side,25,43);
 const geo: T.BufferGeometry[]=[];const mats:T.Material[]=[];const textures:T.Texture[]=[];const hits:T.Object3D[]=[];
 const mat=(c:number,metalness=0,roughness=.75)=>{const m=new T.MeshStandardMaterial({color:c,metalness,roughness});mats.push(m);return m;};
 const add=(name:string,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene)=>{geo.push(g);const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;};
 const box=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,parent:T.Object3D=scene)=>add(name,new T.BoxGeometry(w,h,d),m,x,y,z,parent);
 const cyl=(name:string,x:number,y:number,z:number,r:number,h:number,m:T.Material,parent:T.Object3D=scene)=>add(name,new T.CylinderGeometry(r,r,h,32),m,x,y,z,parent);
 const attach=(obj:T.Object3D,target:string)=>{obj.userData.exhibit=target;hits.push(obj);return obj};
 const group=(name:string,x:number,y:number,z:number)=>{const o=new T.Group();o.name=name;o.position.set(x,y,z);scene.add(o);return o};
 const label=(title:string,subtitle:string,x:number,y:number,z:number,w:number,h:number,bg:string,fg:string,parent:T.Object3D=scene)=>{
  const c=document.createElement('canvas');c.width=Math.max(512,Math.min(3072,Math.round(512*w/h)));c.height=512;const context=labels?c.getContext('2d'):null;
  const m=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});mats.push(m);if(context){context.fillStyle=bg;context.fillRect(0,0,c.width,c.height);context.fillStyle=fg;context.textAlign='center';context.font='600 116px sans-serif';context.fillText(title,c.width/2,229,c.width*.90);context.font='400 60px sans-serif';context.fillText(subtitle,c.width/2,345,c.width*.88);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.push(t);m.map=t;}
  return box('sign:'+title,x,y,z,w,h,.018,m,parent);
 };
 const frame=(name:string,url:string,x:number,y:number,z:number,w:number,h:number,target:string,fr:number=0x2a221d,angle=0)=>{
  const g=group(name,x,y,z);g.rotation.y=angle;box('frame',0,0,0,w+.20,h+.20,.13,mat(fr),g);box('mat board',0,0,.08,w+.10,h+.10,.015,mat(0xf5ead5),g);
  const photoMat=new T.MeshBasicMaterial({color:0xd0c8b8,toneMapped:false});mats.push(photoMat);const photo=box('owner photograph',0,0,.095,w,h,.012,photoMat,g);photo.userData.source=url;loadPhoto?.(url,photoMat);attach(g,target);return g;
 };
 const wall=mat(p.wall),side=mat(p.side),floor=mat(p.floor),trim=mat(p.trim,.22),ceiling=mat(p.ceiling);
 box('room floor',0,-.16,2,15.6,.32,21,floor);box('rear wall',0,3.25,-5.9,15.6,6.5,.25,wall);
 box('left wall',-7.8,3.25,2,.24,6.5,16,side);box('right wall',7.8,3.25,2,.24,6.5,16,side);box('ceiling',0,6.55,1,15.6,.18,16,ceiling);
 for(const x of [-7.55,7.55])box('wall plinth',x,.14,0,.22,.28,12,trim);
 box('back plinth',0,.14,-5.7,15.5,.28,.18,trim);
 scene.add(new T.HemisphereLight(0xfff6e9,id==='photography'?0x302936:0x4b544c,id==='photography'?2.05:2.5));
 const fill=new T.DirectionalLight(0xfff5e6,2.1);fill.position.set(2,6,8);scene.add(fill);
 function spot(x:number,y:number,z:number,tx:number,ty:number,tz:number,color:number=0xfff1d3,intensity=42){const l=new T.SpotLight(color,intensity,20,.58,.65,1.5);l.position.set(x,y,z);l.target.position.set(tx,ty,tz);scene.add(l,l.target)}
 const black=mat(0x23282a,.24),silver=mat(0xbac7c8,.65,.35),bright=mat(0xeeeeef);
 const table=(name:string,x:number,z:number,w:number,d:number,top:T.Material,base:T.Material,h=1.5)=>{const g=group(name,x,0,z);box('table surface',0,h,0,w,.18,d,top,g);for(const xx of [-w/2+.23,w/2-.23])for(const zz of [-d/2+.22,d/2-.22])box('table leg',xx,h/2,zz,.18,h,.18,base,g);return g;};
 if(id==='engineering'){
  for(let x=-7.2;x<=7.2;x+=1.2)box('industrial floor joint',x,.012,2,.018,.012,20,trim);
  for(let z=-5;z<=8;z+=2.5){box('ceiling beam',0,6.15,z,15.5,.25,.18,trim);box('LED industrial strip',0,5.99,z,5.1,.08,.13,bright)}
  const metal=mat(0x9ab1b3,.38),blue=mat(0x355c70),orange=mat(0xe58448),benchTop=mat(0xa27651);
  label('THE WORKSHOP','DESIGN  /  PROTOTYPE  /  MAKE',0,5.13,-5.72,5.9,.85,'#253f4b','#e2f1e9');
  frame('handheld-project-display',ownPhotos.projects[0],-4.7,3.68,-5.72,1.47,2.3,'project-gameboy',0x314957);
  frame('recycling-research-display',ownPhotos.projects[1],4.6,3.68,-5.72,1.73,2.3,'project-filament',0x314957);
  const blueprint=group('blueprint planning board',0,3.7,-5.61);box('blueprint board',0,0,0,4.8,2.0,.11,blue,blueprint);
  const pale=mat(0xa3cee0);
  for(let i=-5;i<=5;i++)box('blueprint vertical grid',i*.39,0,.065,.012,1.9,.009,pale,blueprint);
  for(let i=-3;i<=3;i++)box('blueprint horizontal grid',0,i*.26,.065,4.68,.012,.009,pale,blueprint);
  // Generic geometry study, not a technical weapon diagram.
  for(const x of [-.8,.8]){box('sketch square',x,0,.081,1.1,.8,.01,silver,blueprint);box('sketch inset',x,0,.094,.92,.62,.015,blue,blueprint);}
  label('IDEA → TEST','Civilian prototyping studies',0,-.70,.11,2.5,.42,'#355c70','#c9f0ed',blueprint);attach(blueprint,'project-filament');
  const bench=table('industrial workbench',-2.1,-1.85,4.85,1.85,benchTop,black);
  for(let i=0;i<4;i++)box('storage drawer',-.85,1.20-i*.27,.44,2.55,.24,.9,metal,bench);
  box('cutting mat',.95,1.61,.1,1.95,.025,1.34,mat(0x405c54),bench);
  const handheld=group('handheld prototype exhibit',-1.05,1.83,-1.45);
  box('handheld shell',0,0,0,.69,.15,.88,bright,handheld);box('screen inset',0,.085,-.18,.42,.014,.33,black,handheld);box('direction pad',-.15,.086,.2,.17,.019,.07,black,handheld);box('direction pad',-.15,.087,.2,.07,.019,.17,black,handheld);for(const x of [.14,.25])cyl('button',x,.09,.24,.052,.025,orange,handheld);attach(handheld,'project-gameboy');
  const printerTable=table('printer stand',3.6,-1.8,3.3,2.05,metal,black);
  const pr=group('civilian 3D printer exhibit',3.6,1.64,-1.85);
  box('printer platform',0,.06,0,2.17,.17,1.66,black,pr);
  for(const x of [-1.03,1.03])for(const z of [-.77,.77])box('printer frame upright',x,1.08,z,.11,2.11,.11,silver,pr);
  for(const z of [-.77,.77])box('printer top rail',0,2.12,z,2.17,.12,.12,silver,pr);
  for(const x of [-1.03,1.03])box('printer top rail',x,2.12,0,.12,.12,1.6,silver,pr);
  box('printer gantry',0,1.28,0,2.1,.12,.15,silver,pr);box('extruder housing',.2,1.16,.02,.42,.38,.36,orange,pr);
  cyl('sample printing bed',0,.21,0,.60,.06,metal,pr);cyl('civilian sample print',0,.43,0,.24,.37,orange,pr);attach(pr,'project-printing');
  label('3D PRINTING','Design exhibits',0,1.04,1.02,2.8,.34,'#222f36','#e6f1e7',printerTable);
  for(const x of [-6.7,6.7]){box('wall shelving',x,1.63,-4.1,1.45,2.95,1.3,trim);for(let i=0;i<4;i++)box('metal storage bin',x,.5+i*.6,-3.4,1.23,.47,.40,metal)}
  spot(-4.1,5.9,0,-2,1.6,-2,0xd9f3ff,50);spot(4.2,5.9,0,3.6,2.0,-2,0xe7f5ff,50);
 }
 if(id==='photography'){
  const brass=mat(0xb4986d,.35),white=mat(0xf6f1e2),blackFrame=0x111417;
  for(let x=-7.4;x<7.4;x+=.58)box('dark oak floor seam',x,.009,2,.013,.009,21,trim);
  for(const x of [-5,0,5]){box('gallery track',x,6.14,-1,.10,.12,8,black);for(const z of [-3.5,-1.2,1.0]){const o=cyl('track spotlight',x,5.92,z,.16,.30,black);o.rotation.z=.3;spot(x,5.77,z,x,3.6,-5.68,0xffefd7,37)}}
  label('THE GALLERY','MCGOWEN MEDIA  /  SELECTED WORK',0,5.25,-5.7,5.9,.76,'#24262b','#f4ecdf');
  frame('gallery-landscape',ownPhotos.gallery[0],-4.65,3.73,-5.72,2.72,1.82,'favorite-posts',blackFrame);
  frame('gallery-portrait',ownPhotos.gallery[1],-1.3,3.69,-5.72,1.78,2.38,'favorite-posts',blackFrame);
  frame('gallery-feature',ownPhotos.gallery[2],2.0,3.73,-5.72,2.88,1.92,'section-title',blackFrame);
  frame('gallery-right-wall',ownPhotos.gallery[3],7.60,3.52,-1.1,3.0,1.64,'favorite-posts',blackFrame,-Math.PI/2);
  frame('gallery-left-wall',ownPhotos.gallery[4],-7.60,3.52,-.7,3.0,2.0,'section-title',blackFrame,Math.PI/2);
  const plinth=group('camera lens display',4.2,0,-2);box('gallery plinth',0,.78,0,2.0,1.56,1.65,white,plinth);
  const camera=group('camera equipment exhibit',4.2,1.91,-1.95);
  box('camera body',0,0,0,1.13,.70,.47,black,camera);box('viewfinder housing',-.08,.45,-.03,.36,.22,.48,black,camera);
  for(const [z,r,h] of [[.45,.41,.48],[.78,.34,.30],[.99,.29,.25]]){const o=cyl('lens barrel',0,0,z,r,h,black,camera);o.rotation.x=Math.PI/2}
  const glass=cyl('front lens glass',0,0,1.13,.24,.02,mat(0x3b6977,.65,.16),camera);glass.rotation.x=Math.PI/2;attach(camera,'section-title');attach(plinth,'section-title');
  const seat=group('gallery bench',-1.4,0,1.75);box('bench top',0,.60,0,3.6,.28,1.1,mat(0x5c4735),seat);for(const x of [-1.35,1.35])box('bench leg',x,.28,0,.20,.54,.85,black,seat);
  for(const x of [-3.7,-1.2,2.2])spot(x,5.8,-3,x,3.5,-5.5,0xfff4e0,55);
  spot(4.8,5.8,0,4.2,1.8,-1.8,0xffe7c4,65);
  box('display wall lower band',0,.95,-5.64,15.5,.095,.08,brass);
 }
 if(id==='business'){
  const oak=mat(0x9c704c),navy=mat(0x344c50),cream=mat(0xf1ead9),green=mat(0x74927b);
  for(let x=-7.4;x<7.4;x+=.83)box('walnut floor seam',x,.009,2,.015,.009,21,trim);
  for(let x=-7.3;x<-3.0;x+=.31)box('walnut acoustic wall slat',x,3.26,-5.63,.17,5.96,.11,oak);
  label('THE STUDIO','CREATIVE BUSINESS  /  CLIENT WORK',.5,5.12,-5.67,5.9,.78,'#43534c','#fff7e7');
  const windowWall=group('architectural agency windows',7.62,3.6,-.95);windowWall.rotation.y=-Math.PI/2;
  const sky=mat(0x94b5ba);box('window sky',0,0,0,5.2,4.2,.13,sky,windowWall);
  for(let i=0;i<8;i++)box('abstract city silhouette',-2.2+i*.63,-1.25+(i%3)*.12,.08,.45,1.1+(i%3)*.4,.02,mat(0x72949b),windowWall);
  for(const x of [-2.6,0,2.6])box('window mullion',x,0,.11,.11,4.3,.14,navy,windowWall);
  for(const y of [-2.05,0,2.05])box('window mullion',0,y,.11,5.3,.10,.14,navy,windowWall);
  frame('brand showcase 1',ownPhotos.brand[0],-4.75,3.7,-5.43,1.57,2.1,'business-media',0x493d2f);
  frame('brand showcase 2',ownPhotos.brand[1],-2.5,3.7,-5.45,1.57,2.1,'business-media',0x493d2f);
  frame('brand showcase 3',ownPhotos.brand[2],2.2,3.8,-5.72,2.4,1.60,'business-media',0x493d2f);
  const board=group('creative business case board',5.1,3.62,-5.72);
  label('20+ BRANDS','Commercial photography',0,.53,.05,3.45,1.03,'#f1ead9','#354f45',board);
  label('30+ ORDERS','Custom 3D-printing service',0,-.56,.05,3.45,1.03,'#f1ead9','#354f45',board);attach(board,'business-printing');
  const desk=table('creative agency desk',-.7,-1.4,5.3,2.4,oak,navy);
  box('drawer unit',-1.9,.65,.05,1.15,1.22,1.75,navy,desk);
  const monitor=group('campaign workstation exhibit',-.6,2.22,-1.8);
  box('monitor panel',0,.21,0,1.85,1.17,.13,black,monitor);label('MCGOWEN MEDIA','Creative projects',0,.21,.08,1.67,.98,'#263c41','#f4ecdf',monitor);box('monitor stand',0,-.50,0,.15,.42,.21,silver,monitor);attach(monitor,'business-media');
  box('keyboard',-.1,1.63,.62,1.15,.08,.42,black,desk);box('notebook',1.75,1.63,.32,.65,.05,.80,cream,desk);
  const chair=group('agency chair',-.7,0,.25);box('chair seat',0,.84,0,1.22,.22,1.17,green,chair);box('chair back',0,1.44,.46,1.23,1.00,.22,green,chair);
  const table2=table('client meeting table',4.4,1.4,3.1,1.95,cream,navy,1.28);
  label('MEDIA AT UTD','Marketing & communication',0,1.51,-.3,2.55,.40,'#344c50','#fff6dc',table2);attach(table2,'business-campus');
  for(const x of [-3.7,0,3.7]){box('linear pendant light',x,5.88,-1.0,2.6,.11,.38,black);box('warm light diffuser',x,5.8,-1,2.48,.04,.28,cream);spot(x,5.73,-.95,x,1.6,-2,0xffe9ce,45);}
 }
 return {scene,hits,geo,mats,textures};
}
