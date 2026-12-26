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
// The casing narrows each opening and projects past both faces of the wall.
export function trim(plan: FloorPlan) {
  const unit = feet(plan);
  return { frame: 0.115 * unit, addedDepth: 0.07 * unit };
}

export function obstacles(plan: FloorPlan): Footprint[] {
  const { frame, addedDepth } = trim(plan);
  const clearance = 6 * feet(plan);
  const solid: Footprint[] = panels(plan)
    .filter((p) => p.bottom < clearance)
    .map((p) => ({ ...p, depth: p.depth + addedDepth }));
  for (const w of plan.walls) {
    for (const o of openingsOn(plan, w)) {
      // A sill already blocks the window. Also guard floor-level glass and low headers.
      if (o.sill > 0) continue;
      const blocked = o.type === "window" || o.height - frame < clearance;
      const width = blocked ? o.width : frame;
      const centers = blocked
        ? [o.width / 2]
        : [frame / 2, o.width - frame / 2];
      for (const center of centers)
        solid.push({
          position: along(w, o.offset + center),
          angle: wallAngle(w),
          width,
          depth: w.thickness + addedDepth,
        });
    }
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
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

// Vector from the closest point on an oriented box to the player's center.
// At a corner this points radially outward instead of along a world axis.
function contact([x, z]: Point, b: Footprint, radius: number): Point | null {
  const dx = x - b.position[0],
    dz = z - b.position[1];
  const cos = Math.cos(b.angle),
    sin = Math.sin(b.angle);
  const u = dx * cos + dz * sin,
    v = dz * cos - dx * sin;
  const du = u - clamp(u, -b.width / 2, b.width / 2);
  const dv = v - clamp(v, -b.depth / 2, b.depth / 2);
  if (du * du + dv * dv >= radius * radius) return null;
  return [du * cos - dv * sin, dv * cos + du * sin];
}

export function intersects(p: Point, b: Footprint, radius: number) {
  return contact(p, b, radius) !== null;
}

export function navigation(plan: FloorPlan) {
  const solids = obstacles(plan);
  const radius = 0.72 * feet(plan);
  const { x, z, w, d } = bounds(plan),
    margin = 12 * feet(plan);
  const clear = (p: Point) =>
    p[0] >= x - margin &&
    p[0] <= x + w + margin &&
    p[1] >= z - margin &&
    p[1] <= z + d + margin &&
    !solids.some((b) => intersects(p, b, radius));

  function move(start: Point, [dx, dz]: Point): Point {
    // Keep steps shorter than the radius so the center can't cross thin walls.
    const steps = Math.ceil(Math.hypot(dx, dz) / (radius * 0.2));
    let position = start;
    for (let i = 0; i < steps; i++) {
      const next: Point = [
        clamp(position[0] + dx / steps, x - margin, x + w + margin),
        clamp(position[1] + dz / steps, z - margin, z + d + margin),
      ];
      let adjusted = false;
      for (const box of solids) {
        const hit = contact(next, box, radius);
        if (!hit) continue;
        const distance = Math.hypot(...hit);
        if (!distance) return position;
        // Remove only penetration, preserving motion tangent to the surface.
        const push = (radius + 1e-8 - distance) / distance;
        next[0] += hit[0] * push;
        next[1] += hit[1] * push;
        adjusted = true;
      }
      // A second obstacle can push us back into the first in a tight gap.
      if (adjusted && !clear(next)) return position;
      position = next;
    }
    return position;
  }
  return { clear, move };
}
