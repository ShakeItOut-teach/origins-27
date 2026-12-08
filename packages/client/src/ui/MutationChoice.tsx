import { BALANCE } from "@o27/data";
import type { MutationId, TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import { noteGesture } from "../game/gestures";
import { shareText } from "../game/mutationShares";
import type { MutationShares } from "../game/mutationShares";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./MutationChoice.css";

/** Le choix d'une mutation : trois proposées, une seule gardée. Sorti d'`App.tsx` (C-03). */
interface ChoiceProps {
  readonly options: readonly MutationId[];
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly lang: Lang;
  readonly onChoose: (mutation: MutationId) => void;
  /** La part des espèces par mutation (QV-18), lue au serveur ; rien hors ligne. */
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
  readonly picked: MutationId | null;
  readonly shares: MutationShares;
  readonly onPick: (mutation: MutationId) => void;
}

/** Les mutations proposées, chacune avec sa famille (à son palier) et sa part (QV-18) si connue. */
export function MutationCards({ options, families, lang, picked, shares, onPick }: CardsProps) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="mutations">
      {options.map((id) => (
        <button
          key={id}
          type="button"
          className={`mutation${picked === id ? " is-picked" : ""}`}
          aria-pressed={picked === id}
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
        </button>
      ))}
    </div>
  );
}

export function MutationChoice({ options, families, lang, onChoose, community }: ChoiceProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const [picked, setPicked] = useState<MutationId | null>(null);
  const shares = useShares(community);
  return (
    <div className="veil" role="dialog" aria-modal="true">
      <div className="note note-wide" data-testid="mutation-choice">
        <h2>{t("mutation.heading")}</h2>
        <MutationCards
          options={options}
          families={families}
          lang={lang}
          picked={picked}
          shares={shares}
          onPick={setPicked}
        />
        <button
          type="button"
          className="button"
          disabled={picked === null}
          data-testid="mutation-confirm"
          data-enter=""
          onClick={() => {
            if (picked !== null) onChoose(picked);
          }}
        >
          {t("action.choose")}
        </button>
      </div>
    </div>
  );
}
