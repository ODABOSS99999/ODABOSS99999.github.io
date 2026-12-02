import { expect, it } from 'vitest';
import { advanceRoomView, clampRoomPitch, clampRoomYaw, getRoomCameraFraming, roomMotionEnabled } from './roomCamera';

it('keeps the expanded room view within its reachable yaw range', () => {
  const degrees = 180 / Math.PI;
  expect(clampRoomYaw(-2) * degrees).toBeCloseTo(-72);
  expect(clampRoomYaw(2) * degrees).toBeCloseTo(72);
  expect(clampRoomYaw(0.3)).toBe(0.3);
  expect(clampRoomPitch(-2) * degrees).toBeCloseTo(-55);
  expect(clampRoomPitch(2) * degrees).toBeCloseTo(60);
});

it('eases room turns toward their target and respects reduced motion', () => {
  const current = { yaw: 0, pitch: 0 };
  const target = { yaw: 0.4, pitch: -0.2 };
  const eased = advanceRoomView(current, target, 1 / 60, true);

  expect(eased.yaw).toBeGreaterThan(current.yaw);
  expect(eased.yaw).toBeLessThan(target.yaw);
  expect(eased.pitch).toBeLessThan(current.pitch);
  expect(eased.pitch).toBeGreaterThan(target.pitch);
  expect(advanceRoomView(current, target, 1 / 60, false)).toEqual(target);
});

it('frames the shelves and hearth from the starting view on desktop and mobile', () => {
  const desktopAspect = 1440 / 900;
  const phoneAspect = 390 / 734;
  const desktop = getRoomCameraFraming(desktopAspect);
  const phone = getRoomCameraFraming(phoneAspect);
  const horizontal = 2 * Math.atan(Math.tan(desktop.fov * Math.PI / 360) * desktopAspect);
  expect(horizontal * 180 / Math.PI).toBeCloseTo(76);
  expect(phone.fov).toBeGreaterThan(desktop.fov);
  expect(phone.fov).toBeLessThanOrEqual(100);
  expect(phone.z).toBeGreaterThan(desktop.z);
  for(const [aspect,view] of [[desktopAspect,desktop],[phoneAspect,phone]] as const){
    expect((view.z+.9)*Math.tan(view.fov*Math.PI/360)*aspect).toBeGreaterThanOrEqual(6.44);
  }
  expect(phone.z).toBeLessThan(10);
  expect(desktop.z).toBeLessThan(8);
});

it('animates only when site motion is enabled, motion is not reduced, and the page is visible', () => {
  expect(roomMotionEnabled(true, false, true)).toBe(true);
  expect(roomMotionEnabled(false, false, true)).toBe(false);
  expect(roomMotionEnabled(true, true, true)).toBe(false);
  expect(roomMotionEnabled(true, false, false)).toBe(false);
});
