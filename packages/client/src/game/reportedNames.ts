import { ReportedNamesSchema } from "@o27/data/name-reports";
import type { NameDecision, NameJudgeRequest, ReportedNames } from "@o27/data/name-reports";
import type { CheatWaiting } from "./cheat";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export type AskReportedNames = (request: NameJudgeRequest) => Promise<Response>;
export type NameOutcome = NameDecision | "failed" | "tooMany";

export type NamesView = ReportedNames | "failed" | null;

export async function askReportedNames(
  ask: AskReportedNames,
  request: NameJudgeRequest,
): Promise<ReportedNames | "tooMany" | null> {
  try {
    const response = await ask(request);
    if (response.status === 429) return "tooMany";
    if (!response.ok) return null;
    const read = ReportedNamesSchema.safeParse(await response.json());
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

export async function readReportedNames(ask: AskReportedNames): Promise<ReportedNames | "failed"> {
  const read = await askReportedNames(ask, {});
  return read === null || read === "tooMany" ? "failed" : read;
}

export function namesWaiting(view: NamesView, lang: Lang): CheatWaiting | undefined {
  const count =
    view === null || view === "failed" ? 0 : view.names.filter((one) => !one.own).length;
  if (count === 0) return undefined;
  const name = fillText(translate(lang, "names.entry"), { n: formatCount(count, lang) });
  return { count, name };
}
