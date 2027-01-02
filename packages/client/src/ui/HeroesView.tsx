import type { PlayerState } from "@o27/core";
import type { HeroId, TextKey } from "@o27/data";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChestLoot } from "../game/chestLoot";
import { useChestsRequest } from "../game/chestsFocus";
import { noteGesture } from "../game/gestures";
import { homeLegend, homeNotes } from "../game/heroFacts";
import { formedIn } from "../game/formedHeroes";
import { revealsOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import type { HeroView } from "../game/heroView";
import { marchSigns } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import { takeQuest } from "../game/questChest";
import type { SendOrder } from "../game/store";
import type { CapsulePace } from "../game/capsuleSteps";
import { guideDesk } from "../game/guideDesk";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import { useQuestVisit } from "../game/useQuestVisit";
import { useWaitingView } from "../game/waitingView";
import { CapsuleOpening } from "./CapsuleOpening";
import { HeroChests } from "./HeroChests";
import { HeroCollection } from "./HeroCollection";
import { HeroSheet } from "./HeroSheet";
import { HeroTeam } from "./HeroTeam";
import { IconLegend, LegendButton } from "./IconLegend";
import { PageHead } from "./PageHead";
import { QuestTripNote } from "./QuestTripNote";
import { useArrived } from "../game/pageFrame";
import { arrivalLegend } from "../game/sheetLegend";
import { useLegend } from "../game/useLegend";
import { ArrivalGains } from "./ArrivalGains";
import "./Heroes.css";
import "./HeroLists.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly view: HeroView;
  /** Envoie un ordre et rend ce que le moteur en a fait (les événements d'une ouverture). */
  readonly send: SendOrder;
  readonly onView: (view: HeroView) => void;
  readonly onScene: (open: boolean) => void;
  readonly isHeld: boolean;
}

interface Opening {
  readonly reveals: readonly Reveal[];
  readonly taken: ChestLoot | null;
  readonly pace: CapsulePace | undefined;
}

function guidedPace(opened: number): CapsulePace | undefined {
  if (!guideDesk().get().on) return undefined;
  return opened === 0 ? "first" : "all";
}

function HeroesHome(
  props: Props & {
    readonly onOpen: (count: number) => void;
    readonly onClaim: (index: number) => ChestLoot | null;
    readonly taken: ChestLoot | null;
    readonly takes: number;
    readonly toChests: boolean;
    readonly onChestsShown: () => void;
  },
) {
  const { state, lang, taken, toChests, onChestsShown } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendHeroes");
  const arrived = useArrived();
  const marches = isOrderOpen("setMarch", state.tier);
  const shown = legend.open;
  const entries = useMemo(
    () =>
      shown
        ? arrivalLegend(
            state,
            arrived,
            lang,
            homeLegend(lang, state, taken, marches ? marchSigns(lang) : []),
          )
        : [],
    [shown, arrived, lang, state, taken, marches],
  );
  const notes = useMemo(() => (shown ? homeNotes(lang, state) : []), [shown, lang, state]);
  const chests = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!toChests) return;
    chests.current?.scrollIntoView();
    onChestsShown();
  }, [toChests, onChestsShown]);
  const help = <LegendButton legend={legend} label={t("legend.open")} />;
  const signs = (
    <IconLegend
      {...{ legend, entries }}
      label={t("legend.title")}
      lead={<ArrivalGains {...{ state, lang }} />}
    >
      {marches && (
        <>
          <p>{marchText(lang, "march.noteBalanced")}</p>
          <p>{marchText(lang, "march.noteCustom")}</p>
        </>
      )}
      {notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
    </IconLegend>
  );
  return (
    <>
      <PageHead title={t("rub.chests")} help={arrived === null ? null : help} />
      {arrived !== null && signs}
      <HeroTeam
        state={state}
        lang={lang}
        onCollection={() => {
          props.onView("collection");
        }}
        onOrder={(order) => props.send(order).ok}
        help={arrived === null ? help : null}
      >
        {arrived === null && signs}
      </HeroTeam>
      <div ref={chests} className="hero-chests-place">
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

export function HeroesView(props: Props) {
  const { state, lang, send, onScene } = props;
  const [sheet, setSheet] = useState<HeroId | null>(null);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [taken, setTaken] = useState<ChestLoot | null>(null);
  const [takes, setTakes] = useState(0);
  const [toChests, setToChests] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const waiting = useWaitingView(root);
  const visit = useQuestVisit(root, props.view);
  const askChests = useCallback(() => {
    setToChests(true);
  }, []);
  useChestsRequest(askChests);
  const chestsShown = useCallback(() => {
    setToChests(false);
  }, []);
  const show = (scene: Opening | null): void => {
    setOpening(scene);
    onScene(scene !== null);
  };
  useEffect(
    () => () => {
      onScene(false);
    },
    [onScene],
  );
  const openHero = (hero: HeroId): void => {
    noteGesture("heroSheet");
    setSheet(hero);
  };
  const open = (count: number): void => {
    const before = state;
    const result = send({ type: "openHeroChest", count });
    if (!result.ok) return;
    const pace = guidedPace(before.heroes.opened);
    show({ reveals: revealsOf(result.events, before), taken: null, pace });
  };
  const sendFromSheet: SendOrder = (order) => {
    const result = send(order);
    if (result.ok && formedIn(result.events).length > 0) setSheet(null);
    return result;
  };
  const claim = (index: number): ChestLoot | null => {
    const { loot, opened } = takeQuest(send, index);
    const reveals = revealsOf(opened, state);
    if (reveals.length > 0) show({ reveals, taken: loot, pace: guidedPace(0) });
    setTaken(loot);
    if (loot === null) return loot;
    setTakes((count) => count + 1);
    visit.took();
    if (reveals.length > 0) return loot;
    root.current?.focus({ preventScroll: true });
    visit.tell();
    return loot;
  };
  return (
    <div className="heroes-view" ref={root} tabIndex={-1}>
      {props.view === "chests" && (
        <HeroesHome
          {...props}
          onOpen={open}
          onClaim={claim}
          taken={taken}
          takes={takes}
          toChests={toChests}
          onChestsShown={chestsShown}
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
              waiting.closed();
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
          send={sendFromSheet}
          onClose={() => {
            setSheet(null);
          }}
          onChests={() => {
            setSheet(null);
            askChests();
            props.onView("chests");
          }}
        />
      )}
      {opening !== null && (
        <CapsuleOpening
          reveals={opening.reveals}
          taken={opening.taken}
          pace={opening.pace}
          lang={lang}
          returnFocus={waiting.focusBack}
          onClose={() => {
            show(null);
            waiting.closed();
            visit.tell();
          }}
        />
      )}
      {visit.telling && opening === null && (
        <QuestTripNote {...{ lang, isHeld: props.isHeld }} onClose={visit.told} />
      )}
    </div>
  );
}
