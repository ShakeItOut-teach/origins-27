import { useRef } from "react";
import { useTripSwim } from "../game/useTripSwim";
import type { TripSwim } from "../game/useTripSwim";
import "./MapSwim.css";

export function MapSwim(props: TripSwim) {
  const board = useRef<HTMLCanvasElement>(null);
  useTripSwim(board, props);
  return <canvas ref={board} className="map-swim" aria-hidden="true" data-testid="map-swim" />;
}
