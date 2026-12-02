import * as T from 'three';

export type ShelfProp = {name:string; object:T.Object3D; grip:T.Vector3};
export type Rig = {
  shelfProps:ShelfProp[];
  handAnchor:T.Object3D;
  poseCrouch?:(drop:number)=>void;
  poseReach:(localPoint:T.Vector3)=>void;
  poseActivity:(name:string,seconds:number)=>void;
  updateWalk:(time:number,gait:number,climb:boolean)=>void;
};

const smooth=(n:number)=>n*n*(3-2*n);
const mixYaw=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;


// Every trip starts and ends at the desk. Keep the actual exhibit and its shelf
// transform together so a motion change can put everything back in one frame.
export function createShelfRoutine(butler:T.Group,rig:Rig,normalFor:(name:string)=>T.Vector3){
  const home=butler.position.clone(),homeYaw=butler.rotation.y;
  const hand=rig.handAnchor;
  const neutral=new T.Vector3(0,-.48,.30),target=new T.Vector3(),activityHand=new T.Vector3();
  const worldRotation=new T.Quaternion(),inverseHand=new T.Quaternion(),identity=new T.Quaternion();
  const props=rig.shelfProps.map(prop=>{
    const {object,grip}=prop;
    const origin=object.localToWorld(grip.clone());
    const normal=normalFor(prop.name);
    const station=origin.clone().addScaledVector(normal,.54);
    station.y=home.y;
    return {...prop,origin,station,normal,parent:object.parent!,position:object.position.clone(),
      rotation:object.quaternion.clone(),scale:object.scale.clone(),shelfRotation:object.getWorldQuaternion(new T.Quaternion())};
  });
  type Leg={duration:number; frame:(t:number)=>void};
  let legs:Leg[]=[],leg=0,start=0,index=0,carrying=false;
  let prop=props[0];
  function putBack(){
    if(!carrying)return;
    prop.parent.add(prop.object);
    prop.object.position.copy(prop.position);
    prop.object.quaternion.copy(prop.rotation);
    prop.object.scale.copy(prop.scale);
    carrying=false;
  }
  function reset(){
    if(!legs.length)return;
    putBack();legs=[];butler.position.copy(home);butler.rotation.y=homeYaw;
    rig.updateWalk(0,0,false);
  }
  function begin(time:number){
    prop=props[index];index=(index+1)%props.length;
    const {station,normal,origin}=prop;
    const face=Math.atan2(-normal.x,-normal.z);
    const visitor=.10;
    // Step clear of the shelf before turning with a wide newspaper.
    const open=station.clone().addScaledVector(normal,.82);
    const side=new T.Vector3(-2.92,home.y,home.z);
    const aisle=side.clone();aisle.z=-2.66;
    const route:Leg[]=[];
    let point=home.clone(),heading=homeYaw;
    const add=(duration:number,frame:Leg['frame'])=>route.push({duration,frame});
    function walk(to:T.Vector3,endYaw?:number){
      const from=point,previous=heading;
      const toward=Math.atan2(to.x-from.x,to.z-from.z);
      const end=endYaw??toward;
      add(Math.max(520,from.distanceTo(to)*570),t=>{
        butler.position.lerpVectors(from,to,smooth(t));
        butler.rotation.y=t<.65?mixYaw(previous,toward,smooth(Math.min(1,t/.32))):mixYaw(toward,end,smooth((t-.65)/.35));
        rig.updateWalk(time+t*from.distanceTo(to)*600,Math.sin(t*Math.PI),false);
      });
      point=to;heading=end;
    }
    function reach(t:number){
      rig.updateWalk(0,0,false);
      target.copy(origin);butler.worldToLocal(target);
      target.lerp(neutral,1-smooth(t));
      rig.poseReach(target);
    }
    function handle(t:number,seconds:number){
      // Blend between the exact shelf grip and the gesture pose while drawing
      // the prop into the aisle. Reverse this same movement to replace it.
      if(!carrying){
        hand.attach(prop.object);
        carrying=true;
      }
      const blend=smooth(t);
      butler.position.lerpVectors(station,open,blend);
      butler.rotation.y=mixYaw(face,visitor,smooth(Math.max(0,(t-.27)/.73)));
      rig.poseActivity(prop.name,seconds);
      hand.getWorldPosition(activityHand);butler.worldToLocal(activityHand);
      hand.getWorldQuaternion(worldRotation);
      target.copy(origin);butler.worldToLocal(target);target.lerp(activityHand,blend);
      rig.poseReach(target);
      const rotation=inverseHand.copy(hand.getWorldQuaternion(identity)).invert();
      prop.object.quaternion.copy(rotation).multiply(identity.copy(prop.shelfRotation).slerp(worldRotation,blend));
      prop.object.position.copy(prop.grip).multiply(prop.object.scale).applyQuaternion(prop.object.quaternion).negate();
    }
    walk(side);walk(aisle);walk(open);walk(station,face);
    add(650,t=>reach(t));
    add(1150,t=>handle(t,0));
    add(3500,t=>{
      rig.poseActivity(prop.name,t*3.5);
      prop.object.quaternion.identity();
      prop.object.position.copy(prop.grip).multiply(prop.object.scale).negate();
    });
    add(1150,t=>handle(1-t,3.5));
    add(480,t=>{putBack();reach(1-t);});
    point=station;heading=face;
    walk(open);walk(aisle);walk(side);walk(home,homeYaw);
    legs=route;leg=0;start=time;
  }
  return {
    get busy(){return legs.length>0;},
    get activity(){return legs.length?prop.name:'';},
    reset,
    update(time:number){
      if(!legs.length)begin(time);
      const current=legs[leg];
      const t=Math.min(1,(time-start)/current.duration);
      current.frame(t);
      if(t===1){
        start=time;
        if(++leg===legs.length)reset();
      }
    },
  };
}
