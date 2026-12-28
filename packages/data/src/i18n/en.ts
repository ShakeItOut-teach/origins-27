/**
 * English texts, in plain words. Same keys as fr.ts, enforced by the compiler.
 * Rangés par thème dans `en/`, comme `fr/` ; ce fichier les assemble.
 */
import type { TextKey } from "./fr";
import { enCell } from "./en/cell";
import { enTroops } from "./en/troops";
import { enMap } from "./en/map";
import { enRivals } from "./en/rivals";
import { enRanking } from "./en/ranking";
import { enAlliance } from "./en/alliance";
import { enGazette } from "./en/gazette";
import { enFaq } from "./en/faq";
import { enAccount } from "./en/account";
import { enDisplay } from "./en/display";
import { enClosing } from "./en/closing";
import { enTree } from "./en/tree";
import { enTabs } from "./en/tabs";
import { enTutorials } from "./en/tutorials";
import { enSound } from "./en/sound";
import { enPigments } from "./en/pigments";
import { enPortrait } from "./en/portrait";
import { enFriends } from "./en/friends";
import { enPaths } from "./en/paths";
import { enComfort } from "./en/comfort";
import { enReturns } from "./en/returns";
import { enSorties } from "./en/sorties";
import { enCentrosome } from "./en/centrosome";
import { enBuildings } from "./en/buildings";
import { enRanks } from "./en/ranks";
import { enLand } from "./en/land";
import { enTournament } from "./en/tournament";
import { enGenes } from "./en/genes";
import { enSlide } from "./en/slide";
import { enCut } from "./en/cut";
import { enHeroes } from "./en/heroes";
import { enEssences } from "./en/essences";
import { enStories } from "./en/stories";
import { enIcons } from "./en/icons";
import { enArrival } from "./en/arrival";
import { enAlways } from "./en/always";

export const en = {
  ...enCell,
  ...enTroops,
  ...enMap,
  ...enRivals,
  ...enRanking,
  ...enAlliance,
  ...enGazette,
  ...enFaq,
  ...enAccount,
  ...enDisplay,
  ...enClosing,
  ...enTree,
  ...enTabs,
  ...enTutorials,
  ...enSound,
  ...enPigments,
  ...enPortrait,
  ...enFriends,
  ...enPaths,
  ...enComfort,
  ...enReturns,
  ...enSorties,
  ...enCentrosome,
  ...enBuildings,
  ...enRanks,
  ...enLand,
  ...enTournament,
  ...enGenes,
  ...enSlide,
  ...enCut,
  ...enHeroes,
  ...enEssences,
  ...enStories,
  ...enIcons,
  ...enArrival,
  ...enAlways,
} as const satisfies Record<TextKey, string>;
