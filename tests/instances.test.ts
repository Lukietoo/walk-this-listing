import { expect, it } from "vitest";
import {
  BoxGeometry,
  Color,
  DodecahedronGeometry,
  InstancedMesh,
  Raycaster,
  Vector3,
} from "three";
import {
  landscape,
  populate,
  structure,
} from "../src/components/walk/instances";
import { samplePlan as plan } from "../src/data/sample-listing";
import { along, trim, wallAngle } from "../src/lib/geometry";

const { blocks, glass } = structure(plan);
const shell = new InstancedMesh(new BoxGeometry(), undefined, blocks.length);
populate(shell, blocks);

it("keeps window panes separate from opaque batches", () => {
  const windows = plan.openings.filter((o) => o.type === "window");
  expect(glass).toHaveLength(windows.length);
  for (const o of windows) {
    const wall = plan.walls.find((w) => w.id === o.wallId)!;
    const [x, z] = along(wall, o.offset + o.width / 2);
    expect(glass).toContainEqual(
      expect.objectContaining({
        position: [x, o.sill + o.height / 2, z],
        yaw: -wallAngle(wall),
        size: [o.width, o.height, 0.02],
      }),
    );
  }
});

it("leaves every opening clear and renders the surrounding trim", () => {
  const { frame } = trim(plan);
  for (const o of plan.openings) {
    const wall = plan.walls.find((w) => w.id === o.wallId)!;
    const angle = wallAngle(wall);
    const normal = new Vector3(-Math.sin(angle), 0, Math.cos(angle));
    // Cast through the actual instance transforms, stopping just beyond the wall.
    const hits = (offset: number, height: number) => {
      const [x, z] = along(wall, o.offset + offset);
      const origin = new Vector3(x, height, z).sub(normal);
      return (
        new Raycaster(origin, normal, 0, 2).intersectObject(shell).length > 0
      );
    };
    const mid = o.sill + o.height / 2;
    expect(hits(o.width / 4, mid), o.id).toBe(false);
    expect(hits(o.width / 2, mid), o.id).toBe(o.type === "window");
    expect(hits(frame / 2, mid), o.id).toBe(true);
    expect(hits(o.width - frame / 2, mid), o.id).toBe(true);
    expect(hits(o.width / 4, o.sill + o.height - frame / 2), o.id).toBe(true);
    if (o.sill) expect(hits(o.width / 4, o.sill / 2), o.id).toBe(true);
  }
});

it("preserves colors and culling bounds for every instance", () => {
  const { trunks, crowns } = landscape(plan);
  expect(trunks.length).toBeGreaterThan(0);
  expect(crowns).toHaveLength(trunks.length);
  for (const parts of [blocks, trunks, crowns]) {
    const geometry =
      parts === crowns ? new DodecahedronGeometry() : new BoxGeometry();
    const mesh = new InstancedMesh(geometry, undefined, parts.length);
    populate(mesh, parts);
    const color = new Color();
    parts.forEach((part, index) => {
      mesh.getColorAt(index, color);
      expect(color.getHexString()).toBe(part.color.slice(1));
      expect(
        mesh.boundingSphere?.containsPoint(new Vector3(...part.position)),
      ).toBe(true);
    });
  }
});
