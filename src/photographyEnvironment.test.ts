import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {buildPhotographyEnvironment,photographyLightTargets} from './photographyEnvironment';

describe('photography architectural environment',()=>{
 it('adds a gallery envelope with tracked resources, deliberate light aims and no interactive exhibits',()=>{
  const scene=new T.Scene(),geo:T.BufferGeometry[]=[],mats:T.Material[]=[],textures:T.Texture[]=[];
  const old=new T.MeshStandardMaterial({color:0x111111});
  for(const name of ['room floor','rear wall','left wall','right wall','ceiling']) { const o=new T.Mesh(new T.BoxGeometry(1,1,1),old);o.name=name;scene.add(o); }
  scene.add(new T.HemisphereLight(),new T.DirectionalLight());
  const root=buildPhotographyEnvironment({scene,geo,mats,textures,labels:false});
  expect(root.name).toBe('photography gallery architecture');
  expect(scene.getObjectByName('rear wall')).toBeDefined();expect((scene.getObjectByName('rear wall') as T.Mesh).material).not.toBe(old);
  const floor=scene.getObjectByName('staggered warm oak floor') as T.InstancedMesh;
  expect(floor.isInstancedMesh).toBe(true);expect(floor.count).toBeGreaterThan(150);expect(floor.count).toBeLessThanOrEqual(256);
  const lamps=scene.children.filter(o=>o instanceof T.SpotLight) as T.SpotLight[];
  expect(lamps).toHaveLength(photographyLightTargets.length);
  for(const spec of photographyLightTargets){const light=lamps.find(l=>l.name==='gallery key light: '+spec.name)!;expect(light.position.toArray()).toEqual([...spec.position]);expect(light.target.position.toArray()).toEqual([...spec.target]);expect(light.intensity).toBeGreaterThan(0)}
  expect(scene.getObjectByName('physical gallery sign backplate')).toBeDefined();
  const seat=scene.getObjectByName('slim gallery viewing bench')!;expect(seat.position.x).toBeLessThan(-3.5);
  let noninteractive=true;root.traverse(o=>{if(o.userData.exhibit)noninteractive=false;if(o instanceof T.Mesh){expect(geo.includes(o.geometry)).toBe(true);expect(mats.includes(o.material as T.Material)).toBe(true)}});
  expect(noninteractive).toBe(true);expect(textures).toHaveLength(2);for(const tex of textures)expect((tex.image as {width:number}).width).toBe(128);
  for(const g of geo)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();
 });
 it('preserves clear exhibition bays and the camera showcase',()=>{
  const scene=new T.Scene(),geo:T.BufferGeometry[]=[],mats:T.Material[]=[],textures:T.Texture[]=[];
  buildPhotographyEnvironment({scene,geo,mats,textures,labels:false});
  const box=(name:string)=>new T.Box3().setFromObject(scene.getObjectByName(name)!);
  const bench=box('slim gallery viewing bench');
  expect(bench.max.x).toBeLessThan(-2.5);expect(bench.max.y).toBeLessThan(.8);
  const sign=box('physical gallery sign backplate');expect(sign.min.y).toBeGreaterThan(5.18);
  expect(photographyLightTargets[0].target[0]).toBe(-4.7);expect(photographyLightTargets[2].target[0]).toBe(4.7);
  expect(scene.getObjectByName('gallery key light: camera showcase')).toBeDefined();
 });
});
