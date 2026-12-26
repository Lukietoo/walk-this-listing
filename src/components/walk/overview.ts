import type { OrbitControls } from "@react-three/drei";
import type { ComponentRef } from "react";

export type Orbit = ComponentRef<typeof OrbitControls>;

// Use the same damping, zoom limits and change events as mouse and touch.
export function orbitByKey(orbit: Orbit, key: string) {
  const step = Math.PI / 12;
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
      orbit.setAzimuthalAngle(
        orbit.getAzimuthalAngle() + (key === "ArrowLeft" ? -step : step),
      );
      break;
    case "ArrowUp":
    case "ArrowDown":
      orbit.setPolarAngle(
        orbit.getPolarAngle() + (key === "ArrowUp" ? -step : step),
      );
      break;
    case "+":
    case "=":
      orbit.dollyIn(0.9);
      break;
    case "-":
      orbit.dollyOut(0.9);
      break;
    default:
      return false;
  }
  return true;
}
