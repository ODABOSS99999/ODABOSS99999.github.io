import * as T from 'three';
import {describe,expect,it} from 'vitest';
import {addLuxuryDetails,createTurntable} from './luxuryRoom';
describe('working turntable',()=>{
 it('spins the platter and lowers the arm while playing, then returns the arm when paused',()=>{
  const scene=new T.Scene(),resources={geometries:[] as T.BufferGeometry[],materials:[] as T.Material[]};
  const player=createTurntable(scene,resources),platter=player.body.getObjectByName('record-platter')!,arm=player.body.getObjectByName('record-tonearm')!;
  player.update(0,false,true);const restingArm=arm.rotation.y;
  for(let t=16;t<=2000;t+=16)player.update(t,true,true);
  expect(platter.rotation.y).toBeLessThan(-1);expect(arm.rotation.y).toBeLessThan(restingArm-.5);
  for(let t=2016;t<=5000;t+=16)player.update(t,false,true);
  expect(arm.rotation.y).toBeCloseTo(restingArm,2);
  const stopped=platter.rotation.y;player.update(5016,false,true);expect(Math.abs(platter.rotation.y-stopped)).toBeLessThan(.001);
  resources.geometries.forEach(g=>g.dispose());resources.materials.forEach(m=>m.dispose());
 });

 it('keeps the disc still when reduced motion is requested',()=>{
  const player=createTurntable(new T.Scene(),{geometries:[],materials:[]}),platter=player.body.getObjectByName('record-platter')!;
  player.update(0,true,false);player.update(1000,true,false);expect(platter.rotation.y).toBe(0);
 });
});

describe('window and wall landscape',()=>{
 it('moves both cloud banks with the room clock and leaves them still when it pauses',()=>{
  const scene=new T.Scene(),details=addLuxuryDetails(scene,{geometries:[],materials:[]});
  const banks=scene.children.filter(child=>child.name==='window-cloud-bank');
  expect(banks).toHaveLength(2);
  const daylight={daylight:1,lamplight:0,darkroom:0};
  details.update(daylight,0);
  expect(banks.map(bank=>bank.position.x)).toEqual([0,0]);
  details.update(daylight,5);
  const positions=banks.map(bank=>bank.position.x);
  expect(positions.every(x=>x>0)).toBe(true);
  details.update({daylight:0,lamplight:1,darkroom:0},5);
  expect(banks.map(bank=>bank.position.x)).toEqual(positions);
  const painting=scene.getObjectByName('Spruce lake pixel painting')!;
  const canvas=painting.children.find(child=>child instanceof T.Mesh && child.geometry instanceof T.PlaneGeometry) as T.Mesh<T.PlaneGeometry,T.MeshLambertMaterial>;
  expect(canvas.material.map?.image).toMatchObject({width:32,height:20});
  expect(canvas.getWorldDirection(new T.Vector3()).x).toBeCloseTo(-1);
 });
});