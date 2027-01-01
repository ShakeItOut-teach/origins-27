import { ORGANELLE_IDS, PREY_KINDS, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { ReactNode } from "react";
import { preyArt } from "../game/cutTargets";
import { guideParts } from "../game/guideText";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { OrganelleGlyph } from "./OrganelleGlyph";

export const GUIDE_ICONS: readonly LineIconName[] = [
  ...(["boost", "cell", "chest", "heroCells", "heroes", "map", "march"] as const),
  ...(["protection", "rest", "rival", "star", "stories"] as const),
];

const known = <T extends string>(ids: readonly T[], sign: string): T | undefined =>
  ids.find((id) => id === sign);

export function guidePicture(sign: string): ReactNode {
  const organelle = known(ORGANELLE_IDS, sign);
  if (organelle !== undefined) return <OrganelleGlyph id={organelle} />;
  const resource = known(RESOURCE_IDS, sign);
  if (resource !== undefined) return <ResourceIcon id={resource} />;
  const troop = known(TROOP_IDS, sign);
  if (troop !== undefined) return <TroopIcon id={troop} />;
  const prey = known(PREY_KINDS, sign);
  if (prey !== undefined) return <img src={preyArt(prey)} alt="" draggable={false} />;
  const icon = known(GUIDE_ICONS, sign);
  return icon === undefined ? null : <LineIcon name={icon} size={20} />;
}

export const GuideLine = ({ text }: { readonly text: string }) =>
  guideParts(text).map((part) =>
    part.strong ? (
      <span key={part.text}>
        <strong>{part.text}</strong>
        {part.sign !== null && (
          <span className="guide-sign" aria-hidden="true">
            {"\u00A0("}
            {guidePicture(part.sign)})
          </span>
        )}
      </span>
    ) : (
      part.text
    ),
  );
