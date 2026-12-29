import { CHEAT, FRIENDS, ORDER_RECEIPTS, PLAYER_NAME, VISITORS } from "@o27/data";
import { NAME_REPORTS } from "@o27/data/name-reports";
import { RHYTHM } from "@o27/data/rhythm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MUSIC_LICENCE_URL, MUSIC_SOURCE_URL } from "../game/config";
import { LegalPanel } from "./LegalPanel";

/**
 * La page de confidentialité dit au joueur que le jeu garde une marque brouillée de son adresse
 * IP, et combien de temps (tâche R-142b, ADR 0054, section 5) : la durée lue dans data, jamais
 * un « {days} » resté tel quel.
 */
describe("la page de confidentialité", () => {
  it("en français, la partie « Contre la triche » dit la durée de garde", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "fr" }));
    expect(html).toContain(">Contre la triche</h3>");
    expect(html).toContain("marque brouillée de votre adresse IP");
    expect(html).toContain(`au bout de ${String(CHEAT.markDays)} jours`);
    expect(html).not.toContain("{days}");
  });

  it("en anglais aussi", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "en" }));
    expect(html).toContain(">Against cheating</h3>");
    expect(html).toContain(`${String(CHEAT.markDays)} days`);
    expect(html).not.toContain("{days}");
  });

  it("dit le résumé du rythme de jeu : quoi, pourquoi, combien de temps (ADR 0257)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(RHYTHM.keepDays);
    expect(fr).toContain("Pour apprendre à repérer les robots qui jouent seuls");
    expect(fr).toContain("la plus longue pause");
    expect(fr).toContain("Ce résumé ne dit pas à quelle heure vous jouez. Il ne punit personne.");
    expect(fr).toContain(`Il est effacé au bout de ${days} jours, ou avec votre compte.`);
    expect(fr).not.toMatch(/nombre d’actions|pour l’instant/);
    expect(en).toContain("To learn to spot bots that play on their own");
    expect(en).toContain("the longest break");
    expect(en).toContain("This summary does not say what time you play. It punishes no one.");
    expect(en).toContain(`It is deleted after ${days} days, or with your account.`);
    expect(en).not.toMatch(/number of actions|for now/);
    for (const html of [fr, en]) {
      expect(html).not.toContain("{rhythmDays}");
    }
  });

  it("dit que le détail des actions part, quand, et que sans visite il attend (ADR 0267)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(ORDER_RECEIPTS.keepDays);
    expect(fr).toContain(
      `Le détail de vos actions, avec l’heure de chacune, est effacé au bout de ${days} jours.`,
    );
    expect(en).toContain(
      `The detail of your actions, with the time of each one, is deleted after ${days} days.`,
    );
    expect(fr).toContain("Le jeu fait ces effacements après la visite d’un joueur");
    expect(fr).toContain("tant que personne ne vient, ils attendent.");
    expect(en).toContain(
      "The game does these deletions after a player’s visit: as long as nobody comes, they wait.",
    );
    for (const html of [fr, en]) {
      expect(html).not.toContain("{actionDays}");
      expect(html).not.toMatch(/gardée avec votre partie|kept with your game/);
    }
  });

  it("dit tout ce qu'une ligne par jour de présence garde, heures comprises, et jusqu'à quand", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    expect(fr).toContain("une ligne par jour où vous venez");
    expect(fr).toContain("la première et la dernière heure où vous êtes là");
    expect(fr).toContain("Ces lignes restent tant que votre compte existe.");
    expect(en).toContain("one line for each day you come");
    expect(en).toContain("the first and the last time you are there");
    expect(en).toContain("These lines stay as long as your account exists.");
  });

  it("dit ce que le lien d'ami garde, combien de temps, et la triche entre amis (ADR 0216)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(FRIENDS.newsKeepDays);
    expect(fr).toContain(
      "Le code de votre lien d’ami, dès que vous ouvrez l’onglet Amis ou la fiche d’un autre joueur. Si vous avez des amis",
    );
    expect(en).toContain(
      "The code of your friend link, as soon as you open the Friends tab or another player’s sheet. If you have friends",
    );
    expect(fr).toContain("Votre courriel, seulement si vous le donnez");
    expect(fr).not.toContain("e-mail");
    expect(fr).toContain(`leurs nouvelles pendant ${days} jours`);
    expect(en).toContain(`their news for ${days} days`);
    expect(fr).toContain(
      "Entre amis, piller toujours dans le même sens est de la triche pour les deux",
    );
    expect(en).toContain(
      "Between friends, always raiding in the same direction is cheating for both",
    );
    expect(fr).toContain("À la même adresse internet, un compte qui en nourrit un autre");
    for (const html of [fr, en]) expect(html).not.toContain("{newsDays}");
  });

  it("dit combien de temps les demandes d'ami sont gardées (ADR 0226)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(FRIENDS.askDays);
    expect(fr).toContain(`Vos demandes d’ami, envoyées et reçues, pendant ${days} jours.`);
    expect(en).toContain(`Your friend requests, sent and received, for ${days} days.`);
  });

  it("dit ce que devient le nom choisi, avec les durées du serveur (ADR 0228)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const { formerDays, visitorDays, formerShown } = PLAYER_NAME;
    expect(formerShown).toBe(2);
    expect(fr).toContain("deux noms précédents");
    expect(en).toContain("two previous names");
    for (const word of ["Vos messages", "vos renforts", "attaques", "espionnages", "vous a masqué"])
      expect(fr).toContain(word);
    for (const word of ["Your messages", "your reinforcements", "attacks", "spying", "who hid you"])
      expect(en).toContain(word);
    expect(fr).toContain(`${String(formerDays)} jours`);
    expect(fr).toContain(`${String(visitorDays)} jours`);
    expect(fr).toContain("gardent le nom que vous portiez ce jour-là");
    expect(en).toContain(`${String(formerDays)} days`);
    expect(en).toContain(`${String(visitorDays)} days`);
    expect(en).toContain("keep the name you had that day");
    for (const html of [fr, en]) expect(html).not.toMatch(/\{name[A-Za-z]*\}/);
  });

  it("dit combien de temps un nom signalé est gardé, et ce qui reste d'un nom retiré (ADR 0230)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(NAME_REPORTS.keepDays);
    expect(fr).toContain(
      `gardé tant qu’il porte ce nom, même écrit autrement, puis ${days} jours au plus`,
    );
    expect(fr).toContain(
      `avec le compte qui portait ce nom, ${days} jours au plus après sa décision`,
    );
    expect(fr).toContain("il ne reste qu’une empreinte brouillée du nom");
    expect(en).toContain(
      `as long as they have that name, even spelled differently, then ${days} days at most`,
    );
    expect(en).toContain(
      `with the account that had the name, for ${days} days at most after the decision`,
    );
    expect(en).toContain("only a scrambled mark of the name remains");
    for (const html of [fr, en]) expect(html).not.toContain("{reportDays}");
  });

  it("dit quand part un compte qui n'a jamais joué, avec la durée de la purge (ADR 0214)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(VISITORS.keepDays);
    expect(fr).toContain(`ne commence aucune partie est effacé après ${days} jours sans visite`);
    expect(en).toContain(`never starts a game is deleted after ${days} days without a visit`);
  });

  it("le crédit de la musique y est, dans les deux langues", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(createElement(LegalPanel, { lang }));
      for (const said of ["Underwater Exploration", "tcarisland", "CC BY 4.0"])
        expect(html).toContain(said);
      expect(html).toContain(`href="${MUSIC_SOURCE_URL}"`);
      expect(html).toContain(`href="${MUSIC_LICENCE_URL}"`);
    }
  });

  it("le lien Discord porte noopener noreferrer (F-20)", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "fr" }));
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
