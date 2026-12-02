import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { buildLadderRail, handlerAt, ladderFrame, ladderPoint, ladderTrack } from './ladderTrack';
import { createRoomObjects } from './roomObjects3D';
import { shelfCorner } from './libraryShelves';
import { createButlerTour } from './butlerTour';

it('climbs before visiting the display and resets when motion is disabled', () => {
  const butler=new T.Group();
  const head=new T.Group();
  head.name='butler-idle-head';
  butler.add(head);
  const pose=vi.fn();
  const tour=createButlerTour(butler,[
    {point:new T.Vector3(0,2,0),face:Math.PI,climb:true},
    {point:new T.Vector3(0,0,0),face:Math.PI,climb:true},
    {point:new T.Vector3(-1,0,0),face:Math.PI,pause:610,exhibit:new T.Vector3(-1,4,-1)},
  ],pose);

  expect(tour.update(2000,true,true)).toBe('idle');
  tour.start(2000);
  expect(tour.update(2000,true,false)).toBe('idle');
  expect(tour.update(2000,true,true)).toBe('climbing');
  tour.update(3050,true,true);
  expect(butler.position.y).toBeCloseTo(1);
  expect(pose).toHaveBeenLastCalledWith(3050,1,true);
  tour.update(4100,true,true);
  tour.update(6200,true,true);
  expect(tour.update(6850,true,true)).toBe('visiting');
  expect(head.rotation.x).toBeLessThan(0);
  expect(tour.update(6900,false,true)).toBe('idle');
  expect(butler.position.toArray()).toEqual([0,0,0]);
  expect(pose).toHaveBeenLastCalledWith(0,0,false);
});

it('rolls both wheels along the installed track and keeps the butler at the upright through both turns',()=>{
  const scene=new T.Scene(),resources={geometries:[],materials:[],textures:[]};
  const models=createRoomObjects(scene,resources),butler=models.get('butler')!,ladder=models.get('ladder')!;
  buildLadderRail(scene,resources.geometries,new T.MeshBasicMaterial());
  const rail=scene.getObjectByName('library-ladder-track') as T.Mesh<T.TubeGeometry>;
  const path=rail.geometry.parameters.path;
  const {parked,exhibit,rollerRadius,tubeRadius}=ladderTrack;
  const home=butler.position.clone(),parkedPosition=ladder.position.clone();
  const handling=(d:number)=>{const {across,forward}=handlerAt(d);return ladderPoint(d,across,home.y,forward);};
  const tour=createButlerTour(butler,[
    {point:handling(exhibit),face:Math.PI,slideTo:exhibit},
    {point:handling(parked),face:Math.PI/2,slideTo:parked},
  ],butler.userData.updateWalk,ladder);
  const wheels=ladder.children.filter(o=>o.name==='ladder-track-roller');
  const gloves:T.Object3D[]=[];
  butler.traverse(o=>{if(o.name==='butler-glove')gloves.push(o);});
  expect(wheels).toHaveLength(2);expect(gloves).toHaveLength(2);
  const railSamples=Array.from({length:1201},(_,i)=>path.getPoint(i/1200));
  const duration=(exhibit-parked)*630;
  for(let leg=0;leg<2;leg++){
    let observedTurn=false;
    for(let i=0;i<=120;i++){
      const fraction=i/120;
      tour.update(24000+leg*(duration+.001)+fraction*duration+(i===120?.001:0),true,true);
      observedTurn||=ladder.rotation.y>.2&&ladder.rotation.y<1.3;
      for(const wheel of wheels){
        const center=wheel.getWorldPosition(new T.Vector3());
        expect(Math.min(...railSamples.map(p=>p.distanceTo(center)))).toBeCloseTo(rollerRadius+tubeRadius,3);
      }
      for(const glove of gloves){
        const p=ladder.worldToLocal(glove.getWorldPosition(new T.Vector3()));
        expect(p.x).toBeCloseTo(-ladderTrack.halfSpan,5);
        expect(p.z).toBeCloseTo(.06,5);
      }
      const dx=Math.min(0,butler.position.x-shelfCorner.x),dz=Math.min(0,butler.position.z-shelfCorner.z);
      expect(Math.hypot(dx,dz)+.37).toBeLessThan(shelfCorner.radius-.70);
      if(butler.position.x> -2.5)expect(butler.position.z+.46).toBeLessThan(-3.15);
    }
    expect(observedTurn).toBe(true);
    expect(ladder.rotation.y).toBeCloseTo(leg===0?Math.PI/2:0);
  }
  expect(ladder.position.distanceTo(parkedPosition)).toBeLessThan(.0001);
  tour.cancel(40000);
  expect(butler.position.toArray()).toEqual(home.toArray());
  tour.start(42000);tour.update(42000,true,true);tour.update(42000+duration*.78,true,true);
  expect(ladder.rotation.y).toBeGreaterThan(0);
  expect(tour.update(48000,false,true)).toBe('idle');
  expect(butler.position.toArray()).toEqual(home.toArray());
  expect(ladder.position.distanceTo(parkedPosition)).toBeLessThan(.0001);
  expect(ladder.rotation.y).toBe(ladderFrame(parked).yaw);
});
