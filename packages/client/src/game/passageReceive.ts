import { isPassageCode } from "@o27/core";
import { noteGesture } from "./gestures";
import { dropKept } from "./keptGames";
import {
  ask,
  asPlayer,
  keepStep,
  numberIn,
  oneTab,
  putAside,
  putSession,
  renewed,
  withAccess,
} from "./passageCalls";
import type { PassageDeps, Said } from "./passageCalls";
import { newKeys, newSecret, printOf, publicKeyOf, unseal } from "./passageCrypto";
import { dropPassage, readPassage, savePassage } from "./passageRecord";
import type { Passage, PassageKeep } from "./passageRecord";
import { SESSION_KEY, SessionLostError, isRecord, isSamePlayer, loadSession } from "./session";
import type { Session } from "./session";

export interface PassageGame {
  readonly name: string | null;
  readonly level: number | null;
  readonly since: number;
}

export type ReceiveView =
  | { readonly kind: "code"; readonly code: string; readonly until: number }
  | { readonly kind: "expired" | "done" }
  | { readonly kind: "play" }
  | { readonly kind: "refused"; readonly keep: PassageKeep }
  | { readonly kind: "choice"; readonly coming: PassageGame; readonly here: PassageGame };

const SEASON_CLOSED = 403;

type Wait = Extract<Passage, { step: "wait" }>;
type Swap = Extract<Passage, { step: "swap" }>;

function codeIn(deps: PassageDeps, said: Said): ReceiveView {
  const { code } = said;
  if (typeof code !== "string" || !isPassageCode(code)) throw new Error("code illisible");
  return { kind: "code", code, until: deps.now() + numberIn(said, "left") };
}

async function show(deps: PassageDeps, wait: Wait): Promise<ReceiveView> {
  const { said } = await ask(deps, "passage", {
    ouvrir: await printOf(deps.crypto, wait.secret),
    cle: publicKeyOf(wait.keys),
    sel: wait.keys.salt,
  });
  if (said.status === "expired") return { kind: "expired" };
  if (said.status !== "open") throw new Error(`passage : ${said.status}`);
  return codeIn(deps, said);
}

export async function newCode(deps: PassageDeps, back: boolean): Promise<ReceiveView> {
  const { crypto } = deps;
  const keys = await newKeys(crypto);
  const wait: Wait = { step: "wait", secret: newSecret(crypto), keys, back, keep: null };
  keepStep(deps, wait);
  const view = await show(deps, wait);
  noteGesture("passageCodeShown");
  return view;
}

function gameIn(value: unknown): PassageGame {
  if (!isRecord(value) || typeof value.since !== "number") throw new Error("partie illisible");
  const { name, level, since } = value;
  return {
    name: typeof name === "string" ? name : null,
    level: typeof level === "number" ? level : null,
    since,
  };
}

async function take(
  deps: PassageDeps,
  wait: Wait,
  { said, by }: { readonly said: Said; readonly by: Session },
): Promise<ReceiveView> {
  if (typeof said.sealed !== "string") throw new Error("session absente");
  const { crypto, storage } = deps;
  const current = loadSession(storage, SESSION_KEY);
  const swap: Swap = {
    ...{ step: "swap", secret: wait.secret, keep: wait.keep ?? "coming" },
    erase: wait.keep !== null || said.empty === true,
    coming: await unseal(crypto, wait.keys, said.sealed),
    here: current !== null && isSamePlayer(current, by) ? current : by,
  };
  keepStep(deps, swap);
  return settle(deps, swap);
}

async function openChosen(deps: PassageDeps, swap: Swap): Promise<boolean> {
  const chosen = swap[swap.keep];
  await putSession(deps, chosen, [swap.here, swap.coming]);
  try {
    const { reply, by } = await asPlayer(deps, "etat", {});
    if (!isSamePlayer(by, chosen)) throw new Error("une autre partie est ouverte");
    if (!reply.ok && reply.status !== SEASON_CLOSED)
      throw new Error(`état : ${String(reply.status)}`);
    return true;
  } catch (error) {
    if (error instanceof SessionLostError) return false;
    throw error;
  }
}

async function settle(deps: PassageDeps, swap: Swap): Promise<ReceiveView> {
  if (!(await openChosen(deps, swap))) {
    if (swap.keep === "coming") await putSession(deps, swap.here, [swap.here, swap.coming]);
    else await putAside(deps, swap.coming);
    dropPassage(deps.storage);
    return { kind: "refused", keep: swap.keep };
  }
  const loser = swap[swap.keep === "coming" ? "here" : "coming"];
  const { secret, erase } = swap;
  savePassage(deps.storage, { step: "erase", secret, loser: erase ? loser : null });
  noteGesture("passageArrived");
  await eraseLoser(deps).catch(() => undefined);
  return { kind: "done" };
}

async function eraseLoser(deps: PassageDeps): Promise<void> {
  const erase = readPassage(deps.storage);
  if (erase?.step !== "erase") return;
  const { secret, loser } = erase;
  const current = loadSession(deps.storage, SESSION_KEY);
  if (loser !== null && current !== null && !isSamePlayer(current, loser)) {
    const confirm = { confirm: true };
    const first = await withAccess(deps, "supprimer", confirm, loser);
    if (first.status === 401) {
      const again = await renewed(deps, loser);
      savePassage(deps.storage, { step: "erase", secret, loser: again });
      if (again !== null) await saidDeleted(await withAccess(deps, "supprimer", confirm, again));
    } else await saidDeleted(first);
    savePassage(deps.storage, { step: "erase", secret, loser: null });
    dropKept(deps.storage, loser);
  }
  await ask(deps, "passage", { finir: secret });
  dropPassage(deps.storage);
}

function saidDeleted(reply: Response): Promise<void> {
  if (!reply.ok) throw new Error(`suppression : ${String(reply.status)}`);
  noteGesture("passageErased");
  return Promise.resolve();
}

export const finishErasing = (deps: PassageDeps): Promise<void> =>
  oneTab(deps, () => eraseLoser(deps));

async function poll(deps: PassageDeps, wait: Wait): Promise<ReceiveView> {
  const heard = await ask(deps, "passage", { attendre: wait.secret, choisi: wait.keep !== null });
  const { said } = heard;
  if (said.status === "moved") return take(deps, wait, heard);
  if (said.status === "expired") return { kind: "expired" };
  if (said.status === "choice")
    return { kind: "choice", coming: gameIn(said.coming), here: gameIn(said.here) };
  if (said.status === "waiting") return codeIn(deps, said);
  if (said.status !== "unknown") throw new Error(`passage : ${said.status}`);
  return show(deps, wait);
}

async function goOn(deps: PassageDeps): Promise<ReceiveView> {
  const passage = readPassage(deps.storage);
  if (passage?.step === "swap") return settle(deps, passage);
  if (passage?.step === "erase") return { kind: "done" };
  return passage?.step === "wait" ? poll(deps, passage) : { kind: "play" };
}

export const resumeReceiving = (deps: PassageDeps): Promise<ReceiveView> =>
  oneTab(deps, () => goOn(deps));

export const choose = (deps: PassageDeps, keep: PassageKeep): Promise<ReceiveView> =>
  oneTab(deps, () => {
    const passage = readPassage(deps.storage);
    if (passage?.step === "wait") keepStep(deps, { ...passage, keep });
    return goOn(deps);
  });
