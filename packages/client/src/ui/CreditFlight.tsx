import type { CSSProperties } from "react";
import { LineIcon } from "./LineIcon";
import "./CreditFlight.css";

const GRAINS = [0, 1, 2];
const APART = 8;
const HALF_ICON = 10;

export interface FlightPath {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export function flightPath(from: Box, to: Box): FlightPath | null {
  if (to.top < 0) return null;
  const x = from.left + from.width / 2 - HALF_ICON;
  const y = from.top + from.height / 2 - HALF_ICON;
  return { x, y, dx: to.left - x, dy: to.top - y };
}

export function CreditFlight({ path }: { readonly path: FlightPath }) {
  return (
    <span className="credit-flight" aria-hidden="true">
      {GRAINS.map((grain) => (
        <span
          key={grain}
          style={
            {
              left: path.x + (grain - 1) * APART,
              top: path.y,
              "--dx": `${String(path.dx - (grain - 1) * APART)}px`,
              "--dy": `${String(path.dy)}px`,
              "--turn": grain,
            } as CSSProperties
          }
        >
          <LineIcon name="credits" size={20} />
        </span>
      ))}
    </span>
  );
}
