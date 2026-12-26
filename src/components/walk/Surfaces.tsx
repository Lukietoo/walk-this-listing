import { useMemo } from "react";
import {
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from "three";
import type { FloorPlan, Room } from "@/lib/schema";
import { feet } from "@/lib/geometry";

// A deterministic, repeating plank or grout pattern in plan units.
function surface(material: Room["floorMaterial"], unit: number) {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  const oak = material === "oak",
    color = new Color(
      {
        oak: "#d8ad82",
        tile: "#e6e1d6",
        stone: "#b8c6cb",
        concrete: "#c9c6bd",
      }[material],
    ).convertLinearToSRGB();
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const row = Math.floor(y / 32);
      const joint = oak
        ? y % 32 === 0 || (x + row * 79) % 256 === 0
        : x % 64 === 0 || y % 64 === 0;
      const grain = oak
        ? Math.sin(y * 2.8 + Math.sin((x * Math.PI) / 64) * 1.1) * 0.028 +
          Math.sin(row * 4) * 0.066
        : 0;
      const factor = joint
        ? 0.82
        : 0.966 + grain + 0.022 * Math.sin(x * 31 + y * 73);
      const i = (y * n + x) * 4;
      pixels[i] = Math.min(255, 255 * factor * color.r);
      pixels[i + 1] = Math.min(255, 255 * factor * color.g);
      pixels[i + 2] = Math.min(255, 255 * factor * color.b);
      pixels[i + 3] = 255;
    }
  const tex = new DataTexture(pixels, n, n);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.repeat.set(1 / (8 * unit), 1 / (6 * unit));
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function Floor({
  room,
  unit,
  height,
  overview,
}: {
  room: Room;
  unit: number;
  height: number;
  overview: boolean;
}) {
  const geometry = useMemo(() => {
    const shape = new Shape();
    room.polygon.forEach(([x, z], i) =>
      i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z),
    );
    shape.closePath();
    return new ShapeGeometry(shape);
  }, [room]);
  const map = useMemo(
    () => surface(room.floorMaterial, unit),
    [room.floorMaterial, unit],
  );
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} geometry={geometry} receiveShadow>
        <meshStandardMaterial map={map} side={DoubleSide} />
      </mesh>
      {!overview && room.floorMaterial !== "concrete" && (
        <mesh rotation-x={-Math.PI / 2} position-y={height} geometry={geometry}>
          <meshStandardMaterial side={DoubleSide} color="#fffaf2" />
        </mesh>
      )}
    </>
  );
}

export function Surfaces({
  plan,
  overview,
}: {
  plan: FloorPlan;
  overview: boolean;
}) {
  const unit = feet(plan);
  const height = Math.max(...plan.walls.map((w) => w.height));
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.08 * unit} receiveShadow>
        <planeGeometry args={[400 * unit, 400 * unit]} />
        <meshStandardMaterial color={overview ? "#aec1c7" : "#91ac74"} />
      </mesh>
      {plan.rooms.map((r) => (
        <Floor
          key={r.id}
          room={r}
          height={height}
          unit={unit}
          overview={overview}
        />
      ))}
    </>
  );
}
