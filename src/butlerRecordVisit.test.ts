import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {createRecordVisit} from './butlerRecordVisit';
import {createTurntable} from './luxuryRoom';
import {pickRoomItem} from './roomHitTargets';

it('walks to the record before moving its lid, reverses on request and returns home',()=>{
  const scene=new T.Scene(),player=createTurntable(scene,{geometries:[],materials:[]});
  const butler=new T.Group(),home=new T.Vector3(-.36,1.76,-3.56),station=new T.Vector3(-5.8,home.y,-2);
  butler.position.copy(home);scene.add(butler);
  const rig={updateWalk:vi.fn(),poseReach:vi.fn(),poseActivity:vi.fn(),handAnchor:new T.Group(),shelfProps:[]};
  const visit=createRecordVisit(butler,rig,station,-Math.PI/2,player.grip,player.lid);
  visit.settle(true);visit.request(0,false);
  let time=0;
  while(visit.phase==='approaching'&&time<10000){time+=16;visit.update(time);}
  expect(visit.phase).toBe('handling');expect(butler.position.distanceTo(station)).toBe(0);
  expect(player.lid.rotation.x).toBeCloseTo(-1.22);
  time+=650;visit.update(time);
  expect(player.lid.rotation.x).toBeGreaterThan(-1.2);expect(player.lid.rotation.x).toBeLessThan(0);
  expect(rig.poseReach).toHaveBeenCalled();
  visit.request(time,true);
  while(visit.phase!=='idle'&&time<20000){time+=16;visit.update(time);}
  expect(visit.phase).toBe('idle');expect(player.lid.rotation.x).toBeCloseTo(-1.22);
  expect(butler.position.distanceTo(home)).toBeCloseTo(0);
  visit.request(time,false);visit.update(time+250);visit.settle(false);
  expect(player.lid.rotation.x).toBe(0);expect(butler.position.distanceTo(home)).toBeCloseTo(0);
});

it('accepts a click on the clear lid above the platter',()=>{
  const scene=new T.Scene(),player=createTurntable(scene,{geometries:[],materials:[]});
  scene.updateMatrixWorld(true);
  const cover=player.lid.children[0];
  const target=cover.getWorldPosition(new T.Vector3());
  const normal=new T.Vector3(0,1,0).transformDirection(cover.matrixWorld);
  const ray=new T.Raycaster(target.clone().addScaledVector(normal,.2),normal.negate());
  expect(pickRoomItem(ray,scene,new Map([['record',player.body]]))?.id).toBe('record');
});

