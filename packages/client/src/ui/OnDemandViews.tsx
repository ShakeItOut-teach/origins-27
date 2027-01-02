import type { ComponentProps, ReactNode } from "react";
import type { AddressMoveSheet as AddressMoveNow } from "./AddressMoveSheet";
import type { AllianceSheet as AllianceSheetNow } from "./AllianceSheet";
import type { ApexAnnounceSheet as ApexAnnounceNow } from "./ApexAnnounceSheet";
import type { Arrival as ArrivalNow } from "./Arrival";
import type { ApexSheet as ApexSheetNow, MuseumSheet as MuseumSheetNow } from "./ApexSheets";
import type { CellCanvas as CellCanvasNow } from "../cell/CellCanvas";
import type { CheatPanel as CheatPanelNow } from "./CheatPanel";
import type { ContestSheet as ContestSheetNow } from "./ContestSheet";
import type { DefenseView as DefenseViewNow } from "./DefenseView";
import type { EventsSheet as EventsSheetNow } from "./EventsSheet";
import { createPart, failedAction } from "../game/lazyPart";
import type { PartGap } from "../game/lazyPart";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { FeedbackPanel as FeedbackPanelNow } from "./FeedbackPanel";
import type { FriendRaidedSheet as FriendRaidedNow } from "./FriendRaidedSheet";
import type { GazetteSheet as GazetteSheetNow } from "./GazetteSheet";
import type { GenesOpenSheet as GenesOpenNow } from "./GenesOpenSheet";
import type { HelpSheet as HelpSheetNow } from "./HelpSheet";
import type { HeroPurse as HeroPurseNow } from "./HeroPurse";
import type { HeroPurseSheets as HeroPurseSheetsNow } from "./HeroPurseSheets";
import type { HeroesView as HeroesViewNow } from "./HeroesView";
import type { JournalSheet as JournalSheetNow } from "./JournalSheet";
import type { KeptGameBack as KeptGameBackNow } from "./KeptGameBack";
import type { KeptGameSheet as KeptGameNow } from "./KeptGameSheet";
import type { KnowFacts as KnowFactsNow } from "./KnowFacts";
import type { LexiconSheet as LexiconNow } from "./LexiconSheet";
import type { LinkArrivalSheet as LinkArrivalNow } from "./LinkArrivalSheet";
import type { MapView as MapViewNow } from "./MapView";
import type { NamesPanel as NamesPanelNow } from "./NamesPanel";
import { OnDemand } from "./OnDemand";
import type { PassageInstall as PassageInstallNow } from "./PassageInstall";
import type { PlayerSheet as PlayerSheetNow } from "./PlayerSheet";
import type { RankingSheet as RankingSheetNow } from "./RankingSheet";
import type { ResearchView as ResearchViewNow } from "./ResearchView";
import type { RivalsView as RivalsViewNow } from "./RivalsView";
import type { SanctionSheet as SanctionSheetNow } from "./SanctionSheet";
import type {
  CrisisSheet as CrisisSheetNow,
  SpeciesSheet as SpeciesSheetNow,
} from "./SeasonSheets";
import type { GuardStats as GuardStatsNow } from "./GuardStats";
import type { TournamentSection as TournamentSectionNow } from "./TournamentSection";
import { StillPlate } from "./StillPlate";

/**
 * Les écrans qui ne servent pas au premier écran se chargent à la demande (règle F-15) : le
 * premier chargement reste léger. Chacun garde le nom et les propriétés de l'écran qu'il porte.
 */

