import { APEX_LINEAGES, PortraitSchema } from "@o27/data";
import type { Portrait } from "@o27/data";
import type { ApexTitle, PlayerState } from "./types";

type SavedPortrait = Pick<PlayerState, "portrait" | "apexTitle">;

export function writePortrait({ portrait, apexTitle }: PlayerState): Partial<SavedPortrait> {
  return {
    ...(portrait === null
      ? {}
      : {
          portrait: {
            figure: portrait.figure,
            water: portrait.water,
            outline: portrait.outline,
          },
        }),
    ...(apexTitle === null ? {} : { apexTitle }),
  };
}

function readChosen(raw: unknown): Portrait | null {
  if (raw === undefined || raw === null) return null;
  const read = PortraitSchema.safeParse(raw);
  if (!read.success) throw new TypeError("sauvegarde invalide : portrait");
  return read.data;
}

function readTitle(raw: unknown): ApexTitle | null {
  if (raw === undefined || raw === null) return null;
  if (raw === "none") return raw;
  const lineage = APEX_LINEAGES.find((known) => known === raw);
  if (lineage === undefined) throw new TypeError("sauvegarde invalide : titre d'APEX");
  return lineage;
}

export function readPortrait(raw: Readonly<Record<string, unknown>>): SavedPortrait {
  const known = typeof raw.version === "number" && raw.version >= 39;
  return known
    ? { portrait: readChosen(raw.portrait), apexTitle: readTitle(raw.apexTitle) }
    : { portrait: null, apexTitle: null };
}
