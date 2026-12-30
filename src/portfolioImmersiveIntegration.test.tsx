import {describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent} from '@testing-library/react';
import * as T from 'three';
import PortfolioRoomViewer from './PortfolioRoomViewer';
import {buildPortfolioScene} from './portfolioScene';
import type {RoomId} from './portfolioRoomConfig';
import {cameraTarget,photoExhibits,photoTarget} from './photographyExhibits';

const targetsByRoom:Record<RoomId,string[]>={engineering:['project-gameboy','project-filament','project-printing'],photography:[...photoExhibits.map(p=>photoTarget(p.id)),cameraTarget],business:['business-media','business-printing','business-campus','business-sly','business-flova','business-eboost','business-mercury','business-aiaa']};
function camera(w:number,h:number,yaw:number){const portrait=w/h<.85;const c=new T.PerspectiveCamera(portrait?60:50,w/h,.1,55);c.position.set(0,2.65,portrait?12.25+Math.min(1.25,Math.max(0,(.60-w/h)*5)):8.8);c.lookAt(Math.sin(yaw)*12,2.52,-5.1);c.updateMatrixWorld();return c;}
function pickRay(hits:T.Object3D[],cam:T.PerspectiveCamera,p:T.Vector3){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p.x,p.y),cam);for(const hit of ray.intersectObjects(hits,true)){let o:T.Object3D|null=hit.object;while(o&&!o.userData.exhibit)o=o.parent;if(o?.userData.exhibit)return String(o.userData.exhibit)}return undefined}
// Mirrors the viewer camera and target raycast, scanning only in-frame coordinates
// outside conservative portrait/desktop HUD exclusion bounds. This is geometric QA,
// not a substitute for a screenshot of the WebGL renderer.
describe('immersive portfolio integration',()=>{
 it.each(['engineering','photography','business'] as RoomId[])('has inspectable ray targets on desktop and mobile: %s',room=>{
  const model=buildPortfolioScene(room,undefined,false);model.scene.updateMatrixWorld(true);
  for(const [w,h] of [[1363,936],[390,844]]){
   const visible=new Set<string>();const portrait=w/h<.85;
   for(const yaw of [0,-.30,.30,-.60,.60]){
    const cam=camera(w,h,yaw);
    for(const o of model.hits){const samples:T.Vector3[]=[new T.Box3().setFromObject(o).getCenter(new T.Vector3())];
     o.traverse(child=>{if(child instanceof T.Mesh){if(!child.geometry.boundingBox)child.geometry.computeBoundingBox();const bounds=child.geometry.boundingBox;if(bounds){const v=bounds.getCenter(new T.Vector3());samples.push(v.applyMatrix4(child.matrixWorld));}}});
     for(const position of samples){const p=position.project(cam),px=(p.x+1)*w/2,py=(1-p.y)*h/2;if(p.z<1&&p.z>-1&&px>5&&px<w-5&&py>(portrait?78:100)&&py<h-(portrait?185:132)){const hit=pickRay(model.hits,cam,p);if(hit)visible.add(hit)}}
    }
   }
   expect([...targetsByRoom[room]].filter(t=>!visible.has(t)),`${room} ${w}×${h} missed physical targets`).toEqual([]);
  }
  for(const g of model.geo)g.dispose();for(const m of model.mats)m.dispose();for(const t of model.textures)t.dispose();
 });
 it('uses non-interactive instanced engineering architecture and disposes tracked surfaces',()=>{
 const m=buildPortfolioScene('engineering',undefined,false),root=m.scene.getObjectByName('Engineering · fabrication studio architecture')!;expect(root).toBeDefined();const groups:string[]=[];
 root.traverse(o=>{expect(o.userData.exhibit).toBeFalsy();if(o instanceof T.InstancedMesh)groups.push(o.name);if(o instanceof T.Mesh){expect(m.geo.includes(o.geometry)).toBe(true);expect(m.mats.includes(o.material as T.Material)).toBe(true)}});expect(groups.length).toBeGreaterThan(12);expect(m.textures.map(t=>t.name)).toContain('Procedural concrete texture');
 for(const g of m.geo)g.dispose();for(const material of m.mats)material.dispose();for(const t of m.textures)t.dispose();
 });
 it('opens each gallery button without a WebGL renderer and keeps room navigation separate',()=>{
 const open=vi.fn();render(<PortfolioRoomViewer room="photography" openExhibit={open} covered={false} motion={true} playing={false} toggleAudio={()=>{}}/>);
 fireEvent.click(screen.getByRole('button',{name:'Concert photography ↗'}));expect(screen.getByRole('heading',{name:'The blue hour'})).toBeTruthy();expect(open).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Close exhibit'}));expect(screen.queryByRole('heading',{name:'The blue hour'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Personal favorites ↗'}));expect(open).toHaveBeenCalledWith('favorite-posts');
 });
});
