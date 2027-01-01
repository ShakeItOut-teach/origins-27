import type { PlayerState } from "@o27/core";
import type { OrganelleId, ResourceId } from "@o27/data";
import { birthPath } from "../game/birthPath";
import type { BirthPath } from "../game/birthPath";
import { centrosomeText } from "../game/centrosomeText";
import { shortfalls } from "../game/missing";
import type { Place } from "../game/tabs";
import { fillText, formatDuration } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: string;
  readonly full: boolean;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
}

function pathText(path: BirthPath, lang: Lang): string {
  const o = centrosomeText(lang, "organelle.vacuole.name");
  switch (path.kind) {
    case "store":
      return fillText(centrosomeText(lang, path.build ? "sheet.buildStore" : "sheet.openStore"), {
        o,
      });
    case "storeTop":
      return fillText(centrosomeText(lang, path.land ? "sheet.storeNeedsLand" : "sheet.storeTop"), {
        o,
        r: centrosomeText(lang, "evolution.reserve.name"),
      });
    case "wait":
      return fillText(centrosomeText(lang, "missing.wait"), { t: formatDuration(path.ms, lang) });
    case "build":
      return fillText(centrosomeText(lang, "slide.next.build"), {
        o: centrosomeText(lang, `organelle.${path.organelle}.name`),
      });
    case "hunt":
      return centrosomeText(lang, "centro.path.hunt");
    case "eaten":
    case "idle":
      return centrosomeText(lang, "centro.path.harvest");
  }
}

export function TroopRefusal({ state, lang, id, full, cost, onOpen, onGo }: Props) {
  if (full)
    return (
      <p className="troop-refusal is-missing" id={id} data-testid="birth-full">
        {fillText(centrosomeText(lang, "centro.born.full"), { n: state.trainingQueue.length })}
      </p>
    );
  const lacks = shortfalls(state, cost);
  const path = birthPath(state, cost, lacks);
  const text = pathText(path, lang);
  if (path.kind === "storeTop")
    return (
      <p className="troop-refusal is-missing" id={id} data-testid="birth-path-storeTop">
        {text}
      </p>
    );
  return (
    <div className="troop-refusal" id={id} data-testid="birth-missing">
      {path.kind === "store" && (
        <p className="is-missing">
          {fillText(centrosomeText(lang, "sheet.tooBig"), {
            o: centrosomeText(lang, "organelle.vacuole.name"),
          })}
        </p>
      )}
      {path.kind === "wait" ? (
        <small data-testid="birth-path-wait">{text}</small>
      ) : (
        <button
          type="button"
          className="link-button"
          data-testid={`birth-path-${path.kind}`}
          onClick={() => {
            if (path.kind === "store") onOpen("vacuole");
            else if (path.kind === "build") onOpen(path.organelle);
            else onGo({ tab: "map", rubric: "chart" });
          }}
        >
          {text}
          <GoMark />
        </button>
      )}
    </div>
  );
}
