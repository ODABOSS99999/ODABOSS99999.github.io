import type { MouseEvent } from 'react';
import type { SectionId } from './content';
import BusinessExhibits from './BusinessExhibits';
import './portfolioRooms.css';
import './immersiveRooms.css';
import { adjacentRoom,roomDetails,isRoom } from './portfolioRoomConfig';

type Navigate = (id:SectionId|'library')=>void;
const rooms = [
 {id:'engineering',index:'01',title:'Engineering',subtitle:'The workshop',description:'Design, prototyping, robotics and research.'},
 {id:'photography',index:'02',title:'Photography',subtitle:'The gallery',description:'Concerts, commercial work and personal projects.'},
 {id:'business',index:'03',title:'Business',subtitle:'The studio',description:'Entrepreneurship, operations and creative partnerships.'}
] as const;
type RoomId = typeof rooms[number]['id'];
function Icon({room}:{room:RoomId}) {
 return <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
 {room==='engineering'&&<path d="M13 20l19-10 19 10v23L32 54 13 43zM13 20l19 11 19-11M32 31v23M22 15l19 11v12"/>}
 {room==='photography'&&<><rect x="10" y="19" width="44" height="32" rx="4"/><path d="M22 19l4-7h13l4 7M45 25h4"/><circle cx="32" cy="35" r="12"/><circle cx="32" cy="35" r="7"/></>}
 {room==='business'&&<path d="M11 52h43M16 46V35h7v11M29 46V27h7v19M42 46V17h7v29M14 28l15-8 11 1 12-11M44 10h8v8"/>}
 </svg>;
}
function open(e:MouseEvent<HTMLAnchorElement>,id:SectionId|'library',navigate:Navigate){if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(id);}
export function RoomTravel({route,navigate}:{route:string;navigate:Navigate}) {
 const prev=adjacentRoom(route,-1),next=adjacentRoom(route,1);
 const name=(id:string)=>isRoom(id)?roomDetails[id].name:'Library';
 const url=(id:string)=>id==='library'?'/':'/'+id;
 return <nav className="room-travel" aria-label="Travel between rooms"><a href={url(prev)} aria-label={'Previous room: '+name(prev)} onClick={e=>open(e,prev,navigate)}><strong aria-hidden="true">‹</strong><span>{name(prev)}</span></a><a href={url(next)} aria-label={'Next room: '+name(next)} onClick={e=>open(e,next,navigate)}><strong aria-hidden="true">›</strong><span>{name(next)}</span></a></nav>
}
export function PortfolioEntrance({navigate}:{navigate:Navigate}) {
 return <nav className="portfolio-entrance" aria-label="Choose a portfolio room"><div className="portfolio-entrance-title"><p>Owen McGowan</p><h2>Three rooms. One library.</h2></div><div className="portfolio-doorways">{rooms.map(r=><a className={'portfolio-door door-'+r.id} key={r.id} href={'/'+r.id} onClick={e=>open(e,r.id,navigate)}><Icon room={r.id}/><span>{r.index} / {r.subtitle}</span><strong>{r.title}</strong></a>)}</div></nav>;
}
export function PortfolioRoomHeader({section,navigate}:{section:SectionId;navigate:Navigate}) {
 const room=rooms.find(r=>r.id===section);if(!room)return null;
 return <div className={'portfolio-room-header room-'+room.id}><div className="room-sign"><Icon room={room.id}/><div><p className="eyebrow">ROOM {room.index} · {room.subtitle}</p><p>{room.description}</p></div></div><nav aria-label="Switch portfolio room"><a href="/" onClick={e=>open(e,'library',navigate)}>← Library</a>{rooms.map(r=><a key={r.id} href={'/'+r.id} aria-current={section===r.id?'page':undefined} onClick={e=>open(e,r.id,navigate)}>{r.title}</a>)}</nav></div>;
}
export function BusinessPortfolio({navigate}:{navigate:Navigate}) {
 return <BusinessExhibits navigate={navigate}/>;
}
