export type RoomView = { yaw: number; pitch: number };
const radians = Math.PI / 180;
const roomYawLimit = 72 * radians;
export const roomRestPitch = 2 * radians;

export function clampRoomYaw(yaw: number) {
  return Math.max(-roomYawLimit, Math.min(roomYawLimit, yaw));
}

export function clampRoomPitch(pitch: number) {
  return Math.max(-55 * radians, Math.min(60 * radians, pitch));
}

export function getRoomCameraFraming(aspect: number) {
  const width = Math.max(aspect, 0.25);
  const horizontal = 76 * radians;
  const fov = Math.min(100, 2 * Math.atan(Math.tan(horizontal / 2) / width) / radians);
  // Keep the open shelves and hearth within the first view, including tall phones.
  const halfWidthPerUnit = Math.tan(fov * radians / 2) * width;
  const z = Math.min(12.75, Math.max(6.6, -.9 + 6.45 / halfWidthPerUnit));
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