const addressMove = createPart(() =>
  import("./AddressMoveSheet").then((module) => module.AddressMoveSheet),
);
const allianceSheet = createPart(() =>
  import("./AllianceSheet").then((module) => module.AllianceSheet),
);
const apexAnnounce = createPart(() =>
  import("./ApexAnnounceSheet").then((module) => module.ApexAnnounceSheet),
);
const arrival = createPart(() => import("./Arrival").then((module) => module.Arrival));
const apexSheet = createPart(() => import("./ApexSheets").then((module) => module.ApexSheet));
const museumSheet = createPart(() => import("./ApexSheets").then((module) => module.MuseumSheet));
const cellCanvas = createPart(() =>
  import("../cell/CellCanvas").then((module) => module.CellCanvas),
);
const cheatPanel = createPart(() => import("./CheatPanel").then((module) => module.CheatPanel));
const contestSheet = createPart(() =>
  import("./ContestSheet").then((module) => module.ContestSheet),
);
const crisisSheet = createPart(() => import("./SeasonSheets").then((module) => module.CrisisSheet));
const speciesSheet = createPart(() =>
  import("./SeasonSheets").then((module) => module.SpeciesSheet),
);
const eventsSheet = createPart(() => import("./EventsSheet").then((module) => module.EventsSheet));
const feedbackPanel = createPart(() =>
  import("./FeedbackPanel").then((module) => module.FeedbackPanel),
);
const friendRaided = createPart(() =>
  import("./FriendRaidedSheet").then((module) => module.FriendRaidedSheet),
);
const gazetteSheet = createPart(() =>
  import("./GazetteSheet").then((module) => module.GazetteSheet),
);
const helpSheet = createPart(() => import("./HelpSheet").then((module) => module.HelpSheet));
const heroPurse = createPart(() => import("./HeroPurse").then((module) => module.HeroPurse));
const heroPurseSheets = createPart(() =>
  import("./HeroPurseSheets").then((module) => module.HeroPurseSheets),
);
const defenseView = createPart(() => import("./DefenseView").then((module) => module.DefenseView));
const heroesView = createPart(() => import("./HeroesView").then((module) => module.HeroesView));
const genesOpen = createPart(() =>
  import("./GenesOpenSheet").then((module) => module.GenesOpenSheet),
);
const journalSheet = createPart(() =>
  import("./JournalSheet").then((module) => module.JournalSheet),
);
const lexiconSheet = createPart(() =>
  import("./LexiconSheet").then((module) => module.LexiconSheet),
);
const keptGameBack = createPart(() =>
  import("./KeptGameBack").then((module) => module.KeptGameBack),
);
const keptGame = createPart(() => import("./KeptGameSheet").then((module) => module.KeptGameSheet));
const knowFacts = createPart(() => import("./KnowFacts").then((module) => module.KnowFacts));
const linkArrival = createPart(() =>
  import("./LinkArrivalSheet").then((module) => module.LinkArrivalSheet),
);
const mapView = createPart(() => import("./MapView").then((module) => module.MapView));
const namesPanel = createPart(() => import("./NamesPanel").then((module) => module.NamesPanel));
const passageInstall = createPart(() =>
  import("./PassageInstall").then((module) => module.PassageInstall),
);
const playerSheet = createPart(() => import("./PlayerSheet").then((module) => module.PlayerSheet));
const rankingSheet = createPart(() =>
  import("./RankingSheet").then((module) => module.RankingSheet),
);
const researchView = createPart(() =>
  import("./ResearchView").then((module) => module.ResearchView),
);
const rivalsView = createPart(() => import("./RivalsView").then((module) => module.RivalsView));
const sanctionSheet = createPart(() =>
  import("./SanctionSheet").then((module) => module.SanctionSheet),
);
const statsPanel = createPart(() => import("./GuardStats").then((module) => module.GuardStats));
const tournamentSection = createPart(() =>
  import("./TournamentSection").then((module) => module.TournamentSection),
);

/** La planche vivante de la cellule : PixiJS est lourd ; pendant qu'il arrive, le champ reste vide. */
export function CellCanvas(props: ComponentProps<typeof CellCanvasNow>) {
  return (
    <OnDemand
      part={cellCanvas}
      props={props}
      still={(gap) => <StillPlate gap={gap} lang={props.lang} />}
    />
  );
}

/** La fenêtre qui annonce l'APEX, la dernière ligne de gènes prise (ADR 0112). */
export function ApexAnnounceSheet(props: ComponentProps<typeof ApexAnnounceNow>) {
  return <OnDemand part={apexAnnounce} props={props} sheet />;
}

/** La course à l'APEX : elle n'existe qu'à partir de son palier. */
export function ApexSheet(props: ComponentProps<typeof ApexSheetNow>) {
  return <OnDemand part={apexSheet} props={props} />;
}

