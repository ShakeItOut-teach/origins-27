import type { PlayerState } from "@o27/core";
import type { RaidingFriendRead } from "@o27/data";
import { useState } from "react";
import { combatKey } from "../game/combatQueue";
import { noteGesture } from "../game/gestures";
import { hasBattle } from "../game/reportText";
import type { BattleReport } from "../game/reportText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Community } from "../game/community";
import type { ReturnNews } from "../game/useReturnNews";
import { CombatCard } from "./CombatCard";
import { FriendRaidedSheet, PlayerSheet } from "./OnDemandViews";
import { ReturnSummary } from "./ReturnSummary";

interface Props {
  readonly news: ReturnNews;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly community: Pick<Community, "friends"> | null;
  /** Ouvre la fiche entière d'un combat. */
  readonly onBattle: (report: BattleReport) => void;
}

/** Ce qui s'ouvre de soi-même : la carte d'un combat, ou le bilan du retour. */
export function ReturnWindows({ news, state, lang, community, onBattle }: Props) {
  const [met, setMet] = useState<RaidingFriendRead | null>(null);
  const { card, summary, raider } = news;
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
  if (summary !== null) {
    return <ReturnSummary {...{ summary, lang }} tier={state.tier} onContinue={news.done} />;
  }
  const understood = (): void => {
    news.raiderDone(true);
  };
  if (raider !== null) {
    return (
      <FriendRaidedSheet
        key={raider.id}
        {...{ lang, name: raider.name }}
        onOpen={() => {
          noteGesture("friendRaidedSheet");
          setMet(raider);
          understood();
        }}
        onClose={understood}
        onMissed={() => {
          news.raiderDone(false);
        }}
      />
    );
  }
  if (met === null) return null;
  return (
    <PlayerSheet
      {...{ state, lang, slot: met.slot }}
      toldName={met.name ?? translate(lang, "friends.raided.someone")}
      friend={community === null ? undefined : { id: met.id, ask: community.friends }}
      onClose={() => {
        setMet(null);
      }}
    />
  );
}
