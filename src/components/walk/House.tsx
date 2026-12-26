import { useLayoutEffect, useMemo, useRef } from "react";
import type { InstancedMesh } from "three";
import { bounds, feet } from "@/lib/geometry";
import type { FloorPlan } from "@/lib/schema";
import { Surfaces } from "./Surfaces";
import { buildFurniture } from "./furniture";
import { landscape, populate, structure, type Part } from "./instances";

function Batch({
  parts,
  foliage = false,
}: {
  parts: Part[];
  foliage?: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (mesh.current) populate(mesh.current, parts);
  }, [parts]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, parts.length]}
      castShadow={!foliage}
      receiveShadow={!foliage}
    >
      {foliage ? <dodecahedronGeometry args={[1, 0]} /> : <boxGeometry />}
      <meshStandardMaterial flatShading={foliage} />
    </instancedMesh>
  );
}

function Structure({ plan }: { plan: FloorPlan }) {
  const { blocks, glass } = useMemo(() => structure(plan), [plan]);
  const furniture = useMemo(() => buildFurniture(plan.furniture), [plan]);
  return (
    <>
      <Batch parts={blocks} />
      {/* Transparent panes need independent depth sorting. */}
      {glass.map(({ position, size, yaw, color }, i) => (
        <mesh key={i} position={position} rotation-y={yaw}>
          <boxGeometry args={size} />
          <meshStandardMaterial
            transparent
            opacity={0.13}
            color={color}
            depthWrite={false}
          />
        </mesh>
      ))}
      <mesh geometry={furniture} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </mesh>
    </>
  );
}

function Landscape({ plan }: { plan: FloorPlan }) {
  const { trunks, crowns } = useMemo(() => landscape(plan), [plan]);
  return (
    <>
      <Batch parts={trunks} />
      <Batch parts={crowns} foliage />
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
