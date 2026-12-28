import { describe, expect, it } from "vitest";
import { GESTURES_KEY, countGesturesOn, pendingGestures } from "./gestures";
import { readSealed } from "./passageCrypto";
import { PASSAGE_KEY, readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, depsOf, device, openGate, passageServer } from "./passageServer.fixture";
import type { Device, Page, PassageServer } from "./passageServer.fixture";
import { finishErasing } from "./passageReceive";
import { SAVE_KEY } from "./store";

function table(app: { readonly harvests?: number } | null = null) {
  const server = passageServer();
  server.add("NAVIGATEUR", { game: 11, harvests: 40 });
  if (app !== null) server.add("APPLI", { game: 22, harvests: app.harvests ?? 0 });
  return {
    server,
    browser: device(server.issue("NAVIGATEUR")),
    app: device(app === null ? null : server.issue("APPLI"), true),
  };
}

async function until(page: Page, act: (desk: NonNullable<Page["desk"]>) => void): Promise<string> {
  if (page.desk !== null) act(page.desk);
  return page.rest();
}

async function showCode(server: PassageServer, at: Device): Promise<Page> {
  if (!at.newApp || at.storage.getItem(SESSION_KEY) !== null)
    savePassage(at.storage, { step: "find" });
  const page = openGate(server, at);
  if (page.desk?.view().kind === "ask") page.desk.find();
  expect(await page.rest()).toBe("code");
  return page;
}

const codeOn = (page: Page): string => {
  const view = page.desk?.view();
  if (view?.kind !== "code") throw new Error("pas de code");
  return view.code;
};

