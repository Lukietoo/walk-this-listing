import { describe, expect, it } from "vitest";
import { samplePlan } from "../src/data/sample-listing";
import { floorPlanSchema, type FloorPlan, type Point } from "../src/lib/schema";
import {
  along,
  feet,
  navigation,
  obstacles,
  panels,
} from "../src/lib/geometry";

// The schema accepts metric plans, and every clearance in geometry.ts is expressed through
// feet(plan). Re-express the sample in metres and check navigation doesn't change.
const M = 0.3048;
const pt = ([x, z]: Point): Point => [x * M, z * M];

function toMetres(plan: FloorPlan): FloorPlan {
  return floorPlanSchema.parse({
    ...plan,
    units: "m",
    walls: plan.walls.map((w) => ({
      ...w,
      start: pt(w.start),
      end: pt(w.end),
      thickness: w.thickness * M,
      height: w.height * M,
    })),
    openings: plan.openings.map((o) => ({
      ...o,
      offset: o.offset * M,
      width: o.width * M,
      height: o.height * M,
      sill: o.sill * M,
    })),
    rooms: plan.rooms.map((r) => ({
      ...r,
      polygon: r.polygon.map(pt),
      label: pt(r.label),
      entry: { ...r.entry, position: pt(r.entry.position) },
    })),
    furniture: plan.furniture.map((f) => ({
      ...f,
      position: pt(f.position),
      size: f.size.map((s) => s * M) as [number, number, number],
    })),
  });
}

describe("metric floor plans", () => {
  const metric = toMetres(samplePlan);
  const ftNav = navigation(samplePlan);
  const mNav = navigation(metric);

  it("parses and scales the unit helper", () => {
    expect(feet(metric)).toBeCloseTo(M, 12);
    expect(panels(metric)).toHaveLength(panels(samplePlan).length);
    expect(obstacles(metric)).toHaveLength(obstacles(samplePlan).length);
  });

  it("keeps doors open and windows solid", () => {
    for (const o of metric.openings) {
      const wall = metric.walls.find((w) => w.id === o.wallId)!;
      const mid = along(wall, o.offset + o.width / 2);
      expect(mNav.clear(mid), o.id).toBe(o.type !== "window");
    }
  });

  it("moves exactly like the same plan in feet", () => {
    const moves: [Point, Point][] = [
      [
        [12, 32],
        [0, 8],
      ],
      [
        [14.75, 32],
        [0, 8],
      ],
      ...samplePlan.rooms.flatMap((r) =>
        [
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ].map((d) => [r.entry.position, d as Point] as [Point, Point]),
      ),
    ];
    for (const [start, delta] of moves) {
      const inFeet = ftNav.move(start, delta);
      const inMetres = mNav.move(pt(start), pt(delta));
      expect(inMetres[0] / M, `${start} + ${delta}`).toBeCloseTo(inFeet[0], 6);
      expect(inMetres[1] / M, `${start} + ${delta}`).toBeCloseTo(inFeet[1], 6);
    }
  });
});
