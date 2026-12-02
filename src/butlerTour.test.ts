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

it('moves the ladder with the butler, holds it during the climb and parks it for reduced motion', () => {
  const butler=new T.Group(),ladder=new T.Group(),pose=vi.fn();
  butler.position.x=1.5;
  ladder.position.x=1;
  const tour=createButlerTour(butler,[
    {point:new T.Vector3(-2.5,0,0),face:-Math.PI/2,slideTo:-3},
    {point:new T.Vector3(-3,1,0),face:Math.PI,climb:true},
  ],pose,ladder);
  expect(tour.update(23_999,true,true)).toBe('idle');
  expect(tour.update(24_000,true,true)).toBe('sliding');
  tour.update(25_260,true,true);
  expect(ladder.position.x).toBeCloseTo(-1);
  expect(butler.position.x-ladder.position.x).toBeCloseTo(.5);
  expect(pose).toHaveBeenLastCalledWith(25_260,1,false,true);
  tour.update(26_520,true,true);
  expect(tour.update(27_100,true,true)).toBe('climbing');
  expect(ladder.position.x).toBe(-3);
  tour.update(27_200,false,true);
  expect(ladder.position.x).toBe(1);
  expect(butler.position.x).toBe(1.5);
  expect(tour.update(51_199,true,true)).toBe('idle');
});
