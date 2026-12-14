import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useId } from "react";
import { canResearch, rankStep, runningWhen, troopsOfRank } from "../game/rankResearch";
import type { RankStep } from "../game/rankResearch";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { TroopIcon } from "./icons";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { StorageHint } from "./StorageHint";
import "./RankResearch.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

type Offer = Extract<RankStep, { readonly kind: "offer" }>;

/**
 * Le niveau des cellules filles sur son étiquette, à la couleur de ce niveau, comme au coin de
 * chaque cellule fille (ADR 0107) : vert tendre, bleu clair, violet clair, ocre clair, l'encre au
 * niveau 5. Le chiffre double la couleur (G-57).
 */
function LevelTag({ level }: { readonly level: number }) {
  return <span className={`rank-research-tag is-rank-${String(level)}`}>{level}</span>;
}

/** Un texte à trou `{n}` dont le trou devient l'étiquette du niveau. */
function withTag(text: string, level: number) {
  const [before = "", after = ""] = text.split("{n}");
  return (
    <>
      {before}
      <LevelTag level={level} />
      {after}
    </>
  );
}

/** Le rang suivant : les cellules qu'il ouvre, ce qui manque, son prix, sa durée et le bouton. */
function RankOffer({ state, lang, step, onOrder, onOpenStore }: Props & { readonly step: Offer }) {
  const t = (key: TextKey): string => translate(lang, key);
  const { offer } = step;
  const [before = "", after = ""] = t("ranks.opens").split("{list}");
  const free = offer.blocked === null;
  return (
    <div className="rank-research-next" data-testid="rank-next">
      <h4 className="rank-research-name">{withTag(t("ranks.next"), offer.rank)}</h4>
      <div className="rank-research-opens">
        {before}
        <ul className="rank-research-troops" role="list">
          {troopsOfRank(offer.rank).map((troop) => (
            <li key={troop} className="rank-research-troop">
              <TroopIcon id={troop} />
              {t(`troop.${troop}.name`)}
            </li>
          ))}
        </ul>
        {after}
      </div>
      <MissingBuildings lang={lang} missing={offer.missing} />
      {free && (
        <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      )}
      {free && <MissingHint state={state} cost={offer.cost} lang={lang} />}
      <div className="rank-research-act">
        <CostLine state={state} cost={offer.cost} lang={lang} durationMs={offer.durationMs} />
        {/*
         * Discret (G-10) : le bouton principal de la page est celui de la fiche du pouvoir, collée
         * en bas, au-dessus (ADR 0085) ; un niveau se recherche quatre fois par saison au plus.
         */}
        <button
          type="button"
          className="button button-small button-quiet"
          disabled={!canResearch(step)}
          data-testid="rank-research-go"
          onClick={() => {
            onOrder({ type: "researchRank" });
          }}
        >
          {fillText(t("ranks.action"), { n: offer.rank })}
        </button>
      </div>
    </div>
  );
}

/**
 * Les rangs des cellules filles, au Réticulum (lot 3, ADR 0104, décision 6B) : le rang acquis,
 * puis la recherche en cours avec son temps qui reste, ou le rang suivant avec ce qu'il demande.
 * Chaque organite qui manque est un lien vers sa fiche (G-38) ; un bouton éteint dit pourquoi.
 */
export function RankResearch(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  const step = rankStep(state);
  return (
    <section className="rank-research" data-testid="rank-research" aria-labelledby={titleId}>
      <h3 className="rank-research-title" id={titleId}>
        {t("ranks.title")}
      </h3>
      <p className="rank-research-line" data-testid="rank-acquired">
        {withTag(t("ranks.acquired"), state.troopRank)}
      </p>
      {step.kind === "all" && (
        <p className="rank-research-line" data-testid="rank-all">
          {t("ranks.all")}
        </p>
      )}
      {step.kind === "running" && (
        <p className="rank-research-line" data-testid="rank-running">
          {fillText(t("ranks.running"), { n: step.rank })}
          <span className="rank-research-timer">{runningWhen(step.endsAt, state.now, lang)}</span>
        </p>
      )}
      {step.kind === "offer" && <RankOffer {...props} step={step} />}
    </section>
  );
}
