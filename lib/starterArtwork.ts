import { IText, Path } from "fabric";
import type { Starter } from "./starters";

export function createStarterLayers(starter: Starter) {
  const graphics = starter.graphics.map(({ path, color, strokeWidth }) => new Path(path, {
    fill: strokeWidth ? null : color,
    stroke: strokeWidth ? color : null,
    strokeWidth: strokeWidth ?? 0,
    strokeLineCap: "round",
  }));
  const lettering = starter.lettering.map(({ text, left, top, size, color }) => new IText(text, {
    left,
    top,
    fill: color,
    fontSize: size,
    fontFamily: "Arial",
    fontWeight: "700",
  }));
  return [...graphics, ...lettering];
}
