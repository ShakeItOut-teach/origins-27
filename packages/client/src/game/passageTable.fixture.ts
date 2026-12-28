import { expect } from "vitest";
import { KEPT_KEY } from "./keptGames";
import { openable } from "./keptServer.fixture";
import { printOf } from "./passageCrypto";
import { readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, device, openGate, passageServer } from "./passageServer.fixture";
import type { Device, Page, PassageServer } from "./passageServer.fixture";
import { loadSession } from "./session";

export function table(app: { readonly harvests?: number } | null = null) {
  const server = passageServer();
  server.add("NAVIGATEUR", { game: 11, harvests: 40 });
  if (app !== null) server.add("APPLI", { game: 22, harvests: app.harvests ?? 0 });
  return {
    server,
    browser: device(server.issue("NAVIGATEUR")),
    app: device(app === null ? null : server.issue("APPLI"), true),
  };
}

export async function until(
  page: Page,
  act: (desk: NonNullable<Page["desk"]>) => void,
): Promise<string> {
  if (page.desk !== null) act(page.desk);
  return page.rest();
}

export async function showCode(server: PassageServer, at: Device): Promise<Page> {
  if (!at.newApp || at.storage.getItem(SESSION_KEY) !== null)
    savePassage(at.storage, { step: "find" });
  const page = openGate(server, at);
  if (page.desk?.view().kind === "ask") page.desk.find();
  expect(await page.rest()).toBe("code");
  return page;
}

export const codeOn = (page: Page): string => {
  const view = page.desk?.view();
  if (view?.kind !== "code") throw new Error("pas de code");
  return view.code;
};

export async function typeCode(server: PassageServer, at: Device, code: string): Promise<Page> {
  savePassage(at.storage, { step: "type" });
  const page = openGate(server, at);
  await page.rest();
  expect(
    await until(page, (desk) => {
      desk.look(code);
    }),
  ).toBe("confirm");
  await until(page, (desk) => {
    desk.give(code);
  });
  return page;
}

export const player = (server: PassageServer, at: Device) =>
  server.playerIn(at.storage, SESSION_KEY);

export function withOther(app: { readonly harvests?: number } | null = { harvests: 9 }) {
  const t = table(app);
  t.server.add("AUTRE", { game: 33, harvests: 5 });
  const openOther = ({ storage }: Device) => {
    const here = loadSession(storage, SESSION_KEY);
    const kept = here === null ? [] : [{ session: here, since: 1, told: true }];
    storage.setItem(KEPT_KEY, JSON.stringify(kept));
    storage.setItem(SESSION_KEY, JSON.stringify(t.server.issue("AUTRE")));
  };
  return { ...t, openOther };
}
export const listed = ({ storage }: Device) =>
  (JSON.parse(storage.getItem(KEPT_KEY) ?? "[]") as { session: { access: string } }[]).map(
    ({ session }) => (JSON.parse(atob(session.access.split(".")[1] ?? "")) as { sub: unknown }).sub,
  );
export const chosen = async (server: PassageServer, at: Device, keep: "coming" | "here") => {
  const page = openGate(server, at);
  await page.rest();
  await until(page, (desk) => {
    desk.pick(keep);
  });
  await until(page, (desk) => {
    desk.erase();
  });
  return page;
};

export const hasToken = (body: unknown, token: string): boolean =>
  JSON.stringify(body).includes(token);

export async function owned(server: PassageServer, devices: readonly Device[]) {
  const stores = devices.map(({ storage }) => storage);
  const secrets = stores.map(readPassage).map((at) => (at?.step === "wait" ? at.secret : ""));
  const prints = await Promise.all(secrets.map((secret) => printOf(crypto, secret)));
  const coming = server.rows
    .filter(
      ({ state, sealed, print }) => state === "gone" && sealed !== "" && prints.includes(print),
    )
    .map(({ de }) => de?.id);
  return [...openable(server, stores), ...coming];
}

export const playerOf = ({ storage }: Device): unknown => {
  const { access } = JSON.parse(storage.getItem(SESSION_KEY) ?? "") as { access: string };
  return (JSON.parse(atob(access.split(".")[1] ?? "")) as { sub: unknown }).sub;
};
