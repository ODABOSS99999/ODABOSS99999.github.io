import { useEffect,useRef,useState } from 'react';
import * as T from 'three';
import { buildPortfolioScene } from './portfolioScene';
import { isPhotographyExhibit,photoExhibitName,photographyExhibitButtons } from './photographyExhibits';
import PhotographyExhibitDialog from './PhotographyExhibitDialog';
import { businessExhibitNames } from './BusinessExhibits';
import { roomDetails } from './portfolioRoomConfig';
import type { RoomId } from './portfolioRoomConfig';
import './immersiveRooms.css';

export default function PortfolioRoomViewer({room,openExhibit,covered,motion,playing,toggleAudio}:{room:RoomId;openExhibit:(target:string)=>void;covered:boolean;motion:boolean;playing:boolean;toggleAudio:()=>void}) {
 const [photoTarget,setPhotoTarget]=useState<string|null>(null);
 const routeExhibit=(target:string)=>{if(room==='photography'&&isPhotographyExhibit(target))setPhotoTarget(target);else openExhibit(target)};
 const host=useRef<HTMLDivElement>(null),open=useRef(routeExhibit);open.current=routeExhibit;
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[hover,setHover]=useState<string|undefined>();
 const coveredRef=useRef(covered);coveredRef.current=covered;
 const detail=roomDetails[room];
 useEffect(()=>{
  const container=host.current;if(!container)return;
  let disposed=false,renderer:T.WebGLRenderer|undefined,release=()=>{};
  setReady(false);setFailed(false);setHover(undefined);
  if(!window.WebGLRenderingContext){setFailed(true);return}
  try {
   renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');container.appendChild(canvas);
   const camera=new T.PerspectiveCamera(52,1,.1,55),loader=new T.TextureLoader(),loaded:T.Texture[]=[];
   const redraw=()=>{if(!disposed&&renderer)renderer.render(model.scene,camera)};
   const model=buildPortfolioScene(room,(url,material)=>{loader.load(url,t=>{if(disposed){t.dispose();return}t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer!.capabilities.getMaxAnisotropy());material.map=t;material.color.set(0xffffff);material.needsUpdate=true;loaded.push(t);redraw()},undefined,()=>{})});
   const ray=new T.Raycaster(),pointer=new T.Vector2(),target=new T.Vector3();let yaw=0,pitch=0;let drag:{id:number;x:number;y:number;yaw:number;pitch:number;move:boolean}|null=null;
   const place=()=>{const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight),portrait=w/h<.85;
    camera.aspect=w/h;camera.fov=portrait?60:50;camera.position.set(0,2.65,portrait?12.25+Math.min(1.25,Math.max(0,(.60-w/h)*5)):8.8);
    target.set(Math.sin(yaw)*12,2.52+pitch*5,-5.1);camera.lookAt(target);camera.updateProjectionMatrix();renderer!.setSize(w,h,false);redraw();
   };
   const pick=(e:PointerEvent)=>{const b=canvas.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const result=ray.intersectObjects(model.hits,true);for(const h of result){let o:T.Object3D|null=h.object;while(o&&!o.userData.exhibit)o=o.parent;if(o?.userData.exhibit)return String(o.userData.exhibit)}return undefined};
   const down=(e:PointerEvent)=>{if(coveredRef.current)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,move:false};canvas.setPointerCapture(e.pointerId)};
   const move=(e:PointerEvent)=>{if(coveredRef.current)return;if(drag&&drag.id===e.pointerId){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>7)drag.move=true;if(drag.move){yaw=Math.max(-.64,Math.min(.64,drag.yaw-dx*.0031));pitch=Math.max(-.18,Math.min(.18,drag.pitch+dy*.0015));place();setHover(undefined);return}}const hit=pick(e);canvas.style.cursor=hit?'pointer':'grab';setHover(hit)};
   const up=(e:PointerEvent)=>{if(!drag)return;const was=drag;drag=null;if(!was.move&&!coveredRef.current){const selected=pick(e);if(selected)open.current(selected)}};
   const leave=()=>{if(!drag)setHover(undefined)};
   const cancel=()=>{drag=null;setHover(undefined)};
   const lost=(e:Event)=>{e.preventDefault();setFailed(true);setReady(false)};
   const reset=()=>{yaw=0;pitch=0;place()};
   const observer=new ResizeObserver(place);observer.observe(container);
   canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('webglcontextlost',lost);container.addEventListener('reset-portfolio-view',reset);
   release=()=>{observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('webglcontextlost',lost);container.removeEventListener('reset-portfolio-view',reset);model.geo.forEach(g=>g.dispose());model.mats.forEach(m=>m.dispose());[...model.textures,...loaded].forEach(t=>t.dispose());renderer?.dispose();canvas.remove()};
   place();setReady(true);
  } catch {renderer?.dispose();setFailed(true);setReady(false)}
  return()=>{disposed=true;release()};
 },[room]);
 const exhibitName=(room==='photography'?photoExhibitName(hover??''):room==='business'?businessExhibitNames[hover??'']:undefined)??detail.exhibits.find(e=>e.target===hover)?.name;
 const exhibitButtons=room==='photography'?photographyExhibitButtons:detail.exhibits;
 return <section className={'immersive-portfolio-room immersive-'+room} aria-label={detail.name+' 3D room'} aria-hidden={covered?true:undefined} inert={covered} data-room={room} data-motion={motion?'enabled':'disabled'}>
  <div ref={host} className="immersive-canvas" data-rendered={ready?'true':'false'}/>
  <header className="immersive-heading"><p>ROOM {room==='engineering'?'01':room==='photography'?'02':'03'} · {detail.tag}</p><h1 tabIndex={-1} id="immersive-title">{detail.name}</h1><span>{detail.hint} Drag to look around.</span></header>
  {!failed&&!ready&&<p className="immersive-loading" role="status">Opening the room…</p>}
  {failed&&<div className="immersive-fallback" role="status"><h2>Explore the collection</h2><p>The interactive 3D view is unavailable on this device. The exhibits and links still work.</p></div>}
  {exhibitName&&!covered&&<div className="immersive-tooltip" role="status">{exhibitName} · Select to open</div>}
  <div className="immersive-bottom">
   <nav aria-label={detail.name+' exhibit controls'} className="immersive-exhibits">{exhibitButtons.map(e=><button key={e.name} onClick={()=>routeExhibit(e.target)}>{e.name} ↗</button>)}</nav>
   <div className="immersive-actions"><button onClick={()=>routeExhibit('section-title')}>View full portfolio</button><button disabled={!ready||failed} onClick={()=>host.current?.dispatchEvent(new Event('reset-portfolio-view'))}>Reset view</button><button aria-label={playing?'Mute room audio':'Play room audio'} onClick={toggleAudio}>{playing?'Sound on':'Sound off'}</button></div>
  </div>
  {photoTarget&&<PhotographyExhibitDialog key={photoTarget} target={photoTarget} onClose={()=>setPhotoTarget(null)}/>}
 </section>
}
