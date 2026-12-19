import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { useState } from "react";
import { lootOf } from "../game/chestLoot";
import type { ChestLoot } from "../game/chestLoot";
import { noteGesture } from "../game/gestures";
import { revealsOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import type { HeroView } from "../game/heroView";
import type { Lang } from "../game/text";
import { CapsuleOpening } from "./CapsuleOpening";
import { HeroChests } from "./HeroChests";
import { HeroCollection } from "./HeroCollection";
import { HeroSheet } from "./HeroSheet";
import { HeroTeam } from "./HeroTeam";
import "./Heroes.css";
import "./HeroLists.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly view: HeroView;
  /** Envoie un ordre et rend ce que le moteur en a fait (les événements d'une ouverture). */
  readonly send: (order: Order) => OrderResult;
  /** Passe à une autre vue de l'onglet. */
  readonly onView: (view: HeroView) => void;
}

/**
 * L'onglet Héros (ADR 0139), chargé à la demande avec ses styles (règle F-15) : l'équipe, les
 * coffres, la collection ; la fiche d'un héros et l'ouverture des capsules par-dessus.
 */
export function HeroesView(props: Props) {
  const { state, lang, send } = props;
  const [sheet, setSheet] = useState<HeroId | null>(null);
  const [opening, setOpening] = useState<readonly Reveal[] | null>(null);
  const [taken, setTaken] = useState<ChestLoot | null>(null);
  const openHero = (hero: HeroId): void => {
    noteGesture("heroSheet");
    setSheet(hero);
  };
  const open = (count: number): void => {
    const before = state.heroes;
    const result = send({ type: "openHeroChest", count });
    if (result.ok) setOpening(revealsOf(result.events, before));
  };
  const claim = (index: number): ChestLoot | null => {
    const result = send({ type: "claimQuest", index });
    const loot = result.ok ? lootOf(result.events) : null;
    setTaken(loot);
    return loot;
  };
  return (
    <div className="heroes-view">
      {props.view === "team" && (
        <HeroTeam
          state={state}
          lang={lang}
          onOpenHero={openHero}
          onCollection={() => {
            props.onView("collection");
          }}
          onChests={() => {
            props.onView("chests");
          }}
        />
      )}
      {props.view === "chests" && (
        <HeroChests state={state} lang={lang} onOpen={open} onClaim={claim} taken={taken} />
      )}
      {props.view === "collection" && (
        <HeroCollection state={state} lang={lang} onOpenHero={openHero} />
      )}
      {sheet !== null && (
        <HeroSheet
          state={state}
          lang={lang}
          hero={sheet}
          send={send}
          onClose={() => {
            setSheet(null);
          }}
          onChests={() => {
            setSheet(null);
            props.onView("chests");
          }}
        />
      )}
      {opening !== null && (
        <CapsuleOpening
          reveals={opening}
          lang={lang}
          onClose={() => {
            setOpening(null);
          }}
          onSeeHeroes={() => {
            setOpening(null);
            props.onView("team");
          }}
        />
      )}
    </div>
  );
}
