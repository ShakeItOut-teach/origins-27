// L'écran du tournoi des APEX (ADR 0111 ; spécification du tournoi, partie 3, point 3) : ce que
// lit le joueur, APEX ou non, pendant que le monde se compte, et une rencontre ouverte.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readTournamentReply } from "../game/tournament";
import type { TournamentReply } from "../game/tournament";
import { COUNTED_PAYLOAD, NOT_APEX_PAYLOAD } from "../game/tournament.fixture";
import { meetingLines } from "../game/tournament-text";
import { formatCount, translate } from "../game/text";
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
    expect(text).toContain("Spécimen\u00A042 Ptérosaure Gagnée 2–1");
    expect(text).not.toContain("Ostra minor");
    expect(words(world(COUNTED_PAYLOAD, "en"))).toContain("Specimen\u00A042");
    expect(html.match(/data-testid="tournament-standing"/g)).toHaveLength(5);
    // La ligne du joueur dit « Vous », pas seulement sa graisse (G-57).
    expect(html).toContain("tournament-row is-apex is-me");
    expect(text).toContain("Ankylosaure · Les Abyssaux");
    expect(text).toContain("Ptérosaure · Organisme de l’océan");
    expect(text).toContain("Stégosaure · Sans alliance");
    expect(text).toContain("leurs points ne comptent pour aucune alliance");
  });

  it("chaque APEX : sa planche en grand, son icône d'unité dans une liste (ADR 0116)", () => {
    const html = world(COUNTED_PAYLOAD);
    // Le meilleur APEX et le joueur, en grand.
    expect(html.match(/class="apex-engraving"/g)).toHaveLength(2);
    // Les deux APEX de l'alliance gagnante, les quatre rencontres, les cinq lignes du classement,
    // et l'APEX du joueur entré au tournoi : en unité, à la taille d'une cellule fille dans une
    // liste (24 px, G-05).
    expect(html.match(/apex-unit is-24/g)).toHaveLength(2 + 4 + 5 + 1);
    expect(html).toContain('data-apex-unit="stegosaur"');
    expect(html).toContain('src="/apex/icon/stegosaur.webp"');
    // L'image se tait : le nom de la lignée est écrit à côté.
    expect(html).not.toMatch(/<img(?![^>]*alt="")/);
  });

  it("ce qui est entré au tournoi, figé : l'APEX en unité, le héros, les cellules filles réduites", () => {
    const html = world(COUNTED_PAYLOAD);
    const block = html.slice(html.indexOf('data-testid="tournament-army"'));
    const text = words(block.slice(0, block.indexOf("</section>")));
    expect(text).toContain("Ce qui est entré au tournoi");
    expect(text).toContain("Tel que c’était à la fermeture.");
    expect(text).toContain("Ankylosaure APEX");
    expect(text).toContain("Mégalodon Votre héros");
    expect(text).toContain(`${translate("fr", "troop.hunter.name")} ${formatCount(1_200, "fr")}`);
    expect(text).toContain(`${translate("fr", "troop.rotifer.name")} 120`);
    // ADR 0116 : à côté d'un APEX, les cellules filles deux fois plus petites ; lui, en unité.
    expect(block).toContain('data-apex-unit="ankylosaur"');
    expect(block.match(/troop-glyph is-24 is-still [^"]*is-small/g)).toHaveLength(4);
    expect(block).toContain('data-testid="tournament-army-hero"');
    expect(block).toMatch(/hero-medal[\s\S]*heros-megalodon/);
  });

  it("sans héros, sa ligne n'existe pas ; une entrée ancienne ne dit pas son nom", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const alone = world({
      status: "done",
      tournament: { ...tournament, army: { ...tournament.army, hero: null } },
    });
    expect(alone).toContain('data-testid="tournament-army"');
    expect(alone).not.toContain("Votre héros");
    const old = world({
      status: "done",
      tournament: { ...tournament, army: { ...tournament.army, hero: { id: null } } },
    });
    expect(words(old)).toContain("Votre héros");
    expect(words(old)).not.toContain("Mégalodon");
  });

  it("un joueur qui n'est pas APEX voit le tournoi, sans rencontre à lui", () => {
    const html = world(NOT_APEX_PAYLOAD);
    const text = words(html);
    expect(text).toContain("Votre lignée n’a pas pris pied sur la terre ferme");
    expect(html).not.toContain('data-testid="tournament-meeting"');
    expect(html).not.toContain('data-testid="tournament-army"');
    expect(html).not.toContain("is-me");
    expect(html.match(/data-testid="tournament-standing"/g)).toHaveLength(5);
  });

  it("en anglais aussi", () => {
    const text = words(world(COUNTED_PAYLOAD, "en"));
    expect(text).toContain("Winning alliance");
    expect(text).toContain("3rd of 5 · 5 points · 2 meetings won");
    expect(text).toContain("Won 2–1");
  });

  it("le Hall of Fame vient du serveur : sans lui, pas de rubrique, le reste se lit", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const html = world({ status: "done", tournament: { ...tournament, hallOfFame: null } });
    expect(html).not.toContain('data-testid="fame-world"');
    expect(words(html)).not.toContain("Hall of Fame");
    expect(html.match(/data-testid="tournament-standing"/g)).toHaveLength(5);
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
  const detail = (opponent: number, payload: unknown = COUNTED_PAYLOAD): string => {
    const line = meetingLines(counted(payload)).find((one) => one.meeting.opponent === opponent);
    if (line === undefined) throw new Error("une rencontre attendue");
    return renderToStaticMarkup(
      createElement(MeetingDetail, {
        t: (key) => translate("fr", key),
        lang: "fr",
        line,
        mine: "ankylosaur",
        id: "d",
      }),
    );
  };

  it("les deux combats, ce que valent les cellules filles restantes, et à qui va chaque point", () => {
    const html = detail(9);
    expect(html).toContain('src="/apex/ankylosaur.webp"');
    expect(html).toContain('src="/apex/stegosaur.webp"');
    expect(html.match(/tournament-point is-won/g)).toHaveLength(2);
    expect(html.match(/tournament-point is-lost/g)).toHaveLength(1);
    // Les nombres s'écrivent comme partout dans le jeu, l'espace des milliers compris.
    expect(html).toContain("12 000");
    expect(html).toContain("6 400");
    // Le troisième point est celui que le serveur a donné, avec sa raison.
    expect(words(html)).toContain(
      "1 point pour vous À valeur égale, le point va au premier sorti des eaux.",
    );
  });

  it("la raison du troisième point : rien de plus quand ce qui reste vaut plus, sinon elle se dit", () => {
    expect(words(detail(41))).not.toContain("À valeur égale");
    const tournament = COUNTED_PAYLOAD.tournament;
    const bySlot = {
      ...tournament,
      meetings: tournament.meetings.map((meeting) =>
        meeting.opponent === 9 ? { ...meeting, third: { mine: false, by: "slot" } } : meeting,
      ),
    };
    const text = words(detail(9, { status: "done", tournament: bySlot }));
    expect(text).toContain("1 point pour Pinna solitaria");
    expect(text).toContain("la plus petite place dans l’océan");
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
