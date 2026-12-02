import RoomWelcome from './RoomWelcome';
import InstagramStats from './InstagramStats';
import RecommendationLetter from './RecommendationLetter';
import { useEffect, useRef, useState } from 'react';
import { owner, destinations } from './content';
import type { SectionId } from './content';
import type { createPaperRoom } from './paperRoom';
type Props={soundEffect?:(effect:'ring'|'pickup'|'whoosh')=>void;navigate:(id:SectionId)=>void;toggleLamp:()=>void;toggleAudio:()=>void;openIndex:()=>void;playing:boolean;soundEnabled?:boolean;motion:boolean;lighting?:string;covered?:boolean};
const localTimeFormat=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
export default function SeatedRoom(props:Props){
 const host=useRef<HTMLDivElement>(null),api=useRef<ReturnType<typeof createPaperRoom>|null>(null),latest=useRef(props);latest.current=props;
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[over,setOver]=useState<string|null>(null),[objectsOpen,setObjectsOpen]=useState(false);
 const [reducedMotion,setReducedMotion]=useState(()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{
  if(typeof matchMedia!=='function')return;
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const change=()=>setReducedMotion(query.matches);
  query.addEventListener('change',change);
  return()=>query.removeEventListener('change',change);
 },[]);
 const [localTime,setLocalTime]=useState(()=>new Date());
 const [statsOpen,setStatsOpen]=useState(false);
 const [letterOpen,setLetterOpen]=useState(false);
 const objectsTrigger=useRef<HTMLButtonElement>(null);
 const [welcomeOpen,setWelcomeOpen]=useState(()=>{try{return location.pathname==='/'&&!localStorage.getItem('mcgowen-room-visited');}catch{return location.pathname==='/';}});
 function dismissWelcome(){try{localStorage.setItem('mcgowen-room-visited','1');}catch{/* Storage may be unavailable. */}setWelcomeOpen(false);requestAnimationFrame(()=>objectsTrigger.current?.focus({preventScroll:true}));}
 useEffect(()=>{const refresh=()=>setLocalTime(new Date());const timer=window.setInterval(refresh,15_000);return()=>window.clearInterval(timer);},[]);
 useEffect(()=>{if(!objectsOpen)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setObjectsOpen(false);objectsTrigger.current?.focus();}};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close);},[objectsOpen]);
 const objectNames:Record<SectionId,string>={photography:'Camera: portfolio and galleries',about:'Books / portrait: About Me, experience and skills',favorites:'Framed prints: favorite photographs and personal notes',published:'Newspaper: published work and photography credits',engineering:'Other Projects · rocket & Game Boy',contact:'Telephone: contact details',music:'Records: listening activity and album collection'};
 const actions:{id:string;label:string;tip?:string}[]=[...destinations.map(d=>({id:d.id,label:d.title,tip:objectNames[d.id]})),{id:'stats',label:'Instagram statistics'},{id:'recommendations',label:'Client testimonials'},{id:'lamp',label:'Darkroom'},...(props.motion&&!reducedMotion&&ready?[{id:'ladder',label:'Start the butler’s shelf tour'}]:[]),{id:'ambience',label:(props.soundEnabled??props.playing)?'Mute room ambience':'Play room ambience'}];
 const groups = [
  { title: 'Pages', items: actions.filter(action => action.id !== 'lamp' && action.id !== 'ambience' && action.id !== 'ladder') },
  { title: 'Room controls', items: actions.filter(action => action.id === 'lamp' || action.id === 'ambience' || action.id === 'ladder') },
 ];
 function activate(id:string){
  if(id==='ambience'){latest.current.toggleAudio();return;}
  setObjectsOpen(false);
  if(id==='recommendations'){setLetterOpen(true);return;}
  if(id==='stats'){setStatsOpen(true);return;}
  if(id==='lamp'){latest.current.toggleLamp();return;}
  if(id==='ladder'){api.current?.activate(id);objectsTrigger.current?.focus({preventScroll:true});return;}
  latest.current.navigate(id as SectionId);
 }
 useEffect(()=>{
  const container=host.current;let cancelled=false,unavailable=false;
  if(!container)return;
  const dispose=()=>{const room=api.current;api.current=null;room?.dispose();};
  const fail=()=>{if(cancelled||unavailable)return;unavailable=true;dispose();container.removeAttribute('aria-busy');setReady(false);setFailed(true);setOver(null);};
  const contextLost=(event:Event)=>{event.preventDefault();fail();};
  // Context-loss events do not bubble. Capture also covers a lazily created canvas.
  container.addEventListener('webglcontextlost',contextLost,true);
  if(!window.WebGLRenderingContext)fail();
  else import('./paperRoom').then(({createPaperRoom})=>{
   if(cancelled||unavailable)return;
   try{
    const room=createPaperRoom(container,()=>({...latest.current,lighting:latest.current.lighting||'lamplight'}),setOver,activate,effect=>latest.current.soundEffect?.(effect));
    if(cancelled||unavailable){room.dispose();return;}
    api.current=room;setReady(true);
   }catch{fail();}
  }).catch(fail);
  return()=>{cancelled=true;container.removeEventListener('webglcontextlost',contextLost,true);dispose();};
 },[]);
 return <section className="seated-room" data-motion={props.motion?'enabled':'disabled'} aria-label="Hand illustrated room from a reading chair">
  {welcomeOpen&&<RoomWelcome ready={ready||failed} onClose={dismissWelcome}/>}
  <nav className="room-primary-nav" aria-label="Main navigation">{([{id:'photography',label:'Photography'},{id:'engineering',label:'Projects'},{id:'about',label:'About'},{id:'contact',label:'Contact'}] as const).map(item=><a key={item.id} href={`/${item.id}`} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();props.navigate(item.id);}}>{item.label}</a>)}</nav>
  {letterOpen&&<RecommendationLetter onClose={()=>{setLetterOpen(false);requestAnimationFrame(()=>objectsTrigger.current?.focus({preventScroll:true}));}}/>}<InstagramStats open={statsOpen} onClose={()=>setStatsOpen(false)}/><div ref={host} className="seated-canvas"/>
  {!ready&&!failed&&<p className="room-loading" role="status">Taking a seat…</p>}
  {failed&&<p className="room-loading" role="status">The illustrated room is unavailable. Use Explore to find a page.</p>}
  {over&&<span className="seated-tooltip" role="status">{actions.find(a=>a.id===over)?.tip||actions.find(a=>a.id===over)?.label||(over==='ladder'?'Start the butler’s shelf tour':'')}</span>}
  <p className="room-instructions" aria-hidden="true"><span>EXPLORE THE PORTFOLIO</span><span>Click a piece to open its collection · drag to look around</span></p>
  <div className="mobile-room-intro"><p>McGowen Media</p><span>The library</span></div>
  <span className="mobile-room-hint">Tap a piece to open its collection</span>
  <p className="room-clock"><span>Local time</span><time aria-label="Current local time" dateTime={localTime.toISOString()}>{localTimeFormat.format(localTime)}</time></p>
  <nav className="mobile-room-links" aria-label="Explore McGowen Media">
  <div className="mobile-contact"><a className="mobile-photography" href="/photography" onClick={e=>{e.preventDefault();props.navigate('photography');}}>Photography <span aria-hidden="true">↗</span></a><a className="mobile-contact-link" href="/contact" onClick={e=>{e.preventDefault();props.navigate('contact');}}><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 5h5l2 7-3 2c2 4 3 5 7 7l2-3 7 2v5c0 2-2 3-4 3C13 27 5 19 5 9c0-2 1-4 3-4Z"/></svg><span>Get in touch<small>{owner.phoneDisplay}</small></span><span aria-hidden="true">↗</span></a></div>
  <div className="seated-controls"><button disabled={!ready} aria-label="Look left" onClick={()=>api.current?.look(-.13)}>←</button><button disabled={!ready} aria-label="Reset room view" onClick={()=>api.current?.reset()}>Reset view</button><button disabled={!ready} aria-label="Look right" onClick={()=>api.current?.look(.13)}>→</button><button id="room-objects-trigger" ref={objectsTrigger} aria-expanded={objectsOpen||failed} aria-controls="seated-objects" onClick={()=>setObjectsOpen(v=>!v)}>Explore</button></div>
  </nav>
  <div id="seated-objects" className={objectsOpen||failed?'seated-object-list':'seated-object-list visually-hidden-controls'} aria-label="Room objects" onFocusCapture={event=>{if(!objectsOpen&&!failed){event.stopPropagation();objectsTrigger.current?.focus({preventScroll:true});}}}>{groups.map(group=><section key={group.title} aria-label={group.title}><h2>{group.title}</h2>{group.items.map(a=><button id={`object-${a.id}`} key={a.id} aria-label={a.label} data-audio-toggle={a.id==='ambience'?true:undefined} aria-pressed={a.id==='lamp'?props.lighting==='darkroom':undefined} onFocus={()=>{api.current?.focus(a.id);setOver(a.id);}} onBlur={()=>{api.current?.focus(null);setOver(null);}} onClick={()=>activate(a.id)}>{a.tip||a.label}</button>)}</section>)}</div>
 </section>;
}

