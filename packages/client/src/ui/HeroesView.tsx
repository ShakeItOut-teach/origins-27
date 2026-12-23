import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order, TextKey } from "@o27/data";
import { useMemo, useRef, useState } from "react";
import { lootOf } from "../game/chestLoot";
import type { ChestLoot } from "../game/chestLoot";
import { noteGesture } from "../game/gestures";
import { homeLegend, homeNotes } from "../game/heroFacts";
import { revealsOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import type { HeroView } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CapsuleOpening } from "./CapsuleOpening";
import { HeroChests } from "./HeroChests";
import { HeroCollection } from "./HeroCollection";
import { HeroSheet } from "./HeroSheet";
import { HeroTeam } from "./HeroTeam";
import { IconLegend, LegendButton } from "./IconLegend";
import { PageHead } from "./PageHead";
import { useLegend } from "../game/useLegend";
import "./Heroes.css";
import "./HeroLists.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly view: HeroView;
  /** Envoie un ordre et rend ce que le moteur en a fait (les événements d'une ouverture). */
  readonly send: (order: Order) => OrderResult;
  /** Passe à l'autre page de l'onglet. */
  readonly onView: (view: HeroView) => void;
}

/**
 * La page d'arrivée de l'onglet Héros (ADR 0139) : l'équipe en tête, puis les coffres et les
 * quêtes du jour. Un « ? » discret ouvre la légende de ses icônes (G-60) ; elle n'est calculée
 * qu'ouverte, avec les règles qui ne tiennent pas en icônes.
 */
function HeroesHome(
  props: Props & {
    readonly onOpenHero: (hero: HeroId) => void;
    readonly onOpen: (count: number) => void;
    readonly onClaim: (index: number) => ChestLoot | null;
    readonly taken: ChestLoot | null;
    readonly takes: number;
  },
) {
  const { state, lang, taken } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendHeroes");
  const shown = legend.open;
  const entries = useMemo(
    () => (shown ? homeLegend(lang, state, taken) : []),
    [shown, lang, state, taken],
  );
  const notes = useMemo(() => (shown ? homeNotes(lang, state) : []), [shown, lang, state]);
  const chests = useRef<HTMLDivElement>(null);
  return (
    <>
      <PageHead title={t("rub.chests")} />
      <HeroTeam
        state={state}
        lang={lang}
        onOpenHero={props.onOpenHero}
        onCollection={() => {
          props.onView("collection");
        }}
        onChests={() => {
          chests.current?.scrollIntoView();
        }}
        help={<LegendButton legend={legend} label={t("legend.open")} />}
      >
        <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
          {notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </IconLegend>
      </HeroTeam>
      <div ref={chests}>
        <HeroChests
          state={state}
          lang={lang}
          onOpen={props.onOpen}
          onClaim={props.onClaim}
          taken={taken}
          takes={props.takes}
        />
      </div>
    </>
  );
}

/**
 * L'onglet Héros (ADR 0139), chargé à la demande avec ses styles (règle F-15) : sa page
 * d'arrivée, la collection qui s'ouvre depuis l'équipe, puis la fiche d'un héros et l'ouverture
 * des capsules par-dessus.
 */
export function HeroesView(props: Props) {
  const { state, lang, send } = props;
  const [sheet, setSheet] = useState<HeroId | null>(null);
  const [opening, setOpening] = useState<readonly Reveal[] | null>(null);
  const [taken, setTaken] = useState<ChestLoot | null>(null);
  const [takes, setTakes] = useState(0);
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
    if (loot !== null) setTakes((count) => count + 1);
    return loot;
  };
  return (
    <div className="heroes-view">
      {props.view === "chests" && (
        <HeroesHome
          {...props}
          onOpenHero={openHero}
          onOpen={open}
          onClaim={claim}
          taken={taken}
          takes={takes}
        />
      )}
      {props.view === "collection" && (
        <>
          <PageHead title={translate(lang, "rub.collection")} />
          <HeroCollection
            state={state}
            lang={lang}
            onOpenHero={openHero}
            onBack={() => {
              props.onView("chests");
            }}
          />
        </>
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
            props.onView("chests");
          }}
        />
      )}
    </div>
  );
}
