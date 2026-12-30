import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {cameraTarget,photoExhibits,photoTarget} from './photographyExhibits';
import './photographyExhibits.css';
const kit=[
 {name:'Sony α7 III',use:'Full-frame camera',detail:'The camera behind Owen’s photography.'},
 {name:'35–150mm f/2–2.8',use:'Events and portraits',detail:'A versatile fast zoom for close-up details and longer framing.'},
 {name:'70–300mm',use:'Wildlife and distance',detail:'A longer zoom to frame subjects from further away.'},
 {name:'50mm f/2',use:'Everyday photography',detail:'A compact prime for a straightforward field of view.'}
] as const;
export default function PhotographyExhibitDialog({target,onClose}:{target:string;onClose:()=>void}){
 const camera=target===cameraTarget;
 const [index,setIndex]=useState(()=>Math.max(0,photoExhibits.findIndex(p=>photoTarget(p.id)===target)));
 const [zoom,setZoom]=useState(false),[gear,setGear]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null),previous=useRef<HTMLElement|null>(null),swipe=useRef<{x:number,y:number}|null>(null),viewport=useRef<HTMLDivElement>(null);
 const close=useRef(onClose);close.current=onClose;
 useEffect(()=>{const el=dialog.current;if(!el)return;previous.current=document.activeElement as HTMLElement;el.showModal?.();if(!el.open)el.setAttribute('open','');return()=>{el.close?.();previous.current?.focus()}},[]);
 const move=(d:number)=>{setIndex(i=>(i+d+photoExhibits.length)%photoExhibits.length);setZoom(false)};
 const keys=(e:KeyboardEvent<HTMLDialogElement>)=>{if(!camera&&e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();move(-1)}if(!camera&&e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();move(1)}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current()}};
 const p=photoExhibits[index];
 useEffect(()=>{if(viewport.current){viewport.current.scrollTop=0;viewport.current.scrollLeft=0}},[index,zoom]);
 return <dialog ref={dialog} className="photo-exhibit-dialog" aria-labelledby="photo-exhibit-title" onKeyDown={keys} onCancel={e=>{e.preventDefault();e.stopPropagation();close.current()}} onClick={e=>{if(e.target===e.currentTarget)close.current()}}>
 <div className="photo-exhibit-shell">
  <header className="photo-exhibit-head"><div><span>MCGOWEN MEDIA · {camera?'THE CAMERA CASE':'SELECTED PRINTS'}</span><h2 id="photo-exhibit-title">{camera?'The camera kit':p.title}</h2></div><button autoFocus onClick={onClose} aria-label="Close exhibit" className="photo-exhibit-close">×</button></header>
  {camera?<div className="photo-exhibit-gear">
   <div className="photo-exhibit-gear-title"><span>SELECTED EQUIPMENT</span><h3>{kit[gear].name}</h3><p>{kit[gear].use}</p><p>{kit[gear].detail}</p></div>
   <div className="photo-exhibit-gear-list" aria-label="Choose equipment">{kit.map((g,i)=><button key={g.name} aria-pressed={i===gear} onClick={()=>setGear(i)}>{g.name}</button>)}</div>
  </div>:<>
   <div className={'photo-exhibit-image'+(zoom?' is-detail':'')} ref={viewport} onTouchStart={e=>{swipe.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={e=>{const s=swipe.current;swipe.current=null;if(!s||zoom)return;const dx=e.changedTouches[0].clientX-s.x,dy=e.changedTouches[0].clientY-s.y;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)}}>
    <img key={p.url} src={p.url} alt={p.alt} width={p.width} height={p.height}/>
   </div>
   <div className="photo-exhibit-caption"><div><p>{p.subtitle}</p><span>Photograph by Owen McGowan</span></div><a href={p.source} target="_blank" rel="noreferrer">View original post ↗</a></div>
   <div className="photo-exhibit-tools"><button onClick={()=>move(-1)} aria-label="Previous print">←</button><span aria-live="polite">{index+1} of {photoExhibits.length}</span><button aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?'Fit photo':'Inspect detail'}</button><button onClick={()=>move(1)} aria-label="Next print">→</button></div>
   <nav aria-label="Select a print" className="photo-exhibit-strip">{photoExhibits.map((v,i)=><button key={v.id} aria-label={v.title} aria-current={index===i?'true':undefined} onClick={()=>{setIndex(i);setZoom(false)}}><img src={v.url} alt="" width={v.width} height={v.height} loading="lazy"/></button>)}</nav>
  </>}
 </div></dialog>;
}
