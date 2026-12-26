import {
  lengthOf,
  type Point,
  type FloorPlan,
  type Wall,
  type Room,
} from "./schema";
export const radians = (degrees: number) => (degrees * Math.PI) / 180;
export const feet = (plan: FloorPlan) => (plan.units === "ft" ? 1 : 0.3048);
export function bounds(plan: FloorPlan) {
  const points = plan.walls.flatMap((w) => [w.start, w.end]);
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  const x = Math.min(...xs),
    z = Math.min(...zs);
  return { x, z, w: Math.max(...xs) - x, d: Math.max(...zs) - z };
}
export function contains(room: Room, [x, z]: Point) {
  let inside = false;
  room.polygon.forEach(([a, b], i, points) => {
    const [c, d] = points[(i + 1) % points.length];
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b))
      inside = !inside;
  });
  return inside;
}
export function wallAngle(w: Wall) {
  return Math.atan2(w.end[1] - w.start[1], w.end[0] - w.start[0]);
}
export function along(w: Wall, offset: number): Point {
  const a = wallAngle(w);
  return [w.start[0] + Math.cos(a) * offset, w.start[1] + Math.sin(a) * offset];
}
export function openingsOn(plan: FloorPlan, w: Wall) {
  return plan.openings
    .filter((o) => o.wallId === w.id)
    .sort((a, b) => a.offset - b.offset);
}
export type Footprint = {
  position: Point;
  width: number;
  depth: number;
  angle: number;
};
export type Panel = Footprint & { bottom: number; height: number };
// Split once for both the mesh and navigation. A window leaves a sill and a lintel.
export function panels(plan: FloorPlan): Panel[] {
  return plan.walls.flatMap((w) => {
    const parts: Panel[] = [];
    const add = (
      start: number,
      width: number,
      bottom: number,
      height: number,
    ) => {
      if (width > 1e-8 && height > 1e-8)
        parts.push({
          position: along(w, start + width / 2),
          angle: wallAngle(w),
          depth: w.thickness,
          width,
          bottom,
          height,
        });
    };
    let cursor = 0;
    for (const o of openingsOn(plan, w)) {
      add(cursor, o.offset - cursor, 0, w.height);
      add(o.offset, o.width, 0, o.sill);
      add(o.offset, o.width, o.sill + o.height, w.height - o.sill - o.height);
      cursor = o.offset + o.width;
    }
    add(cursor, lengthOf(w) - cursor, 0, w.height);
    return parts;
  });
}
export function obstacles(plan: FloorPlan): Footprint[] {
  const solid: Footprint[] = panels(plan).filter(
    (p) => p.bottom < 6 * feet(plan),
  );
  for (const w of plan.walls)
    for (const o of openingsOn(plan, w)) {
      if (o.type === "window")
        solid.push({
          position: along(w, o.offset + o.width / 2),
          angle: wallAngle(w),
          width: o.width,
          depth: w.thickness,
        });
    }
  for (const f of plan.furniture)
    if (f.type !== "rug") {
      solid.push({
        position: f.position,
        angle: radians(f.rotation),
        width: f.size[0],
        depth: f.size[1],
      });
    }
  return solid;
}
export function intersects([x, z]: Point, b: Footprint, radius: number) {
  const dx = x - b.position[0],
    dz = z - b.position[1];
  const cos = Math.cos(b.angle),
    sin = Math.sin(b.angle);
  const u = Math.max(0, Math.abs(dx * cos + dz * sin) - b.width / 2);
  const v = Math.max(0, Math.abs(dz * cos - dx * sin) - b.depth / 2);
  return u * u + v * v < radius * radius;
}
export function navigation(plan: FloorPlan) {
  const solids = obstacles(plan);
  const radius = 0.72 * feet(plan);
  const { x, z, w, d } = bounds(plan),
    margin = 12 * feet(plan);
  const clear = (p: Point) =>
    p[0] > x - margin &&
    p[0] < x + w + margin &&
    p[1] > z - margin &&
    p[1] < z + d + margin &&
    !solids.some((b) => intersects(p, b, radius));
  // Short substeps prevent tunneling. Test each axis separately to slide along walls.
  function move([x, z]: Point, [dx, dz]: Point): Point {
    const steps = Math.ceil(Math.hypot(dx, dz) / (radius * 0.4));
    for (let i = 0; i < steps; i++) {
      if (clear([x + dx / steps, z])) x += dx / steps;
      if (clear([x, z + dz / steps])) z += dz / steps;
    }
    return [x, z];
  }
  return { clear, move };
}
