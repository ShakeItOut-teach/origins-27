import { useSyncExternalStore } from "react";
import type { Outdated } from "../game/tooOld";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";

interface Props {
  readonly outdated: Outdated;
  readonly lang: Lang;
}

/**
 * Un site resté ouvert pendant qu'une nouvelle version partait en ligne (règle C-16, R-06) :
 * il ne réessaie plus, il le dit, et propose un seul geste, « Recharger ». Rien sinon.
 */
export function OutdatedScreen({ outdated, lang }: Props) {
  const shown = useSyncExternalStore(outdated.subscribe, outdated.isOutdated, outdated.isOutdated);
  return shown ? <CrashScreen lang={lang} reason="outdated" /> : null;
}
