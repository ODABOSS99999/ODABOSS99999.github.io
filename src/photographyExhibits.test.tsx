import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {photoExhibits,cameraTarget,photoTarget,buildPhotographyExhibits,photographyExhibitButtons,isPhotographyExhibit} from './photographyExhibits';
import PhotographyExhibitDialog from './PhotographyExhibitDialog';
import {fireEvent,render,screen} from '@testing-library/react';
describe('photography display',()=>{
 it('maps six authentic image targets and camera to tracked geometry',()=>{
 const scene=new T.Scene(),geo:T.BufferGeometry[]=[],mats:T.Material[]=[],textures:T.Texture[]=[],hits:T.Object3D[]=[],loaded:string[]=[];
 buildPhotographyExhibits({scene,geo,mats,textures,hits,labels:false,loadPhoto:(url,mat)=>{loaded.push(url);expect(mat.toneMapped).toBe(false)}});
 expect(loaded).toEqual(photoExhibits.map(p=>p.url));
 expect(new Set(hits.map(h=>h.userData.exhibit)).size).toBe(7);
 expect(hits.at(-1)?.userData.exhibit).toBe(cameraTarget);
 photoExhibits.forEach((p,i)=>{const photo=hits[i].children.find(o=>o.name==='owner photograph') as T.Mesh<T.BoxGeometry>;expect(photo.geometry.parameters.width/photo.geometry.parameters.height).toBeCloseTo(p.width/p.height);expect(isPhotographyExhibit(photoTarget(p.id))).toBe(true)});
 expect(photographyExhibitButtons.length).toBeGreaterThanOrEqual(3);
 expect(scene.getObjectByName('camera equipment exhibit')).toBeDefined();
 geo.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());
 });
 it('opens the exact selected print and allows native-size zoom/navigation',()=>{
 render(<PhotographyExhibitDialog target={photoTarget('concert')} onClose={()=>{}}/>);
 expect(screen.getByRole('heading',{name:'The blue hour'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Next print'}));
 expect(screen.getByRole('heading',{name:'Along the water'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Inspect detail'}));
 expect(screen.getByRole('button',{name:'Fit photo'}).getAttribute('aria-pressed')).toBe('true');
 fireEvent.click(screen.getByRole('button',{name:'In the branches'}));expect(screen.getByRole('heading',{name:'In the branches'})).toBeTruthy();
 });
 it('allows equipment exploration without making up photo settings',()=>{
 render(<PhotographyExhibitDialog target={cameraTarget} onClose={()=>{}}/>);
 fireEvent.click(screen.getByRole('button',{name:'70–300mm'}));
 expect(screen.getByText('Wildlife and distance')).toBeTruthy();
 });
})
