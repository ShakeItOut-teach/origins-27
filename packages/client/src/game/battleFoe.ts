import { isPlayerId, rivalFace } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { PreyKind } from "@o27/data";
import type { CutSide } from "./cutTargets";
import { preyTarget } from "./partyMemory";
import { foeTime, playerLeft } from "./reportText";

export interface BattleFoe {
  readonly seed: string;
  readonly hue: number | null;
  readonly camp: CutSide;
  readonly prey: PreyKind | "unseen" | null;
}

export function battleFoe(state: PlayerState, report: Report): BattleFoe {
  const seed = report.who === "" ? report.kind : report.who;
  if (report.kind === "hunt" || report.kind === "leviathan") {
    const known = preyTarget(report.who) === "prey" ? report.battle?.kind : null;
    return { seed, hue: null, camp: "pve", prey: known ?? "unseen" };
  }
  const left = playerLeft(state, report);
  const face = left || report.who === "" ? null : rivalFace(state, report.who, foeTime(report));
  if (report.kind === "escort") return { seed, hue: face?.hue ?? null, camp: "ally", prey: null };
  const camp = left || isPlayerId(state, report.who, foeTime(report)) ? "pvp" : "pve";
  return { seed, hue: face?.hue ?? null, camp, prey: null };
}
