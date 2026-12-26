import type { PointerEvent } from "react";
import { beginStick, dragStick, stickRadius, stickTravel } from "@/lib/input";
import { useTour } from "./store";

function start(e: PointerEvent<HTMLDivElement>) {
  const { stick, mapOpen, overview } = useTour.getState();
  if (stick || mapOpen || overview || e.button !== 0) return;
  const pad = e.currentTarget;
  pad.setPointerCapture(e.pointerId);
  useTour.setState({
    stick: beginStick(
      e.pointerId,
      [e.clientX, e.clientY],
      pad.getBoundingClientRect(),
    ),
  });
}

function move(e: PointerEvent<HTMLDivElement>) {
  const { stick } = useTour.getState();
  const next = dragStick(stick, e.pointerId, [e.clientX, e.clientY]);
  if (next !== stick) useTour.setState({ stick: next });
}

function release(e: PointerEvent<HTMLDivElement>) {
  if (useTour.getState().stick?.pointerId === e.pointerId)
    useTour.setState({ stick: null });
}

export function Joystick() {
  const stick = useTour((s) => s.stick);
  return (
    <div
      className="move-pad"
      data-moving={!!stick}
      role="group"
      aria-label="Drag to move"
      onPointerDown={start}
      onPointerMove={move}
      onLostPointerCapture={release}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="stick"
        style={{
          width: stickRadius * 2,
          height: stickRadius * 2,
          left: stick?.center[0],
          top: stick?.center[1],
        }}
      >
        <i
          style={
            stick
              ? {
                  transform: `translate(${stick.axes[0] * stickTravel}px,${stick.axes[1] * stickTravel}px)`,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}
