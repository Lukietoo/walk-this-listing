"use client";
import Link from "next/link";
import { useRef } from "react";
import { CircleHelp, X, Map, Footprints, Sun } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="brand flex items-center gap-2.5">
      <svg
        width="35"
        height="38"
        viewBox="0 0 36 38"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3 32V15L18 3l15 12v17h-7"
          stroke="#235bee"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d="M11 33V17l11-4v23Z" fill="#235bee" />
        <circle cx="19" cy="25" r="1.35" fill="white" />
      </svg>
      Walk This Listing
    </Link>
  );
}
export function Header() {
  const help = useRef<HTMLDialogElement>(null);
  return (
    <header className="mast">
      <div className="wrap flex justify-between items-center h-full">
        <Brand />
        <button
          className="help flex items-center gap-2"
          onClick={() => help.current?.showModal()}
        >
          <CircleHelp size={18} />
          How it works
        </button>
        <dialog
          ref={help}
          aria-labelledby="help-title"
          onClick={(e) => {
            if (e.target === help.current) help.current.close();
          }}
        >
          <section className="p-7">
            <div className="flex justify-between items-center mb-6">
              <h2 id="help-title" className="text-2xl font-bold">
                How it works
              </h2>
              <button
                aria-label="Close"
                className="tool"
                onClick={() => help.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className="steps">
              <Map />
              <p>
                <b>Explore the plan</b>Open the floor plan to inspect the
                layout. The blue marker shows where you’ll start.
              </p>
              <Footprints />
              <p>
                <b>Walk inside</b>Choose Walk this listing. Click the scene to
                look around with your mouse, or use the arrow keys. Move with
                WASD. On touchscreens, drag in the lower left to walk and swipe
                on the right to look.
              </p>
              <Sun />
              <p>
                <b>Change your view</b>Press Esc to release the mouse. Tap the
                minimap or press M to choose a room. Use O for an overhead view,
                or Evening to change the lighting.
              </p>
            </div>
          </section>
        </dialog>
      </div>
    </header>
  );
}
