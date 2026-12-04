import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import type { Outdated } from "../game/tooOld";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";

interface Props {
  /** L'état « mise à jour » du dialogue avec le serveur ; `null` sans serveur. */
  readonly outdated: Outdated | null;
  readonly lang: Lang;
  readonly children: ReactNode;
}

/** Sans serveur, le site n'est jamais trop ancien. */
const NEVER: Outdated = { isOutdated: () => false, subscribe: () => () => undefined };

/**
 * Un site resté ouvert pendant qu'une nouvelle version partait en ligne (règle C-16, R-06) :
 * il ne réessaie plus, et le jeu laisse sa place à un seul écran, qui le dit et propose
 * « Recharger ». Le jeu est démonté, pas recouvert : rien ne reste derrière, ni fiche qui
 * garderait le focus, ni cellule qui s'animerait pour rien (règles F-11, F-12, F-16).
 */
export function OutdatedGate({ outdated, lang, children }: Props) {
  const source = outdated ?? NEVER;
  const tooOld = useSyncExternalStore(source.subscribe, source.isOutdated, source.isOutdated);
  return tooOld ? <CrashScreen lang={lang} reason="outdated" /> : children;
}
