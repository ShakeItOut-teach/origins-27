import {
  ask,
  freshSession,
  guestSession,
  numberIn,
  oneTab,
  putSession,
  saidIn,
  withAccess,
} from "./passageCalls";
import type { PassageDeps, Said } from "./passageCalls";
import { newSecret, printOf } from "./passageCrypto";
import { dropPassage, readPassage, savePassage } from "./passageRecord";
import type { Passage } from "./passageRecord";
import { SESSION_KEY, isSamePlayer, loadSession, withLock } from "./session";
import type { Session } from "./session";

export type Refusal = "wrong" | "expired" | "same" | "tooMany";

export type GiveView =
  | { readonly kind: "type"; readonly code: string; readonly refusal: Refusal | null }
  | {
      readonly kind: "confirm";
      readonly code: string;
      readonly minutes: number;
      readonly by: Session;
    }
  | { readonly kind: "ready"; readonly until: number }
  | { readonly kind: "gone" }
  | { readonly kind: "play" };

type Give = Extract<Passage, { step: "give" }>;

const REFUSALS: ReadonlySet<string> = new Set<Refusal>(["wrong", "expired", "same", "tooMany"]);
const isRefusal = (status: string): status is Refusal => REFUSALS.has(status);

export async function lookAt(deps: PassageDeps, code: string): Promise<GiveView> {
  const { said, by } = await ask(deps, "passage-code", { voir: code });
  if (isRefusal(said.status)) return { kind: "type", code, refusal: said.status };
  return { kind: "confirm", code, minutes: numberIn(said, "minutes"), by };
}

function leave(deps: PassageDeps, code: string, by: Session): Promise<Give> {
  const { storage, locks, crypto } = deps;
  return withLock(locks, () => {
    const session = loadSession(storage, SESSION_KEY);
    if (session === null || !isSamePlayer(session, by))
      throw new Error("une autre partie est ouverte");
    const receipt = newSecret(crypto);
    const give: Give = { step: "give", receipt, code, session, until: 0, guest: null };
    savePassage(storage, give);
    storage.setItem(SESSION_KEY, "");
    return Promise.resolve(give);
  });
}

async function stay(deps: PassageDeps, { session }: Give): Promise<GiveView> {
  await putSession(deps, session, []);
  dropPassage(deps.storage);
  return { kind: "play" };
}

async function askAsGuest(deps: PassageDeps, give: Give, body: unknown): Promise<Response> {
  if (give.guest !== null) {
    const known = await withAccess(deps, "passage", body, give.guest);
    if (known.status !== 401) return known;
  }
  const guest = await guestSession(deps);
  savePassage(deps.storage, { ...give, guest });
  return withAccess(deps, "passage", body, guest);
}

function away(deps: PassageDeps): GiveView {
  savePassage(deps.storage, { step: "gone" });
  return { kind: "gone" };
}

async function whatOf(deps: PassageDeps, give: Give, cancel: boolean): Promise<Said> {
  const body = { reprendre: give.receipt, code: give.code, annuler: cancel };
  const own = await withAccess(deps, "passage", body, give.session);
  return saidIn(own.status === 401 ? await askAsGuest(deps, give, body) : own);
}

async function keepHere(deps: PassageDeps, give: Give): Promise<GiveView> {
  const { status } = await whatOf(deps, give, true);
  if (status === "gone") return away(deps);
  if (status !== "kept" && status !== "unknown") throw new Error(`passage : ${status}`);
  return stay(deps, give);
}

async function send(deps: PassageDeps, give: Give): Promise<GiveView> {
  const { receipt, code, session } = give;
  const recu = await printOf(deps.crypto, receipt);
  const body = { donner: code, jeton: session.refresh, recu };
  const reply = await withAccess(deps, "passage-code", body, session);
  if (reply.status === 401) return keepHere(deps, give);
  const said = await saidIn(reply);
  if (said.status === "ready") {
    const until = deps.now() + numberIn(said, "left");
    savePassage(deps.storage, { ...give, until });
    return { kind: "ready", until };
  }
  if (said.status === "gone") return away(deps);
  if (said.status !== "expired") throw new Error(`passage : ${said.status}`);
  const view = await keepHere(deps, give);
  return view.kind === "play" ? { kind: "type", code, refusal: "expired" } : view;
}

async function askAgain(deps: PassageDeps, give: Give): Promise<GiveView> {
  if (give.until === 0) return send(deps, give);
  const { status } = await whatOf(deps, give, false);
  if (status === "waiting") return { kind: "ready", until: give.until };
  if (status === "gone") return away(deps);
  return keepHere(deps, give);
}

const giving = (deps: PassageDeps, run: (give: Give) => Promise<GiveView>): Promise<GiveView> =>
  oneTab(deps, async () => {
    const passage = readPassage(deps.storage);
    if (passage?.step === "gone") return { kind: "gone" };
    return passage?.step === "give" ? run(passage) : { kind: "play" };
  });

export async function giveGame(deps: PassageDeps, code: string, by: Session): Promise<GiveView> {
  await freshSession(deps);
  await oneTab(deps, () => leave(deps, code, by));
  return giving(deps, (give) => send(deps, give));
}

export const resumeGiving = (deps: PassageDeps): Promise<GiveView> =>
  giving(deps, (give) => askAgain(deps, give));

export const cancelGiving = (deps: PassageDeps): Promise<GiveView> =>
  giving(deps, (give) => keepHere(deps, give));
