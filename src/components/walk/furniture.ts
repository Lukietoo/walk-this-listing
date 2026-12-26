import type { Furniture } from "@/lib/schema";
import { radians } from "@/lib/geometry";
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const oak = "#b67e51",
  walnut = "#784b35",
  porcelain = "#f8faf8",
  graphite = "#2f3840",
  sage = "#87a594";

// Bake static parts into one vertex-colored mesh instead of one draw call per cushion or leg.
export function buildFurniture(items: Furniture[]) {
  const parts: BufferGeometry[] = [];
  for (const f of items) {
    const [w, d, h] = f.size;
    const [x, z] = f.position;
    const add = (
      u: number,
      y: number,
      v: number,
      width: number,
      height: number,
      depth: number,
      tint: string,
      tilt = 0,
    ) => {
      const g = new BoxGeometry(width, height, depth);
      const color = new Color(tint);
      const values = [];
      for (let i = 0; i < g.attributes.position.count; i++) {
        const k = g.attributes.position.getY(i) > 0 ? 1 : 0.78;
        values.push(color.r * k, color.g * k, color.b * k);
      }
      g.setAttribute("color", new Float32BufferAttribute(values, 3));
      g.rotateZ(tilt)
        .translate(u, y, v)
        .rotateY(-radians(f.rotation))
        .translate(x, 0, z);
      parts.push(g);
    };
    function legs(height: number) {
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          add(
            w * 0.4 * i,
            height / 2,
            d * 0.4 * j,
            w * 0.058,
            height,
            d * 0.065,
            walnut,
          );
    }
    switch (f.type) {
      case "rug":
        add(0, h / 2, 0, w, h, d, "#d4c1a9");
        for (const sign of [-1, 1])
          for (const offset of [0.42, 0.45])
            add(w * offset * sign, h, 0, w * 0.009, h * 0.15, d, "#927b6b");
        break;
      case "bed":
        add(0, h * 0.18, 0, w, h * 0.31, d, walnut);
        add(0, h * 0.5, -d * 0.47, w, h, d * 0.06, oak);
        add(0, h * 0.435, d * 0.03, w * 0.976, h * 0.23, d * 0.94, porcelain);
        add(0, h * 0.55, d * 0.157, w, h * 0.16, d * 0.665, "#a5b9c4");
        add(0, h * 0.63, -d * 0.13, w, h * 0.04, d * 0.12, "#e0e9ec");
        for (const s of [-1, 1])
          add(
            s * w * 0.23,
            h * 0.61,
            -d * 0.32,
            w * 0.42,
            h * 0.12,
            d * 0.18,
            "#fff7e9",
          );
        break;
      case "sofa":
      case "chair": {
        const couch = f.type === "sofa";
        const fabric = couch ? "#74958e" : "#c28960";
        legs(h * 0.19);
        add(0, h * 0.28, 0, w, h * 0.24, d, fabric);
        add(0, h * 0.66, -d * 0.41, w, h * 0.68, d * 0.18, fabric);
        if (couch) {
          for (const side of [-1, 1]) {
            add(side * w * 0.455, h * 0.5, 0, w * 0.09, h * 0.42, d, fabric);
            add(
              side * w * 0.332,
              h * 0.77,
              -d * 0.13,
              w * 0.15,
              h * 0.4,
              d * 0.32,
              side === 1 ? "#e6ae64" : "#fff3dd",
              side * -0.16,
            );
          }
        }
        const count = couch ? 3 : 1;
        for (let i = 0; i < count; i++)
          add(
            ((i - (count - 1) / 2) * w * 0.81) / count,
            h * 0.46,
            d * 0.09,
            (w * 0.795) / count,
            h * 0.19,
            d * 0.82,
            couch ? "#99b6ab" : "#dea675",
          );
        break;
      }
      case "desk":
      case "dining-table":
      case "coffee-table":
      case "stool":
        legs(h * 0.89);
        add(0, h * 0.94, 0, w, h * 0.12, d, oak);
        if (f.type === "coffee-table" || f.type === "desk") {
          add(0, h * 1.04, 0, w * 0.29, h * 0.08, d * 0.37, graphite);
          add(0, h * 1.11, 0, w * 0.27, h * 0.06, d * 0.35, "#ecdfca");
        }
        break;
      case "toilet":
        add(0, h * 0.22, 0, w * 0.57, h * 0.44, d * 0.67, porcelain);
        add(0, h * 0.51, d * 0.1, w, h * 0.2, d * 0.77, porcelain);
        add(0, h * 0.63, d * 0.1, w * 0.85, h * 0.04, d * 0.68, "#d5e3e6");
        add(0, h * 0.68, -d * 0.354, w, h * 0.64, d * 0.29, porcelain);
        break;
      case "tub":
        add(0, h * 0.33, 0, w, h * 0.66, d, porcelain);
        add(0, h * 0.66, 0, w * 0.86, h * 0.02, d * 0.72, "#bbd5df");
        for (const s of [-1, 1]) {
          add(w * 0.465 * s, h * 0.83, 0, w * 0.07, h * 0.34, d, porcelain);
          add(0, h * 0.83, s * d * 0.43, w, h * 0.34, d * 0.14, porcelain);
        }
        break;
      case "plant":
        add(0, h * 0.15, 0, w * 0.58, h * 0.3, d * 0.58, "#ca8564");
        for (let i = -2; i <= 2; i++)
          add(
            i * w * 0.139,
            h * 0.57,
            (i % 2) * d * 0.23,
            w * 0.16,
            h * (0.83 - Math.abs(i) * 0.1),
            d * 0.21,
            i % 2 ? "#4d7952" : "#6c995f",
            -i * 0.21,
          );
        break;
      case "washer":
        add(0, h * 0.5, 0, w, h, d * 0.96, porcelain);
        add(0, h * 0.44, d * 0.49, w * 0.63, h * 0.57, d * 0.02, graphite);
        add(0, h * 0.88, d * 0.49, w * 0.8, h * 0.08, d * 0.02, "#a1acb2");
        break;
      default: {
        const cabinet =
          f.type === "counter" || f.type === "island" || f.type === "vanity";
        const color = cabinet ? sage : oak;
        add(0, h * 0.455, 0, w * 0.98, h * 0.89, d * 0.96, color);
        add(0, h * 0.94, 0, w, h * 0.12, d, cabinet ? "#f5f0e5" : walnut);
        for (let i = 0; i < 3; i++) {
          const u = (i - 1) * w * 0.322;
          add(u, h * 0.48, d * 0.48, w * 0.314, h * 0.74, d * 0.028, color);
          add(
            u,
            h * 0.76,
            d * 0.496,
            w * 0.095,
            h * 0.024,
            d * 0.016,
            graphite,
          );
        }
        if (f.type === "vanity" || f.type === "island") {
          add(0, h, 0, w * 0.51, h * 0.013, d * 0.54, "#b9cbcf");
          add(0, h * 1.12, -d * 0.34, w * 0.035, h * 0.24, d * 0.035, graphite);
          add(
            0,
            h * 1.24,
            -d * 0.235,
            w * 0.035,
            h * 0.035,
            d * 0.24,
            graphite,
          );
        }
        if (f.type === "console") {
          add(0, h * 1.09, 0, w * 0.2, h * 0.18, d * 0.4, graphite);
          add(0, h * 1.86, 0, w * 0.82, h * 1.42, d * 0.11, "#202d3a");
        }
      }
    }
  }
  const geometry = parts.length
    ? mergeGeometries(parts)
    : new BoxGeometry(0, 0, 0);
  parts.forEach((part) => part.dispose());
  return geometry;
}
