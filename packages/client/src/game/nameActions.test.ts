import { createPlayer, humanCard, shownName, speciesOf, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, describe, expect, it } from "vitest";
import { nameActions } from "./nameActions";
import { forgetHiddenNames } from "./nameVeil";
import { createNameBook } from "./naming";
import { NAME_HELD_MS, named, ownName } from "./ownName";

const NOW = 5_000_000;
const born = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
const old = named(withCrowd(born, { cards: [humanCard(born)] }), "Vilain");
const latin = speciesOf(born).name;

function game(body: object) {
  let state: PlayerState = old;
  const own = ownName();
  own.take(state, "Vilain", NOW);
  const actions = nameActions(
    own,
    () => state,
    (next) => {
      state = next;
    },
  );
  const reply = { status: "done", name: null, nextAt: null, ...body };
  const book = createNameBook(() => Promise.resolve(Response.json(reply)), {
    ...actions,
    getState: () => state,
  });
  return { book, own, shown: () => shownName(state) };
}

afterEach(forgetHiddenNames);

describe("son nom vient d'être retiré", () => {
  it("il quitte l'écran dès la lecture, et une foule en retard ne le ramène pas", async () => {
    const t = game({ withdrawn: true });
    expect(t.shown()).toBe("Vilain");
    await t.book.look();
    expect(t.shown()).toBe(latin);
    expect(shownName(t.own.keep(old))).toBe(latin);
    expect(shownName(t.own.keep({ ...old, now: NOW + NAME_HELD_MS }))).toBe(latin);
  });

  it("puis le serveur reprend la main : un nom choisi sur un autre appareil se voit", async () => {
    const t = game({ withdrawn: true });
    await t.book.look();
    const elsewhere = { ...named(old, "Nacre"), now: NOW + NAME_HELD_MS + 1 };
    expect(shownName(t.own.keep(elsewhere))).toBe("Nacre");
  });
});
