import type { ReportedName } from "@o27/data/name-reports";
import { guardScreenText } from "./guardText";
import type { GuardKey } from "./guardText";
import type { NameOutcome } from "./reportedNames";
import { fillText, formatCount } from "./text";
import type { Lang } from "./text";

export function reportsLine({ reports }: ReportedName, lang: Lang): string {
  const key = reports === 1 ? "names.reports.one" : "names.reports.many";
  return fillText(guardScreenText(lang, key), { n: formatCount(reports, lang) });
}

export function nameNowLine({ name, now }: ReportedName, lang: Lang): string | null {
  if (now === name) return null;
  if (now === null) return guardScreenText(lang, "names.now.none");
  return fillText(guardScreenText(lang, "names.now"), { name: now });
}

const TOLD = {
  kept: "names.kept",
  withdrawn: "names.withdrawn",
  gone: "names.gone",
} as const satisfies Readonly<Partial<Record<NameOutcome, GuardKey>>>;

export function decidedBefore(outcome: NameOutcome, name: string, lang: Lang): string | null {
  if (!(outcome in TOLD)) return null;
  return fillText(guardScreenText(lang, TOLD[outcome as keyof typeof TOLD]), { name });
}
