import * as T from 'three';

export const photoExhibits = [
 {id:'night', title:'After dark',subtitle:'Street photography', alt:'Neon lights reflect in a city canal at night',url:'/instagram/curated/DVvxzPWDThf.webp',width:1440,height:960,source:'https://www.instagram.com/p/DVvxzPWDThf/',x:-4.65,y:3.65,z:-5.68,size:3.32,angle:0},
 {id:'concert',title:'The blue hour',subtitle:'glaive · Echo Lounge, Dallas',alt:'glaive performs beneath the stage lighting at Echo Lounge in Dallas',url:'/instagram/media/18445901032130297.webp',width:1200,height:1600,source:'https://www.instagram.com/p/DfHiOM8G7Jn/',x:0,y:3.59,z:-5.68,size:2.16,angle:0},
 {id:'waterfront',title:'Along the water',subtitle:'Travel photography',alt:'Stone buildings beside turbulent turquoise water beneath a dramatic sky',url:'/instagram/curated/DbCwPkxjTL0.webp',width:1080,height:720,source:'https://www.instagram.com/p/DbCwPkxjTL0/',x:4.65,y:3.65,z:-5.68,size:3.32,angle:0},
 {id:'wildlife',title:'In the branches',subtitle:'Wildlife photography',alt:'A bird resting among crossing branches',url:'/instagram/curated/DbvrBR1IA7R.webp',width:1080,height:1440,source:'https://www.instagram.com/p/DbvrBR1IA7R/',x:-7.54,y:3.68,z:-1.95,size:2.10,angle:Math.PI/2},
 {id:'light',title:'Beneath the surface',subtitle:'Nature photography',alt:'A golden fish silhouetted against dark water and rays of light',url:'/instagram/curated/DY8YYQjjYy0.webp',width:1536,height:837,source:'https://www.instagram.com/p/DY8YYQjjYy0/',x:7.54,y:3.68,z:-1.95,size:3.28,angle:-Math.PI/2},
 {id:'automotive',title:'In motion',subtitle:'Automotive photography',alt:'A bright green sports car on a sunlit street',url:'/instagram/curated/DX5Ub9wDT0H.webp',width:1440,height:960,source:'https://www.instagram.com/p/DX5Ub9wDT0H/',x:7.54,y:3.68,z:1.82,size:3.25,angle:-Math.PI/2}
] as const;
export const cameraTarget='photo-exhibit:camera';
export const photoTarget=(id:string)=>'photo-exhibit:'+id;
export const isPhotographyExhibit=(target:string)=>target===cameraTarget||photoExhibits.some(p=>photoTarget(p.id)===target);
export const photoExhibitName=(target:string)=>target===cameraTarget?'The camera kit':photoExhibits.find(p=>photoTarget(p.id)===target)?.title;
export const photographyExhibitButtons=[
 {name:'Explore the prints',target:photoTarget('night')},
 {name:'Concert photography',target:photoTarget('concert')},
 {name:'Camera kit',target:cameraTarget},
 {name:'Personal favorites',target:'favorite-posts'}
] as const;

