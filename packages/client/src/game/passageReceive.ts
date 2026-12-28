import { isPassageCode } from "@o27/core";
import { noteGesture } from "./gestures";
import { dropKept } from "./keptGames";
import {
  ask,
  askAsGuest,
  asPlayer,
  keepStep,
  markGone,
  numberIn,
  oneTab,
  putAside,
  putSession,
  renewed,
  saidIn,
  withAccess,
} from "./passageCalls";
import type { PassageDeps, Said } from "./passageCalls";
import { deviceNotifySupport, shownKinds } from "./notify";
import { newKeys, newSecret, printOf, publicKeyOf, unseal } from "./passageCrypto";
import { dropPassage, readPassage, savePassage } from "./passageRecord";
import type { Passage, PassageKeep } from "./passageRecord";
import { saveReportsSeen } from "./reports-seen";
import { SESSION_KEY, SessionLostError, isRecord, isSamePlayer, loadSession } from "./session";
import type { Session } from "./session";
import { TUTORIALS_KEY } from "./tutorial";

export interface PassageGame {
  readonly name: string | null;
  readonly level: number | null;
  readonly since: number;
}

export type ReceiveView =
  | { readonly kind: "code"; readonly code: string; readonly until: number }
  | { readonly kind: "expired" }
  | { readonly kind: "done"; readonly stayed: boolean; readonly notify: boolean }
  | { readonly kind: "play" }
  | { readonly kind: "refused"; readonly keep: PassageKeep }
  | { readonly kind: "choice"; readonly coming: PassageGame; readonly here: PassageGame };

const SEASON_CLOSED = 403;

type Wait = Extract<Passage, { step: "wait" }>;
type Swap = Extract<Passage, { step: "swap" }>;
type Erase = Extract<Passage, { step: "erase" }>;

function codeIn(deps: PassageDeps, said: Said): ReceiveView {
  const { code } = said;
  if (typeof code !== "string" || !isPassageCode(code)) throw new Error("code illisible");
  return { kind: "code", code, until: deps.now() + numberIn(said, "left") };
}

async function askFor(deps: PassageDeps, wait: Wait, body: unknown) {
  if (!wait.back) return { ...(await ask(deps, "passage", body)), wait };
  const { reply, by } = await askAsGuest(deps, wait, body);
  return { said: await saidIn(reply), by, wait: { ...wait, guest: by } };
}

async function show(deps: PassageDeps, wait: Wait): Promise<ReceiveView> {
  const { said } = await askFor(deps, wait, {
    ouvrir: await printOf(deps.crypto, wait.secret),
    cle: publicKeyOf(wait.keys),
    sel: wait.keys.salt,
  });
  if (said.status === "expired") return { kind: "expired" };
  if (said.status !== "open") throw new Error(`passage : ${said.status}`);
  return codeIn(deps, said);
}

export const newCode = (deps: PassageDeps): Promise<ReceiveView> =>
  oneTab(deps, async () => {
    const before = readPassage(deps.storage);
    const held = before?.step === "wait" ? before : null;
    const arrived = await closeWait(deps);
    if (arrived !== null) return arrived;
    const { crypto } = deps;
    const [keys, secret] = [await newKeys(crypto), newSecret(crypto)];
    const back = before?.step === "gone" || held?.back === true;
    const guest = held?.guest ?? null;
    const wait: Wait = { step: "wait", secret, keys, back, keep: null, guest };
    keepStep(deps, wait);
    const view = await show(deps, wait);
    noteGesture("passageCodeShown");
    return view;
  });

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
  const keep = said.other === true ? null : wait.keep;
  const swap: Swap = {
    ...{ step: "swap", secret: wait.secret, keep: keep ?? "coming" },
    ...{ erase: keep !== null || said.empty === true, chosen: keep !== null },
    coming: await unseal(crypto, wait.keys, said.sealed),
    here: current !== null && isSamePlayer(current, by) ? current : by,
  };
  keepStep(deps, swap);
  return settle(deps, swap);
}

async function notifiesIn(reply: Response): Promise<boolean> {
  const body: unknown = await reply.json().catch(() => null);
  const state = isRecord(body) && isRecord(body.state) ? body.state : {};
  const kinds = typeof state.tier === "number" ? shownKinds(state.tier) : [];
  return kinds.length > 0 && deviceNotifySupport() !== "none";
}

async function openChosen(
  deps: PassageDeps,
  swap: Swap,
): Promise<{ readonly notify: boolean } | null> {
  const chosen = swap[swap.keep];
  await putSession(deps, chosen, [swap.here, swap.coming]);
  try {
    const { reply, by } = await asPlayer(deps, "etat", { retour: true });
    if (!isSamePlayer(by, chosen)) throw new Error("une autre partie est ouverte");
    if (!reply.ok && reply.status !== SEASON_CLOSED)
      throw new Error(`état : ${String(reply.status)}`);
    return { notify: await notifiesIn(reply) };
  } catch (error) {
    const current = loadSession(deps.storage, SESSION_KEY);
    const isChosen = current !== null && isSamePlayer(current, chosen);
    if (error instanceof SessionLostError && isChosen) return null;
    throw error;
  }
}

