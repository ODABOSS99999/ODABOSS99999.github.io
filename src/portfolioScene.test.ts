import {describe,it,expect} from 'vitest';
import {buildPortfolioScene,ownPhotos} from './portfolioScene';
import {adjacentRoom,roomDetails} from './portfolioRoomConfig';
import type {RoomId} from './portfolioRoomConfig';
import {cameraTarget,photoExhibits,photoTarget} from './photographyExhibits';
import * as T from 'three';
describe('three-dimensional portfolio rooms',()=>{
 it.each(['engineering','photography','business'] as RoomId[])('constructs a real architectural room with clickable exhibits: %s',room=>{
  const photos:string[]=[];const m=buildPortfolioScene(room,(url,material)=>{photos.push(url);expect(material.type).toBe('MeshBasicMaterial');expect(material.toneMapped).toBe(false)},false);
  const names:string[]=[];m.scene.traverse(o=>names.push(o.name));
  for(const n of ['room floor','rear wall','left wall','right wall','ceiling'])expect(names).toContain(n);
  expect(m.geo.length).toBeGreaterThan(30);expect(m.hits.length).toBeGreaterThanOrEqual(3);expect(photos.length).toBeGreaterThanOrEqual(2);
  const targets=m.hits.map(x=>x.userData.exhibit);if(room==='photography'){for(const e of photoExhibits)expect(targets).toContain(photoTarget(e.id));expect(targets).toContain(cameraTarget)}else for(const e of roomDetails[room].exhibits)expect(targets).toContain(e.target);
  expect(photos.every(x=>[...ownPhotos.gallery,...ownPhotos.brand,...ownPhotos.projects].includes(x))).toBe(true);
  m.geo.forEach(g=>g.dispose());m.mats.forEach(x=>x.dispose());
 });
 it('has different architecture and lighting for the three rooms',()=>{
  const e=buildPortfolioScene('engineering',undefined,false),p=buildPortfolioScene('photography',undefined,false),b=buildPortfolioScene('business',undefined,false);
  expect(e.scene.getObjectByName('civilian 3D printer exhibit')).not.toBeUndefined();expect(p.scene.getObjectByName('camera equipment exhibit')).not.toBeUndefined();expect(b.scene.getObjectByName('architectural agency windows')).not.toBeUndefined();
  const colors=[e,p,b].map(m=>(m.scene.background as T.Color).getHex());expect(new Set(colors).size).toBe(3);
  for(const m of [e,p,b]){m.geo.forEach(g=>g.dispose());m.mats.forEach(x=>x.dispose())}
 });
 it('wraps both arrow directions across the library and direct rooms',()=>{expect(adjacentRoom('library',1)).toBe('engineering');expect(adjacentRoom('engineering',1)).toBe('photography');expect(adjacentRoom('photography',1)).toBe('business');expect(adjacentRoom('business',1)).toBe('library');expect(adjacentRoom('library',-1)).toBe('business')});
});
