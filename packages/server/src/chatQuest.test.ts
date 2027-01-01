import { DAY_MS, advance, createPlayer, serializeState, stampPresence } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, CHAT_COMFORT } from "@o27/data";
import type { QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { saidIn } from "./chatWords";
import { MESSAGE, START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";

const LATER = 15_000;
const HOUR = DAY_MS / 24;

describe("reconnaître un bonjour et un émoji", () => {
  it("un bonjour, accents, majuscules et lettres répétées compris", () => {
    for (const text of [
      "Bonjour",
      "SALUT à tous",
      "coucouuuu",
      "hello!",
      "hey",
      "Bonsoir, ça va ?",
    ])
      expect(saidIn(text), text).toEqual({ hello: true, emoji: false });
    for (const text of ["on attaque", "this", "12", "chill", ""])
      expect(saidIn(text), text).toEqual({ hello: false, emoji: false });
  });

  it("heyy, saluut, helloo et :p comptent", () => {
    for (const text of ["heyy", "saluut", "helloo"]) expect(saidIn(text).hello, text).toBe(true);
    expect(saidIn("bien joué :p").emoji).toBe(true);
    for (const text of ["c bon", "chill"]) expect(saidIn(text).hello, text).toBe(false);
  });

  it("le message cité d'un allié ne compte pas, ce qui le suit oui", () => {
    for (const quote of [
      "« Nora : Bonjour 🎉 »",
      "« Hey : on attaque »",
      '"Nora: Hello 🎉"',
      "« Max : on attaque » « Zoé : d'accord »",
      "« Nora : on attaque » « Max : Salut 👍 »",
      '"Nora: Attack" "Max: Hi 👍"',
    ]) {
      expect(saidIn(`${quote} ok`), quote).toEqual({ hello: false, emoji: false });
      expect(saidIn(`${quote} salut 👍`), quote).toEqual({ hello: true, emoji: true });
    }
  });

  it("un émoji, un drapeau ou un sourire tapé, jamais un chiffre ni une marque", () => {
    for (const text of ["bravo 🎉", "🇫🇷", "ok :)", "<3", "👍🏽", "❤️"])
      expect(saidIn(text).emoji, text).toBe(true);
    for (const text of ["10 # *", "Pilule™ ©", "rdv 8:30", "(voir :a)"])
      expect(saidIn(text).emoji, text).toBe(false);
  });
});

function talking(id: QuestId, change: Partial<PlayerState> = {}) {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const ready = { ...born, tier: 9, nextRaidAt: AT + 30 * DAY_MS };
  const { state } = advance(ready, AT);
  const items = [{ id, target: 1, progress: 0, challenge: false, claimed: false }];
  const t = setup();
  t.time.now = AT;
  const text = serializeState({ ...state, quests: { day: 11, items }, ...change });
  t.states.set(PLAYER, { etat: JSON.parse(text), version: 1 });
  const written: object[] = [];
  t.db.answer("ecrire_message", (args) => {
    const { p_texte: words } = args as { readonly p_texte: string };
    written.push({ ...MESSAGE, text: words, at: t.time.now });
    return "ok";
  });
  t.db.answer("lire_messages", () => written);
  t.db.answer("lire_masques", () => []);
  const read = () => t.post("discussion", {});
  const say = async (texte: string) => {
    const sent = await t.post("discussion", { texte });
    expect(sent.body).not.toHaveProperty("quest");
    return sent.status === 200 ? await read() : sent;
  };
  const kept = () => t.states.get(PLAYER);
  const moved = () => (kept()?.etat as PlayerState).quests?.items[0]?.progress;
  return { t, say, read, kept, moved };
}

describe("les quêtes de la discussion, par le serveur (ADR 0247)", () => {
  it("un bonjour accepté finit la quête, et la réponse le dit", async () => {
    const { say, moved } = talking("sayHello");
    const reply = await say("Bonjour à tous");
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ status: "done", quest: true });
    expect(moved()).toBe(1);
  });

  it("un émoji aussi, une fois par jour : la suite n'écrit plus la partie", async () => {
    const { say, moved, kept } = talking("sendEmoji");
    expect((await say("bravo 🎉")).body).toMatchObject({ quest: true });
    const version = kept()?.version;
    expect((await say("encore 🎉")).body).not.toHaveProperty("quest");
    expect(moved()).toBe(1);
    expect(kept()?.version).toBe(version);
  });

  it.each([
    ["sayHello", "Bonjour à tous"],
    ["sendEmoji", "bravo 🎉"],
  ] as const)("%s finie, un rival pillé garde sa rancune (ADR 0249)", async (quest, words) => {
    const grudge = BALANCE.rivals.grudgeHours * HOUR;
    const grudges = { "o:40": AT - HOUR, "r:3:4": AT - grudge + 1 };
    const over = { "o:41": AT - grudge, "d:0:1:5": AT - HOUR };
    const { say, moved, kept } = talking(quest, { placeReadyAt: { ...grudges, ...over } });
    expect((await say(words)).body).toMatchObject({ quest: true });
    expect(moved()).toBe(1);
    expect((kept()?.etat as PlayerState).placeReadyAt).toEqual(grudges);
  });

  it("un autre message, ou une autre quête, ne change rien", async () => {
    const { say, moved, kept } = talking("sayHello");
    expect((await say("on attaque à minuit 🎉")).body).not.toHaveProperty("quest");
    expect(moved()).toBe(0);
    expect(kept()?.version).toBe(1);
  });

  it("un message refusé ne compte pas", async () => {
    const { t, say, moved } = talking("sayHello");
    t.db.answer("ecrire_message", () => "trop_vite");
    expect((await say("Bonjour")).status).not.toBe(200);
    expect(moved()).toBe(0);
  });

  it("une partie illisible n'empêche jamais le message de partir", async () => {
    const { t, say } = talking("sayHello");
    t.states.set(PLAYER, { etat: { version: 47 }, version: 1 });
    const reply = await say("Bonjour");
    expect(reply.status).toBe(200);
    expect(reply.body).not.toHaveProperty("quest");
  });

  it("la base refuse la partie : le message part, et la lecture suivante finit la quête", async () => {
    const { t, say, read, moved } = talking("sayHello");
    t.db.fail("enregistrer", { message: "base occupée" });
    const reply = await say("Bonjour");
    expect(reply.status).toBe(200);
    expect(reply.body).not.toHaveProperty("quest");
    expect(moved()).toBe(0);
    expect(t.logs).toHaveLength(1);
    t.db.answer("enregistrer", t.write);
    t.time.now += LATER;
    expect((await read()).body).toMatchObject({ quest: true });
    expect(moved()).toBe(1);
  });

  it("minuit passe pendant que le serveur lit la partie : le bonjour compte pour son jour", async () => {
    const { t, say, kept, moved } = talking("sayHello");
    const midnight = AT + DAY_MS;
    t.time.now = midnight - 1000;
    t.db.answer("attaques_dues", () => {
      t.time.now = midnight + 1000;
      return [];
    });
    expect((await say("Bonjour")).body).toMatchObject({ quest: true });
    expect((kept()?.etat as PlayerState).quests?.day).toBe(11);
    expect(moved()).toBe(1);
  });

  it("deux minutes après, un message ancien ne compte plus", async () => {
    const { t, say, read, kept } = talking("sendEmoji");
    await say("bonjour");
    t.time.now += (CHAT_COMFORT.questSeconds + 1) * 1000;
    expect((await read()).body).not.toHaveProperty("quest");
    expect(kept()?.version).toBe(1);
  });

  it("une partie de la veille sans quête de discussion s'écrit une fois, puis plus", async () => {
    const { t, say, kept } = talking("expeditions");
    t.time.now += DAY_MS;
    await say("Bonjour");
    expect(kept()?.version).toBe(2);
    await say("Bonjour encore");
    expect(kept()?.version).toBe(2);
  });

  it("un bonjour qui passe la fin de la première heure la compte, une seule fois (C-17)", async () => {
    const { t, say, read, moved } = talking("sayHello", {
      energyAt: AT + 60_000,
      firstHour: { leftMs: 0, endsBy: AT + DAY_MS },
    });
    t.time.now += 120_000;
    expect((await say("Bonjour")).body).toMatchObject({ quest: true });
    await read();
    expect((await t.post("etat", {})).status).toBe(200);
    await t.settle();
    const noted = t.db.argsOf("noter_gestes") as { readonly p_gestes: object }[];
    const hours = noted.flatMap(({ p_gestes }) => Object.entries(p_gestes));
    expect(hours.filter(([name]) => name.startsWith("hour"))).toEqual([["hourUsed", 1]]);
    expect(moved()).toBe(1);
  });

  it("un bonjour n'est pas un signe de vie : il n'entame pas la première heure (ADR 0248)", async () => {
    const firstHour = { leftMs: 1_800_000, endsBy: AT + DAY_MS / 2 };
    const { presence } = stampPresence(createPlayer(7, START, AT), AT);
    const hour = { energyAt: AT + 60_000, firstHour };
    const { t, say, kept } = talking("sayHello", { ...hour, presence });
    t.time.now += 300_000;
    expect((await say("Bonjour")).body).toMatchObject({ quest: true });
    expect(kept()?.etat).toMatchObject({ firstHour, presence: { at: AT } });
  });
});
