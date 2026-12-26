import { expect, it } from "vitest";
import { samplePlan as plan } from "../src/data/sample-listing";
import {
  along,
  contains,
  navigation,
  radians,
  wallAngle,
} from "../src/lib/geometry";
import type { Point } from "../src/lib/schema";

const nav = navigation(plan);

it.each(plan.rooms)(
  "allows two clear feet forward after jumping to $name",
  (room) => {
    const { position, heading } = room.entry;
    const angle = radians(heading);
    const delta: Point = [2 * Math.sin(angle), -2 * Math.cos(angle)];
    const end = nav.move(position, delta);
    expect(contains(room, end)).toBe(true);
    expect(end[0]).toBeCloseTo(position[0] + delta[0], 5);
    expect(end[1]).toBeCloseTo(position[1] + delta[1], 5);
  },
);

it("allows walking from the kitchen entry between the seats to the patio", () => {
  const { position, heading } = plan.rooms.find(
    (room) => room.id === "kitchen",
  )!.entry;
  const angle = radians(heading);
  const end = nav.move(position, [16 * Math.sin(angle), -16 * Math.cos(angle)]);
  expect(
    contains(
      plan.rooms.find((room) => room.id === "patio")!,
      end,
    ),
  ).toBe(true);
});

it("accounts for both jambs inside the front door opening", () => {
  for (const x of [13.78, 15.72]) expect(nav.clear([x, 34])).toBe(false);
  for (const x of [13.85, 15.65]) expect(nav.clear([x, 34])).toBe(true);
});

it.each([13.55, 15.95])(
  "slides past the front door corner from x=%s at walking and sprint speeds",
  (x) => {
    for (const [speed, fps] of [
      [5.4, 60],
      [10, 16],
    ]) {
      let position: Point = [x, 32];
      for (let i = 0; i < fps; i++) {
        position = nav.move(position, [0, speed / fps]);
        expect(nav.clear(position)).toBe(true);
      }
      expect(position[1]).toBeGreaterThan(32 + speed - 0.5);
      expect(position[0]).toBeCloseTo(x < 14.75 ? 13.835 : 15.665, 2);
    }
  },
);

it("glides along the rotated living room chair when walking west", () => {
  const start: Point = [11.3, 31.35];
  expect(nav.clear(start)).toBe(true);
  const end = nav.move(start, [-4, 0]);
  expect(nav.clear(end)).toBe(true);
  expect(end[1]).toBeGreaterThan(start[1] + 1);
  expect(end[0]).toBeGreaterThan(10.5);
});

it("stops at a low door header or floor-to-ceiling glass", () => {
  const low = structuredClone(plan);
  const door = low.openings.find((o) => o.id === "front")!;
  door.height = 6.1;
  expect(navigation(low).move([14.75, 32], [0, 8])[1]).toBeLessThan(34);
  door.height = 7;
  door.type = "window";
  expect(navigation(low).move([14.75, 32], [0, 8])[1]).toBeLessThan(34);
});

it("walks through every doorway in both directions", () => {
  for (const o of plan.openings) {
    if (o.type === "window") continue;
    const wall = plan.walls.find((w) => w.id === o.wallId)!;
    const [x, z] = along(wall, o.offset + o.width / 2);
    const angle = wallAngle(wall);
    for (const offset of [-1.25, 1.25]) {
      const dx = -Math.sin(angle) * offset,
        dz = Math.cos(angle) * offset;
      const [endX, endZ] = nav.move([x - dx, z - dz], [2 * dx, 2 * dz]);
      expect(endX, o.id).toBeCloseTo(x + dx, 5);
      expect(endZ, o.id).toBeCloseTo(z + dz, 5);
    }
  }
});