/** Le Muséum de la lignée : il n'existe qu'à partir du palier de l'APEX. */
export function MuseumSheet(props: ComponentProps<typeof MuseumSheetNow>) {
  return <OnDemand part={museumSheet} props={props} />;
}

/** L'onglet « Triche », ouvert depuis « Ma partie » par un gardien. */
export function CheatPanel(props: ComponentProps<typeof CheatPanelNow>) {
  return <OnDemand part={cheatPanel} props={props} />;
}

export function ContestSheet(props: ComponentProps<typeof ContestSheetNow>) {
  return <OnDemand part={contestSheet} props={props} />;
}

/** La fiche de l'alliance et ses légendes : rien de cela n'est au premier écran. */
export function AllianceSheet(props: ComponentProps<typeof AllianceSheetNow>) {
  return <OnDemand part={allianceSheet} props={props} />;
}

/** La liste des événements des zones, en icônes (G-60) : chargée quand on l'ouvre. */
export function EventsSheet(props: ComponentProps<typeof EventsSheetNow>) {
  return <OnDemand part={eventsSheet} props={props} />;
}

/** La Gazette, le journal du serveur : elle n'existe qu'à partir de son palier. */
export function GazetteSheet(props: ComponentProps<typeof GazetteSheetNow>) {
  return <OnDemand part={gazetteSheet} props={props} />;
}

