import { BALANCE } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import { isHigherLevel, levelCost, levelDuration, orderMissing } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { isLandRank } from "../game/landRank";
import { formatDuration, translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LandRankHint } from "./LandRankHint";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { SheetAction } from "./SheetAction";
import { StorageHint } from "./StorageHint";
import { GoMark } from "./GoMark";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly level: number;
  /** Le niveau une fois achevés le chantier en cours et la file. */
  readonly planned: number;
  /** Un chantier est en cours : le bouton met en file. */
  readonly busy: boolean;
  /**
   * Un chantier est en cours et la file ne peut pas le prendre (pas encore ouverte, ou pleine) :
   * le prix reste dit, le bouton s'éteint ; avant la file, on dit quand le suivant pourra partir.
   */
  readonly held?: boolean;
  /** Avant la file : le temps avant que le chantier suivant puisse partir (`sheetOffer`). */
  readonly nextIn?: number | null;
  /** Le Noyau commande : il faut le monter d'abord. */
  readonly capped: boolean;
  readonly affordable: boolean;
  /** Le bouton collé en bas de la fiche (ADR 0086), sauf au Centrosome (ADR 0087). */
  readonly pinned: boolean;
  readonly onGoFurther: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onAct: (
    order: { type: "build"; organelle: OrganelleId } | { type: "upgrade"; organelle: OrganelleId },
  ) => void;
}

/** Le mot du bouton : mettre en file pendant un chantier, sinon construire ou améliorer. */
function actionLabel(queues: boolean, planned: number): TextKey {
  if (queues) return "action.queue";
  return planned === 0 ? "action.build" : "action.upgrade";
}

/** Avant la file : un chantier à la fois, et quand le suivant pourra partir. */
function OneBuildNote({ nextIn, lang }: { readonly nextIn: number; readonly lang: Lang }) {
  return (
    <p className="sheet-note" data-testid="sheet-one-build">
      {fillText(translate(lang, "queue.one"), { t: formatDuration(nextIn, lang) })}
    </p>
  );
}

/**
 * Le bas de la fiche d'un organite qu'on peut bâtir ou monter : « aller plus loin », le Noyau
 * qui commande, ce qui manque (ressources, et pour le Noyau les organites de sa rotation), et le
 * bouton avec son prix.
 */
export function SheetOffer(props: Props) {
  const { state, lang, id, level, planned, busy, capped, affordable, onGoFurther, onOpen, onAct } =
    props;
  const held = props.held === true;
  const nextIn = props.nextIn ?? null;
  const t = (key: TextKey): string => translate(lang, key);
  const toLevel = planned + 1;
  const cost = levelCost(state, id, toLevel);
  // Le niveau de la terre ferme (ADR 0115) se lit comme les autres, sans « aller plus loin ».
  const land = isLandRank(state, id, toLevel);
  const order = { type: planned === 0 ? "build" : "upgrade", organelle: id } as const;
  const missing = orderMissing(state, order);
  const openStore = (): void => {
    onOpen("vacuole");
  };
  return (
    <>
      {land && <LandRankHint state={state} id={id} level={toLevel} lang={lang} />}
      {!capped && !land && level > 0 && isHigherLevel(id, toLevel) && (
        <p className="storage-hint sheet-higher" data-testid="sheet-higher">
          <span>{t("sheet.higher")}</span>
          <button
            type="button"
            className="link-button"
            data-testid="sheet-go-further"
            onClick={onGoFurther}
          >
            {t("sheet.goFurther")}
            <GoMark />
          </button>
        </p>
      )}

      {capped && (
        <p className="storage-hint" data-testid="sheet-needs-nucleus">
          <span>
            {fillText(t("nucleus.needed"), {
              n: String(toLevel - (id === "vacuole" ? BALANCE.nucleusRule.storageAhead : 0)),
            })}
          </span>
          <button
            type="button"
            className="link-button"
            data-testid="sheet-open-nucleus"
            onClick={() => {
              onOpen("nucleus");
            }}
          >
            {t("nucleus.open")}
            <GoMark />
          </button>
        </p>
      )}
      {!capped && (
        <>
          {nextIn !== null && <OneBuildNote nextIn={nextIn} lang={lang} />}
          {id !== "vacuole" && (
            <StorageHint state={state} cost={cost} lang={lang} onOpenStore={openStore} />
          )}
          <MissingHint state={state} cost={cost} lang={lang} />
          <MissingBuildings lang={lang} missing={missing} />
          <SheetAction
            state={state}
            lang={lang}
            cost={cost}
            durationMs={levelDuration(state, id, toLevel)}
            label={t(actionLabel(busy && !held, planned))}
            disabled={!affordable || held}
            missing={missing}
            pinned={props.pinned}
            onAct={() => {
              onAct(order);
            }}
          />
        </>
      )}
    </>
  );
}
