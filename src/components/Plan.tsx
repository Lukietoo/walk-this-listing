import { bounds, wallAngle, openingsOn, feet } from "@/lib/geometry";
import type { FloorPlan, Furniture, Pose, Room } from "@/lib/schema";
import { useId } from "react";

function Symbol2D({ item }: { item: Furniture }) {
  const {
    type,
    position: [x, y],
    size: [w, d],
    rotation,
  } = item;
  const soft = ["bed", "chair", "sofa", "stool"].includes(type);
  if (type === "plant")
    return (
      <g transform={`translate(${x} ${y})`} stroke="#668377" strokeWidth=".065">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            transform={`rotate(${45 * i})`}
            cy={-w * 0.22}
            rx={w * 0.12}
            ry={w * 0.26}
            fill={i % 2 ? "#a9c4ad" : "#c7dbc4"}
          />
        ))}
      </g>
    );
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotation}) translate(${-w / 2} ${-d / 2})`}
      stroke="#678097"
      strokeWidth=".073"
      fill={soft ? "#dce6f2" : "#fafcff"}
    >
      {type === "rug" ? (
        <rect
          width={w}
          height={d}
          rx=".12"
          strokeDasharray=".28 .17"
          stroke="#a3b6c7"
          fill="#e6edf6"
        />
      ) : type === "stool" ? (
        <circle cx={w / 2} cy={d / 2} r={w * 0.49} />
      ) : type === "toilet" ? (
        <>
          <ellipse cx={w / 2} cy={d * 0.58} rx={w * 0.43} ry={d * 0.41} />
          <rect width={w} height={d * 0.27} rx=".1" />
        </>
      ) : (
        <rect width={w} height={d} rx={soft ? 0.22 : 0.09} />
      )}
      {type === "bed" && (
        <>
          <rect
            x=".04"
            y=".12"
            width={w - 0.08}
            height={d * 0.29}
            fill="#f8fbff"
            rx=".12"
          />
          {[0, 1].map((i) => (
            <rect
              key={i}
              x={w * (0.075 + i * 0.48)}
              y={d * 0.053}
              width={w * 0.37}
              height={d * 0.18}
              rx=".2"
            />
          ))}
          <path d={`M0 ${d * 0.3}h${w}v.49H0Z`} fill="#afc6de" />
        </>
      )}
      {type === "sofa" && (
        <>
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={0.5 + (i * (w - 1)) / 3}
              width={(w - 1) / 3}
              y=".62"
              height={d - 0.7}
              rx=".19"
              fill="#c7daee"
            />
          ))}
          <path d={`M.5 ${d}V.61H${w - 0.5}V${d}`} fill="none" />
        </>
      )}
      {type === "chair" && <path d={`M0 ${d * 0.25}H${w}`} />}
      {["counter", "dresser", "console"].includes(type) &&
        [1, 2].map((i) => <path key={i} d={`M${(w * i) / 3} 0V${d}`} />)}
      {["island", "vanity", "tub"].includes(type) && (
        <>
          <rect
            x={w * 0.09}
            y={d * 0.13}
            width={w * 0.82}
            height={d * 0.74}
            rx=".33"
            fill="#e9f2f9"
          />
          <circle cx={w * 0.5} cy={d * 0.27} r=".095" />
        </>
      )}
      {type === "washer" && (
        <circle cx={w / 2} cy={d / 2} r={w * 0.33} fill="#d5e4ef" />
      )}
    </g>
  );
}

export function Plan({
  plan,
  mode = "hero",
  pose,
  activeRoom,
  chooseRoom,
  highlightRoom,
}: {
  plan: FloorPlan;
  mode?: "hero" | "inspect" | "mini";
  pose?: Pose;
  activeRoom?: string;
  chooseRoom?: (room: Room) => void;
  highlightRoom?: (id: string | undefined) => void;
}) {
  const id = useId();
  const { x, z, w, d } = bounds(plan);
  const mini = mode === "mini",
    inspect = mode === "inspect";
  const unit = feet(plan);
  const top = Math.min(
    z,
    ...plan.rooms.flatMap((r) => r.polygon.map((p) => p[1])),
  );
  const marker =
    pose ?? plan.rooms.find((r) => r.id === plan.startRoomId)!.entry;
  // Expand the minimap in the yard so the camera never walks off the map.
  const [mx, mz] = marker.position;
  const outside = Math.max(0, x - mx, mx - x - w, top - mz, mz - z - d);
  const pad = (inspect ? 3.6 : 1.1) * unit + (pose ? outside : 0);
  const view = [x - pad, top - pad, w + pad * 2, z + d - top + 2 * pad].join(
    " ",
  );
  return (
    <svg
      className="plan"
      viewBox={view}
      role="img"
      aria-label={`Furnished floor plan, ${w} by ${d} ${plan.units}. North is up.`}
    >
      <defs>
        {["oak", "tile", "stone", "concrete"].map((key, i) => {
          const size = [3.8, 1.55, 1.1, 1.6][i] * unit;
          return (
            <pattern
              key={key}
              id={id + key}
              width={size}
              height={size}
              patternUnits="userSpaceOnUse"
            >
              <rect
                width={size}
                height={size}
                fill={["#fff", "#f3f7fc", "#e6f0fa", "#dee7f1"][i]}
              />
              {!mini && (
                <path
                  d={
                    i === 0
                      ? "M0 0h3.8M0 .95h3.8M0 1.9h3.8M0 2.85h3.8M.7 0v.95m1 .95v.95M3 .95v.95M.2 2.85v.95"
                      : `M0 ${size}V0H${size}`
                  }
                  stroke={i ? "#d0ddeb" : "#f1f4f7"}
                  strokeWidth=".05"
                  fill="none"
                />
              )}
            </pattern>
          );
        })}
        <linearGradient id={id + "cone"} x2="0" y2="1">
          <stop stopColor="#3273ff" stopOpacity="0" />
          <stop offset="1" stopColor="#3273ff" stopOpacity=".7" />
        </linearGradient>
      </defs>
      {plan.rooms.map((r) => (
        <polygon
          key={r.id}
          points={r.polygon.map((p) => p.join(",")).join(" ")}
          fill={
            r.id === activeRoom ? "#ccdefe" : `url(#${id + r.floorMaterial})`
          }
          stroke="#839eb6"
          strokeWidth=".07"
        />
      ))}
      {!mini && plan.furniture.map((f) => <Symbol2D key={f.id} item={f} />)}
      {plan.walls.map((wall) => (
        <g key={wall.id}>
          <line
            x1={wall.start[0]}
            y1={wall.start[1]}
            x2={wall.end[0]}
            y2={wall.end[1]}
            stroke="#213b56"
            strokeLinecap="square"
            strokeWidth={wall.thickness + (mini ? 0.08 : 0)}
          />
          <g
            transform={`translate(${wall.start.join(" ")}) rotate(${(wallAngle(wall) * 180) / Math.PI})`}
          >
            {openingsOn(plan, wall).map((o) => (
              <g key={o.id} transform={`translate(${o.offset} 0)`}>
                <rect
                  width={o.width}
                  height={wall.thickness + 0.1}
                  y={-wall.thickness / 2 - 0.05}
                  fill="#fff"
                />
                {o.type !== "door" && (
                  <g fill="#c9e1fc" stroke="#386080" strokeWidth=".09">
                    <rect
                      width={o.width}
                      height={wall.thickness * 0.76}
                      y={-wall.thickness * 0.38}
                    />
                    <path d={`M0 0h${o.width}M${o.width / 2} -.26v.52`} />
                  </g>
                )}
                {!mini && o.swing && (
                  <g
                    transform={
                      o.hinge === "end"
                        ? `translate(${o.width} 0) scale(-1 ${o.swing})`
                        : `scale(1 ${o.swing})`
                    }
                    fill="none"
                    stroke="#8296ab"
                  >
                    <path d={`M0 0V${o.width}`} strokeWidth=".15" />
                    <path
                      d={`M0 ${o.width}A${o.width} ${o.width} 0 0 0 ${o.width} 0`}
                      strokeWidth=".073"
                    />
                  </g>
                )}
              </g>
            ))}
          </g>
        </g>
      ))}
      {!mini && (
        <g
          textAnchor="middle"
          dominantBaseline="central"
          fontWeight="680"
          fill="#233f5c"
          fontSize={1.03 * unit}
        >
          {plan.rooms.map((r) => (
            <text
              key={r.id}
              x={r.label[0]}
              y={r.label[1]}
              stroke="#fff"
              strokeWidth=".24"
              paintOrder="stroke"
            >
              {r.name}
            </text>
          ))}
        </g>
      )}
      {inspect && (
        <g
          stroke="#527294"
          strokeWidth=".08"
          fill="#34516d"
          fontSize="1.1"
          textAnchor="middle"
        >
          <path
            d={`M${x} ${z + d + 1}v2m0 -1h${w}m0 -1v2M${x - 1} ${z}h-2m1 0v${d}m1 0h-2`}
          />
          <g
            stroke="#edf5ff"
            strokeWidth=".52"
            paintOrder="stroke"
            fontWeight="600"
          >
            <text x={x + w / 2} y={z + d + 2.34}>
              {w} {plan.units}
            </text>
            <text transform={`translate(${x - 1.68} ${z + d / 2}) rotate(-90)`}>
              {d} {plan.units}
            </text>
          </g>
        </g>
      )}
      <g
        transform={`translate(${marker.position.join(" ")}) rotate(${marker.heading}) scale(${unit * (mini ? 1.55 : 1)})`}
      >
        <path d="M0 0L-3 -4Q0 -6 3 -4Z" fill={`url(#${id}cone)`} />
        <circle r=".87" fill="#2461ed" stroke="white" strokeWidth=".21" />
        <path d="M0 -.53L.42 .36 0 .17 -.42 .36Z" fill="white" />
      </g>
      {/* The large, keyboard-accessible HTML buttons share these exact destinations. */}
      {chooseRoom &&
        plan.rooms.map((room) => (
          <polygon
            key={room.id}
            points={room.polygon.map((p) => p.join(",")).join(" ")}
            fill="transparent"
            cursor="pointer"
            aria-hidden="true"
            onPointerEnter={() => highlightRoom?.(room.id)}
            onPointerLeave={() => highlightRoom?.(undefined)}
            onClick={() => chooseRoom(room)}
          />
        ))}
    </svg>
  );
}
