import { expect, it, vi } from 'vitest';
import * as T from 'three';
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
