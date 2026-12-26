import { expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { OrbitControls } from "three-stdlib";
import { orbitByKey } from "@/components/walk/overview";

function overview() {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 20, 20);
  const orbit = new OrbitControls(camera);
  orbit.enableDamping = true;
  orbit.minDistance = 6;
  orbit.maxDistance = 60;
  orbit.maxPolarAngle = Math.PI * 0.48;
  return orbit;
}

it("orbits the camera about the house without changing distance", () => {
  const orbit = overview();
  const distance = orbit.getDistance();
  const tilt = orbit.getPolarAngle();
  expect(orbitByKey(orbit, "ArrowRight")).toBe(true);
  expect(orbit.getAzimuthalAngle()).toBeGreaterThan(0);
  orbitByKey(orbit, "ArrowUp");
  expect(orbit.getPolarAngle()).toBeLessThan(tilt);
  expect(orbit.getDistance()).toBeCloseTo(distance);
  for (let i = 0; i < 150; i++) orbitByKey(orbit, "ArrowDown");
  expect(orbit.getPolarAngle()).toBeCloseTo(orbit.maxPolarAngle);
  expect(orbit.target.toArray()).toEqual([0, 0, 0]);
});

it("zooms with the existing limits and leaves unrelated keys alone", () => {
  const orbit = overview();
  const distance = orbit.getDistance();
  expect(orbitByKey(orbit, "Tab")).toBe(false);
  expect(orbit.getDistance()).toBeCloseTo(distance);
  orbitByKey(orbit, "+");
  expect(orbit.getDistance()).toBeLessThan(distance);
  for (let i = 0; i < 50; i++) orbitByKey(orbit, "=");
  expect(orbit.getDistance()).toBeCloseTo(orbit.minDistance);
  for (let i = 0; i < 50; i++) orbitByKey(orbit, "-");
  expect(orbit.getDistance()).toBeCloseTo(orbit.maxDistance);
});
