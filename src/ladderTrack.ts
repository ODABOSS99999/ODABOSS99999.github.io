import * as T from 'three';
import { shelfCorner } from './libraryShelves';

const radius=.68;
const rightEnd=2.16;
const straight=rightEnd-shelfCorner.x;
const curveLength=radius*Math.PI/2;
const legStart=straight+curveLength;
const length=legStart+2.62;
export const ladderTrack={
  height:5.29, tubeRadius:.042, rollerRadius:.075, halfSpan:.33, rollerZ:-.23,
  parked:.44, exhibit:legStart+1.31, length,
};

// Distance runs from the window along the back wall, through the bend, then down the left wall.
function railPoint(distance:number,out:T.Vector3){
  const d=T.MathUtils.clamp(distance,0,length);
  if(d<=straight)return out.set(rightEnd-d,ladderTrack.height,shelfCorner.z-radius);
  if(d>=legStart)return out.set(shelfCorner.x-radius,ladderTrack.height,shelfCorner.z+d-legStart);
  const angle=(d-straight)/radius;
  return out.set(shelfCorner.x-radius*Math.sin(angle),ladderTrack.height,shelfCorner.z-radius*Math.cos(angle));
}

class RailCurve extends T.Curve<T.Vector3> {
  constructor(){super();}
  getPoint(t:number,out=new T.Vector3()){return railPoint(t*length,out);}
}

export function buildLadderRail(scene:T.Scene,geometries:T.BufferGeometry[],brass:T.Material){
  const geometry=new T.TubeGeometry(new RailCurve(),160,ladderTrack.tubeRadius,12,false);
  geometries.push(geometry);
  const rail=new T.Mesh(geometry,brass);rail.name='library-ladder-track';scene.add(rail);
  for(const d of [0,2.6,5,straight,straight+curveLength/2,legStart,legStart+1.3,length]){
    const angle=T.MathUtils.clamp((d-straight)/radius,0,Math.PI/2);
    const mount=new T.Group();railPoint(d,mount.position);mount.rotation.y=angle;scene.add(mount);
    for(const [w,h,depth,z] of [[.15,.14,.045,-.169],[.058,.055,.18,-.085]]){
      const block=new T.BoxGeometry(w,h,depth);geometries.push(block);
      const part=new T.Mesh(block,brass);part.position.z=z;mount.add(part);
    }
  }
}

const left=new T.Vector3(),right=new T.Vector3();
export function ladderFrame(distance:number){
  // A rigid ladder spans a chord. Widen the distance along the curved rail
  // until its two wheel centers are exactly one ladder-width apart.
  const span=ladderTrack.halfSpan;
  let low=span,high=radius*Math.asin(span/radius);
  for(let i=0;i<13;i++){
    const half=(low+high)/2;
    railPoint(distance+half,left);railPoint(distance-half,right);
    if(left.distanceToSquared(right)<4*span*span)low=half;else high=half;
  }
  const yaw=Math.atan2(left.z-right.z,right.x-left.x);
  return {
    x:(left.x+right.x)/2-ladderTrack.rollerZ*Math.sin(yaw),
    z:(left.z+right.z)/2-ladderTrack.rollerZ*Math.cos(yaw),
    yaw,
  };
}

export function ladderPoint(distance:number,across:number,height:number,forward:number,out=new T.Vector3()){
  const {x,z,yaw}=ladderFrame(distance);
  return out.set(x+across*Math.cos(yaw)+forward*Math.sin(yaw),height,z-across*Math.sin(yaw)+forward*Math.cos(yaw));
}

// Step onto the aisle side before rounding the tight bend. Both hands stay
// on the same upright while the butler pivots around it.
export function handlerAt(distance:number){
  const angle=T.MathUtils.smoothstep(distance,straight-1.8,straight-.4)*Math.PI*.48;
  return {across:-ladderTrack.halfSpan-.58*Math.cos(angle),forward:.06+.58*Math.sin(angle),yaw:Math.PI/2+angle};
}

