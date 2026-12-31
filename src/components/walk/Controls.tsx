import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useMemo } from "react";
import { bounds, feet, navigation, radians } from "@/lib/geometry";
import type { FloorPlan } from "@/lib/schema";
import { cameraLook } from "@/lib/input";
import { orbitByKey, type Orbit } from "./overview";
import { useTour } from "./store";

export function Controls({ plan }: { plan: FloorPlan }) {
  const invalidate = useThree((state) => state.invalidate);
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const canvas = gl.domElement;
  const overview = useTour((s) => s.overview);
  const destination = useTour((s) => s.destination);
  const orbit = useRef<Orbit>(null);
  const keys = useRef(new Set<string>());
  const current = useRef({ ...destination, pitch: -0.145 });
  const nav = useMemo(() => navigation(plan), [plan]);
  const { x, z, w, d } = bounds(plan);
  const unit = feet(plan);
  const span = Math.max(w, d);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const distance = span * Math.max(1, 0.38 + 0.75 / aspect);

  useEffect(() => {
    // Context loss is a canvas event, outside React's render error boundary.
    const lost = () => {
      if (canvas.isConnected) useTour.getState().fail("lost");
    };
    canvas.addEventListener("webglcontextlost", lost);
    if (gl.getContext().isContextLost()) lost();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, gl]);
  useEffect(() => {
    current.current = { ...destination, pitch: -0.145 };
    invalidate();
  }, [destination, invalidate]);
  useEffect(() => {
    if (overview) {
      document.exitPointerLock?.();
      camera.position.set(
        x + w / 2,
        distance * 0.86,
        z + d / 2 + distance * 0.55,
      );
      camera.lookAt(x + w / 2, 0, z + d / 2);
      keys.current.clear();
    }
    invalidate();
  }, [camera, overview, x, z, w, d, distance, invalidate]);
  useEffect(() => {
    let pointer: number | undefined,
      startX = 0,
      startY = 0,
      px = 0,
      py = 0,
      moved = false;
    const look = (dx: number, dy: number, scale: number) => {
      const view = current.current;
      invalidate();
      Object.assign(
        view,
        cameraLook(view.heading, view.pitch, dx * scale, -dy * scale),
      );
    };
    const down = (e: PointerEvent) => {
      if (
        pointer !== undefined ||
        useTour.getState().mapOpen ||
        overview ||
        e.button !== 0 ||
        document.pointerLockElement === canvas
      )
        return;
      pointer = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      px = e.clientX;
      py = e.clientY;
      moved = false;
      canvas.setPointerCapture(pointer);
    };
    const drag = (e: PointerEvent) => {
      if (e.pointerId !== pointer || overview) return;
      const dx = e.clientX - px,
        dy = e.clientY - py;
      // A slow drag can travel far in one-pixel steps. Check displacement
      // from the press and remember the drag even if it returns to the start.
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 1) moved = true;
      look(dx, dy, e.pointerType === "mouse" ? 0.16 : 0.23);
      px = e.clientX;
      py = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = undefined;
    };
    const failed = () => useTour.setState({ lockFailed: true, locked: false });
    const enter = (e: MouseEvent) => {
      if (
        moved ||
        useTour.getState().mapOpen ||
        overview ||
        document.pointerLockElement ||
        ("pointerType" in e && e.pointerType === "touch")
      )
        return;
      if (!canvas.requestPointerLock) return failed();
      try {
        canvas.requestPointerLock()?.catch(failed);
      } catch {
        failed();
      }
    };
    const mouse = (e: MouseEvent) => {
      if (
        document.pointerLockElement === canvas &&
        !overview &&
        !useTour.getState().mapOpen
      )
        look(e.movementX, e.movementY, 0.115);
    };
    const lock = () => {
      // A lock request can resolve after the room picker opens. Never capture
      // the pointer while a modal takes ownership of keyboard and mouse input.
      if (
        document.pointerLockElement === canvas &&
        useTour.getState().mapOpen
      ) {
        document.exitPointerLock();
        keys.current.clear();
        return;
      }
      useTour.setState({
        locked: document.pointerLockElement === canvas,
        lockFailed: false,
      });
      keys.current.clear();
    };
    const keydown = (e: KeyboardEvent) => {
      const tour = useTour.getState();
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.defaultPrevented ||
        tour.mapOpen ||
        tour.status !== "ready"
      )
        return;
      if (e.code === "KeyM" && !e.repeat) {
        useTour.setState({ mapOpen: true });
        return;
      }
      if (e.code === "KeyO" && !e.repeat) {
        tour.toggleOverview();
        return;
      }
      if (overview) {
        if (orbit.current && orbitByKey(orbit.current, e.key))
          e.preventDefault();
        return;
      }
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.current.add(e.code);
      invalidate();
    };
    const keyup = (e: KeyboardEvent) => keys.current.delete(e.code);
    const reset = () => {
      keys.current.clear();
      useTour.setState({ stick: null });
      pointer = undefined;
    };
    const unsubscribe = useTour.subscribe((s, old) => {
      if (s.mapOpen && !old.mapOpen && document.pointerLockElement === canvas)
        document.exitPointerLock();
      if ((s.mapOpen && !old.mapOpen) || s.destination !== old.destination)
        reset();
      if (s.stick !== old.stick || s.mapOpen !== old.mapOpen) invalidate();
    });
    canvas.addEventListener("click", enter);
    document.addEventListener("pointerlockerror", failed);
    window.addEventListener("blur", reset);
    window.addEventListener("resize", reset);
    document.addEventListener("visibilitychange", reset);
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    document.addEventListener("mousemove", mouse);
    document.addEventListener("pointerlockchange", lock);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", drag);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    return () => {
      unsubscribe();
      reset();
      canvas.removeEventListener("click", enter);
      document.removeEventListener("pointerlockerror", failed);
      window.removeEventListener("blur", reset);
      window.removeEventListener("resize", reset);
      document.removeEventListener("visibilitychange", reset);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      document.removeEventListener("mousemove", mouse);
      document.removeEventListener("pointerlockchange", lock);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
    };
  }, [canvas, overview, invalidate]);
  useFrame((_, dt) => {
    const { stick, status, pose, mapOpen } = useTour.getState();
    if (overview || mapOpen || (status !== "loading" && status !== "ready"))
      return;
    const view = current.current;
    const pressed = (code: string) => Number(keys.current.has(code));
    const turn = pressed("ArrowRight") - pressed("ArrowLeft");
    const tilt = pressed("ArrowUp") - pressed("ArrowDown");
    if (turn || tilt) {
      const degrees = Math.min(0.065, dt) * 90;
      Object.assign(
        view,
        cameraLook(view.heading, view.pitch, turn * degrees, tilt * degrees),
      );
      invalidate();
    }
    const forward = pressed("KeyW") - pressed("KeyS") - (stick?.axes[1] ?? 0);
    const side = pressed("KeyD") - pressed("KeyA") + (stick?.axes[0] ?? 0);
    const pace = pressed("ShiftLeft") || pressed("ShiftRight") ? 10 : 5.4;
    const step =
      (pace * unit * Math.min(0.065, dt)) /
      Math.max(1, Math.hypot(forward, side));
    const yaw = radians(view.heading);
    if (side || forward) {
      invalidate();
      view.position = nav.move(view.position, [
        (Math.sin(yaw) * forward + Math.cos(yaw) * side) * step,
        (-Math.cos(yaw) * forward + Math.sin(yaw) * side) * step,
      ]);
    }
    camera.position.set(view.position[0], 5.25 * unit, view.position[1]);
    camera.rotation.set(view.pitch, -yaw, 0, "YXZ");
    if (
      status === "loading" ||
      pose.position !== view.position ||
      pose.heading !== view.heading
    ) {
      useTour.setState({
        status: "ready",
        pose: { position: view.position, heading: view.heading },
      });
    }
  });
  return overview ? (
    <OrbitControls
      ref={orbit}
      makeDefault
      target={[x + w / 2, 0, z + d / 2]}
      minDistance={6 * unit}
      maxDistance={distance * 2}
      maxPolarAngle={Math.PI * 0.48}
      enableDamping
    />
  ) : null;
}