const doneBy = (chosen: PassageKeep | null, notify = false): ReceiveView => ({
  kind: "done",
  stayed: chosen === "here",
  notify,
});

async function settle(deps: PassageDeps, swap: Swap): Promise<ReceiveView> {
  const wasAway = loadSession(deps.storage, SESSION_KEY) === null;
  const opened = await openChosen(deps, swap);
  if (opened === null) {
    if (swap.keep === "coming") {
      await putSession(deps, swap.here, [swap.here, swap.coming]);
      if (wasAway) deps.storage.removeItem(TUTORIALS_KEY);
    } else await putAside(deps, swap.coming);
    dropPassage(deps.storage);
    return { kind: "refused", keep: swap.keep };
  }
  if (swap.keep === "coming") saveReportsSeen(deps.storage, deps.now());
  const loser = swap[swap.keep === "coming" ? "here" : "coming"];
  const { secret, erase } = swap;
  if (!erase && !isSamePlayer(loser, swap[swap.keep])) await putAside(deps, loser);
  const chosen = swap.chosen ? swap.keep : null;
  savePassage(deps.storage, { step: "erase", secret, loser: erase ? loser : null, chosen });
  noteGesture("passageArrived");
  await eraseLoser(deps).catch(() => undefined);
  return doneBy(chosen, opened.notify);
}

async function eraseLoser(deps: PassageDeps): Promise<void> {
  const erase = readPassage(deps.storage);
  if (erase?.step !== "erase") return;
  const { loser } = erase;
  const current = loadSession(deps.storage, SESSION_KEY);
  if (loser !== null && current !== null && !isSamePlayer(current, loser)) {
    const confirm = { confirm: true };
    const first = await withAccess(deps, "supprimer", confirm, loser);
    if (first.status === 401) {
      const again = await renewed(deps, loser);
      savePassage(deps.storage, { ...erase, loser: again });
      if (again !== null) saidDeleted(await withAccess(deps, "supprimer", confirm, again), erase);
    } else saidDeleted(first, erase);
    savePassage(deps.storage, { ...erase, loser: null });
    dropKept(deps.storage, loser);
  }
  await ask(deps, "passage", { finir: erase.secret });
  dropPassage(deps.storage);
}

function saidDeleted(reply: Response, { chosen }: Erase): void {
  if (!reply.ok) throw new Error(`suppression : ${String(reply.status)}`);
  if (chosen !== null) noteGesture("passageErased");
}

export const finishErasing = (deps: PassageDeps): Promise<void> =>
  oneTab(deps, () => eraseLoser(deps));

async function poll(deps: PassageDeps, wait: Wait): Promise<ReceiveView> {
  const body = { attendre: wait.secret, choisi: wait.keep !== null };
  const heard = await askFor(deps, wait, body);
  const { said } = heard;
  if (said.status === "moved") return take(deps, wait, heard);
  if (said.status === "expired") return { kind: "expired" };
  if (said.status === "choice")
    return { kind: "choice", coming: gameIn(said.coming), here: gameIn(said.here) };
  if (said.status === "waiting") return codeIn(deps, said);
  if (said.status !== "unknown") throw new Error(`passage : ${said.status}`);
  return show(deps, heard.wait);
}

async function closeWait(deps: PassageDeps): Promise<ReceiveView | null> {
  const { storage } = deps;
  const passage = readPassage(storage);
  if (passage?.step === "swap") return settle(deps, passage);
  if (passage?.step === "erase") return doneBy(passage.chosen);
  if (passage?.step === "give") throw new Error("une partie part d'ici");
  if (passage?.step !== "wait") return null;
  const heard = await askFor(deps, passage, { fermer: passage.secret });
  const { status } = heard.said;
  if (status === "moved") return take(deps, passage, heard);
  if (status !== "expired" && status !== "unknown") throw new Error(`passage : ${status}`);
  if (passage.back) await markGone(deps);
  else dropPassage(storage);
  return null;
}

function disarm({ storage }: PassageDeps, error: unknown): void {
  const passage = readPassage(storage);
  if (passage?.step !== "wait" || passage.back) throw error;
  if (passage.keep !== null) savePassage(storage, { ...passage, keep: null });
}

export const closeReceiving = (deps: PassageDeps): Promise<ReceiveView | null> =>
  oneTab(deps, async () => {
    try {
      const arrived = await closeWait(deps);
      if (arrived !== null) return arrived;
    } catch (error) {
      disarm(deps, error);
      return null;
    }
    const step = readPassage(deps.storage)?.step;
    if (step === "find" || step === "type") dropPassage(deps.storage);
    return null;
  });

async function goOn(deps: PassageDeps): Promise<ReceiveView> {
  const passage = readPassage(deps.storage);
  if (passage?.step === "swap") return settle(deps, passage);
  if (passage?.step === "erase") return doneBy(passage.chosen);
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
