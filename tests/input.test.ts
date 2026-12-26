import { describe, it, expect } from "vitest";
import {
  joystickInput,
  cameraLook,
  beginStick,
  dragStick,
  stickRadius,
  stickTravel,
} from "../src/lib/input";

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

describe("floating joystick", () => {
  const pad = { left: 8, top: 400, width: 160, height: 250 };
  it("starts at the thumb and leaves a stationary tap neutral", () => {
    const start = beginStick(7, [100, 500], pad);
    expect(start.center).toEqual([92, 100]);
    expect(start.axes).toEqual([0, 0]);
    expect(dragStick(start, 7, [102, 499])).toBe(start);
  });
  it("clamps the ring at safe edges without offsetting movement", () => {
    const start = beginStick(3, [9, 649], pad);
    expect(start.center).toEqual([stickRadius, pad.height - stickRadius]);
    expect(start.axes).toEqual([0, 0]);
    expect(dragStick(start, 3, [9, 649 - stickTravel])?.axes).toEqual([0, -1]);
    const opposite = beginStick(4, [167, 401], pad);
    expect(opposite.center).toEqual([pad.width - stickRadius, stickRadius]);
    expect(dragStick(opposite, 4, [167 - stickTravel, 401])?.axes).toEqual([
      -1, 0,
    ]);
  });
  it("ignores a second finger and tracks the first beyond the pad", () => {
    const start = beginStick(1, [90, 540], pad);
    const moving = dragStick(start, 1, [90, 300]);
    expect(moving?.axes).toEqual([0, -1]);
    expect(dragStick(moving, 2, [0, 500])).toBe(moving);
    expect(dragStick(moving, 1, [90, 540])?.axes).toEqual([0, 0]);
  });
  it("ignores late movements after cancellation or a new gesture", () => {
    expect(dragStick(null, 4, [70, 300])).toBeNull();
    const fresh = beginStick(5, [80, 475], pad);
    expect(dragStick(fresh, 4, [70, 300])).toBe(fresh);
    expect(dragStick(fresh, 5, [80, 475 + stickTravel])?.axes).toEqual([0, 1]);
  });
});
