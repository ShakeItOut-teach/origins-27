import { isRecord, loadSession, readSession, SESSION_KEY } from "./session";
import type { LinkReturn } from "./linkAddress";
import type { Session, SessionStorage } from "./session";
import { readJson, writeJson, writeText } from "./shelf";

export const PASSAGE_KEY = "o27.passage.v1";

export type PassageKeep = "coming" | "here";

export interface PassageKeys {
  readonly x: string;
  readonly y: string;
  readonly d: string;
  readonly salt: string;
}

export type Passage =
  | { readonly step: "find" | "type" | "gone" }
  | {
      readonly step: "wait";
      readonly secret: string;
      readonly keys: PassageKeys;
      readonly back: boolean;
      readonly keep: PassageKeep | null;
      readonly guest: Session | null;
    }
  | {
      readonly step: "swap";
      readonly secret: string;
      readonly coming: Session;
      readonly here: Session;
      readonly keep: PassageKeep;
      readonly erase: boolean;
      readonly chosen: boolean;
    }
  | {
      readonly step: "erase";
      readonly secret: string;
      readonly loser: Session | null;
      readonly chosen: PassageKeep | null;
    }
  | {
      readonly step: "give";
      readonly receipt: string;
      readonly code: string;
      readonly session: Session;
      readonly until: number;
      readonly guest: Session | null;
    };

const textIn = (value: Record<string, unknown>, name: string): string | null => {
  const text = value[name];
  return typeof text === "string" && text !== "" ? text : null;
};

const numberOf = (value: unknown): number => (typeof value === "number" ? value : 0);

const keepIn = (value: unknown): PassageKeep | null =>
  value === "coming" || value === "here" ? value : null;

function keysIn(value: unknown): PassageKeys | null {
  if (!isRecord(value)) return null;
  const [x, y, d, salt] = [
    textIn(value, "x"),
    textIn(value, "y"),
    textIn(value, "d"),
    textIn(value, "salt"),
  ];
  return x === null || y === null || d === null || salt === null ? null : { x, y, d, salt };
}

type Reader = (value: Record<string, unknown>) => Passage | null;

const READERS: Readonly<Record<Passage["step"], Reader>> = {
  find: () => ({ step: "find" }),
  type: () => ({ step: "type" }),
  gone: () => ({ step: "gone" }),
  wait(value) {
    const secret = textIn(value, "secret");
    const keys = keysIn(value.keys);
    if (secret === null || keys === null) return null;
    const [back, keep] = [value.back === true, keepIn(value.keep)];
    return { step: "wait", secret, keys, back, keep, guest: readSession(value.guest) };
  },
  swap(value) {
    const secret = textIn(value, "secret");
    const coming = readSession(value.coming);
    const here = readSession(value.here);
    const keep = keepIn(value.keep);
    if (secret === null || coming === null || here === null || keep === null) return null;
    const [erase, chosen] = [value.erase === true, value.chosen === true];
    return { step: "swap", secret, coming, here, keep, erase, chosen };
  },
  erase(value) {
    const secret = textIn(value, "secret");
    const [loser, chosen] = [readSession(value.loser), keepIn(value.chosen)];
    return secret === null ? null : { step: "erase", secret, loser, chosen };
  },
  give(value) {
    const receipt = textIn(value, "receipt");
    const code = textIn(value, "code");
    const session = readSession(value.session);
    if (receipt === null || code === null || session === null) return null;
    const guest = readSession(value.guest);
    return { step: "give", receipt, code, session, until: numberOf(value.until), guest };
  },
};

const STEPS: ReadonlyMap<unknown, Reader> = new Map(Object.entries(READERS));

export class StorageFullError extends Error {
  constructor() {
    super("appareil plein");
    this.name = "StorageFullError";
  }
}

export function readPassage(storage: SessionStorage): Passage | null {
  const saved = readJson(storage, PASSAGE_KEY);
  return isRecord(saved) ? (STEPS.get(saved.step)?.(saved) ?? null) : null;
}

export function savePassage(storage: SessionStorage, passage: Passage): void {
  if (!writeJson(storage, PASSAGE_KEY, passage)) throw new StorageFullError();
}

export function dropPassage(storage: SessionStorage): void {
  writeText(storage, PASSAGE_KEY, "");
}

const ENGAGED: ReadonlySet<Passage["step"] | undefined> = new Set(["wait", "give", "swap"]);

export const isEngaged = (storage: SessionStorage): boolean =>
  ENGAGED.has(readPassage(storage)?.step);

export const isGone = (storage: SessionStorage): boolean => readPassage(storage)?.step === "gone";

export function leaveGone(storage: SessionStorage): void {
  if (isGone(storage)) dropPassage(storage);
}

export type PassageStart = "ask" | "resume" | "finish" | null;

const HARMLESS: ReadonlySet<Passage["step"]> = new Set(["find", "type"]);

export function passageStart(
  storage: SessionStorage,
  at: { readonly newApp: boolean; readonly link: LinkReturn["kind"] },
): PassageStart {
  const passage = readPassage(storage);
  const byLink = at.link !== "none";
  if (passage?.step === "erase") return "finish";
  if (passage?.step === "gone" && at.link === "code") return null;
  if (passage !== null && !(byLink && HARMLESS.has(passage.step))) return "resume";
  if (passage !== null) dropPassage(storage);
  const first = at.newApp && !byLink && loadSession(storage, SESSION_KEY) === null;
  return first ? "ask" : null;
}