export function CrisisSheet(props: ComponentProps<typeof CrisisSheetNow>) {
  return <OnDemand part={crisisSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}

export function SpeciesSheet(props: ComponentProps<typeof SpeciesSheetNow>) {
  return <OnDemand part={speciesSheet} props={props} />;
}

const MOVE_FAILED = {
  title: "part.failed.moving.title",
  text: "part.failed.moving.text",
} as const;

/** La fenêtre du déménagement vers la nouvelle adresse (ADR 0132) : rare, chargée à la demande. */
export function AddressMoveSheet(props: ComponentProps<typeof AddressMoveNow>) {
  const isAlone = props.view.kind === "unreachable";
  return (
    <OnDemand
      part={addressMove}
      props={props}
      sheet={!isAlone}
      failure={isAlone ? MOVE_FAILED : undefined}
    />
  );
}

/**
 * La fiche du retour d'un lien : elle ne sert qu'au retour d'un lien. Si elle ne vient pas, une
 * fiche le dit et propose de réessayer.
 */
export function LinkArrivalSheet(props: ComponentProps<typeof LinkArrivalNow>) {
  return <OnDemand part={linkArrival} props={props} sheet onDismiss={props.onDone} />;
}

export function KeptGameSheet(
  props: ComponentProps<typeof KeptGameNow> & { readonly onMissed: () => void },
) {
  return <OnDemand part={keptGame} props={props} sheet onDismiss={props.onMissed} />;
}

export function KeptGameBack(props: ComponentProps<typeof KeptGameBackNow>) {
  return <OnDemand part={keptGameBack} props={props} />;
}

/** La goutte et l'océan : ils n'existent qu'à partir de leur palier. */
export function MapView(props: ComponentProps<typeof MapViewNow>) {
  return <OnDemand part={mapView} props={props} />;
}

export function JournalSheet(props: ComponentProps<typeof JournalSheetNow>) {
  return <OnDemand part={journalSheet} props={props} />;
}

export function GenesOpenSheet(props: ComponentProps<typeof GenesOpenNow>) {
  return <OnDemand part={genesOpen} props={props} sheet onDismiss={props.onClose} />;
}

/**
 * Les rubriques d'évolution, leurs arbres et leurs aides repliées : elles n'existent qu'à partir
 * de leur palier (ADR 0062, ADR 0134).
 */
export function ResearchView(props: ComponentProps<typeof ResearchViewNow>) {
  return <OnDemand part={researchView} props={props} />;
}

/** Les rivaux : ils n'existent qu'à partir de leur palier. */
export function RivalsView(props: ComponentProps<typeof RivalsViewNow>) {
  return <OnDemand part={rivalsView} props={props} />;
}

export function FriendRaidedSheet(
  props: ComponentProps<typeof FriendRaidedNow> & { readonly onMissed: () => void },
) {
  return <OnDemand part={friendRaided} props={props} sheet onDismiss={props.onMissed} />;
}

export function NamesPanel(props: ComponentProps<typeof NamesPanelNow>) {
  return <OnDemand part={namesPanel} props={props} />;
}

export function PassageInstall(props: ComponentProps<typeof PassageInstallNow>) {
  return <OnDemand part={passageInstall} props={props} />;
}

export function PlayerSheet(props: ComponentProps<typeof PlayerSheetNow>) {
  return <OnDemand part={playerSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}

export function RankingSheet(props: ComponentProps<typeof RankingSheetNow>) {
  return <OnDemand part={rankingSheet} props={props} />;
}

/** Les statistiques du jeu, ouvertes depuis « Ma partie ». */
export function StatsPanel(props: ComponentProps<typeof GuardStatsNow>) {
  return <OnDemand part={statsPanel} props={props} />;
}

export function FeedbackPanel(props: ComponentProps<typeof FeedbackPanelNow>) {
  return <OnDemand part={feedbackPanel} props={props} />;
}

/** La fenêtre d'une sanction : elle ne sert qu'au joueur sanctionné (R-142d2). */
export function SanctionSheet(props: ComponentProps<typeof SanctionSheetNow>) {
  return <OnDemand part={sanctionSheet} props={props} sheet />;
}

/** Le tournoi des APEX, sur l'écran de fermeture : il ne sert qu'après la fermeture (ADR 0111). */
export function TournamentSection(props: ComponentProps<typeof TournamentSectionNow>) {
  return <OnDemand part={tournamentSection} props={props} />;
}

function noTongue(gap: PartGap, lang: Lang): ReactNode {
  if (gap.kind === "waiting") return null;
  const retry = gap.kind === "missing" && failedAction(gap.tries) === "retry" ? gap.retry : null;
  return (
    <button
      type="button"
      className="button button-small hero-purse-gap"
      data-testid="hero-purse-gap"
      onClick={() => {
        if (retry === null) window.location.reload();
        else retry();
      }}
    >
      {translate(lang, retry === null ? "action.reload" : "action.retry")}
    </button>
  );
}

export function HeroPurse(props: ComponentProps<typeof HeroPurseNow>) {
  return <OnDemand part={heroPurse} props={props} still={(gap) => noTongue(gap, props.lang)} />;
}

export function HeroPurseSheets(props: ComponentProps<typeof HeroPurseSheetsNow>) {
  const close = (): void => {
    props.onOpen(null);
  };
  return <OnDemand part={heroPurseSheets} props={props} sheet showWait onDismiss={close} />;
}

export function DefenseView(props: ComponentProps<typeof DefenseViewNow>) {
  return <OnDemand part={defenseView} props={props} />;
}

export function HeroesView(props: ComponentProps<typeof HeroesViewNow>) {
  return <OnDemand part={heroesView} props={props} />;
}

/**
 * L'arrivée (ADR 0147) : elle ne sert qu'une fois, à une partie neuve. Pendant qu'elle vient,
 * la nuit couvre le jeu, pour que le premier écran soit bien elle. Si elle ne vient pas, le jeu
 * reste là, jouable : un toucher fait naître la cellule, sa teinte se choisit au Noyau.
 */
export function Arrival(props: ComponentProps<typeof ArrivalNow>) {
  return (
    <OnDemand
      part={arrival}
      props={props}
      still={(gap) =>
        gap.kind === "waiting" ? <div className="arrival-wait" aria-hidden="true" /> : null
      }
    />
  );
}

/**
 * Les faits d'« À savoir » (ADR 0147) : rien ne se montre pendant qu'ils arrivent, ni s'ils ne
 * viennent pas ; la phrase du tuto reste, elle dit déjà l'essentiel.
 */
export function KnowFacts(props: ComponentProps<typeof KnowFactsNow>) {
  return <OnDemand part={knowFacts} props={props} still={() => null} />;
}

export function HelpSheet(props: ComponentProps<typeof HelpSheetNow>) {
  return <OnDemand part={helpSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}

export function LexiconSheet(props: ComponentProps<typeof LexiconNow>) {
  return <OnDemand part={lexiconSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}
