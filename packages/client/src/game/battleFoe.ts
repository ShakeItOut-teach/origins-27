import { rivalFace } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { PreyKind } from "@o27/data";
import type { CutSide } from "./cutTargets";

export interface BattleFoe {
  readonly seed: string;
  readonly hue: number | null;
  readonly camp: CutSide;
  readonly prey: PreyKind | "unseen" | null;
}

export function battleFoe(state: PlayerState, report: Report): BattleFoe {
  const seed = report.who === "" ? report.kind : report.who;
  const face = report.who === "" ? null : rivalFace(state, report.who);
  if (report.kind === "escort") return { seed, hue: face?.hue ?? null, camp: "ally", prey: null };
  if (face !== null) return { seed, hue: face.hue, camp: face.human ? "pvp" : "pve", prey: null };
  const unseen = report.kind === "hunt" ? "unseen" : null;
  return { seed, hue: null, camp: "pve", prey: report.battle?.kind ?? unseen };
}
