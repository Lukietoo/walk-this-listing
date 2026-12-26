import type { Point } from "./schema";

// Ignore tiny thumb movements near the center. Keep diagonal speed at most one.
export function joystickInput(x: number, y: number, travel: number): Point {
  const distance = Math.hypot(x, y);
  const deadZone = travel * 0.14;
  if (distance <= deadZone) return [0, 0];
  const strength = Math.min(1, (distance - deadZone) / (travel - deadZone));
  return [(x / distance) * strength, (y / distance) * strength];
}

export function cameraLook(
  heading: number,
  pitch: number,
  horizontal: number,
  vertical: number,
) {
  return {
    heading: heading + horizontal,
    pitch: Math.min(1.25, Math.max(-1.35, pitch + (vertical * Math.PI) / 180)),
  };
}

// Keep the physical touch origin separate from the on-screen thumbstick. A
// finger near an edge should still start at rest, even when the ring shifts.
export type StickGesture = {
  pointerId: number;
  origin: Point;
  center: Point;
  axes: Point;
};

export const stickTravel = 33;
export const stickRadius = 57;

export function beginStick(
  pointerId: number,
  origin: Point,
  pad: { left: number; top: number; width: number; height: number },
): StickGesture {
  function inset(offset: number, size: number) {
    const margin = Math.min(stickRadius, size / 2);
    return Math.max(margin, Math.min(size - margin, offset));
  }
  return {
    pointerId,
    origin,
    center: [
      inset(origin[0] - pad.left, pad.width),
      inset(origin[1] - pad.top, pad.height),
    ],
    axes: [0, 0],
  };
}

export function dragStick(
  stick: StickGesture | null,
  pointerId: number,
  point: Point,
) {
  if (!stick || stick.pointerId !== pointerId) return stick;
  const axes = joystickInput(
    point[0] - stick.origin[0],
    point[1] - stick.origin[1],
    stickTravel,
  );
  if (axes[0] === stick.axes[0] && axes[1] === stick.axes[1]) return stick;
  return { ...stick, axes };
}
