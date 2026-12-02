import * as T from 'three';
import type { Rig } from './butlerShelfRoutine';

/** Take over the current walk, meet the lid, and return behind the desk. */
export function createRecordVisit(butler:T.Group, rig:Rig, station:T.Vector3, face:number, grip:T.Object3D, lid:T.Group) {
  const home=butler.position.clone(),homeYaw=butler.rotation.y;
  const aisle=new T.Vector3(-2.92,home.y,-2.66),behindDesk=new T.Vector3(-2.92,home.y,home.z);
  const hand=new T.Vector3(),rest=new T.Vector3(0,-.48,.30);
  const openAngle=-1.22;
  let phase:'idle'|'approaching'|'handling'|'returning'='idle';
  let path:T.Vector3[]=[],from=home.clone(),yaw=homeYaw,start=0,duration=0;
  let lidFrom=lid.rotation.x,goal=lid.rotation.x,reachFrom=0,reach=0;
  const smooth=(t:number)=>t*t*(3-2*t);
  const turn=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
  function nextStep(time:number){
    from.copy(butler.position);yaw=butler.rotation.y;start=time;
    duration=Math.max(220,from.distanceTo(path[0])*410);
  }
  function request(time:number,open:boolean){
    goal=open?openAngle:0;
    if(phase==='approaching')return;
    if(phase==='handling'){lidFrom=lid.rotation.x;reachFrom=reach;start=time;return;}
    const here=butler.position;
    path=[];
    if(here.y>home.y+.04)path.push(new T.Vector3(here.x,home.y,here.z));
    if(here.x>-2.7&&here.z<-3.1)path.push(behindDesk,aisle);
    else if(here.x>-2.7)path.push(new T.Vector3(-2.92,home.y,Math.max(-1.2,here.z)));
    path.push(station);
    phase='approaching';nextStep(time);
  }
  function settle(open:boolean){
    lid.rotation.x=open?openAngle:0;
    if(phase==='idle')return;
    phase='idle';butler.position.copy(home);butler.rotation.y=homeYaw;rig.updateWalk(0,0,false);
  }
  function update(time:number){
    if(phase==='idle')return;
    if(phase==='handling'){
      const t=T.MathUtils.clamp((time-start)/1200,0,1);
      lid.rotation.x=T.MathUtils.lerp(lidFrom,goal,smooth(T.MathUtils.clamp((t-.2)/.6,0,1)));
      reach=Math.min(reachFrom+t/.2,1,(1-t)/.2);
      // Lower the butler to the bottom shelf and follow the moving front rim.
      butler.position.y=home.y-.52*smooth(reach);
      grip.getWorldPosition(hand);butler.worldToLocal(hand);hand.lerp(rest,1-smooth(reach));
      rig.poseReach(hand);rig.poseCrouch?.(home.y-butler.position.y);
      if(t===1){phase='returning';path=[aisle,behindDesk,home];nextStep(time);}
      return;
    }
    const to=path[0],t=T.MathUtils.clamp((time-start)/duration,0,1);
    const walkingYaw=Math.atan2(to.x-from.x,to.z-from.z);
    const endYaw=path.length===1?(phase==='approaching'?face:homeYaw):walkingYaw;
    butler.position.lerpVectors(from,to,smooth(t));
    butler.rotation.y=t<.65?turn(yaw,walkingYaw,smooth(Math.min(1,t/.3))):turn(walkingYaw,endYaw,smooth((t-.65)/.35));
    rig.updateWalk(time,Math.sin(t*Math.PI),Math.abs(from.y-to.y)>.1);
    if(t===1){
      path.shift();
      if(path.length)nextStep(time);
      else if(phase==='approaching'){phase='handling';lidFrom=lid.rotation.x;reachFrom=0;start=time;}
      else phase='idle';
    }
  }
  return {request,settle,update,get phase(){return phase;}};
}
