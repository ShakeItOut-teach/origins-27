import { geneRowOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { MutationId, Order, TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import { chooseOrder, livePicks, togglePick, traitWord } from "../game/geneGrid";
import { closeFirstRow } from "../game/geneWindow";
import { noteGesture } from "../game/gestures";
import { shareText } from "../game/mutationShares";
import type { MutationShares } from "../game/mutationShares";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GeneRowTake } from "./GeneRowTake";
import { GlyphClose } from "./GlyphClose";
import "./MutationChoice.css";

/**
 * La fenêtre de la première ligne de gènes (ADR 0112) : quatre gènes, on en touche deux, le
 * premier touché ouvre le premier trait. Elle se ferme par la croix, Échap ou le voile (G-17) :
 * la ligne se choisit alors dans Cellule › Gènes (`geneWindow.ts`). Sortie d'`App.tsx` (C-03).
 */
interface ChoiceProps {
  readonly state: PlayerState;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  /** La part des espèces par gène (QV-18), lue au serveur ; rien hors ligne. */
  readonly community: { readonly mutationShares: () => Promise<MutationShares> } | null;
}

/**
 * Les parts de la saison, demandées une fois à l'ouverture. Sous 20 joueurs ayant choisi, le
 * serveur n'en rend aucune. Une part montrée est un geste compté (`mutationShare`).
 */
function useShares(community: ChoiceProps["community"]): MutationShares {
  const [shares, setShares] = useState<MutationShares>({});
  useEffect(() => {
    let open = true;
    void community?.mutationShares().then((read) => {
      if (!open) return;
      setShares(read);
      if (Object.keys(read).length > 0) noteGesture("mutationShare");
    });
    return () => {
      open = false;
    };
  }, [community]);
  return shares;
}

interface CardsProps {
  readonly options: readonly MutationId[];
  readonly families: boolean;
  readonly lang: Lang;
  /** Les gènes touchés, dans l'ordre des traits. */
  readonly picks: readonly MutationId[];
  readonly shares: MutationShares;
  readonly onPick: (mutation: MutationId) => void;
}

/** Les gènes de la ligne, chacun avec sa famille (à son palier), sa part (QV-18) et son trait. */
export function MutationCards({ options, families, lang, picks, shares, onPick }: CardsProps) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="mutations">
      {options.map((id) => {
        const trait = picks.indexOf(id);
        return (
          <button
            key={id}
            type="button"
            className={`mutation${trait >= 0 ? " is-picked" : ""}`}
            aria-pressed={trait >= 0}
            data-testid={`mutation-${id}`}
            onClick={() => {
              onPick(id);
            }}
          >
            <strong>{t(`mutation.${id}.name`)}</strong>
            <span>{t(`mutation.${id}.effect`)}</span>
            {families && (
              <small className="mutation-family" data-testid={`mutation-family-${id}`}>
                {t(`family.${BALANCE.mutations[id].family}.name`)}
              </small>
            )}
            {shares[id] !== undefined && (
              <small className="mutation-share" data-testid={`mutation-share-${id}`}>
                {shareText(shares[id], lang)}
              </small>
            )}
            {trait >= 0 && (
              <small className="mutation-trait" data-testid={`mutation-trait-${id}`}>
                {traitWord(trait, lang)}
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function MutationChoice({ state, families, lang, onOrder, community }: ChoiceProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const offer = geneRowOffer(state);
  const [touched, setTouched] = useState<readonly MutationId[]>([]);
  const shares = useShares(community);
  if (offer === null) return null;
  const picks = livePicks(offer, touched);
  return (
    <Dialog
      veilClassName="veil"
      className="note note-wide"
      testId="mutation-choice"
      close={{ label: t("action.close"), onClose: closeFirstRow }}
    >
      {(titleId) => (
        <>
          <div className="mutation-choice-head">
            <h2 id={titleId}>{t("mutation.heading")}</h2>
            <GlyphClose label={t("action.close")} onClose={closeFirstRow} />
          </div>
          <MutationCards
            options={offer.genes.filter((id) => !state.mutations.includes(id))}
            families={families}
            lang={lang}
            picks={picks}
            shares={shares}
            onPick={(id) => {
              setTouched(togglePick(picks, id, offer.take));
            }}
          />
          <GeneRowTake
            state={state}
            lang={lang}
            offer={offer}
            picks={picks}
            onPicks={setTouched}
            onTake={(genes) => {
              onOrder(chooseOrder(genes));
            }}
          />
        </>
      )}
    </Dialog>
  );
}
