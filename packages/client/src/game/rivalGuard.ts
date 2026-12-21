/** La garde d'un rival telle que l'écran la dit : le mot d'une garde affaiblie. */
import { onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";

import { landWordKey } from "./eventNames";

/** Une garde affaiblie par la zone sans oxygène ; par les cendres, pour un APEX (ADR 0115). */
export function weakenedKey(state: PlayerState): TextKey {
  return landWordKey(onLand(state), "state.weakened");
}
