"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useEffect, useRef, type ReactNode } from "react";
import {
  ChevronLeft,
  Moon,
  Sun,
  Box,
  Footprints,
  Map as MapIcon,
} from "lucide-react";
import { samplePlan as plan } from "@/data/sample-listing";
import { Joystick } from "@/components/walk/Joystick";
import { MiniMap, RoomMap, RoomPicker } from "@/components/walk/RoomMap";
import { contains } from "@/lib/geometry";
import { useTour } from "@/components/walk/store";
import "./walk.css";

const Scene = dynamic(() => import("@/components/walk/Scene"), { ssr: false });
class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useTour.getState().fail("unavailable");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function PlanFallback() {
  const heading = useRef<HTMLHeadingElement>(null);
  const status = useTour((s) => s.status);
  const pose = useTour((s) => s.pose);
  const jump = useTour((s) => s.jump);
  const retry = useTour((s) => s.retry);
  const room = plan.rooms.find((r) => contains(r, pose.position));
  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    heading.current?.focus();
  }, []);
  return (
    <section className="plan-fallback" aria-labelledby="fallback-title">
      <div className="map-inner">
        <div className="map-title">
          <div>
            <h2 id="fallback-title" tabIndex={-1} ref={heading}>
              {status === "lost"
                ? "3D view interrupted"
                : "3D view unavailable"}
            </h2>
            <p>
              Explore the floor plan or choose where to retry 3D. The tour
              requires WebGL 2.
            </p>
          </div>
          <button type="button" className="primary" onClick={retry}>
            Retry 3D
          </button>
        </div>
        <p role="status">Selected location · {room?.name ?? "Outside"}</p>
        <RoomPicker choose={(r) => jump(r.entry)} />
      </div>
    </section>
  );
}

export default function Walk() {
  const status = useTour((s) => s.status);
  const fallback = status === "lost" || status === "unavailable";
  const ready = status === "ready";
  const location = useTour(
    (s) =>
      plan.rooms.find((r) => contains(r, s.pose.position))?.name ?? "Outside",
  );
  const evening = useTour((s) => s.evening);
  const overview = useTour((s) => s.overview);
  const locked = useTour((s) => s.locked);
  const toggleOverview = useTour((s) => s.toggleOverview);
  const mapOpen = useTour((s) => s.mapOpen);
  const openMap = () => useTour.setState({ mapOpen: true, stick: null });
  const lockFailed = useTour((s) => s.lockFailed);
  useEffect(
    () => () => {
      if (document.pointerLockElement) document.exitPointerLock();
      useTour.setState(useTour.getInitialState());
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
        {fallback ? (
          <Link className="ml-auto font-semibold" href="/preview">
            View floor plan
          </Link>
        ) : (
          <nav>
            <button
              className="jump"
              aria-label="Jump to room"
              aria-keyshortcuts="M"
              title="Jump to room (M)"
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
              aria-keyshortcuts="O"
              aria-label={overview ? "Return to walking" : "Overview"}
              title="Toggle overview (O)"
            >
              {overview ? <Footprints size={18} /> : <Box size={18} />}
              <span>{overview ? "Walk" : "Overview"}</span>
            </button>
            <button
              disabled={!ready}
              onClick={() => useTour.setState({ evening: !evening })}
              aria-label={evening ? "Switch to day" : "Switch to evening"}
              title={evening ? "Switch to day" : "Switch to evening"}
            >
              {evening ? <Sun size={18} /> : <Moon size={18} />}
              <span>{evening ? "Day" : "Evening"}</span>
            </button>
          </nav>
        )}
      </header>
      {fallback ? (
        <PlanFallback />
      ) : (
        <section className="viewport" aria-label="3D home tour">
          <SceneBoundary>
            <Scene />
          </SceneBoundary>
          <span className="sr-only" role="status">
            {ready &&
              !mapOpen &&
              (overview ? "House overview" : `Walking tour · ${location}`)}
          </span>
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
                  <>
                    <span className="desktop">
                      Drag or use arrows to orbit · Scroll or use + / − to zoom
                    </span>
                    <span className="touch">Drag to orbit · Pinch to zoom</span>
                  </>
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
                      Drag lower left to move · Drag right to look
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </section>
      )}
      {mapOpen && <RoomMap />}
    </main>
  );
}