async function typeCode(server: PassageServer, at: Device, code: string): Promise<Page> {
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

const player = (server: PassageServer, at: Device) => server.playerIn(at.storage, SESSION_KEY);

describe("une partie passe du navigateur à l'application (ADR 0237)", () => {
  it("l'application neuve demande, montre un code, et la partie arrive entière", async () => {
    const { server, browser, app } = table();
    app.storage.setItem(SAVE_KEY, "une autre partie");
    countGesturesOn(app.storage);
    const here = await showCode(server, app);
    const there = await typeCode(server, browser, codeOn(here));
    expect(await there.rest()).toBe("ready");
    expect(browser.storage.getItem(SESSION_KEY)).toBe("");
    expect(
      await until(here, (desk) => {
        desk.poll();
      }),
    ).toBe("code");
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(app.storage.items.has(SAVE_KEY)).toBe(false);
    expect(server.erased).toEqual(["neuf-1"]);
    expect(readPassage(app.storage)).toBeNull();
    expect(app.storage.getItem(PASSAGE_KEY)).toBe("");
    there.desk?.poll();
    await expect.poll(() => there.desk?.view().kind).toBe("gone");
    expect(browser.storage.getItem(PASSAGE_KEY)).toBe('{"step":"gone"}');
    expect(pendingGestures(app.storage)).toMatchObject({
      passageAsked: 1,
      passageCodeShown: 1,
      passageArrived: 1,
      passageErased: 1,
    });
    countGesturesOn(null);
    expect(server.reused).toEqual([]);
  });

  it("deux parties : rien ne part sans choix, et l'effacement se confirme", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    here.desk?.pick("coming");
    await here.rest();
    expect(here.desk?.view()).toMatchObject({ kind: "erase", keep: "coming" });
    await until(here, (desk) => {
      desk.unpick();
    });
    expect(here.desk?.view().kind).toBe("choice");
    expect(server.erased).toEqual([]);
    await until(here, (desk) => {
      desk.pick("coming");
    });
    expect(
      await until(here, (desk) => {
        desk.erase();
      }),
    ).toBe("done");
    expect(server.erased).toEqual(["APPLI"]);
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it("garder celle de l'application efface celle du navigateur, par le même chemin", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    await until(here, (desk) => {
      desk.pick("here");
    });
    expect(
      await until(here, (desk) => {
        desk.erase();
      }),
    ).toBe("done");
    expect(server.erased).toEqual(["NAVIGATEUR"]);
    expect(player(server, app)).toBe("APPLI");
    const later = openGate(server, browser);
    expect(await later.rest()).toBe("gone");
  });

  it("décider plus tard : les deux parties restent, chacune chez elle", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    expect(
      await until(here, (desk) => {
        desk.close();
      }),
    ).toBe("play");
    server.time.now += 15 * 60_000;
    expect(await openGate(server, browser).rest()).toBe("play");
    expect([player(server, app), player(server, browser)]).toEqual(["APPLI", "NAVIGATEUR"]);
    expect(server.erased).toEqual([]);
  });

  it("la garder ici : la partie revient, et le code ne sert plus", async () => {
    const { server, browser, app } = table();
    const here = await showCode(server, app);
    const there = await typeCode(server, browser, codeOn(here));
    expect(
      await until(there, (desk) => {
        desk.cancel();
      }),
    ).toBe("play");
    expect(player(server, browser)).toBe("NAVIGATEUR");
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("expired");
  });

  it("rouvert un jour après, le navigateur sait sans jamais renouveler la session donnée", async () => {
    const { server, browser, app } = table();
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    const given = browser.storage.getItem(PASSAGE_KEY) ?? "";
    const { access, refresh } = (
      JSON.parse(given) as { session: { access: string; refresh: string } }
    ).session;
    server.expire(access);
    expect(await openGate(server, browser).rest()).toBe("gone");
    expect(server.sentTo("grant_type").some(({ body }) => hasToken(body, refresh))).toBe(false);
  });

  it("la ramener : même chemin dans l'autre sens, sans partie neuve", async () => {
    const { server, browser, app } = table();
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    const gone = openGate(server, browser);
    expect(await gone.rest()).toBe("gone");
    expect(
      await until(gone, (desk) => {
        desk.bringBack();
      }),
    ).toBe("code");
    expect(
      await until(gone, (desk) => {
        desk.close();
      }),
    ).toBe("gone");
    await until(gone, (desk) => {
      desk.bringBack();
    });
    const leaving = await typeCode(server, app, codeOn(gone));
    expect(await leaving.rest()).toBe("ready");
    gone.desk?.poll();
    await expect.poll(() => gone.desk?.view().kind).toBe("done");
    expect(player(server, browser)).toBe("NAVIGATEUR");
    expect(await openGate(server, app).rest()).toBe("gone");
    expect(server.players.has("NAVIGATEUR")).toBe(true);
  });

  it("un code faux, périmé ou le sien se dit, et la partie reste", async () => {
    const { server, browser, app } = table();
    const here = await showCode(server, app);
    savePassage(browser.storage, { step: "type" });
    const there = openGate(server, browser);
    await there.rest();
    const refusal = async (code: string) => {
      await until(there, (desk) => {
        desk.look(code);
      });
      const view = there.desk?.view();
      return view?.kind === "type" ? view.refusal : view?.kind;
    };
    expect(await refusal("00000000")).toBe("wrong");
    server.cuts.set("/passage-code", 429);
    expect(await refusal(codeOn(here))).toBe("tooMany");
    server.cuts.clear();
    expect(await refusal(codeOn(here))).toBe("confirm");
    server.time.now += 15 * 60_000;
    await until(there, (desk) => {
      desk.give(codeOn(here));
    });
    expect(there.desk?.view()).toMatchObject({ kind: "type", refusal: "expired" });
    expect(
      await until(there, (desk) => {
        desk.close();
      }),
    ).toBe("play");
    expect(player(server, browser)).toBe("NAVIGATEUR");
  });

  it("deux onglets de l'application reçoivent la partie une seule fois", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const one = await showCode(server, app);
    const two = openGate(server, app);
    expect(await two.rest()).toBe("code");
    expect(codeOn(two)).toBe(codeOn(one));
    await typeCode(server, browser, codeOn(one));
    one.desk?.poll();
    two.desk?.poll();
    await expect.poll(() => one.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual(["APPLI"]);
    expect(server.reused).toEqual([]);
  });

  it("deux onglets finissent le même effacement, jeton périmé : renouvelé une seule fois", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const loser = server.issue("NAVIGATEUR");
    savePassage(app.storage, { step: "erase", secret: "s", loser });
    server.expire();
    await Promise.all([finishErasing(depsOf(server, app)), finishErasing(depsOf(server, app))]);
    expect(server.erased).toEqual(["NAVIGATEUR"]);
    expect(server.reused).toEqual([]);
    expect(player(server, browser)).toBeNull();
  });

  it("un effacement qui vise la partie ouverte n'efface rien", async () => {
    const { server, app } = table({ harvests: 9 });
    const loser = server.issue("APPLI");
    savePassage(app.storage, { step: "erase", secret: "s", loser });
    await finishErasing(depsOf(server, app));
    expect(server.erased).toEqual([]);
    expect(player(server, app)).toBe("APPLI");
    expect(readPassage(app.storage)).toBeNull();
  });

  it("la session donnée est déjà morte : l'application garde la sienne, rien n'est effacé", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    server.players.delete("NAVIGATEUR");
    await until(here, (desk) => {
      desk.pick("coming");
    });
    expect(
      await until(here, (desk) => {
        desk.erase();
      }),
    ).toBe("refused");
    expect(player(server, app)).toBe("APPLI");
    expect(server.erased).toEqual([]);
    expect(readPassage(app.storage)).toBeNull();
  });

  it("un compte lié à un courriel, jamais joué, n'est pas effacé sans le demander", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    Object.assign(server.players.get("APPLI") ?? {}, { email: "ada@exemple.test" });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual([]);
  });
});

const hasToken = (body: unknown, token: string): boolean => JSON.stringify(body).includes(token);

