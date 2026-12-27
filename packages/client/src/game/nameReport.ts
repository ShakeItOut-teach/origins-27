import {
  NAME_REPORTS,
  NameReportReadSchema,
  enNameReports,
  frNameReports,
} from "@o27/data/name-reports";
import type { NameReportsTextKey } from "@o27/data/name-reports";
import { useState } from "react";
import { unnamed } from "./nameVeil";
import type { ReportDesk } from "./reportDesk";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

export type ReportEnd = "done" | "gone" | "limit" | "tooMany" | "failed";

export async function reportName(desk: ReportDesk, slot: number, name: string): Promise<ReportEnd> {
  try {
    const response = await desk.ask({ signaler: { place: slot, nom: name } });
    if (response.status === 429) return "tooMany";
    if (!response.ok) return "failed";
    const read = NameReportReadSchema.safeParse(await response.json());
    if (!read.success || read.data.reported === "locked") return "failed";
    const { reported, species } = read.data;
    if (reported !== "done") return reported;
    if (species === null) return "failed";
    desk.store.nameReported({ name, species });
    return "done";
  } catch {
    return "failed";
  }
}

export interface SentReport {
  readonly name: string;
  readonly end: ReportEnd | null;
}

export function shownReport(sent: SentReport | null, name: string | null): SentReport | null {
  if (sent === null || (name !== null && name !== sent.name)) return null;
  const { end } = sent;
  if (name !== null || end === null || end === "done" || end === "gone") return sent;
  return { ...sent, end: unnamed({ name: sent.name }).name === sent.name ? "gone" : "done" };
}

export interface NameReport {
  readonly isSending: boolean;
  readonly shown: SentReport | null;
  readonly send: (name: string) => void;
}

export function useNameReport(
  desk: ReportDesk | null,
  slot: number,
  name: string | null,
): NameReport {
  const [sent, setSent] = useState<SentReport | null>(null);
  const isSending = sent !== null && sent.end === null;
  return {
    ...{ isSending, shown: shownReport(sent, name) },
    send(told) {
      if (desk === null || isSending) return;
      setSent({ name: told, end: null });
      void reportName(desk, slot, told).then((end) => {
        setSent({ name: told, end });
      });
    },
  };
}

const TEXTS = { fr: frNameReports, en: enNameReports } as const;

export const reportText = (lang: Lang, key: NameReportsTextKey): string =>
  fillText(TEXTS[lang][key], { n: NAME_REPORTS.perWindow, hours: NAME_REPORTS.windowHours });

export const reportEndText = (lang: Lang, end: ReportEnd): string =>
  end === "tooMany" ? translate(lang, "account.tooMany") : reportText(lang, `nameReport.${end}`);
