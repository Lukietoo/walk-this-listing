"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useEffect, type PointerEvent, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronDown,
  MapPin,
  Moon,
  Sun,
  Box,
  Footprints,
  Map as MapIcon,
} from "lucide-react";
import { samplePlan as plan } from "@/data/sample-listing";
import { contains } from "@/lib/geometry";

import { Plan } from "@/components/Plan";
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
  const update = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2,
      y = e.clientY - box.top - box.height / 2;
    const length = Math.max(34, Math.hypot(x, y));
    useTour.setState({ stick: [x / length, y / length] });
    e.currentTarget.style.setProperty("--dx", (x / length) * 34 + "px");
    e.currentTarget.style.setProperty("--dy", (y / length) * 34 + "px");
  };
  return (
    <div
      className="stick"
      aria-label="Drag joystick to move"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={update}
      onLostPointerCapture={(e) => {
        useTour.setState({ stick: [0, 0] });
        e.currentTarget.removeAttribute("style");
      }}
    >
      <i />
    </div>
  );
}
function MiniMap() {
  const pose = useTour((s) => s.pose);
  const room = plan.rooms.find((r) => contains(r, pose.position));
  return (
    <div className="mini">
      <Plan plan={plan} mode="mini" pose={pose} />
      <div>
        <MapPin size={14} />
        {room?.name ?? "Outside"}
      </div>
    </div>
  );
}
export default function Walk() {
  const evening = useTour((s) => s.evening);
  const overview = useTour((s) => s.overview);
  const locked = useTour((s) => s.locked);
  const ready = useTour((s) => s.ready);
  const toggleOverview = useTour((s) => s.toggleOverview);
  const jump = useTour((s) => s.jump);
  const lockFailed = useTour((s) => s.lockFailed);
  useEffect(
    () => () => {
      if (document.pointerLockElement) document.exitPointerLock();
      useTour.setState({
        overview: false,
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
          <label className="jump">
            <MapIcon size={17} />
            <span>Jump to room</span>
            <ChevronDown size={15} />
            <select
              aria-label="Jump to room"
              value=""
              onChange={(e) => {
                const room = plan.rooms.find(
                  (r) => r.id === e.currentTarget.value,
                );
                if (room) jump(room.entry);
                e.currentTarget.blur();
              }}
            >
              <option value="" disabled>
                Jump to room
              </option>
              {plan.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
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
                  <MiniMap />
                  <Joystick />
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
    </main>
  );
}
