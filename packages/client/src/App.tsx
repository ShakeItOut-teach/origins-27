import {
  crisisOf,
  allianceToday,
  attackWarning,
  helpRequests,
  leviathanThreat,
  playerAnoxia,
  questReady,
  nextOpening,
  describeCreature,
  netRate,
} from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId, ResourceId, TextKey } from "@o27/data";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { GainFlights } from "./ui/GainFlights";
import { ApexAnnounce } from "./ui/ApexAnnounce";
import { geneRowReady, useFirstRowOpen } from "./game/geneWindow";
import { MomentNotes } from "./ui/MomentNotes";
import type { Moments } from "./ui/MomentNotes";
import { doneNoteOf, stillDone } from "./game/doneNote";
import { withHunt } from "./game/huntNotes";
import type { HuntNote } from "./game/huntNotes";
import { firstNote, withLoss } from "./game/lossNotes";
import type { Loss } from "./game/lossNotes";
import type { Account } from "./game/api";
import type { Community } from "./game/community";
import type { Installer } from "./game/visit";
import type { GameStore } from "./game/store";
import { saveScience, savedScience, setScience, translate } from "./game/text";
import type { Lang } from "./game/text";
import { usePlace } from "./game/usePlace";
import { ALARM_FLASH_MS, screenAlarm } from "./game/attack";
import {
  barShown,
  onSlide,
  readsFeeds,
  readsReports,
  HOMES,
  rubricsWaiting,
  tabsOf,
  tabsWaiting,
} from "./game/tabs";
import { levelWays } from "./game/levelWays";
import { TabBar } from "./ui/TabBar";
import { TabPages } from "./ui/TabPages";
import type { ResearchPart } from "./game/research";
import { isVisible } from "./game/unlock";
import { AccountSheet } from "./ui/LazyAccountSheet";
import { BattleWindow } from "./ui/BattleWindow";
import type { BattleReport } from "./game/reportText";
import { CellStage } from "./ui/CellStage";
import { CellSlots } from "./ui/CellSlots";
import { Arrival, HelpSheet, LexiconSheet, MapView } from "./ui/OnDemandViews";
import { QuestTrip } from "./ui/QuestTrip";
import { QueuedWindows } from "./ui/QueuedWindows";
import { LazyGuide } from "./ui/LazyGuide";
import { guideDesk } from "./game/guideDesk";
import { useArrival } from "./game/useArrival";
import { useContestNote } from "./game/useContestNote";
import { CellLive } from "./ui/CellLive";
import { LensBack } from "./ui/LensBack";
import { useChestOpening } from "./ui/useChestOpening";
import { Stock } from "./ui/Stock";
import { Ways } from "./ui/Ways";
import { OrganelleSheet } from "./ui/OrganelleSheet";
import { AdvancedSheet, ordinaryPathDone } from "./ui/AdvancedSheet";
import { LazyStrikes } from "./ui/LazyStrikes";
import { FeedsPanel, IncomingAttacks, useFeeds } from "./ui/FeedsPanel";
import { ChatPanel } from "./ui/ChatPanel";
import type { feedReport } from "./ui/FeedsPanel";
import { CrisisSheet } from "./ui/SeasonSheets";
import { SeasonDay } from "./ui/SeasonDay";
import { HelpButton } from "./ui/HelpButton";
import { AccountButton } from "./ui/AccountButton";
import { TutorialLayer } from "./ui/TutorialLayer";
import { Counters } from "./ui/Counters";
import { ScreenNotes } from "./ui/ScreenNotes";
import { useTutorial } from "./game/useTutorial";
import { useNewReports } from "./game/reports-seen";
import { useReturnGate, useReturnNews } from "./game/useReturnNews";
import { ReturnWindows } from "./ui/ReturnWindows";
import { useMapTabOnFocus } from "./game/mapFocus";
import { useBuildingArrival } from "./game/useBuildingArrival";
import { useAdvancedOnce } from "./game/advancedOnce";

