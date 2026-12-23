import { MICRO } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, ResourceId } from "@o27/data";
import { birthPath } from "../game/birthPath";
import type { BirthPath } from "../game/birthPath";
import { shortfalls } from "../game/missing";
import type { Shortfall } from "../game/missing";
import type { Place } from "../game/tabs";
import { fillText, formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { ResourceIcon } from "./icons";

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
  const o = translate(lang, "organelle.vacuole.name");
  switch (path.kind) {
    case "store":
      return fillText(translate(lang, path.build ? "sheet.buildStore" : "sheet.openStore"), { o });
    case "storeTop":
      return fillText(translate(lang, path.land ? "sheet.storeNeedsLand" : "sheet.storeTop"), {
        o,
        r: translate(lang, "evolution.reserve.name"),
      });
    case "wait":
      return fillText(translate(lang, "missing.wait"), { t: formatDuration(path.ms, lang) });
    case "build":
      return fillText(translate(lang, "missing.build"), {
        o: translate(lang, `organelle.${path.organelle}.name`),
      });
    case "hunt":
      return translate(lang, "tuto.Hunt.title");
    case "eaten":
    case "idle":
      return translate(lang, `missing.${path.kind}`);
  }
}

function Lacks(props: { readonly lacks: readonly Shortfall[]; readonly lang: Lang }) {
  const { lacks, lang } = props;
  return (
    <p className="is-missing">
      {translate(lang, "missing.title")}
      {lacks.map(({ resource, missing }) => {
        const n = formatAmount(Math.ceil(missing / MICRO) * MICRO, lang);
        const r = translate(lang, `resource.${resource}`);
        return (
          <span
            key={resource}
            className="troop-figure"
            role="img"
            aria-label={fillText(translate(lang, "centro.voice.cost"), { r, n })}
            data-testid={`missing-${resource}`}
          >
            <ResourceIcon id={resource} />
            {n}
          </span>
        );
      })}
    </p>
  );
}

export function TroopRefusal({ state, lang, id, full, cost, onOpen, onGo }: Props) {
  if (full)
    return (
      <p className="troop-refusal is-missing" id={id} data-testid="birth-full">
        {fillText(translate(lang, "centro.born.full"), { n: state.trainingQueue.length })}
      </p>
    );
  const lacks = shortfalls(state, cost);
  const path = birthPath(state, cost, lacks);
  const text = pathText(path, lang);
  const leads = path.kind === "hunt" || path.kind === "build" || path.kind === "store";
  if (path.kind === "storeTop")
    return (
      <p className="troop-refusal is-missing" id={id} data-testid="birth-path-storeTop">
        {text}
      </p>
    );
  return (
    <div className="troop-refusal" id={id} data-testid="birth-missing">
      {path.kind === "store" ? (
        <p className="is-missing">
          {fillText(translate(lang, "sheet.tooBig"), {
            o: translate(lang, "organelle.vacuole.name").toLowerCase(),
          })}
        </p>
      ) : (
        <Lacks {...{ lacks, lang }} />
      )}
      {!leads ? (
        <small data-testid={`birth-path-${path.kind}`}>{text}</small>
      ) : (
        <button
          type="button"
          className="link-button"
          data-testid={`birth-path-${path.kind}`}
          onClick={() => {
            if (path.kind === "store") onOpen("vacuole");
            else if (path.kind === "build") onOpen(path.organelle);
            else onGo({ tab: "map", rubric: null });
          }}
        >
          {text}
          <GoMark />
        </button>
      )}
    </div>
  );
}
