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
  const horizontal = 104 * radians;
  const fov = Math.min(107, 2 * Math.atan(Math.tan(horizontal / 2) / width) / radians);
  // Keep both side-wall features within the first view, including tall phones.
  const halfWidthPerUnit = Math.tan(fov * radians / 2) * width;
  const z = Math.min(12.42, Math.max(7.50, 1.5 + 7.05 / halfWidthPerUnit));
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
