import * as T from 'three';
import type { RoomId } from './portfolioRoomConfig';
import { addEngineeringEnvironment } from './engineeringEnvironment';
import { addEngineeringExhibits } from './engineeringExhibits';
import { buildPhotographyEnvironment } from './photographyEnvironment';
import { buildPhotographyExhibits,photoExhibits } from './photographyExhibits';
import { enhanceBusinessArchitecture } from './businessArchitecture';
export const ownPhotos={
 gallery:photoExhibits.map(p=>p.url),
 brand:['/instagram/curated/DZGeb-jNb_s.webp','/instagram/curated/DaX1fHWjro4.webp','/instagram/curated/DalBI6toBeB.webp','/publications/mercury-hackutd.webp','/projects/cometrocketry_utd-profile.jpg'],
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
 const black=mat(0x23282a,.24),silver=mat(0xbac7c8,.65,.35);
 const table=(name:string,x:number,z:number,w:number,d:number,top:T.Material,base:T.Material,h=1.5)=>{const g=group(name,x,0,z);box('table surface',0,h,0,w,.18,d,top,g);for(const xx of [-w/2+.23,w/2-.23])for(const zz of [-d/2+.22,d/2-.22])box('table leg',xx,h/2,zz,.18,h,.18,base,g);return g;};
 if(id==='engineering'){
  addEngineeringEnvironment(scene,geo,mats,textures);
  label('THE WORKSHOP','DESIGN  /  PROTOTYPE  /  MAKE',0,5.36,-5.62,5.9,.74,'#253f4b','#e2f1e9');
  const metal=mat(0x9ab1b3,.38);
  for(const x of [-6.7,6.7]){box('wall shelving',x,1.63,-4.1,1.45,2.95,1.3,trim);for(let i=0;i<4;i++)box('metal storage bin',x,.5+i*.6,-3.4,1.23,.47,.40,metal)}
  addEngineeringExhibits({scene,hits,geo,mats,textures,loadPhoto,labels});
 }
 if(id==='photography'){
  buildPhotographyEnvironment({scene,geo,mats,textures,labels});
  buildPhotographyExhibits({scene,geo,mats,textures,hits,loadPhoto,labels});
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
  frame('brand showcase 1',ownPhotos.brand[0],-4.75,3.7,-5.43,1.57,2.1,'business-sly',0x493d2f);
  frame('brand showcase 2',ownPhotos.brand[1],-2.5,3.7,-5.45,1.57,2.1,'business-flova',0x493d2f);
  frame('brand showcase 3',ownPhotos.brand[2],2.2,3.8,-5.72,2.4,1.60,'business-eboost',0x493d2f);
  const board=group('creative business case board',5.25,3.62,-5.72);
  attach(label('20+ BRANDS','Commercial photography',0,.53,.05,3.10,1.03,'#f1ead9','#354f45',board),'business-media');
  attach(label('30+ ORDERS','Custom 3D-printing service',0,-.56,.05,3.10,1.03,'#f1ead9','#354f45',board),'business-printing');
  const desk=table('creative agency desk',-.7,-1.4,5.3,2.4,oak,navy);
  box('drawer unit',-1.9,.65,.05,1.15,1.22,1.75,navy,desk);
  const monitor=group('campaign workstation exhibit',-.6,2.22,-1.8);
  box('monitor panel',0,.21,0,1.85,1.17,.13,black,monitor);label('MCGOWEN MEDIA','Creative projects',0,.21,.08,1.67,.98,'#263c41','#f4ecdf',monitor);box('monitor stand',0,-.50,0,.15,.42,.21,silver,monitor);attach(monitor,'business-media');
  box('keyboard',-.1,1.63,.62,1.15,.08,.42,black,desk);box('notebook',1.75,1.63,.32,.65,.05,.80,cream,desk);
  const chair=group('agency chair',-.7,0,.25);box('chair seat',0,.84,0,1.22,.22,1.17,green,chair);box('chair back',0,1.44,.46,1.23,1.00,.22,green,chair);
  const table2=table('client meeting table',4.4,1.4,3.1,1.95,cream,navy,1.28);
  label('MEDIA AT UTD','Marketing & communication',0,1.20,1.01,2.55,.25,'#344c50','#fff6dc',table2);attach(table2,'business-campus');
  frame('mercury editorial proof',ownPhotos.brand[3],3.65,1.82,1.45,1.05,.70,'business-mercury',0x493d2f);
  frame('comet marketing portfolio',ownPhotos.brand[4],5.0,1.82,1.45,.66,.66,'business-aiaa',0x493d2f);
  for(const x of [-3.7,0,3.7]){box('linear pendant light',x,5.88,-1.0,2.6,.11,.38,black);box('warm light diffuser',x,5.8,-1,2.48,.04,.28,cream);spot(x,5.73,-.95,x,1.6,-2,0xffe9ce,45);}
 }
 if(id==='business')enhanceBusinessArchitecture({scene,geo,mats,textures});
 return {scene,hits,geo,mats,textures};
}
