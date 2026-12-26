import { describe, it, expect } from "vitest";
import { joystickInput, cameraLook } from "../src/lib/input";

describe("touch controller", () => {
  it("rests at zero through small thumb movements", () => {
    expect(joystickInput(0, 0, 33)).toEqual([0, 0]);
    expect(joystickInput(-2, 3, 33)).toEqual([0, 0]);
  });
  it("scales smoothly outside the dead zone", () => {
    const [x, z] = joystickInput(0, -57, 100);
    expect(x).toBe(0);
    expect(z).toBeCloseTo(-0.5);
  });
  it("limits a diagonal drag to walking speed without changing direction", () => {
    const [x, z] = joystickInput(-60, 80, 33);
    expect(x).toBeCloseTo(-0.6);
    expect(z).toBeCloseTo(0.8);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });
});
describe("camera input", () => {
  it("preserves continuous turns through north and clamps extreme pitch", () => {
    expect(cameraLook(350, 0, 20, 270)).toEqual({ heading: 370, pitch: 1.25 });
    expect(cameraLook(3, 0, -5, -270)).toEqual({ heading: -2, pitch: -1.35 });
  });
  it("converts vertical degrees to camera radians", () => {
    expect(cameraLook(40, 0, 0, 45).pitch).toBeCloseTo(Math.PI / 4);
  });
});
