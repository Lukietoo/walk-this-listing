import { Expand, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { samplePlan as plan } from "@/data/sample-listing";
import { contains } from "@/lib/geometry";
import type { Room } from "@/lib/schema";
import { Plan } from "../Plan";
import { useTour } from "./store";

export function MiniMap({ onOpen }: { onOpen: () => void }) {
  const pose = useTour((s) => s.pose);
  const room = plan.rooms.find((r) => contains(r, pose.position));
  return (
    <button
      type="button"
      className="mini"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Open room map, currently ${room?.name ?? "outside"}`}
      title="Open room map"
    >
      <Expand className="mini-expand" size={15} />
      <Plan plan={plan} mode="mini" pose={pose} activeRoom={room?.id} />
      <span>
        <MapPin size={14} />
        {room?.name ?? "Outside"}
      </span>
    </button>
  );
}

export function RoomMap() {
  const dialog = useRef<HTMLDialogElement>(null);
  const jump = useTour((s) => s.jump);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  function choose(room: Room) {
    jump(room.entry);
    dialog.current?.close();
  }
  return (
    <dialog
      className="room-map"
      ref={dialog}
      aria-labelledby="room-map-title"
      onClose={(e) => {
        if (!e.currentTarget.open) useTour.setState({ mapOpen: false });
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="map-inner">
        <div className="map-title">
          <div>
            <h2 id="room-map-title">Jump to room</h2>
            <p>Choose a room on the plan or from the list.</p>
          </div>
          <button
            className="tool"
            aria-label="Close map"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <RoomPicker choose={choose} />
      </div>
    </dialog>
  );
}

export function RoomPicker({ choose }: { choose: (room: Room) => void }) {
  const [highlight, setHighlight] = useState<string>();
  const pose = useTour((s) => s.pose);
  const current = plan.rooms.find((r) => contains(r, pose.position));
  return (
    <div className="map-body">
      <div className="paper">
        <Plan
          plan={plan}
          pose={pose}
          activeRoom={highlight ?? current?.id}
          chooseRoom={choose}
          highlightRoom={setHighlight}
        />
      </div>
      <div className="room-list">
        {plan.rooms.map((r) => (
          <button
            key={r.id}
            aria-current={r.id === current?.id ? "location" : undefined}
            data-highlighted={r.id === highlight}
            onFocus={() => setHighlight(r.id)}
            onBlur={() => setHighlight(undefined)}
            onPointerEnter={() => setHighlight(r.id)}
            onPointerLeave={() => setHighlight(undefined)}
            onClick={() => choose(r)}
          >
            {r.name}
            {r.id === current?.id && (
              <MapPin size={16} aria-label="Current room" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
