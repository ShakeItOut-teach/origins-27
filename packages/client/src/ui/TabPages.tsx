import type { OrderResult, PlayerState } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import type { Community } from "../game/community";
import { PageArrival, PageFrame } from "../game/pageFrame";
import type { HeroView } from "../game/heroView";
import type { ResearchPart } from "../game/research";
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
import { MoreDoors } from "./MoreDoors";
import {
  ApexSheet,
  GazetteSheet,
  HeroesView,
  JournalSheet,
  MuseumSheet,
  ResearchView,
  RivalsView,
} from "./OnDemandViews";
import { PageHead } from "./PageHead";
import { RankingSheet } from "./RankingSheet";
import { useRememberedScroll } from "../game/placeScroll";
import { SpeciesSheet } from "./SeasonSheets";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** L'onglet et la rubrique ouverts ; la lame n'a pas de page ici, elle est dessinée dans App. */
  readonly place: Place;
  /** Le dernier rapport vu avant cette visite des Récits : les plus récents sont nouveaux. */
  readonly seen: number;
  /** Ce qui attend derrière chaque porte de Plus. */
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  /** Une porte de Plus touchée : sa page s'ouvre. */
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
  /** Envoie un ordre et rend ce que le moteur en a fait : l'onglet Héros lit les événements. */
  readonly send: (order: Order) => OrderResult;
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
 * La page de l'onglet ouvert (ADR 0062) : sa page d'arrivée, ou celle qu'une porte de Plus a
 * ouverte (ADR 0138). Les fiches d'avant s'y affichent en pages, sans titre à l'écran (ADR 0128).
 */
export function TabPages(props: Props) {
  const { state, lang, place } = props;
  // Chaque page rouvre où on l'avait laissée ; la cellule, toujours en haut (ADR 0067).
  useRememberedScroll(place);
  const rubric = place.rubric;
  if (rubric === null) return null;
  // Le bandeau d'arrivée se pose en haut de la page (PageHead) ; sur la carte, sans page, à part.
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
    <PageFrame.Provider value={true}>
      {rubric === "chart" && arrival}
      <PageArrival.Provider value={arrival}>{PAGES[rubric](props, rubric)}</PageArrival.Provider>
    </PageFrame.Provider>
  );
}

/** Chaque rubrique et sa page ; la goutte et l'océan sont dessinés par la carte, dans App. */
const PAGES: Readonly<Record<Rubric, (props: Props, rubric: Rubric) => ReactNode>> = {
  slide: () => null,
  hub: ({ state, lang, waiting, onRubric }) => (
    <MoreDoors
      lang={lang}
      context={{ tier: state.tier, inAlliance: state.alliance !== null }}
      waiting={waiting}
      onOpen={onRubric}
    />
  ),
  chart: () => null,
  events: ({ state, lang }) => <EventsSheet state={state} lang={lang} onClose={stay} />,
  calendar: ({ state, lang }) => <CalendarSheet state={state} lang={lang} onClose={stay} />,
  cell: (props) => <Research {...props} part="cell" />,
  troops: (props) => <Research {...props} part="troops" />,
  genes: (props) => <Research {...props} part="genes" />,
  companion: (props) => <Research {...props} part="companion" />,
  team: (props) => <Heroes {...props} view="team" />,
  chests: (props) => <Heroes {...props} view="chests" />,
  collection: (props) => <Heroes {...props} view="collection" />,
  stock: (props) => props.stock,
  contest: ({ state, lang }) => <ContestSheet state={state} lang={lang} onClose={stay} />,
  rivals: ({ state, lang, onOrder }) => <RivalsView state={state} lang={lang} onOrder={onOrder} />,
  defense: (props) => <Defense {...props} />,
  reports: ({ state, lang, onOrder, onOpenOrganelle, seen }) => (
    <JournalSheet {...{ state, lang, onOrder, onOpenOrganelle, seen }} onClose={stay} />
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

/** L'onglet Héros (ADR 0139) : ses trois vues sont ses rubriques. */
function Heroes(props: Props & { readonly view: HeroView }) {
  return (
    <HeroesView
      state={props.state}
      lang={props.lang}
      view={props.view}
      send={props.send}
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
