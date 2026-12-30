import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {buildPortfolioScene} from './portfolioScene';
describe('Business architecture',()=>{
 it('adds modeled materials and spatial props without replacing existing exhibit targets',()=>{
  const s=buildPortfolioScene('business',undefined,false);
  for(const n of ['staggered oak flooring','studio walnut storage credenza','studio left walnut backplate','window perimeter oak head','meeting chair frame','woven desk zone rug','studio timber coffer','large olive floor planter','swivel gas lift','soft grounded contact shadow']) expect(s.scene.getObjectByName(n)).toBeDefined();
  expect(s.scene.getObjectByName('staggered oak flooring')).toBeInstanceOf(T.InstancedMesh);
  expect(s.textures.length).toBeGreaterThanOrEqual(4);
  for(const t of ['business-media','business-printing','business-campus']) expect(s.hits.some(h=>h.userData.exhibit===t)).toBe(true);
  expect(s.scene.getObjectByName('agency chair')?.getObjectByName('swivel gas lift')).toBeDefined();
  const bbox = new T.Box3().setFromObject(s.scene.getObjectByName('agency chair')!);
  expect(bbox.min.y).toBeLessThan(.16);
  const mats = new Set(s.mats); expect(mats.size).toBe(s.mats.length);
  s.geo.forEach(g=>g.dispose());s.mats.forEach(m=>m.dispose());s.textures.forEach(t=>t.dispose());
 });
 it.each([[1440,900],[390,844]])('each viewport supports visible hit geometry at front camera / navigation', (w,h)=>{
  const s=buildPortfolioScene('business',undefined,false);
  const portrait=w/h<.85;const cam=new T.PerspectiveCamera(portrait?67:50,w/h,.1,55);
  cam.position.set(0,2.65,portrait?12:8.8);cam.lookAt(0,2.52,-5.1);cam.updateMatrixWorld();s.scene.updateMatrixWorld(true);
  const hits=s.hits.map(o=>({id:o.userData.exhibit,pos:new T.Box3().setFromObject(o).getCenter(new T.Vector3()).project(cam)}));
  expect(hits.some(x=>Math.abs(x.pos.x)<1&&Math.abs(x.pos.y)<1)).toBe(true);
  console.log('viewport',w,h,'visible front hit centers:',hits.filter(x=>Math.abs(x.pos.x)<1&&Math.abs(x.pos.y)<1).map(x=>x.id));
  s.geo.forEach(g=>g.dispose());s.mats.forEach(m=>m.dispose());s.textures.forEach(t=>t.dispose());
 });
})
