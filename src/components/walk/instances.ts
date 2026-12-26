import { Color, Object3D, type InstancedMesh } from "three";
import {
  along,
  bounds,
  feet,
  openingsOn,
  panels,
  trim,
  wallAngle,
} from "../../lib/geometry";
import type { FloorPlan } from "../../lib/schema";

type Vec3 = [number, number, number];
export type Part = {
  position: Vec3;
  size: Vec3;
  yaw: number;
  color: string;
};

// Reuse one unit geometry and material for each opaque batch.
export function populate(mesh: InstancedMesh, parts: Part[]) {
  const transform = new Object3D();
  const color = new Color();
  parts.forEach(({ position, size, yaw, color: tint }, i) => {
    transform.position.set(...position);
    transform.rotation.y = yaw;
    transform.scale.set(...size);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, color.set(tint));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export function structure(plan: FloorPlan) {
  const unit = feet(plan);
  const { frame, addedDepth } = trim(plan);
  const blocks: Part[] = [];
  const glass: Part[] = [];
  for (const p of panels(plan)) {
    const [x, z] = p.position;
    blocks.push({
      position: [x, p.bottom + p.height / 2, z],
      size: [p.width, p.height, p.depth],
      yaw: -p.angle,
      color: "#fff6e9",
    });
    if (!p.bottom)
      blocks.push({
        position: [x, 0.19 * unit, z],
        size: [p.width, 0.38 * unit, p.depth + addedDepth],
        yaw: -p.angle,
        color: "#e0d6c9",
      });
  }
  for (const wall of plan.walls) {
    const yaw = -wallAngle(wall);
    const depth = wall.thickness + addedDepth;
    for (const o of openingsOn(plan, wall)) {
      const color = o.type === "door" ? "#c09367" : "#435362";
      const [x, z] = along(wall, o.offset + o.width / 2);
      const mid = o.sill + o.height / 2;
      for (const offset of [frame / 2, o.width - frame / 2]) {
        const [u, v] = along(wall, o.offset + offset);
        blocks.push({
          position: [u, mid, v],
          size: [frame, o.height, depth],
          yaw,
          color,
        });
      }
      blocks.push({
        position: [x, o.sill + o.height - frame / 2, z],
        size: [o.width, frame, depth],
        yaw,
        color,
      });
      if (o.type !== "window") continue;
      blocks.push({
        position: [x, o.sill, z],
        size: [o.width, frame, depth + 0.19 * unit],
        yaw,
        color: "#e1d6c4",
      });
      blocks.push({
        position: [x, mid, z],
        size: [frame * 0.7, o.height, frame],
        yaw,
        color,
      });
      glass.push({
        position: [x, mid, z],
        size: [o.width, o.height, 0.02 * unit],
        yaw,
        color: "#aed9ff",
      });
    }
  }
  return { blocks, glass };
}

export function landscape(plan: FloorPlan) {
  const { x, z, w, d } = bounds(plan);
  const unit = feet(plan);
  const trunks: Part[] = [],
    crowns: Part[] = [];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4;
    const radius = (35 + 6 * Math.cos(i * 78)) * unit;
    const h = (9 + 4 * Math.sin(i * 2)) * unit;
    const tx = x + w / 2 + (radius + w / 2) * Math.cos(a);
    const tz = z + d / 2 + (radius + d / 2) * Math.sin(a);
    trunks.push({
      position: [tx, h * 0.26, tz],
      size: [unit, h * 0.52, unit],
      yaw: 0,
      color: "#8b674e",
    });
    crowns.push({
      position: [tx, h * 0.87, tz],
      size: [0.45 * h, 0.66 * h, 0.45 * h],
      yaw: 0,
      color: i % 2 ? "#5c855e" : "#79975e",
    });
  }
  return { trunks, crowns };
}
