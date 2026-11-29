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

it('frames the collections from closer to the chair on desktop and mobile', () => {
  const desktopAspect = 1440 / 900;
  const phoneAspect = 390 / 734;
  const desktop = getRoomCameraFraming(desktopAspect);
  const phone = getRoomCameraFraming(phoneAspect);
  const horizontal = 2 * Math.atan(Math.tan(desktop.fov * Math.PI / 360) * desktopAspect);
  expect(horizontal * 180 / Math.PI).toBeCloseTo(86);
  expect(phone.fov).toBeGreaterThan(desktop.fov);
  expect(phone.fov).toBeLessThanOrEqual(84);
  expect(phone.z).toBeGreaterThan(desktop.z);
  expect(desktop.z).toBeLessThan(6);
  expect(phone.z).toBeLessThan(9);
  expect((phone.z + 2.95) * Math.tan(phone.fov * Math.PI / 360) * phoneAspect).toBeGreaterThan(4.65);
});

it('animates only when site motion is enabled, motion is not reduced, and the page is visible', () => {
  expect(roomMotionEnabled(true, false, true)).toBe(true);
  expect(roomMotionEnabled(false, false, true)).toBe(false);
  expect(roomMotionEnabled(true, true, true)).toBe(false);
  expect(roomMotionEnabled(true, false, false)).toBe(false);
});
