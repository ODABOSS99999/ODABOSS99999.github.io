import * as T from 'three';

type Stop = { point:T.Vector3; face:number; climb?:boolean; slideTo?:number; pause?:number; exhibit?:T.Vector3 };

export function createButlerTour(butler:T.Group, stops:Stop[], pose:(time:number, gait:number, climb:boolean, sliding?:boolean)=>void, ladder?:T.Group) {
  const home=butler.position.clone();
  const homeYaw=butler.rotation.y;
  const head=butler.getObjectByName('butler-idle-head');
  const route=[{ point:home, face:homeYaw },...stops,{ point:home, face:homeYaw }];
  const parkedX=ladder?.position.x??0;
  let slideFrom=parkedX;
  let leg=1,start=0,nextTour=24_000,walking=false;

  function reset() {
    butler.position.copy(home);
    butler.rotation.y=homeYaw;
    pose(0,0,false);
    if(ladder)ladder.position.x=parkedX;
    slideFrom=parkedX;
    walking=false;
    leg=1;
  }

  return {
    update(time:number, motion:boolean, available:boolean) {
      if(!motion) { if(walking){reset();nextTour=time+24_000;} return 'idle'; }
      if(!walking) {
        if(!available||time<nextTour)return 'idle';
        walking=true;
        start=time;
      }
      const previous=route[leg-1],next=route[leg];
      const duration=Math.max(650,next.point.distanceTo(previous.point)*(next.climb?1050:630));
      const elapsed=time-start;
      const fraction=T.MathUtils.clamp(elapsed/duration,0,1);
      const easing=fraction*fraction*(3-2*fraction);
      butler.position.lerpVectors(previous.point,next.point,easing);
      if(ladder&&next.slideTo!==undefined)ladder.position.x=T.MathUtils.lerp(slideFrom,next.slideTo,easing);
      const dx=next.point.x-previous.point.x,dz=next.point.z-previous.point.z;
      const walkYaw=next.climb||next.slideTo!==undefined||Math.hypot(dx,dz)<.05?next.face:Math.atan2(dx,dz);
      const heading=fraction<.75?walkYaw:next.face;
      const angle=Math.atan2(Math.sin(heading-butler.rotation.y),Math.cos(heading-butler.rotation.y));
      butler.rotation.y+=angle*.22;
      if(next.slideTo!==undefined)pose(time,Math.sin(fraction*Math.PI),false,true);
      else pose(time,Math.sin(fraction*Math.PI),!!next.climb);
      if(head&&next.exhibit&&fraction>=.75){
        const glance=T.MathUtils.clamp((fraction-.75)/.25,0,1);
        const lift=next.exhibit.y-butler.position.y-.64;
        const distance=Math.hypot(next.exhibit.x-butler.position.x,next.exhibit.z-butler.position.z);
        head.rotation.x=T.MathUtils.lerp(head.rotation.x,-Math.atan2(lift,distance)*.78,glance);
      }
      if(elapsed>=duration+(next.pause??0)) {
        slideFrom=ladder?.position.x??parkedX;
        leg++;
        start=time;
        if(leg===route.length) {
          reset();
          nextTour=time+24_000;
          return 'idle';
        }
      }
      return next.slideTo!==undefined?'sliding':next.climb?'climbing':next.pause&&fraction===1?'visiting':'walking';
    },
    cancel(time:number) { if(walking)reset();nextTour=time+24_000; },
    start(time:number) { nextTour=time; },
  };
}