interface Props {
  readonly store: GameStore;
  readonly lang: Lang;
  readonly onSwitchLang: () => void;
  /** Absents quand le jeu tourne sans serveur. */
  readonly account: Account | null;
  readonly community: Community | null;
  readonly installer: Installer;
  /** Le compte vient d'être supprimé : l'appareil oublie tout et repart de zéro. */
  readonly onAccountDeleted: () => void;
  /** L'heure de l'appareil, celle que suit le magasin du jeu (F-18). */
  readonly clock: () => number;
}

export function App({
  store,
  lang,
  onSwitchLang,
  account,
  community,
  installer,
  onAccountDeleted,
  clock,
}: Props) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [stockFresh, setStockFresh] = useState(0);
  const cellTab = useRef<HTMLButtonElement>(null);
  const [losses, setLosses] = useState<readonly Loss[]>([]);
  /** Le rapport de combat ouvert en page entière. */
  const [battle, setBattle] = useState<BattleReport | null>(null);
  /** Un combat entre deux autres humains, ouvert depuis le fil : les noms des deux camps. */
  const [battleNames, setBattleNames] = useState<ReturnType<typeof feedReport>["names"]>(undefined);
  const [crisisOpen, setCrisisOpen] = useState(false);
  /** La fenêtre « Aller plus loin » : ouverte d'elle-même une fois, au bout du chemin ordinaire. */
  const [advancedOpen, setAdvancedOpen] = useState(false);
  /** La place obtenue en sortant des eaux, quand la lignée vient d'arriver. */
  const [landed, setLanded] = useState<number | null>(null);
  /** Instant de la dernière attaque subie : l'écran rougit quelques secondes. */
  const [hitAt, setHitAt] = useState(0);
  /** La bannière qui vient d'accueillir le joueur, et s'il a été recruté d'office. */
  const [enlisted, setEnlisted] = useState<Moments["enlisted"]>(null);
  /** La dernière frappe du Léviathan : repoussée, ou ce qu'elle a coûté. */
  const [beastNote, setBeastNote] = useState<Moments["beastNote"]>(null);
  /** La dernière recherche achevée (évolution, niveau de cellules filles) : dite une fois. */
  const [lastDone, setDoneNote] = useState<Moments["doneNote"]>(null);
  /** Cellules filles mortes de faim depuis la dernière note. */
  const [starved, setStarved] = useState(0);
  /** Dernière récompense de ligue reçue. */
  // Vrais termes de la biologie ou mots simples : le choix du joueur, gardé sur l'appareil.
  const [science, setScienceChoice] = useState(() => savedScience(window.localStorage) ?? true);
  const [lexiconOpen, setLexiconOpen] = useState(false);
  setScience(science);
  /** Contenu du dernier coffre ouvert. */
  const [hunts, setHunts] = useState<readonly HuntNote[]>([]);
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const guide = useSyncExternalStore(guideDesk().subscribe, guideDesk().get);
  const doneNote = stillDone(lastDone, state);
  const contest = useContestNote(store, state);
  /** Le coffre que le joueur est en train d'ouvrir, et sa scène. */
  const chest = useChestOpening(store, state, lang);
  /** La page « Aide » derrière la bouée (l'aide) : questions fréquentes et tutos (ADR 0068). */
  const [helpOpen, setHelpOpen] = useState(false);
  const t = (key: TextKey): string => translate(lang, key);
  const [selected, setSelected] = useState<OrganelleId | null>(null);
  const [touched, setTouched] = useState(state.counters.harvests > 0);
  const [fullFlash, setFullFlash] = useState(0);

  // Les cartes de combat, puis le bilan du retour : ils s'ouvrent d'eux-mêmes, un à un.
  const news = useReturnNews(store, state);

  useEffect(
    () =>
      store.onEvents((events) => {
        if (guideDesk().get().on) return;
        for (const event of events) {
          setLosses((notes) => withLoss(notes, event));
          setHunts((notes) => withHunt(notes, event));
          if (event.type === "apexReached") setLanded(event.place);
          if (event.type === "allianceJoined") {
            setEnlisted({ banner: event.banner, auto: event.auto });
          }
          if (event.type === "attackSuffered" || event.type === "leviathanStruck") {
            setHitAt(event.at);
          }
          if (event.type === "leviathanRepelled") {
            setBeastNote({ repelled: true, sugar: 0, bricks: 0, proteins: 0, troopsLost: 0 });
          }
          if (event.type === "leviathanStruck") {
            setBeastNote({
              repelled: false,
              sugar: event.sugar,
              bricks: event.bricks,
              proteins: event.proteins,
              troopsLost: event.troopsLost,
            });
          }
          setDoneNote((note) => doneNoteOf(event) ?? note);
          if (event.type === "troopsStarved") {
            const dead = event.count;
            setStarved((count) => count + dead);
          }
        }
      }),
    [store],
  );

  const creature = useMemo(
    () => describeCreature(state),
    [state.seed, state.mutations, state.organelles, state.pigment],
  );
  const tap = (): void => {
    setTouched(true);
    const result = store.send({ type: "harvest", taps: 1 });
    if (!result.ok && result.error === "storageFull") setFullFlash((n) => n + 1);
  };

  /** Un prix dépasse la réserve : on referme ce qui est ouvert et on montre la Vacuole. */
  const openStore = (): void => {
    openOrganelle("vacuole");
  };
  const show = (element: Parameters<typeof isVisible>[0]): boolean =>
    isVisible(element, state.tier);
  const counters: ResourceId[] = ["sugar"];
  if (show("bricksCounter")) counters.push("bricks");
  if (show("hunt")) counters.push("proteins");
  const quests = show("dailyQuests") ? state.quests : null;
  const chestsReady = (quests?.items ?? []).filter(questReady).length;
  const mutationReady = show("mutationChoice") && geneRowReady(state);

  const tabsContext = { tier: state.tier, inAlliance: state.alliance !== null };
  const [here, go] = usePlace(tabsContext);
  const announcing =
    useFirstRowOpen(state, here, show("mutationChoice") && !guide.on) && !news.shown;
  const toSlide = (): void => {
    go("cell", "slide");
  };
  const tabs = tabsOf(tabsContext);
  // L'arrivée, puis les onglets un à un, chaque pas mesuré ; les coffres d'abord (ADR 0147).
  const arrival = useArrival({
    state,
    store,
    open: tabs,
    here,
    hue: creature.hue,
    go,
    clock,
    guide,
  });
  // « Voir sur la carte » dans un rapport de combat ouvre l'onglet Carte (ADR 0063).
  useMapTabOnFocus(go);
  // Les fils d'alliance : lus quand on regarde l'alliance, ou les rivaux depuis l'océan.
  const { feeds, refresh: refreshFeeds } = useFeeds(community, readsFeeds(here, show("worldMap")));
  const arrived = useBuildingArrival(state, here, { go, select: setSelected });
  const openOrganelle = arrived.open;
  const paths = levelWays({ go, setSelected, setAdvancedOpen });
  const openResearch = (next: ResearchPart): void => {
    setSelected(null);
    setAdvancedOpen(false);
    go("evolve", next);
  };
  // Les tutos (ADR 0068) : un tuto commence quand rien d'autre n'est ouvert.
  const sheetOpen =
    accountOpen ||
    battle !== null ||
    crisisOpen ||
    advancedOpen ||
    lexiconOpen ||
    helpOpen ||
    chest.opening !== null ||
    landed !== null ||
    enlisted !== null ||
    doneNote !== null;
  const tutorial = useTutorial({
    state,
    store,
    here,
    tabs: tabsContext,
    free: !news.pending && !arrival.busy && !sheetOpen,
    announcing,
  });
  // Une carte ou le bilan attend la fin du tuto en cours, et que l'écran soit libre.
  const { running, know } = tutorial.session;
  const isHeld = guide.on ? !guide.reports : arrival.busy || running !== null || know !== null;
  useReturnGate(news, isHeld, state.now);
  // Au bout du chemin ordinaire, « Aller plus loin » s'ouvre de lui-même, une fois, quand plus
  // rien d'autre n'est ouvert (G-18).
  useAdvancedOnce(setAdvancedOpen, {
    pathDone: show("upgradeButton") && ordinaryPathDone(state),
    news: news.pending,
    sheet: sheetOpen || selected !== null || guide.on,
    announcing,
    tutorial: running !== null,
  });
  // Ce qui pèse sur la cellule en ce moment : une zone anoxique, un Léviathan à portée.
  const anoxia = show("zoneEvents") ? playerAnoxia(state) : null;
  const threat = show("zoneEvents") ? leviathanThreat(state) : null;
  // L'écran rougit quand une attaque approche, quand le Léviathan va frapper, ou juste après un coup reçu.
  const warning = show("rivals") ? attackWarning(state) : null;
  const strikeSoon =
    threat !== null &&
    threat.strikesAt - state.now <= BALANCE.rivals.incoming.warningMinutes * 60_000;
  // Une attaque vient d'être subie : la planche le marque une fois (charte, § 8).
  const hit = state.now - hitAt < ALARM_FLASH_MS;
  const alarm = screenAlarm(warning !== null, strikeSoon, hit) === "thin";
  // Les rapports affichés sont lus : l'appareil s'en souvient.
  const { fresh: newReports, isNew: isNewReport } = useNewReports(state.reports, {
    reading: readsReports(here),
    now: state.now,
    shown: news.cardShown,
  });
  const crisis = show("crisis") ? crisisOf(state) : null;
  const allianceToDo =
    show("alliances") && state.alliance !== null
      ? (allianceToday(state).gift ? 0 : 1) + (helpRequests(state) > 0 ? 1 : 0)
      : 0;

  // Ce qui attend, rubrique par rubrique : les pastilles des onglets (ADR 0062).
  const rubricWaiting = rubricsWaiting({
    mutationReady,
    chestsReady,
    stockFresh,
    attacked: warning !== null,
    newReports,
    allianceToDo,
    state,
  });
  const stock = (open: boolean) => (
    <Stock
      state={state}
      lang={lang}
      open={open}
      anchor={cellTab}
      store={store}
      onFresh={setStockFresh}
      onOpenChest={() => {
        chest.present({ kind: "reward" });
      }}
      onOrder={(order) => store.send(order).ok}
    />
  );

  if (!store.isReady()) {
    return <main className="page" data-tier="loading" aria-busy="true" />;
  }

  return (
    <Ways open={setSelected} paths={paths}>
      <main className="page" data-tier={state.tier}>
        <SeasonDay state={state} lang={lang} />
        {show("buildSlots") && (
          <HelpButton
            lang={lang}
            help={{ tier: state.tier, session: tutorial.session }}
            onOpen={() => {
              setHelpOpen(true);
              tutorial.helpOpened();
            }}
          />
        )}
        {helpOpen && (
          <HelpSheet
            {...{ t, lang, state }}
            tier={state.tier}
            memory={tutorial.session.memory}
            onStart={(id) => {
              setHelpOpen(false);
              tutorial.start(id);
            }}
            onLexicon={() => {
              setHelpOpen(false);
              setLexiconOpen(true);
            }}
            onClose={() => {
              setHelpOpen(false);
            }}
          />
        )}
        {lexiconOpen && (
          <LexiconSheet
            lang={lang}
            onClose={() => {
              saveScience(window.localStorage, science);
              setLexiconOpen(false);
            }}
            onChoose={(value) => {
              saveScience(window.localStorage, value);
              setScienceChoice(value);
            }}
          />
        )}
        <AccountButton
          {...{ store, lang }}
          onOpen={() => {
            setAccountOpen(true);
          }}
        />
        {accountOpen && (
          <AccountSheet
            {...{ account, community, installer, lang, onSwitchLang }}
            {...{ tier: state.tier, troopRank: state.troopRank }}
            play={{ store, onGo: go }}
            onDeleted={onAccountDeleted}
            onWords={() => {
              setAccountOpen(false);
              setLexiconOpen(true);
            }}
            onClose={() => {
              setAccountOpen(false);
            }}
          />
        )}
        {/* La vie de l'écran : un gain soudain envoie des grains jusqu'à son compteur. */}
        <GainFlights state={state} rateOf={(id) => netRate(state, id)} chestOpen={chest.covers} />
        <TutorialLayer t={t} lang={lang} view={tutorial} />
        {guide.on && !arrival.covered && (
          <LazyGuide
            {...{ lang, state, clock }}
            paused={arrival.welcome.due || accountOpen || lexiconOpen || helpOpen}
            learned={tutorial.learned}
            left={tutorial.left}
            onWords={(real) => {
              saveScience(window.localStorage, real);
              setScienceChoice(real);
            }}
          />
        )}
        <QuestTrip
          {...{ store, state, lang, here, news, arrival, tutorial, announcing }}
          onGo={go}
        />
        <Counters
          {...{ state, lang, t }}
          ids={counters}
          energy={show("energy")}
          power={show("ranking")}
          fullFlash={fullFlash}
          attack={warning}
          purse={{ place: here, send: store.send, onGo: go }}
        />
        <ScreenNotes
          t={t}
          lang={lang}
          state={state}
          upcoming={show("calendar") ? nextOpening(state) : null}
          crisis={crisis}
          anoxia={anoxia}
          threat={threat}
          tutorial={tutorial}
          onCalendar={() => {
            go("map", "calendar");
          }}
          onCrisis={() => {
            setCrisisOpen(true);
          }}
          onEvents={() => {
            go("map", "events");
          }}
        />
        {alarm && <div className="alarm" data-testid="alarm" aria-hidden="true" />}
        {show("crisis") && crisisOpen && (
          <CrisisSheet
            state={state}
            lang={lang}
            onClose={() => {
              setCrisisOpen(false);
            }}
          />
        )}
        {show("map") && (
          <MapView
            hidden={here.tab !== "map" || here.rubric !== "chart"}
            {...{ state, lang, isSettled: store.isSettled() }}
            onRefused={store.onRefused}
            showPrey={show("hunt")}
            showWorld={show("worldMap")}
            showPredators={show("predators")}
            onOrder={(order) => store.send(order).ok}
            onOpenStore={openStore}
            onHome={toSlide}
          />
        )}

        <TabPages
          {...{ state, lang, news, announcing }}
          place={here}
          isNew={isNewReport}
          waiting={rubricWaiting}
          onRubric={(rubric) => {
            go(here.tab, rubric);
          }}
          community={community}
          feeds={{
            news: (
              <FeedsPanel
                state={state}
                lang={lang}
                feeds={feeds}
                onRefresh={refreshFeeds}
                onOrder={(order) => store.send(order).ok}
                onOpenBattle={(opened) => {
                  setBattle(opened.report);
                  setBattleNames(opened.names);
                }}
              />
            ),
            chat: <ChatPanel {...{ lang, community }} now={state.now} onQuest={store.refresh} />,
          }}
          incoming={<IncomingAttacks state={state} lang={lang} feeds={feeds} />}
          onOrder={(order) => {
            // Un coffre ne s'ouvre pas d'un simple bouton : le joueur le touche lui-même.
            if (order.type === "claimGift") chest.present({ kind: "gift" });
            else return store.send(order).ok;
            return true;
          }}
          send={store.send}
          onScene={chest.onScene}
          onOpenStore={openStore}
          onOpenOrganelle={openOrganelle}
          stock={stock(true)}
          arrival={arrived.id}
        />
        {here.rubric !== "stock" && show("stock") && stock(false)}

        {arrival.covered && <Arrival {...{ lang, store, community }} {...arrival.screen} />}

        <CellStage
          state={state}
          lang={lang}
          shown={onSlide(here)}
          isGuided={guide.on}
          onPick={arrived.touch}
          onOpen={openOrganelle}
          waiting={rubricWaiting}
          onOrder={(order) => store.send(order).ok}
        >
          <section
            className={`lens lens-cell${arrival.newborn ? " is-newborn" : ""}${onSlide(here) ? "" : " is-aside"}${hit ? " is-hit" : ""}`}
          >
            {!onSlide(here) && <LensBack label={t("tabs.backToCell")} onBack={toSlide} />}
            <CellLive {...{ state, creature, lang }} label={t("label.cell")} onTap={tap} />
            {!touched && !guide.on && state.counters.harvests === 0 && (
              <p className="hint">{t("hint.tap")}</p>
            )}
            <CellSlots state={state} lang={lang} onPick={arrived.touch} />
          </section>
        </CellStage>

        <TabBar
          lang={lang}
          shown={barShown(here, arrival.bar(running))}
          tabs={arrival.bar(running)}
          fresh={arrival.fresh}
          current={here.tab}
          waiting={tabsWaiting(rubricWaiting, tabsContext, state)}
          onPick={(tab) => {
            go(tab, HOMES[tab]);
          }}
          stockRef={cellTab}
        />

        {/* Les nouvelles du moment : en bandeau à droite sur ordinateur ; au téléphone, chacune à sa place. */}
        <div className="hub">
          <MomentNotes
            {...{ lang, state }}
            moments={{
              doneNote,
              starved,
              contest: contest.note,
              landed,
              enlisted,
              beastNote,
              huntNote: firstNote(hunts),
              loss: firstNote(losses),
            }}
            close={{
              doneNote: () => {
                setDoneNote(null);
              },
              starved: () => {
                setStarved(0);
              },
              contest: contest.close,
              landed: () => {
                setLanded(null);
              },
              enlisted: () => {
                setEnlisted(null);
              },
              beastNote: () => {
                setBeastNote(null);
              },
              huntNote: () => {
                setHunts((notes) => notes.slice(1));
              },
              loss: () => {
                setLosses((notes) => notes.slice(1));
              },
            }}
          />

          {chest.overlay}

          {battle !== null && (
            <BattleWindow
              report={battle}
              {...{ state, lang, onOpenOrganelle: openOrganelle, names: battleNames }}
              onOrder={(order) => store.send(order).ok}
              onClose={() => {
                setBattle(null);
                setBattleNames(undefined);
              }}
            />
          )}

          {advancedOpen && (
            <AdvancedSheet
              state={state}
              lang={lang}
              showEvolutions={show("evolutions")}
              showDrills={show("militaryResearch")}
              onClose={() => {
                setAdvancedOpen(false);
              }}
              onOpen={(id) => {
                setAdvancedOpen(false);
                openOrganelle(id);
              }}
              onResearch={openResearch}
            />
          )}
        </div>
        {!guide.on && <LazyStrikes state={state} lang={lang} onOrder={store.send} />}

        {selected !== null && (
          <OrganelleSheet
            state={state}
            id={selected}
            lang={lang}
            onClose={() => {
              setSelected(null);
            }}
            onOpen={setSelected}
            onResearch={openResearch}
            onGo={paths.go}
            onAct={(order) => {
              if (store.send(order).ok) setSelected(null);
            }}
            onOrder={(order) => store.send(order).ok}
          />
        )}

        <ReturnWindows {...{ news, state, lang }} onBattle={setBattle} />

        <QueuedWindows {...{ news, announcing, state, store, lang, arrival, tutorial }} onGo={go} />
        <ApexAnnounce {...{ store, state, lang }} />
      </main>
    </Ways>
  );
}
