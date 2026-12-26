import { FRIEND_ARRIVALS } from "@o27/data";
import type * as React from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { INVITED_TEXT } from "../game/friendHost";
import type { AskFriends } from "../game/friendsBook";
import { friendsText } from "../game/friendsText";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { InvitedBy } from "./InvitedBy";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const host = { name: "Ragophe", portrait: null, hue: 210 };
const says =
  (answer: unknown): AskFriends =>
  () =>
    Promise.resolve(Response.json(answer));
async function shown(
  ask: AskFriends,
  arrival: (typeof FRIEND_ARRIVALS)[number],
  lang: "fr" | "en",
) {
  const live = mountLive(InvitedBy, { lang, invited: { code: "K7PM2Q", arrival }, ask });
  const before = live.tree();
  await answersIn();
  return { before, html: renderToStaticMarkup(live.tree() as ReactNode) };
}

describe("ce que voit l'ami qui arrive (planche 6, ADR 0216)", () => {
  it.each(FRIEND_ARRIVALS)("né « %s » : le nom de qui l'invite, puis sa ligne", async (arrival) => {
    for (const lang of ["fr", "en"] as const) {
      const { before, html } = await shown(says({ status: "done", host }), arrival, lang);
      expect(before).toBeNull();
      expect(html).toContain("<strong>Ragophe</strong>");
      expect(html).toContain(friendsText(lang, INVITED_TEXT[arrival]));
      expect(html).toContain("invited-face");
    }
  });

  it("une panne, ou un compte parti depuis : « Un ami », sans portrait, et l'arrivée continue", async () => {
    const down: AskFriends = () => Promise.reject(new Error("coupure"));
    for (const ask of [down, says({ status: "done", host: null }), says("abîmé")]) {
      const { html } = await shown(ask, "near", "fr");
      expect(html).toContain("<strong>Un ami</strong>");
      expect(html).not.toContain("invited-face");
    }
  });
});
