import { useEffect, useRef } from 'react';

export default function RoomWelcome({ready,onClose}:{ready:boolean;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close();},[]);
  return <dialog ref={dialog} className="room-welcome" aria-labelledby="welcome-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="welcome-top"><span>MCGOWEN MEDIA</span><button autoFocus onClick={onClose}>Skip intro <span aria-hidden="true">↗</span></button></div>
    <p className="welcome-eyebrow">Make yourself at home</p>
    <h1 id="welcome-title">A room full of things<br/>I make.</h1>
    <p className="welcome-intro">Photography, engineering, and a little curiosity. Here’s your way around.</p>
    <ol><li><span>01</span><div><strong>Pick something up.</strong><p>Click or tap objects to discover photographs, projects, and more.</p></div></li>
    <li><span>02</span><div><strong>Take a look around.</strong><p>Drag the room to look around. Use the arrows or Reset view to settle back in.</p></div></li>
    <li><span>03</span><div><strong>Go straight there.</strong><p>Open Explore for every page and room control. Keyboard? Tab through the menu and press Enter.</p></div></li></ol>
    <div className="welcome-bottom"><span role="status">{ready?'Your chair is ready.':'Getting the room ready…'}</span><button onClick={onClose}>Enter the library <span aria-hidden="true">→</span></button></div>
  </dialog>;
}
