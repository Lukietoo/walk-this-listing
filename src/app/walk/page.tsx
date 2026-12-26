"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Component,
  useEffect,
  useRef,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  Moon,
  Sun,
  Box,
  Footprints,
  Map as MapIcon,
} from "lucide-react";
import { samplePlan as plan } from "@/data/sample-listing";
import { joystickInput } from "@/lib/input";
import { MiniMap, RoomMap } from "@/components/walk/RoomMap";
import { useTour, start } from "@/components/walk/store";
import "./walk.css";

const Scene = dynamic(() => import("@/components/walk/Scene"), { ssr: false });
class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="status">
        <h2>3D view unavailable</h2>
        <p>Use a browser with WebGL 2 and hardware acceleration enabled.</p>
        <Link href="/preview" className="primary">
          View floor plan
        </Link>
      </div>
    ) : (
      this.props.children
    );
  }
}
function Joystick() {
  const pointer = useRef<number | null>(null);
  const stick = useTour((s) => s.stick);
  const travel = 33;
  const release = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    useTour.setState({ stick: [0, 0] });
  };
  const update = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== e.pointerId || useTour.getState().mapOpen) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2,
      y = e.clientY - box.top - box.height / 2;
    useTour.setState({ stick: joystickInput(x, y, travel) });
  };
  return (
    <div
      className="stick"
      aria-label="Drag joystick to move"
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={update}
      onLostPointerCapture={release}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <i
        style={{
          transform: `translate(${stick[0] * travel}px,${stick[1] * travel}px)`,
        }}
      />
    </div>
  );
}
export default function Walk() {
  const evening = useTour((s) => s.evening);
  const overview = useTour((s) => s.overview);
  const locked = useTour((s) => s.locked);
  const ready = useTour((s) => s.ready);
  const toggleOverview = useTour((s) => s.toggleOverview);
  const mapOpen = useTour((s) => s.mapOpen);
  const openMap = () => useTour.setState({ mapOpen: true, stick: [0, 0] });
  const lockFailed = useTour((s) => s.lockFailed);
  useEffect(
    () => () => {
      if (document.pointerLockElement) document.exitPointerLock();
      useTour.setState({
        overview: false,
        mapOpen: false,
        ready: false,
        locked: false,
        lockFailed: false,
        stick: [0, 0],
        pose: start,
        destination: start,
        evening: false,
      });
    },
    [],
  );
  return (
    <main className="tour">
      <header className="bar">
        <Link href="/" className="inline-flex items-center font-semibold gap-1">
          <ChevronLeft size={19} />
          Listing
        </Link>
        <h1>{plan.listing?.address}</h1>
        <nav>
          <button
            className="jump"
            aria-label="Jump to room"
            aria-haspopup="dialog"
            onClick={openMap}
            disabled={!ready}
          >
            <MapIcon size={18} />
            <span>Jump to room</span>
          </button>
          <button
            disabled={!ready}
            onClick={toggleOverview}
            aria-pressed={overview}
            aria-label={overview ? "Return to walking" : "Overview"}
            title="Toggle overview (O)"
          >
            {overview ? <Footprints size={18} /> : <Box size={18} />}
            <span>{overview ? "Walk" : "Overview"}</span>
          </button>
          <button
            onClick={() => useTour.setState({ evening: !evening })}
            aria-label={evening ? "Switch to day" : "Switch to evening"}
            title={evening ? "Switch to day" : "Switch to evening"}
          >
            {evening ? <Sun size={18} /> : <Moon size={18} />}
            <span>{evening ? "Day" : "Evening"}</span>
          </button>
        </nav>
      </header>
      <section className="viewport" aria-label="3D home tour">
        <SceneBoundary>
          <Scene />
          {!ready && (
            <div className="status" role="status">
              <div className="spinner" />
              Preparing the house…
            </div>
          )}
          {ready && (
            <>
              {!overview && (
                <>
                  <MiniMap onOpen={openMap} />
                  {!mapOpen && <Joystick />}
                </>
              )}
              {locked && <div className="reticle" />}
              <div className="hints">
                {overview ? (
                  "Drag to orbit · Pinch or scroll to zoom"
                ) : (
                  <>
                    <span className="desktop">
                      {locked ? (
                        <>
                          <kbd>Esc</kbd> Release mouse
                        </>
                      ) : lockFailed ? (
                        "Drag to look"
                      ) : (
                        <>Click to enter or drag to look</>
                      )}
                    </span>
                    <span className="desktop">
                      <kbd>WASD</kbd> Move
                    </span>
                    <span className="desktop">
                      <kbd>Shift</kbd> Faster
                    </span>
                    <span className="desktop">
                      <kbd>O</kbd> Overview
                    </span>
                    <span className="touch">
                      Joystick to move · Drag to look
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </SceneBoundary>
      </section>
      {mapOpen && <RoomMap />}
    </main>
  );
}
