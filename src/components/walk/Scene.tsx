import { Canvas } from "@react-three/fiber";

import { samplePlan } from "@/data/sample-listing";

import { useTour } from "./store";
import { House } from "./House";
import { Controls } from "./Controls";

export default function Scene() {
  const overview = useTour((s) => s.overview);
  const evening = useTour((s) => s.evening);
  return (
    <Canvas
      frameloop="demand"
      shadows
      dpr={[1, 1.5]}
      gl={{ antialias: true }}
      camera={{ fov: 72, near: 0.055, far: 230 }}
      style={{ touchAction: "none", cursor: overview ? "grab" : "crosshair" }}
    >
      <House plan={samplePlan} overview={overview} evening={evening} />
      <Controls plan={samplePlan} />
    </Canvas>
  );
}
