import { targetName } from "./cutTargets";
import type { CutTarget } from "./cutTargets";
import { targetLine, targetVoice, tripLine } from "./cutText";
import type { IconLine } from "./cutText";
import type { CutTrip } from "./cutTrips";
import type { March } from "./marches";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

const spoken = (lang: Lang, name: string, voice: string): string =>
  fillText(translate(lang, "cut.target"), { n: name, s: voice });

export interface TargetFacts {
  readonly name: string;
  readonly voice: string;
  readonly resting: string | null;
  readonly trip: IconLine | null;
}

export function targetFacts(target: CutTarget, trip: CutTrip | undefined, lang: Lang): TargetFacts {
  const name = targetName(target, lang);
  const line = targetLine(target, trip, lang);
  return {
    name,
    voice: spoken(lang, targetVoice(name, target, lang), line.voice),
    resting: target.restingMs > 0 && trip === undefined ? line.text : null,
    trip: trip === undefined ? null : line,
  };
}

export interface GuestFacts {
  readonly voice: string;
  readonly trip: IconLine | null;
  readonly open: { readonly type: "target"; readonly id: string } | { readonly type: "marches" };
}

export function guestFacts(march: March, trip: CutTrip | undefined, lang: Lang): GuestFacts {
  const way = trip === undefined ? null : tripLine(trip, lang);
  return {
    voice: way === null ? march.voice : spoken(lang, march.name, way.voice),
    trip: way,
    open: march.opens ? { type: "target", id: march.id } : { type: "marches" },
  };
}
