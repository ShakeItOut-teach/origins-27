import { useState } from "react";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { chosenNode, evolutionTree } from "../game/researchTree";
import { formatAway, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EvolutionDetail } from "./EvolutionDetail";
import { OrganelleIcon } from "./icons";
import { ResearchTree } from "./ResearchTree";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Dans le Noyau : les évolutions de la saison, dessinées en arbre. Le Noyau est le tronc, une
 * branche par famille, un médaillon par évolution. Toucher un médaillon montre son détail
 * dessous. Celles que la saison a endormies sont montrées, pâles, pour que le joueur sache ce
 * qu'il n'aura pas cette fois-ci.
 */
export function EvolutionPanel({ state, lang, onOrder, onOpenStore }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [touched, setTouched] = useState<string | null>(null);
  const running = state.research;
  const tree = evolutionTree(state, lang);
  const chosen = chosenNode(tree, touched);

  return (
    <div className="evolutions" data-testid="evolutions">
      {running !== null && (
        <p className="sheet-building" data-testid="research">
          {t("state.expressing")} · {t(`evolution.${running.evolution}.name`)}{" "}
          {t("label.level").toLowerCase()} {running.toLevel} ·{" "}
          {formatDuration(running.endsAt - state.now)}
        </p>
      )}
      {running !== null && state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet"
          data-testid="boost-research"
          onClick={() => {
            onOrder({ type: "useBoost", target: "research" });
          }}
        >
          {t("action.boost").replace("{t}", formatAway(BALANCE.boost.minutes * 60_000, lang))} ·{" "}
          {t("boost.left").replace("{n}", String(state.boosts))}
        </button>
      )}
      <ResearchTree
        tree={tree}
        chosen={chosen?.id ?? null}
        onChoose={setTouched}
        trunkIcon={<OrganelleIcon id="nucleus" />}
      />
      {chosen !== null && (
        <EvolutionDetail
          state={state}
          lang={lang}
          id={chosen.id}
          onOrder={onOrder}
          onOpenStore={onOpenStore}
        />
      )}
      <p className="sheet-role">{t("label.seasonDraw")}</p>
    </div>
  );
}