const FRESH = [
  ["passage", 1],
  ["passage", 2],
  ["passage", 3],
  ["passage-code", 1],
  ["passage-code", 2],
  ["etat", 1],
  ["supprimer", 1],
  ["grant_type", 1],
] as const;
const AGED = [...FRESH, ["signup", 1], ["grant_type", 2], ["grant_type", 3]] as const;

const playerOf = ({ storage }: Device): unknown => {
  const { access } = JSON.parse(storage.getItem(SESSION_KEY) ?? "") as { access: string };
  return (JSON.parse(atob(access.split(".")[1] ?? "")) as { sub: unknown }).sub;
};

describe("réseau coupé, réponse perdue : au pire les deux parties restent, jamais zéro", () => {
  for (const keep of ["coming", "here"] as const)
    for (const cut of [500, "lost"] as const)
      for (const [path, nth, aged] of [
        ...FRESH.map((one) => [...one, false] as const),
        ...AGED.map((one) => [...one, true] as const),
      ])
        it(`${keep}, ${path} n° ${String(nth)}, ${String(cut)}${aged ? ", jetons périmés" : ""}`, async () => {
          const { server, browser, app } = table({ harvests: 9 });
          const kept = keep === "coming" ? "NAVIGATEUR" : "APPLI";
          const broke = server.breakOnce(path, nth, cut);
          savePassage(app.storage, { step: "find" });
          for (let load = 0; load < 14; load += 1) {
            if (aged) server.expire();
            const here = openGate(server, app);
            await here.rest();
            const shown = here.desk?.view();
            if (shown?.kind === "choice") {
              await until(here, (desk) => {
                desk.pick(keep);
              });
              await until(here, (desk) => {
                desk.erase();
              });
            }
            if (shown?.kind === "code" && readPassage(browser.storage) === null) {
              savePassage(browser.storage, { step: "type" });
              const there = openGate(server, browser);
              await there.rest();
              await until(there, (desk) => {
                desk.look(shown.code);
              });
              await until(there, (desk) => {
                desk.give(shown.code);
              });
            } else await openGate(server, browser).rest();
            if (readPassage(browser.storage)?.step === "type")
              browser.storage.setItem(PASSAGE_KEY, "");
            if (readPassage(app.storage)?.step === "erase")
              await finishErasing(depsOf(server, app)).catch(() => undefined);
            expect(server.players.has(kept)).toBe(true);
          }
          expect(broke()).toBe(true);
          if (path !== "grant_type" || cut !== "lost") expect(server.reused).toEqual([]);
          expect(playerOf(app)).toBe(kept);
          expect(server.erased).toEqual([keep === "coming" ? "APPLI" : "NAVIGATEUR"]);
          expect(readPassage(app.storage)).toBeNull();
          expect(readPassage(browser.storage)?.step).toBe("gone");
        });
});

describe("ce que l'appareil garde (F-19)", () => {
  it("lit un message chiffré comme l'exemple de la RFC 8291", async () => {
    const uaPublic =
      "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    const raw = atob(uaPublic.replace(/-/g, "+").replace(/_/g, "/"));
    const part = (from: number) =>
      btoa(raw.slice(from, from + 32))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
    const keys = {
      ...{ x: part(1), y: part(33), salt: "BTBZMqHH6r4Tts7J_aSIgg" },
      d: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94",
    };
    const sealed =
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";
    expect(await readSealed(crypto, keys, sealed)).toBe(
      "When I grow up, I want to be a watermelon",
    );
  });

  it("une valeur absente, abîmée ou d'une autre forme compte pour rien", () => {
    const { storage } = device();
    for (const text of [
      "",
      "{",
      "[]",
      '{"step":"autre"}',
      '{"step":"toString"}',
      '{"step":"wait","secret":"s","keys":{"x":"1"}}',
      '{"step":"swap","secret":"s","coming":{},"here":{},"keep":"here"}',
      '{"step":"give","receipt":"r","code":"1"}',
      '{"step":"erase"}',
    ]) {
      storage.setItem(PASSAGE_KEY, text);
      expect(readPassage(storage)).toBeNull();
    }
  });

  it("un stockage plein : la partie ne part pas", async () => {
    const { server, browser, app } = table();
    const here = await showCode(server, app);
    savePassage(browser.storage, { step: "type" });
    const there = openGate(server, browser);
    await there.rest();
    await until(there, (desk) => {
      desk.look(codeOn(here));
    });
    browser.storage.refuses.add(PASSAGE_KEY);
    expect(
      await until(there, (desk) => {
        desk.give(codeOn(here));
      }),
    ).toBe("failed");
    expect(there.desk?.view()).toMatchObject({ closes: true });
    expect(player(server, browser)).toBe("NAVIGATEUR");
    expect(server.sentTo("passage-code")).toHaveLength(1);
    expect(browser.storage.getItem(GESTURES_KEY)).toBeNull();
  });
});
