import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import type { Community } from "../game/community";
import { PageArrival, PageFrame } from "../game/pageFrame";
import type { ResearchPart } from "../game/research";
import { romanRank } from "../game/roman";
import { TABS } from "../game/tabs";
import type { Place, Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { AllianceSheet } from "./AllianceSheet";
import { ArrivalBand } from "./ArrivalBand";
import type { AlliancePart } from "./AllianceSheet";
import { CalendarSheet } from "./CalendarSheet";
import { ContestSheet } from "./ContestSheet";
import { DefensePanel } from "./DefensePanel";
import { EventsSheet } from "./EventsSheet";
import { JournalSheet } from "./JournalSheet";
import type { BattleReport } from "../game/reportText";
import { ApexSheet, GazetteSheet, MuseumSheet, ResearchView, RivalsView } from "./OnDemandViews";
import { QuestSheet } from "./QuestSheet";
import { PageHead } from "./PageHead";
import { RankingSheet } from "./RankingSheet";
import { useRememberedScroll } from "../game/placeScroll";
import { RubricBar } from "./RubricBar";
import { SpeciesSheet } from "./SeasonSheets";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** L'onglet et la rubrique ouverts ; la cellule n'a pas de page ici. */
  readonly place: Place;
  readonly rubrics: readonly Rubric[];
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  readonly onRubric: (rubric: Rubric) => void;
  readonly community: Community | null;
  /** Ce qui vient d'ailleurs : la page de l'alliance et la défense lisent les fils. */
  readonly feeds: {
    readonly news: ReactNode;
    readonly politics: ReactNode;
    readonly chat: ReactNode;
  };
  readonly incoming: ReactNode;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenBattle: (report: BattleReport) => void;
  readonly onOpenStore: () => void;
  readonly onOpenOrganelle: (id: OrganelleId) => void;
  /** La rubrique « Stock », montée ailleurs : elle garde la mémoire de ce qui est nouveau. */
  readonly stock: ReactNode;
  /** Le bâtiment touché dans la cellule pour arriver ici : son bandeau, en haut (ADR 0125). */
  readonly arrival: OrganelleId | null;
}

/** Une page d'onglet n'a pas de croix : on la quitte par la barre des onglets. */
const stay = (): void => undefined;

/**
 * La page de l'onglet ouvert (ADR 0062) : la rangée de ses rubriques, puis la rubrique ouverte.
 * Les fiches d'avant s'y affichent en pages d'atlas, numérotées comme leur onglet.
 */
export function TabPages(props: Props) {
  const { state, lang, place } = props;
  // Chaque page rouvre où on l'avait laissée ; la cellule, toujours en haut (ADR 0067).
  useRememberedScroll(place);
  const rubric = place.rubric;
  if (place.tab === "cell" || rubric === null) return null;
  const plate = translate(lang, "page.plate").replace("{n}", romanRank(TABS.indexOf(place.tab)));
  const ocean = isVisible("worldMap", state.tier);
  const names: Partial<Record<Rubric, string>> = ocean
    ? { chart: translate(lang, "rub.chart.ocean") }
    : {};
  // Le bandeau d'arrivée prend la place du titre de la page ; la carte, sans titre, le pose seule.
  const arrival =
    props.arrival === null ? null : (
      <ArrivalBand
        state={state}
        lang={lang}
        id={props.arrival}
        onOpen={props.onOpenOrganelle}
        overMap={place.tab === "map"}
      />
    );
  return (
    <PageFrame.Provider value={plate}>
      <RubricBar
        lang={lang}
        rubrics={props.rubrics}
        current={rubric}
        waiting={props.waiting}
        names={names}
        ocean={ocean}
        onPick={props.onRubric}
        docked={place.tab === "map"}
      />
      {rubric === "chart" && arrival}
      <PageArrival.Provider value={arrival}>{PAGES[rubric](props, rubric)}</PageArrival.Provider>
    </PageFrame.Provider>
  );
}

/** Chaque rubrique et sa page ; la goutte et l'océan sont dessinés par la carte, dans App. */
const PAGES: Readonly<Record<Rubric, (props: Props, rubric: Rubric) => ReactNode>> = {
  chart: () => null,
  events: ({ state, lang }) => <EventsSheet state={state} lang={lang} onClose={stay} />,
  calendar: ({ state, lang }) => <CalendarSheet state={state} lang={lang} onClose={stay} />,
  cell: (props) => <Research {...props} part="cell" />,
  troops: (props) => <Research {...props} part="troops" />,
  genes: (props) => <Research {...props} part="genes" />,
  companion: (props) => <Research {...props} part="companion" />,
  quests: ({ state, lang, onOrder }) => (
    <QuestSheet state={state} lang={lang} onClose={stay} onOrder={onOrder} />
  ),
  stock: (props) => props.stock,
  contest: ({ state, lang }) => <ContestSheet state={state} lang={lang} onClose={stay} />,
  rivals: ({ state, lang, onOrder }) => <RivalsView state={state} lang={lang} onOrder={onOrder} />,
  defense: (props) => <Defense {...props} />,
  reports: ({ state, lang, onOpenBattle, onOrder, onOpenOrganelle }) => (
    <JournalSheet {...{ state, lang, onOpenBattle, onOrder, onOpenOrganelle }} onClose={stay} />
  ),
  power: ({ state, lang }) => <RankingSheet state={state} lang={lang} onClose={stay} />,
  gazette: ({ state, lang }) => <GazetteSheet state={state} lang={lang} onClose={stay} />,
  species: ({ state, lang }) => <SpeciesSheet state={state} lang={lang} onClose={stay} />,
  apex: ({ state, lang, onOrder, onOpenStore }) => (
    <ApexSheet
      state={state}
      lang={lang}
      onClose={stay}
      onOrder={onOrder}
      onOpenStore={onOpenStore}
    />
  ),
  museum: ({ state, lang, community }) => (
    <MuseumSheet state={state} lang={lang} onClose={stay} loadPlates={community?.plates ?? null} />
  ),
  news: (props) => <Alliance {...props} part="news" />,
  help: (props) => <Alliance {...props} part="help" />,
  techs: (props) => <Alliance {...props} part="techs" />,
  shop: (props) => <Alliance {...props} part="shop" />,
  politics: (props) => <Alliance {...props} part="politics" />,
  chat: (props) => <Alliance {...props} part="chat" />,
};

/** La rubrique Défense : une page à elle, numérotée comme l'onglet Rivaux. */
function Defense(props: Props) {
  const t = (key: TextKey): string => translate(props.lang, key);
  return (
    <section className="rivals" data-testid="rivals-defense">
      <PageHead title={t("rub.defense")} />
      <DefensePanel
        state={props.state}
        lang={props.lang}
        onOrder={props.onOrder}
        incoming={props.incoming}
      />
    </section>
  );
}

function Research(props: Props & { readonly part: ResearchPart }) {
  return (
    <ResearchView
      state={props.state}
      lang={props.lang}
      part={props.part}
      families={isVisible("genome", props.state.tier)}
      onOrder={(order) => {
        props.onOrder(order);
      }}
      onOpenStore={props.onOpenStore}
    />
  );
}

function Alliance(props: Props & { readonly part: AlliancePart }) {
  return (
    <AllianceSheet
      state={props.state}
      lang={props.lang}
      part={props.part}
      onClose={stay}
      onOrder={props.onOrder}
      news={props.feeds.news}
      politics={props.feeds.politics}
      chat={props.feeds.chat}
    />
  );
}
