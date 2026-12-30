import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Scene from './SeatedRoom';
import { refreshRecentPosts } from './instagramMedia';
import { destinations } from './content';
import type { SectionId } from './content';
import { readPreferences, savePreferences, routeFromPath } from './preferences';
import type { Lighting } from './preferences';
import { useRoomSound } from './useRoomSound';
import { ContentBoundary } from './ContentBoundary';
import { PortfolioEntrance,RoomTravel } from './PortfolioRooms';
import { isRoom,adjacentRoom } from './portfolioRoomConfig';

const Darkroom=lazy(()=>import('./Darkroom'));
const Sections=lazy(()=>import('./Sections'));
const PortfolioRoomViewer=lazy(()=>import('./PortfolioRoomViewer'));
export default function App(){
  const [route,setRoute]=useState(()=>routeFromPath(location.pathname));
  const [exhibit,setExhibit]=useState<string|null>(null);
  const immersive=isRoom(route);
  const showCollection=route!=='library'&&(!immersive||!!exhibit);
  const [prefs,setPrefs]=useState(readPreferences);
  const {playing,error:audioError,toggle:toggleAudio,effect}=useRoomSound(prefs.muted,prefs.volume,muted=>setPrefs(p=>({...p,muted})));
  const [scannerOpen,setScannerOpen]=useState(false);
  const [liveRefresh,setLiveRefresh]=useState<ReturnType<typeof refreshRecentPosts>>();
  useEffect(()=>{
    setScannerOpen(false);
    if(route!=='library'||prefs.lighting!=='darkroom')return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer=window.setTimeout(()=>setScannerOpen(true),prefs.motion&&!reduced?1100:0);
    return()=>window.clearTimeout(timer);
  },[route,prefs.lighting,prefs.motion]);
  const scrollPositions=useRef<Record<string,number>>({});
  const currentRoute=useRef(route), restoring=useRef(true);

  const previousRoute=useRef(route);
  const known=destinations.some(d=>d.id===route);
  useEffect(()=>{
    const original=history.scrollRestoration;history.scrollRestoration='manual';
    const scroll=()=>{if(!restoring.current)scrollPositions.current[currentRoute.current]=document.querySelector<HTMLDialogElement>('.collection-panel')?.scrollTop??window.scrollY;};
    const handler=()=>{scroll();restoring.current=true;setExhibit(null);setRoute(routeFromPath(location.pathname));};
    window.addEventListener('popstate',handler);document.addEventListener('scroll',scroll,{passive:true,capture:true});
    return()=>{history.scrollRestoration=original;window.removeEventListener('popstate',handler);document.removeEventListener('scroll',scroll,true);};
  },[]);
  const restorePosition=useCallback(()=>{const top=scrollPositions.current[route]||0;const panel=document.querySelector<HTMLDialogElement>('.collection-panel');if(panel){panel.scrollTop=top;window.scrollTo(0,0);}else window.scrollTo(0,top);restoring.current=false;},[route]);
  useEffect(()=>{savePreferences(prefs);},[prefs]);
  useEffect(()=>{
    const title=destinations.find(d=>d.id===route)?.title;
    document.title=title?`${title} — The McGowen Library`:'The McGowen Library — McGowen Media';
    const was=previousRoute.current;previousRoute.current=route;currentRoute.current=route;
    if(route!=='library'&&known&&!immersive)return;
    const frame=requestAnimationFrame(()=>{restorePosition();if(route==='library'&&was!=='library')document.getElementById('room-objects-trigger')?.focus({preventScroll:true});});
    return()=>cancelAnimationFrame(frame);
  },[route,known,immersive,restorePosition]);
  function navigate(id:SectionId|'library'){
    if(!restoring.current)scrollPositions.current[route]=document.querySelector<HTMLDialogElement>('.collection-panel')?.scrollTop??window.scrollY;
    if(route!==id){setExhibit(null);restoring.current=true;history.pushState({},'',id==='library'?'/':`/${id}`);setRoute(id);}

  }
  useEffect(()=>{if(!immersive&&route!=='library'||showCollection)return;const key=(e:KeyboardEvent)=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;const t=e.target as HTMLElement|null;if(t?.closest('dialog, input, textarea, select, [contenteditable], button, a'))return;e.preventDefault();navigate(adjacentRoom(route,e.key==='ArrowLeft'?-1:1));};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[route,immersive,showCollection]);
  function closeRoom(){setExhibit(null);requestAnimationFrame(()=>document.getElementById('immersive-title')?.focus({preventScroll:true}));}
  function lighting(value:Lighting){setPrefs(p=>({...p,lighting:value}));}
  return <div className={`app is-library ${route==='library'?'':'is-section'} ${prefs.motion?'':'motion-off'}`} data-lighting={prefs.lighting}>
    <a className="skip-link" href="#main">Skip to content</a>
    <main id="main" tabIndex={-1}><>
      <h1 className="sr-only">Explore the library</h1>
      {route==='library'&&prefs.lighting==='darkroom'&&scannerOpen&&<ContentBoundary onHome={()=>lighting('lamplight')}><Suspense fallback={<p role="status">Opening the darkroom…</p>}><Darkroom liveRefresh={liveRefresh} onClose={()=>{lighting('lamplight');window.scrollTo(0,0);}}/></Suspense></ContentBoundary>}
      {route==='library'&&prefs.lighting!=='darkroom'&&<PortfolioEntrance navigate={navigate}/>}
      {immersive?<Suspense fallback={<p role="status">Opening room…</p>}><PortfolioRoomViewer key={route} room={route} openExhibit={setExhibit} covered={showCollection} motion={prefs.motion} playing={playing} toggleAudio={()=>void toggleAudio()}/></Suspense>:<Scene covered={route!=='library'} soundEffect={effect} openIndex={()=>{}} navigate={navigate} toggleLamp={()=>{setLiveRefresh(refreshRecentPosts());lighting(prefs.lighting==='darkroom'?'lamplight':'darkroom');}} toggleAudio={()=>void toggleAudio()} playing={playing} soundEnabled={!prefs.muted} motion={prefs.motion} lighting={prefs.lighting}/>}
      {(route==='library'||immersive)&&!showCollection&&<RoomTravel route={route} navigate={navigate}/>}
    </>{!showCollection?null:known?<ContentBoundary key={route} onHome={()=>navigate('library')}><Suspense fallback={<div className="section-loading" role="status">Opening the collection…</div>}><SectionFocus onReady={restorePosition} target={exhibit}/><Sections key={route} section={route as SectionId} navigate={navigate} closeRoom={immersive?closeRoom:undefined}/></Suspense></ContentBoundary>:<MissingCollection onHome={()=>navigate('library')}/>}</main>
    {audioError&&<p className="audio-error" role="status">{audioError}</p>}
  </div>;
}
function MissingCollection({onHome}:{onHome:()=>void}){
  const panel=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    const el=panel.current;el?.showModal();heading.current?.focus({preventScroll:true});
    const before=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{el?.close();document.body.style.overflow=before;};
  },[]);
  return <dialog ref={panel} className="collection-panel" aria-labelledby="missing-collection-title" aria-describedby="missing-collection-description" onCancel={e=>{e.preventDefault();onHome();}}><article className="section-page"><div className="section-heading"><p className="eyebrow">AN UNMARKED SHELF</p><h1 ref={heading} tabIndex={-1} id="missing-collection-title">A little lost?</h1><p id="missing-collection-description">This page isn’t part of the collection.</p></div><button className="text-link" onClick={onHome}>Return to the library</button></article></dialog>;
}
function SectionFocus({onReady,target}:{onReady:()=>void;target?:string|null}){useEffect(()=>{const frame=requestAnimationFrame(()=>{onReady();const item=document.getElementById(target||'section-title');item?.setAttribute('tabindex','-1');item?.focus({preventScroll:true});if(target&&target!=='section-title')item?.scrollIntoView?.({block:'start'});});return()=>cancelAnimationFrame(frame);},[onReady,target]);return null;}