export type PhotographyBuild = {scene:T.Scene;geo:T.BufferGeometry[];mats:T.Material[];textures:T.Texture[];hits:T.Object3D[];loadPhoto?:(url:string,mat:T.MeshBasicMaterial)=>void;labels?:boolean};
export function buildPhotographyExhibits({scene,geo,mats,textures,hits,loadPhoto,labels=true}:PhotographyBuild){
 const material=(color:number,roughness=.65,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});mats.push(m);return m};
 const black=material(0x171b20,.44,.23),blackMetal=material(0x2a3037,.30,.55),rubber=material(0x212326,.91),matboard=material(0xe9e3d6,.86),brass=material(0xbda17b,.40,.63),plinthMat=material(0x393b3d,.64),foot=material(0x111417,.69),glass=material(0x1e5365,.18,.68),innerGlass=material(0x304b6e,.14,.60),red=material(0x9e332b,.38,.2);
 const group=(name:string,x:number,y:number,z:number,parent:T.Object3D=scene)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g};
 function mesh(name:string,geometry:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,p:T.Object3D){const o=new T.Mesh(geometry,m);o.name=name;o.position.set(x,y,z);p.add(o);geo.push(geometry);return o}
 const box=(name:string,w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D)=>mesh(name,new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const cylinder=(name:string,r1:number,r2:number,h:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D,radial=32)=>mesh(name,new T.CylinderGeometry(r1,r2,h,radial),m,x,y,z,p);
 function frontCylinder(name:string,r1:number,r2:number,h:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D){const o=cylinder(name,r1,r2,h,m,x,y,z,p);o.rotation.x=Math.PI/2;return o}
 function mark(g:T.Object3D,target:string){g.userData.exhibit=target;hits.push(g)}
 function plaque(title:string,sub:string,w:number,h:number,x:number,y:number,z:number,p:T.Object3D){
  const m=new T.MeshBasicMaterial({color:0xece4d2,toneMapped:false});mats.push(m);
  if(labels&&typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=1536;c.height=384;const ctx=c.getContext('2d');
   if(ctx){ctx.fillStyle='#eae5d8';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#5b5449';ctx.fillRect(0,0,16,c.height);ctx.textAlign='left';ctx.fillStyle='#1d2429';ctx.font='bold 124px Georgia';ctx.fillText(title,72,145,1392);ctx.fillStyle='#4c5357';ctx.font='500 62px sans-serif';ctx.fillText(sub,76,265,1380);ctx.fillStyle='#73614b';ctx.font='500 40px sans-serif';ctx.fillText('OWEN MCGOWAN  •  SELECT TO EXPLORE',76,337,1380);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;textures.push(tex);m.map=tex;m.color.set(0xffffff)}
  }
  return box('gallery caption — '+title,w,h,.022,m,x,y,z,p);
 }
 for(const print of photoExhibits){
  const w=print.size,h=w*print.height/print.width;
  const g=group('framed '+print.id,print.x,print.y,print.z);g.rotation.y=print.angle;
  const edge=.075,mat=.12,z=.13;
  box('shadow-box back',w+2*(edge+mat),h+2*(edge+mat),.16,foot,0,0,0,g);
  box('museum mat',w+mat*2,h+mat*2,.019,matboard,0,0,.088,g);
  for(const a of [-1,1]){box('frame vertical',edge,h+2*(edge+mat),.15,blackMetal,a*(w/2+mat+edge/2),0,.07,g);box('frame horizontal',w+2*mat,edge,.15,blackMetal,0,a*(h/2+mat+edge/2),.07,g)}
  const m=new T.MeshBasicMaterial({color:0xc7c5be,toneMapped:false});mats.push(m);
  const pic=box('owner photograph',w,h,.009,m,0,0,z,g);pic.userData.source=print.url;pic.userData.nativeAspect=print.width/print.height;loadPhoto?.(print.url,m);
  plaque(print.title,print.subtitle,Math.min(w+.14,2.76),.44,0,-h/2-.48,.105,g);mark(g,photoTarget(print.id));
 }
 // Camera case is a stylized physical display, not a manufacturer CAD model.
 const pedestal=group('camera display plinth',3.8,0,-.65);
 box('plinth body',1.8,1.01,1.60,plinthMat,0,.505,0,pedestal);box('plinth recessed base',1.70,.12,1.51,foot,0,.065,0,pedestal);box('brushed display top',1.88,.055,1.67,brass,0,1.038,0,pedestal);
 const cam=group('camera equipment exhibit',0,1.52,-.03,pedestal);cam.rotation.y=-.32;
 box('mirrorless camera body',1.23,.64,.38,black,0,0,0,cam);box('front body face',1.22,.55,.075,rubber,0,-.02,.219,cam);box('deep hand grip',.40,.66,.50,rubber,.47,-.01,.15,cam);
 box('viewfinder prism',.43,.26,.42,black,-.08,.435,-.025,cam);box('viewfinder eyecup',.22,.13,.095,rubber,-.08,.40,-.274,cam);
 box('hotshoe rails',.23,.03,.18,blackMetal,-.08,.58,-.02,cam);
 cylinder('mode dial',.14,.14,.06,blackMetal,-.43,.34,.065,cam);cylinder('shutter dial',.11,.11,.045,blackMetal,.44,.33,.18,cam);cylinder('shutter button',.055,.055,.04,brass,.44,.38,.18,cam);cylinder('record button',.035,.035,.022,red,.28,.33,-.10,cam);
 frontCylinder('lens mount',.34,.34,.125,blackMetal,-.10,-.02,.23,cam);
 frontCylinder('zoom barrel',.32,.32,.43,black,-.10,-.02,.50,cam);
 frontCylinder('focus ring',.344,.344,.12,rubber,-.10,-.02,.59,cam);
 frontCylinder('zoom ring',.327,.327,.11,rubber,-.10,-.02,.79,cam);
 frontCylinder('lens bell',.34,.36,.16,blackMetal,-.10,-.02,.95,cam);
 for(let i=0;i<28;i++){const a=i*Math.PI/14;const rib=box('focus grip rib',.013,.011,.11,blackMetal,-.10+Math.cos(a)*.346,-.02+Math.sin(a)*.346,.59,cam);rib.rotation.z=a}
 frontCylinder('front lens retaining ring',.35,.35,.035,foot,-.10,-.02,1.045,cam);
 frontCylinder('optical front element',.278,.278,.027,glass,-.10,-.02,1.07,cam);
 frontCylinder('optical interior reflection',.155,.155,.007,innerGlass,-.13,.018,1.093,cam);
 plaque('The camera kit','Sony α7 III · selected lenses',1.62,.43,0,.71,.827,pedestal);
 mark(pedestal,cameraTarget);
}
