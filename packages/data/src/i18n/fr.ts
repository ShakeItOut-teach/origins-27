/**
 * Textes français, en mots simples. Chaque clé doit exister aussi dans en.ts.
 * Ils sont rangés par thème dans `fr/` ; ce fichier les assemble.
 */
import { frCell } from "./fr/cell";
import { frTroops } from "./fr/troops";
import { frMap } from "./fr/map";
import { frRivals } from "./fr/rivals";
import { frRanking } from "./fr/ranking";
import { frAlliance } from "./fr/alliance";
import { frGazette } from "./fr/gazette";
import { frFaq } from "./fr/faq";
import { frAccount } from "./fr/account";
import { frDisplay } from "./fr/display";
import { frClosing } from "./fr/closing";
import { frTree } from "./fr/tree";
import { frTabs } from "./fr/tabs";
import { frTutorials } from "./fr/tutorials";
import { frSound } from "./fr/sound";
import { frPigments } from "./fr/pigments";
import { frPortrait } from "./fr/portrait";
import { frFriends } from "./fr/friends";
import { frPaths } from "./fr/paths";
import { frComfort } from "./fr/comfort";
import { frReturns } from "./fr/returns";
import { frSorties } from "./fr/sorties";
import { frCentrosome } from "./fr/centrosome";
import { frBuildings } from "./fr/buildings";
import { frRanks } from "./fr/ranks";
import { frLand } from "./fr/land";
import { frTournament } from "./fr/tournament";
import { frGenes } from "./fr/genes";
import { frSlide } from "./fr/slide";
import { frCut } from "./fr/cut";
import { frHeroes } from "./fr/heroes";
import { frEssences } from "./fr/essences";
import { frStories } from "./fr/stories";
import { frIcons } from "./fr/icons";
import { frArrival } from "./fr/arrival";
import { frAlways } from "./fr/always";

export const fr = {
  ...frCell,
  ...frTroops,
  ...frMap,
  ...frRivals,
  ...frRanking,
  ...frAlliance,
  ...frGazette,
  ...frFaq,
  ...frAccount,
  ...frDisplay,
  ...frClosing,
  ...frTree,
  ...frTabs,
  ...frTutorials,
  ...frSound,
  ...frPigments,
  ...frPortrait,
  ...frFriends,
  ...frPaths,
  ...frComfort,
  ...frReturns,
  ...frSorties,
  ...frCentrosome,
  ...frBuildings,
  ...frRanks,
  ...frLand,
  ...frTournament,
  ...frGenes,
  ...frSlide,
  ...frCut,
  ...frHeroes,
  ...frEssences,
  ...frStories,
  ...frIcons,
  ...frArrival,
  ...frAlways,
} as const;

export type TextKey = keyof typeof fr;
