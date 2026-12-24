import { rivalFace } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { PreyKind } from "@o27/data";
import type { CutSide } from "./cutTargets";
import { preyTarget } from "./partyMemory";

export interface BattleFoe {
  readonly seed: string;
  readonly hue: number | null;
  readonly camp: CutSide;
  readonly prey: PreyKind | "unseen" | null;
}

export type FoeRelation = "ally" | "enemy";

const RELATIONS: Record<CutSide, FoeRelation | null> = { ally: "ally", pvp: "enemy", pve: null };

export function foeRelation(foe: Pick<BattleFoe, "camp">): FoeRelation | null {
  return RELATIONS[foe.camp];
}

export function relationsIn(relations: readonly (FoeRelation | null)[]): readonly FoeRelation[] {
  return (["ally", "enemy"] as const).filter((relation) => relations.includes(relation));
}

export function battleFoe(state: PlayerState, report: Report): BattleFoe {
  const seed = report.who === "" ? report.kind : report.who;
  if (report.kind === "hunt" || report.kind === "leviathan") {
    const known = preyTarget(report.who) === "prey" ? report.battle?.kind : null;
    return { seed, hue: null, camp: "pve", prey: known ?? "unseen" };
  }
  const face = report.who === "" ? null : rivalFace(state, report.who);
  if (report.kind === "escort") return { seed, hue: face?.hue ?? null, camp: "ally", prey: null };
  return { seed, hue: face?.hue ?? null, camp: face?.human === true ? "pvp" : "pve", prey: null };
}
