import type { HiddenName } from "@o27/data/name-reports";
import { useSyncExternalStore } from "react";
import { isRecord } from "./read";
import { subscriber } from "./subscriber";

const NAMED = new Set(["name", "attackerName", "defenderName", "spyName", "targetName", "helpers"]);
const UNVEILED = new Set(["nom", "noms", "triche"]);

const listeners = new Set<() => void>();
const told = new Map<string, string>();
let known: ReadonlyMap<string, string> = new Map();
let hidden: ReadonlyMap<string, string> = new Map();
let veils = new WeakMap<object, unknown>();
let game: number | null = null;

const plain = (word: string): string => word.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&");

function show(): void {
  hidden = new Map([...known, ...told]);
  veils = new WeakMap();
  for (const listener of listeners) listener();
}

function requoted(text: string): string {
  let said = text;
  for (const [name, species] of hidden)
    said = said.replace(
      new RegExp(`(«\\s?|")${plain(name)}(?=\\s?:)`, "gu"),
      (_, open: string) => open + species,
    );
  return said;
}

function veiled(value: unknown, key: string): unknown {
  if (typeof value === "string") {
    if (key === "text") return requoted(value);
    return NAMED.has(key) ? (hidden.get(value) ?? value) : value;
  }
  if (Array.isArray(value)) {
    const items: readonly unknown[] = value;
    const next = items.map((item) => veiled(item, key));
    return next.some((item, at) => item !== items[at]) ? next : value;
  }
  if (!isRecord(value)) return value;
  const next = Object.entries(value).map(([inside, was]) => [inside, veiled(was, inside)] as const);
  if (next.every(([inside, now]) => now === value[inside])) return value;
  const isCard = typeof value.name === "string" && hidden.has(value.name);
  return Object.fromEntries(next.filter(([inside]) => !(isCard && inside === "species")));
}

export function unnamed<T>(value: T): T {
  if (hidden.size === 0 || typeof value !== "object" || value === null) return value;
  if (!veils.has(value)) veils.set(value, veiled(value, ""));
  return veils.get(value) as T;
}

export function hideName({ name, species }: HiddenName): void {
  told.set(name, species);
  show();
}

export function forgetHiddenNames(): void {
  told.clear();
  known = new Map();
  show();
}

function learn(names: unknown): void {
  if (names === null) return;
  const listed = Array.isArray(names) ? names.filter(isRecord) : [];
  known = new Map(
    listed.flatMap(({ name, species }) =>
      typeof name === "string" && typeof species === "string" ? [[name, species] as const] : [],
    ),
  );
  show();
}

function visited(state: unknown): void {
  if (!isRecord(state) || typeof state.seed !== "number") return;
  if (game !== null && game !== state.seed) forgetHiddenNames();
  game = state.seed;
}

export function heardFrom(path: string, response: Response): Response {
  if (UNVEILED.has(path)) return response;
  const read = response.json.bind(response);
  response.json = async () => {
    const payload: unknown = await read();
    if (isRecord(payload) && (path === "etat" || path === "ordre")) visited(payload.state);
    if (isRecord(payload) && path === "etat") learn(payload.reportedNames);
    return unnamed(payload);
  };
  return response;
}

const subscribe = subscriber(listeners);
const shown = (): unknown => hidden;

export function useUnnamed<T>(value: T): T {
  useSyncExternalStore(subscribe, shown, shown);
  return unnamed(value);
}
