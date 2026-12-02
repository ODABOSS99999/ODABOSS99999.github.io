import * as T from 'three';
import {describe,expect,it} from 'vitest';
import {createRoomObjects} from './roomObjects3D';
import {createFireplace} from './Fireplace';
const setup=()=>createRoomObjects(new T.Scene(),{geometries:[],materials:[],textures:[]});
describe('shelf models',()=>{
 it('parks the ladder at the window end of the shelf, clear of the fireplace',()=>{
  const scene=new T.Scene(),resources={geometries:[],materials:[],textures:[]};
  const ladder=createRoomObjects(scene,resources).get('ladder')!,fireplace=createFireplace(scene,resources).body;
  const wheels=ladder.children.filter(child=>child.name==='ladder-wheel');
  expect(wheels).toHaveLength(2);
  const ladderBounds=new T.Box3().setFromObject(ladder);
  const hearthBounds=new T.Box3().setFromObject(fireplace);
  expect(ladderBounds.min.x).toBeGreaterThan(1.2);
  expect(ladderBounds.max.x).toBeLessThan(2.18);
  expect(ladderBounds.max.z).toBeLessThan(hearthBounds.min.z);
  expect(hearthBounds.min.x).toBeGreaterThan(5.6);
  for(const wheel of wheels){
   expect(new T.Box3().setFromObject(wheel).min.y).toBeCloseTo(-.02,6);
   const axle=new T.Vector3(0,1,0).applyQuaternion(wheel.getWorldQuaternion(new T.Quaternion()));
   expect(Math.abs(axle.z)).toBeCloseTo(1,6);
  }
 });
 it('mounts square pixelated item frames flush to the wall without easels',()=>{
  const items=setup();
  for(const [id,height] of [['about',3.62],['favorites',2.02]] as const){
   const group=items.get(id)!;group.updateWorldMatrix(true,true);
   for(const mount of group.userData.photoMounts as T.Group[]){
    const bounds=new T.Box3().setFromObject(mount);
    const pixelBatches=mount.children.filter(child=>child instanceof T.InstancedMesh&&child.name==='item-frame-pixels');
    expect(bounds.min.y).toBeCloseTo(height,6);
    expect(bounds.min.z).toBeCloseTo(-4.91,3);
    expect(mount.name).toBe('item-frame-face');
    expect(pixelBatches.reduce((count,batch)=>count+(batch as T.InstancedMesh).count,0)).toBe(64);
    expect(pixelBatches.length).toBeLessThan(16);
    expect(mount.getObjectByName('easel')).toBeUndefined();
   }
  }
 });
 it('gives the butler a subtle idle pose that settles when motion is disabled',()=>{
  const butler=setup().get('butler')!,head=butler.getObjectByName('butler-idle-head')!;
  const update=butler.userData.updateIdle as (time:number,motion:boolean)=>void;
  const body=butler.getObjectByName('butler-idle-body')!;
  const arm=butler.getObjectByName('butler-wave-arm')!;
  update(1850,true);
  expect(arm.rotation.x).toBeLessThan(-1.5);
  update(4000,true);
  expect(body.position.y).toBeGreaterThan(0);
  expect(head.rotation.y).not.toBe(0);
  expect(head.rotation.x).not.toBe(0);
  update(4000,false);
  expect(head.rotation.x).toBe(0);
  expect(head.rotation.y).toBe(0);
  expect(body.position.y).toBe(0);
  expect(body.rotation.z).toBe(0);
  expect(Math.abs(arm.rotation.x)).toBe(0);
 });
 it('shows a lit pixel game and freezes it for reduced motion',()=>{
  const engineering=setup().get('engineering')!,screen=engineering.getObjectByName('handheld-screen') as T.Mesh,player=engineering.getObjectByName('handheld-player')!;
  expect(screen.material).toBeInstanceOf(T.MeshBasicMaterial);
  engineering.userData.updateScreen(0,true);const start=player.position.clone();
  engineering.userData.updateScreen(700,true);expect(player.position.equals(start)).toBe(false);
  engineering.userData.updateScreen(700,false);expect(player.position.equals(start)).toBe(true);
  engineering.userData.updateScreen(9000,false);expect(player.position.equals(start)).toBe(true);
 });
 it('keeps the inward-facing camera grounded',()=>{
  const items=setup(),camera=items.get('photography')!;camera.updateWorldMatrix(true,true);
  const cameraSize=new T.Box3().setFromObject(camera.getObjectByName('camera-body')!).getSize(new T.Vector3());
  const handheldSize=new T.Box3().setFromObject(items.get('engineering')!.getObjectByName('handheld-body')!).getSize(new T.Vector3());
  expect(cameraSize.y/handheldSize.y).toBeGreaterThan(.5);
  expect(cameraSize.y/handheldSize.y).toBeLessThan(.75);
  expect(cameraSize.x/handheldSize.x).toBeGreaterThan(1.3);
  expect(cameraSize.x/handheldSize.x).toBeLessThan(1.8);
  expect(camera.getObjectByName('camera-body')!.rotation.y).toBeGreaterThan(0);
  expect(new T.Box3().setFromObject(camera).min.y).toBeCloseTo(3.62,3);
 });
});

