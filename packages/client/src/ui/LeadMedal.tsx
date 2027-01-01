import type { HeroId } from "@o27/data";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import "./LeadMedal.css";

export function LeadMedal({ hero }: { readonly hero: HeroId | null }) {
  if (hero !== null) return <HeroMedal hero={hero} />;
  return (
    <span className="lead-none">
      <LineIcon name="heroes" />
    </span>
  );
}
