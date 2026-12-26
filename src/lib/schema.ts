import { z } from "zod";

const positive = z.number().positive();
const id = z.string().trim().min(1);
const point = z.tuple([z.number(), z.number()]);
const wall = z.object({
  id,
  start: point,
  end: point,
  thickness: positive,
  height: positive,
});
const opening = z.object({
  id,
  wallId: id,
  type: z.enum(["door", "window", "sliding-door"]),
  offset: z.number().nonnegative(),
  width: positive,
  height: positive,
  sill: z.number().nonnegative().default(0),
  hinge: z.enum(["start", "end"]).optional(),
  swing: z.union([z.literal(-1), z.literal(1)]).optional(),
});
const pose = z.object({ position: point, heading: z.number() });
const room = z.object({
  id,
  name: id,
  polygon: z.array(point).min(3),
  floorMaterial: z.enum(["oak", "tile", "stone", "concrete"]),
  label: point,
  entry: pose,
});
const furniture = z.object({
  id,
  roomId: id,
  type: z.enum([
    "bed",
    "sofa",
    "coffee-table",
    "dining-table",
    "chair",
    "counter",
    "island",
    "dresser",
    "tub",
    "toilet",
    "vanity",
    "desk",
    "plant",
    "washer",
    "rug",
    "console",
    "stool",
  ]),
  position: point,
  rotation: z.number(),
  size: z.tuple([positive, positive, positive]),
});
export type Point = z.infer<typeof point>;
export type Pose = z.infer<typeof pose>;
export type Wall = z.infer<typeof wall>;
export type Opening = z.infer<typeof opening>;
export type Room = z.infer<typeof room>;
export type Furniture = z.infer<typeof furniture>;

export function lengthOf(w: Wall) {
  return Math.hypot(w.end[0] - w.start[0], w.end[1] - w.start[1]);
}

export const floorPlanSchema = z
  .object({
    units: z.enum(["ft", "m"]),
    listing: z
      .object({
        address: id.optional(),
        price: positive.optional(),
        beds: z.number().int().nonnegative().optional(),
        baths: z.number().nonnegative().optional(),
        sqft: positive.optional(),
        sourceUrl: z.url().optional(),
        stories: positive.int().optional(),
      })
      .optional(),
    walls: z.array(wall).min(1),
    openings: z.array(opening),
    rooms: z.array(room).min(1),
    furniture: z.array(furniture),
    startRoomId: id,
  })
  .superRefine((plan, ctx) => {
    function issue(path: (string | number)[], message: string) {
      ctx.addIssue({ code: "custom", path, message });
    }
    for (const key of ["walls", "rooms", "openings", "furniture"] as const) {
      const seen = new Set<string>();
      plan[key].forEach(({ id }, i) => {
        if (seen.has(id)) issue([key, i, "id"], "Duplicate ID");
        seen.add(id);
      });
    }
    const walls = new Map(plan.walls.map((w) => [w.id, w]));
    plan.walls.forEach((w, i) => {
      if (!lengthOf(w)) issue(["walls", i], "Wall has zero length");
    });
    plan.openings.forEach((o, i) => {
      const w = walls.get(o.wallId);
      const path = ["openings", i];
      if (!w) return issue([...path, "wallId"], "Unknown wall");
      if (o.offset + o.width > lengthOf(w) + 1e-8)
        issue(path, "Opening extends beyond wall");
      if (o.sill + o.height > w.height)
        issue(path, "Opening exceeds wall height");
      if (o.type !== "window" && o.sill !== 0)
        issue(path, "Doors must start at floor level");
      if (
        plan.openings
          .slice(0, i)
          .some(
            (p) =>
              p.wallId === o.wallId &&
              p.offset < o.offset + o.width &&
              o.offset < p.offset + p.width,
          )
      )
        issue(path, "Overlapping openings");
    });
    const rooms = new Set(plan.rooms.map((r) => r.id));
    if (!rooms.has(plan.startRoomId))
      issue(["startRoomId"], "Unknown start room");
    plan.furniture.forEach((f, i) => {
      if (!rooms.has(f.roomId))
        issue(["furniture", i, "roomId"], "Unknown room");
    });
  });
export type FloorPlan = z.infer<typeof floorPlanSchema>;
