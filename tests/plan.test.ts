import { describe, it, expect } from "vitest";
import { samplePlan as plan } from "../src/data/sample-listing";
import { floorPlanSchema, type FloorPlan, type Point } from "../src/lib/schema";
import {
  navigation,
  contains,
  along,
  wallAngle,
  bounds,
  intersects,
  radians,
} from "../src/lib/geometry";
describe("floor plan contract", () => {
  it("accepts the furnished sample", () => {
    expect(floorPlanSchema.parse(plan)).toEqual(plan);
    expect(bounds(plan)).toMatchObject({ w: 44, d: 34 });
  });
  const invalid: Record<string, (data: FloorPlan) => void> = {
    "missing wall": (p) => (p.openings[0].wallId = "absent"),
    "oversized opening": (p) => (p.openings[0].width = 45),
    "overhanging opening": (p) => (p.openings[0].offset = 43),
    "overlapping openings": (p) =>
      p.openings.push({ ...p.openings[0], id: "duplicate-position" }),
    "invalid window height": (p) =>
      (p.openings.find((o) => o.type === "window")!.sill = 9),
    "negative offset": (p) => (p.openings[0].offset = -1),
    "excessive height": (p) => (p.openings[0].height = 10),
    "two-point room": (p) => (p.rooms[0].polygon.length = 2),
    "zero thickness": (p) => (p.walls[0].thickness = 0),
    "zero length": (p) => (p.walls[0].end = p.walls[0].start),
    "negative ceiling": (p) => (p.walls[0].height = -1),
    "zero width": (p) => (p.openings[0].width = 0),
    "negative furniture dimension": (p) => (p.furniture[0].size[2] = -1),
    "missing furniture room": (p) => (p.furniture[0].roomId = "absent"),
  };
  for (const [name, mutate] of Object.entries(invalid))
    it("rejects " + name, () => {
      const copy = structuredClone(plan);
      mutate(copy);
      expect(floorPlanSchema.safeParse(copy).success).toBe(false);
    });
});
describe("navigation", () => {
  const nav = navigation(plan);
  it("keeps furniture inside its room and away from walls", () => {
    for (const f of plan.furniture) {
      const a = radians(f.rotation),
        [w, d] = f.size;
      const room = plan.rooms.find((r) => r.id === f.roomId)!;
      for (const u of [-w / 2, w / 2])
        for (const v of [-d / 2, d / 2]) {
          const p: Point = [
            f.position[0] + u * Math.cos(a) - v * Math.sin(a),
            f.position[1] + v * Math.cos(a) + u * Math.sin(a),
          ];
          expect(contains(room, p), f.id).toBe(true);
          for (const wall of plan.walls) {
            const [x, z] = wall.start,
              [x2, z2] = wall.end;
            expect(
              intersects(
                p,
                {
                  position: [(x + x2) / 2, (z + z2) / 2],
                  angle: wallAngle(wall),
                  width: Math.hypot(x - x2, z - z2),
                  depth: wall.thickness,
                },
                0.001,
              ),
              f.id,
            ).toBe(false);
          }
        }
    }
  });
  it("blocks high-speed wall crossings, but passes through the front door", () => {
    expect(nav.move([12, 32], [0, 8])[1]).toBeLessThan(34);
    expect(nav.move([14.75, 32], [0, 8])[1]).toBeCloseTo(40);
  });
  it("keeps windows solid and door centers traversable", () => {
    for (const o of plan.openings) {
      const wall = plan.walls.find((w) => w.id === o.wallId)!;
      const mid = along(wall, o.offset + o.width / 2);
      expect(nav.clear(mid), o.id).toBe(o.type !== "window");
      if (o.type === "window") continue;
      const a = wallAngle(wall);
      for (let t = -1.25; t <= 1.25; t += 0.25)
        expect(
          nav.clear([mid[0] - Math.sin(a) * t, mid[1] + Math.cos(a) * t]),
          o.id,
        ).toBe(true);
    }
  });
  it("reaches every room entry from the front door without going around the house", () => {
    const start = plan.rooms.find((r) => r.id === plan.startRoomId)!.entry
      .position;
    const queue: Point[] = [start],
      seen = new Set<string>();
    for (const p of queue) {
      for (const delta of [
        [0, 0.5],
        [0, -0.5],
        [0.5, 0],
        [-0.5, 0],
      ] as Point[]) {
        const next: Point = [p[0] + delta[0], p[1] + delta[1]];
        if (seen.has(next.join()) || !plan.rooms.some((r) => contains(r, next)))
          continue;
        if (!nav.clear(next)) continue;
        const actual = nav.move(p, delta);
        if (Math.hypot(actual[0] - next[0], actual[1] - next[1]) > 0.001)
          continue;
        seen.add(next.join());
        queue.push(next);
      }
    }
    for (const room of plan.rooms) {
      const p = room.entry.position;
      // Reaching the threshold alone isn't sufficient. Find usable space farther inside.
      expect(
        queue.some(
          (q) => contains(room, q) && Math.hypot(q[0] - p[0], q[1] - p[1]) > 2,
        ),
        room.name,
      ).toBe(true);
      expect(contains(room, p), room.id).toBe(true);
      expect(nav.clear(p), room.id).toBe(true);
      expect(
        queue.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 0.5),
        room.id,
      ).toBe(true);
    }
  });
});
