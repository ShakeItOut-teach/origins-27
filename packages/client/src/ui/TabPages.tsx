import type { PlayerState, Report } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import type { Community } from "../game/community";
import { PageArrival, PageFrame } from "../game/pageFrame";
import type { HeroView } from "../game/heroView";
import type { SendOrder } from "../game/store";
import type { ResearchPart } from "../game/research";
import type { ReturnNews } from "../game/useReturnNews";
import { ALLIANCE_PARTS, pageRow } from "../game/tabs";
import type { Place, Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { BuildingHead } from "./BuildingHead";
import type { AlliancePart } from "./AllianceSheet";
import { CalendarSheet } from "./CalendarSheet";
import { ContestSheet } from "./ContestSheet";
import { DefensePanel } from "./DefensePanel";
import {
  AllianceSheet,
  ApexSheet,
  EventsSheet,
  GazetteSheet,
  HeroesView,
  JournalSheet,
  MuseumSheet,
  RankingSheet,
  ResearchView,
  RivalsView,
} from "./OnDemandViews";
import { EdgeTabs } from "./EdgeTabs";
import { PageHead } from "./PageHead";
import { PageTabs } from "./PageTabs";
import { ALLIANCE_ICONS } from "../game/pageIcons";
import { useRememberedScroll } from "../game/placeScroll";
import { SpeciesSheet } from "./SeasonSheets";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** L'onglet et la rubrique ouverts ; la lame n'a pas de page ici, elle est dessinée dans App. */
  readonly place: Place;
  readonly isNew: (report: Report) => boolean;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  readonly onRubric: (rubric: Rubric) => void;
  readonly community: Community | null;
  /** Ce qui vient d'ailleurs : la page de l'alliance et la défense lisent les fils. */
  readonly feeds: {
    readonly news: ReactNode;
    readonly chat: ReactNode;
  };
  readonly incoming: ReactNode;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  readonly send: SendOrder;
  readonly onScene: (open: boolean) => void;
  readonly onOpenStore: () => void;
  readonly onOpenOrganelle: (id: OrganelleId) => void;
  /** La rubrique « Stock », montée ailleurs : elle garde la mémoire de ce qui est nouveau. */
  readonly stock: ReactNode;
  readonly arrival: OrganelleId | null;
  readonly news: Pick<ReturnNews, "pending">;
  readonly announcing: boolean;
}

/** Une page d'onglet n'a pas de croix : on la quitte par la barre des onglets. */
const stay = (): void => undefined;

export function TabPages(props: Props) {
  const { state, lang, place } = props;
  // Chaque page rouvre où on l'avait laissée ; la cellule, toujours en haut (ADR 0067).
  useRememberedScroll(place);
  const rubric = place.rubric;
  if (rubric === null) return null;
  const id = props.arrival;
  const arrival =
    id === null
      ? null
      : {
          id,
          head: (help?: ReactNode) => (
            <BuildingHead {...{ state, lang, id, help }} onOrder={props.onOrder} />
          ),
        };
  const above = place.tab === "alliance";
  return (
    <>
      {above && arrival?.head()}
      <PageRow {...props} rubric={rubric}>
        <PageFrame.Provider value={true}>
          <PageArrival.Provider value={above ? null : arrival}>
            {PAGES[rubric](props, rubric)}
          </PageArrival.Provider>
        </PageFrame.Provider>
      </PageRow>
    </>
  );
}

function PageRow(props: Props & { readonly rubric: Rubric; readonly children: ReactNode }) {
  const { state, lang, place, rubric, waiting, onRubric, children } = props;
  const pages = pageRow(place.tab, { tier: state.tier, inAlliance: state.alliance !== null });
  const label = translate(lang, `tab.${place.tab}`);
  const tabOf = <T extends Rubric>(id: T) => ({
    id,
    name: translate(lang, `rub.${id}`),
    testId: `rubric-${id}`,
    waiting: waiting[id],
  });
  if (place.tab === "alliance") {
    const tabs = ALLIANCE_PARTS.map((id) => ({ ...tabOf(id), icon: ALLIANCE_ICONS[id] }));
    return (
      <EdgeTabs {...{ lang, label, tabs }} pages current={rubric} onPick={onRubric}>
        {children}
      </EdgeTabs>
    );
  }
  return (
    <>
      {pages.includes(rubric) && (
        <PageTabs {...{ lang, label }} tabs={pages.map(tabOf)} current={rubric} onPick={onRubric} />
      )}
      {children}
    </>
  );
}

/** Chaque rubrique et sa page ; la goutte et l'océan sont dessinés par la carte, dans App. */
const PAGES: Readonly<Record<Rubric, (props: Props, rubric: Rubric) => ReactNode>> = {
  slide: () => null,
  chart: () => null,
  events: ({ state, lang, onOrder }) => (
    <EventsSheet state={state} lang={lang} onClose={stay} onOrder={onOrder} />
  ),
  calendar: ({ state, lang }) => <CalendarSheet state={state} lang={lang} onClose={stay} />,
  cell: (props) => <Research {...props} part="cell" />,
  troops: (props) => <Research {...props} part="troops" />,
  genes: (props) => <Research {...props} part="genes" />,
  chests: (props) => <Heroes {...props} view="chests" />,
  collection: (props) => <Heroes {...props} view="collection" />,
  stock: (props) => props.stock,
  contest: ({ state, lang }) => <ContestSheet state={state} lang={lang} onClose={stay} />,
  rivals: ({ state, lang, onOrder }) => <RivalsView state={state} lang={lang} onOrder={onOrder} />,
  defense: (props) => <Defense {...props} />,
  reports: ({ state, lang, onOrder, onOpenOrganelle, isNew }) => (
    <JournalSheet {...{ state, lang, onOrder, onOpenOrganelle, isNew }} onClose={stay} />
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

function Heroes(props: Props & { readonly view: HeroView }) {
  return (
    <HeroesView
      state={props.state}
      lang={props.lang}
      view={props.view}
      send={props.send}
      onScene={props.onScene}
      isHeld={props.news.pending || props.announcing}
      onView={props.onRubric}
    />
  );
}

/** La rubrique Défense : une page à elle, dans l'onglet Récits (ADR 0134). */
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
      community={props.community}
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
      chat={props.feeds.chat}
    />
  );
}
