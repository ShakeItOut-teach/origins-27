import { ReportedNamesSchema } from "@o27/data/name-reports";
import type { NameDecision, NameJudgeRequest, ReportedNames } from "@o27/data/name-reports";
import type { CheatWaiting } from "./cheat";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export type AskReportedNames = (request: NameJudgeRequest) => Promise<Response>;
export type NameOutcome = NameDecision | "failed" | "tooMany";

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

export function namesWaiting(view: ReportedNames | null, lang: Lang): CheatWaiting | undefined {
  const count = view?.names.length ?? 0;
  if (count === 0) return undefined;
  const name = fillText(translate(lang, "names.entry"), { n: formatCount(count, lang) });
  return { count, name };
}
