import type { PlayerState } from "@o27/core";
import { combatKey } from "../game/combatQueue";
import { hasBattle } from "../game/reportText";
import type { BattleReport } from "../game/reportText";
import type { Lang } from "../game/text";
import type { ReturnNews } from "../game/useReturnNews";
import { CombatCard } from "./CombatCard";
import { ReturnSummary } from "./ReturnSummary";

interface Props {
  readonly news: ReturnNews;
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre la fiche entière d'un combat. */
  readonly onBattle: (report: BattleReport) => void;
}

/** Ce qui s'ouvre de soi-même : la carte d'un combat, ou le bilan du retour. */
export function ReturnWindows({ news, state, lang, onBattle }: Props) {
  const card = news.card;
  if (card !== null) {
    return (
      <CombatCard
        // Une carte neuve par combat : le focus et l'apparition repartent.
        key={combatKey(card)}
        state={state}
        lang={lang}
        report={card}
        boosts={news.boosts}
        more={news.more}
        onDetail={
          hasBattle(card)
            ? () => {
                onBattle(card);
                news.detail();
              }
            : null
        }
        onNext={news.next}
      />
    );
  }
  if (news.summary === null) return null;
  return (
    <ReturnSummary summary={news.summary} tier={state.tier} lang={lang} onContinue={news.done} />
  );
}
