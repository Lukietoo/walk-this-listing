import { useMemo } from "react";
import {
  along,
  bounds,
  feet,
  openingsOn,
  panels,
  trim,
  wallAngle,
} from "@/lib/geometry";
import type { FloorPlan } from "@/lib/schema";
import { Surfaces } from "./Surfaces";
import { buildFurniture } from "./furniture";

type Vec3 = [number, number, number];
function Block({ at, size, color }: { at: Vec3; size: Vec3; color: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Structure({ plan }: { plan: FloorPlan }) {
  const unit = feet(plan);
  const { frame, addedDepth } = trim(plan);
  const pieces = useMemo(() => panels(plan), [plan]);
  const furniture = useMemo(() => buildFurniture(plan.furniture), [plan]);
  return (
    <>
      {pieces.map(
        ({ position: [x, z], angle, bottom, width, height, depth }, i) => (
          <group key={i} position={[x, bottom, z]} rotation-y={-angle}>
            <Block
              at={[0, height / 2, 0]}
              size={[width, height, depth]}
              color="#fff6e9"
            />
            {!bottom && (
              <Block
                at={[0, 0.19 * unit, 0]}
                size={[width, 0.38 * unit, depth + addedDepth]}
                color="#e0d6c9"
              />
            )}
          </group>
        ),
      )}
      {plan.walls.flatMap((w) =>
        openingsOn(plan, w).map((o) => {
          const [x, z] = along(w, o.offset + o.width / 2);
          const depth = w.thickness + addedDepth;
          const color = o.type === "door" ? "#c09367" : "#435362";
          return (
            <group
              key={o.id}
              position={[x, o.sill, z]}
              rotation-y={-wallAngle(w)}
            >
              {[-1, 1].map((s) => (
                <Block
                  key={s}
                  at={[s * (o.width / 2 - frame / 2), o.height / 2, 0]}
                  size={[frame, o.height, depth]}
                  color={color}
                />
              ))}
              <Block
                at={[0, o.height - frame / 2, 0]}
                size={[o.width, frame, depth]}
                color={color}
              />
              {o.type === "window" && (
                <>
                  <Block
                    at={[0, 0, 0]}
                    size={[o.width, frame, depth + 0.19 * unit]}
                    color="#e1d6c4"
                  />
                  <Block
                    at={[0, o.height / 2, 0]}
                    size={[frame * 0.7, o.height, frame]}
                    color={color}
                  />
                  <mesh position-y={o.height / 2}>
                    <boxGeometry args={[o.width, o.height, 0.02 * unit]} />
                    <meshStandardMaterial
                      transparent
                      opacity={0.13}
                      color="#aed9ff"
                      depthWrite={false}
                    />
                  </mesh>
                </>
              )}
            </group>
          );
        }),
      )}
      <mesh geometry={furniture} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </mesh>
    </>
  );
}
function Landscape({ plan }: { plan: FloorPlan }) {
  const { x, z, w, d } = bounds(plan),
    unit = feet(plan);
  return (
    <>
      {Array.from({ length: 44 }, (_, i) => {
        const a = i * 2.4,
          radius = (35 + 6 * Math.cos(i * 78)) * unit;
        const h = (9 + 4 * Math.sin(i * 2)) * unit;
        return (
          <group
            key={i}
            position={[
              x + w / 2 + (radius + w / 2) * Math.cos(a),
              0,
              z + d / 2 + (radius + d / 2) * Math.sin(a),
            ]}
          >
            <Block
              at={[0, h * 0.26, 0]}
              size={[unit, h * 0.52, unit]}
              color="#8b674e"
            />
            <mesh position-y={h * 0.87} scale={[0.45 * h, 0.66 * h, 0.45 * h]}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial
                color={i % 2 ? "#5c855e" : "#79975e"}
                flatShading
              />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
export function House({
  plan,
  overview,
  evening,
}: {
  plan: FloorPlan;
  overview: boolean;
  evening: boolean;
}) {
  const { x, z, w, d } = bounds(plan);
  const unit = feet(plan);
  const span = Math.max(w, d);
  return (
    <>
      <color attach="background" args={[evening ? "#465775" : "#cde9fd"]} />
      <fog
        attach="fog"
        args={[
          evening ? "#5a6280" : "#daedff",
          overview ? span * 3 : 32 * unit,
          overview ? span * 4 : 105 * unit,
        ]}
      />
      <hemisphereLight
        args={[
          evening ? "#a2b6f7" : "#fff9ef",
          evening ? "#c79270" : "#eedcca",
          evening ? 0.85 : 1.88,
        ]}
      />
      <directionalLight
        key={overview ? "overview" : "walk"}
        position={[-25, 35, -22]}
        intensity={evening ? 0.35 : 1.45}
        color={evening ? "#a0b8fa" : "#fff2d7"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-autoUpdate={false}
        shadow-needsUpdate={true}
        shadow-camera-left={-span * 1.15}
        shadow-camera-right={span * 1.15}
        shadow-camera-top={span * 1.15}
        shadow-camera-bottom={-span * 1.15}
        shadow-camera-far={150}
        shadow-normalBias={0.035}
        shadow-bias={-0.0003}
        shadow-radius={3}
      />
      <directionalLight
        position={[6, 10, 4]}
        intensity={evening ? 0.48 : 0.64}
        color={evening ? "#ffd399" : "#fff"}
      />
      {plan.rooms
        .filter((r) => r.floorMaterial !== "concrete")
        .map((r) => (
          <pointLight
            key={r.id}
            position={[r.label[0], 7.8 * unit, r.label[1]]}
            color={evening ? "#ffba73" : "#ffefd9"}
            intensity={(evening ? 116 : 24) * unit * unit}
            distance={19 * unit}
            decay={2}
          />
        ))}
      <Surfaces plan={plan} overview={overview} />
      <Structure plan={plan} />
      {!overview && <Landscape plan={plan} />}
      {overview && (
        <gridHelper
          args={[span * 3, 60, "#93aab5", "#9cb2bd"]}
          position={[x + w / 2, -0.07 * unit, z + d / 2]}
        />
      )}
    </>
  );
}
