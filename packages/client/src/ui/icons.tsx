import type { PreyKind, ResourceId } from "@o27/data";

/** Les cellules filles gravées (ADR 0107) : leur silhouette vit dans `TroopGlyph`. */
export { TroopIcon } from "./TroopGlyph";
import { LineIcon } from "./LineIcon";

/** Les signes des ressources, au trait, les mêmes partout (G-09, ADR 0138). */
export function ResourceIcon({ id }: { readonly id: ResourceId }) {
  return <LineIcon name={id} size={20} className={`icon-${id}`} />;
}

export function EnergyIcon() {
  return <LineIcon name="energy" size={20} className="icon-energy" />;
}

const SMALL = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Les trois proies : une masse molle, une masse à piquants, une forme qui file. */
export function PreyIcon({ kind }: { readonly kind: PreyKind }) {
  switch (kind) {
    case "soft":
      return (
        <svg {...SMALL} className="icon-prey">
          <path d="M5 13c0-5 3-8 7-8s7 3 7 8-3 6-7 6-7-1-7-6z" />
          <circle cx="10" cy="12" r="1" fill="currentColor" />
        </svg>
      );
    case "aggressive":
      return (
        <svg {...SMALL} className="icon-prey">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2" />
        </svg>
      );
    case "fleeing":
      return (
        <svg {...SMALL} className="icon-prey">
          <path d="M4 12c3-5 9-5 13 0-4 5-10 5-13 0z" />
          <path d="M17 12l4-3v6z" />
        </svg>
      );
  }
}
