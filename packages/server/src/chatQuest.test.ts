import { DAY_MS, advance, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { saidIn } from "./chatWords";
import { MESSAGE, START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";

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
  t.db.answer("ecrire_message", () => "ok");
  t.db.answer("lire_messages", () => [MESSAGE]);
  t.db.answer("lire_masques", () => []);
  const say = (texte: string) => t.post("discussion", { texte });
  const kept = () => t.states.get(PLAYER);
  const moved = () => (kept()?.etat as PlayerState).quests?.items[0]?.progress;
  return { t, say, kept, moved };
}

describe("les quêtes de la discussion, par le serveur (ADR 0244)", () => {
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
});
