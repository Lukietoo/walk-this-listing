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
