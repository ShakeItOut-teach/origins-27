// L'écran du tournoi des APEX (ADR 0111 ; spécification du tournoi, partie 3, point 3) : ce que
// lit le joueur, APEX ou non, pendant que le monde se compte, et une rencontre ouverte.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readTournamentReply } from "../game/tournament";
import type { TournamentReply } from "../game/tournament";
import { COUNTED_PAYLOAD, NOT_APEX_PAYLOAD } from "../game/tournament.fixture";
import { meetingLines } from "../game/tournament-text";
import { MeetingDetail } from "./TournamentMeetings";
import { TournamentSection, TournamentWaiting, TournamentWorld } from "./TournamentSection";

const words = (html: string): string =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/ +/g, " ");

const counted = (payload: unknown) => {
  const reply = readTournamentReply(payload);
  if (reply?.kind !== "counted") throw new Error("le monde devrait être compté");
  return reply;
};

const world = (payload: unknown, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(TournamentWorld, { lang, reply: counted(payload) }));

describe("le tournoi du monde, compté", () => {
  it("le Hall of Fame du monde, la ligne du joueur, ses rencontres, les alliances, le classement", () => {
    const html = world(COUNTED_PAYLOAD);
    const text = words(html);
    expect(text).toContain("Hall of Fame du monde 2");
    expect(text).toContain("Alliance gagnante Les Abyssaux 16 points · 2 APEX");
    expect(text).toContain("Meilleur APEX Velum gigas Tyrannosaure · 11 points");
    expect(text).toContain("Votre APEX Lepto viridis 3ᵉ sur 5 · 5 points · 2 rencontres gagnées");
    expect(html.match(/data-testid="tournament-meeting"/g)).toHaveLength(4);
    expect(text).toContain("Velum gigas Tyrannosaure Perdue 0–3");
    expect(text).toContain("Ostra minor Ptérosaure Gagnée 2–1");
    expect(html.match(/data-testid="tournament-standing"/g)).toHaveLength(5);
    // La ligne du joueur dit « Vous », pas seulement sa graisse (G-57).
    expect(html).toContain("tournament-row is-apex is-me");
    expect(text).toContain("Ankylosaure · Les Abyssaux");
    expect(text).toContain("Ptérosaure · Organisme de l’océan");
    expect(text).toContain("Stégosaure · Sans alliance");
    expect(text).toContain("leurs points ne comptent pour aucune alliance");
  });

  it("chaque APEX a la gravure de sa lignée : entière en grand, réduite à côté d'un nom", () => {
    const html = world(COUNTED_PAYLOAD);
    // Le meilleur APEX et le joueur, en grand.
    expect(html.match(/apex-engraving is-large/g)).toHaveLength(2);
    // Les deux APEX de l'alliance gagnante, les quatre rencontres, les cinq lignes du classement.
    expect(html.match(/apex-engraving is-small/g)).toHaveLength(2 + 4 + 5);
    expect(html).toContain('src="/apex/stegosaur.webp"');
    // L'image se tait : le nom de la lignée est écrit à côté.
    expect(html).not.toMatch(/<img(?![^>]*alt="")/);
  });

  it("un joueur qui n'est pas APEX voit le tournoi, sans rencontre à lui", () => {
    const html = world(NOT_APEX_PAYLOAD);
    const text = words(html);
    expect(text).toContain("Votre lignée n’a pas pris pied sur la terre ferme");
    expect(html).not.toContain('data-testid="tournament-meeting"');
    expect(html).not.toContain("is-me");
    expect(html.match(/data-testid="tournament-standing"/g)).toHaveLength(5);
  });

  it("en anglais aussi", () => {
    const text = words(world(COUNTED_PAYLOAD, "en"));
    expect(text).toContain("Winning alliance");
    expect(text).toContain("3rd of 5 · 5 points · 2 meetings won");
    expect(text).toContain("Won 2–1");
  });

  it("un monde sans APEX : pas de tournoi, une phrase le dit", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const html = world({
      status: "done",
      tournament: { ...tournament, standings: [], banners: [], me: null, meetings: [] },
    });
    expect(words(html)).toContain("Aucune lignée du monde 2 n’a pris pied sur la terre ferme");
  });
});

describe("une rencontre ouverte, combat par combat", () => {
  it("les deux combats, ce qui reste des cellules filles, et à qui va chaque point", () => {
    const lines = meetingLines(counted(COUNTED_PAYLOAD));
    const line = lines.find((one) => one.meeting.opponent === 9);
    if (line === undefined) throw new Error("une rencontre contre la place 9");
    const html = renderToStaticMarkup(
      createElement(MeetingDetail, {
        t: (key) => key,
        lang: "fr",
        line,
        mine: "ankylosaur",
        id: "d",
      }),
    );
    expect(html).toContain('src="/apex/ankylosaur.webp"');
    expect(html).toContain('src="/apex/stegosaur.webp"');
    expect(html.match(/tournament-point is-won/g)).toHaveLength(2);
    expect(html.match(/tournament-point is-lost/g)).toHaveLength(1);
    // Les nombres s'écrivent comme partout dans le jeu, l'espace des milliers compris.
    expect(html).toContain("12 000");
    expect(html).toContain("6 400");
    expect(html).toContain("tournament.thirdTie");
  });
});

describe("pendant que le monde se compte", () => {
  const wait = (view: { reply: TournamentReply | null; failed: boolean }): string =>
    words(renderToStaticMarkup(createElement(TournamentWaiting, { lang: "fr", view })));

  it("chaque attente a sa phrase ; une panne se dit", () => {
    expect(wait({ reply: null, failed: false })).toContain("Lecture du tournoi…");
    expect(wait({ reply: { kind: "waiting" }, failed: false })).toContain("Votre partie se fige.");
    expect(wait({ reply: { kind: "counting", world: 4 }, failed: false })).toContain(
      "Le tournoi du monde 4 se compte.",
    );
    expect(wait({ reply: null, failed: true })).toContain("Le serveur ne répond pas.");
    expect(wait({ reply: counted(COUNTED_PAYLOAD), failed: false }).trim()).toBe("");
  });

  it("sans serveur, le tournoi se lit en ligne", () => {
    const html = renderToStaticMarkup(
      createElement(TournamentSection, { lang: "fr", seed: 1, load: null }),
    );
    expect(words(html)).toContain("Le tournoi se lit en ligne.");
  });
});
