export type RoomView = { yaw: number; pitch: number };
const radians = Math.PI / 180;
const roomYawLimit = 72 * radians;
export const roomRestPitch = 8 * radians;

export function clampRoomYaw(yaw: number) {
  return Math.max(-roomYawLimit, Math.min(roomYawLimit, yaw));
}

export function clampRoomPitch(pitch: number) {
  return Math.max(-55 * radians, Math.min(60 * radians, pitch));
}

export function getRoomCameraFraming(aspect: number) {
  const width = Math.max(aspect, 0.25);
  // Use a wide forward view, with a vertical cap for narrow screens.
  const horizontal = 108 * radians;
  const fov = Math.min(100, 2 * Math.atan(Math.tan(horizontal / 2) / width) / radians);
  // On portrait screens, put the chair farther back to keep the side walls in view.
  const z = Math.min(12.1, Math.max(8.3, 2.1 + 6.6 / (Math.tan(fov * radians / 2) * width)));
  return { fov, z };
}

export function roomMotionEnabled(preference: boolean, reducedMotion: boolean, visible: boolean) {
  return preference && !reducedMotion && visible;
}

export function advanceRoomView(current: RoomView, target: RoomView, elapsedSeconds: number, motion: boolean): RoomView {
  if (!motion) return target;
  const progress = 1 - Math.exp(-12 * Math.min(Math.max(elapsedSeconds, 0), 0.05));
  return {
    yaw: current.yaw + (target.yaw - current.yaw) * progress,
    pitch: current.pitch + (target.pitch - current.pitch) * progress,
  };
}
