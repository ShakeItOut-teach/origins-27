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

  it("dit que la liste des actions part, ce qui reste plus longtemps, et que sans visite l'effacement attend (ADR 0267)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    const days = String(ORDER_RECEIPTS.keepDays);
    expect(fr).toContain(
      `La liste de vos actions, avec l’heure et le résultat de chacune, est effacée au bout de ${days} jours. Vos attaques, vos renforts et vos espionnages restent plus longtemps, avec leur heure\u00A0: ils partent au plus tard avec votre compte.`,
    );
    expect(en).toContain(
      `The list of your actions, with the time and the result of each one, is deleted after ${days} days. Your attacks, your reinforcements and your spying stay longer, with their time: they go with your account at the latest.`,
    );
    expect(fr).toContain("le jeu tire de cette liste un résumé par jour joué");
    expect(en).toContain("the game draws one summary from this list for each day played");
    expect(fr).toContain(
      "Une fois ces délais passés, l’effacement se fait après une visite dans le jeu, la vôtre ou une autre\u00A0: tant que personne ne vient, il attend.",
    );
    expect(en).toContain(
      "Once these times are up, the deletion happens after a visit to the game, yours or another: as long as nobody comes, it waits.",
    );
    for (const html of [fr, en]) {
      expect(html).not.toContain("{actionDays}");
      expect(html).not.toMatch(/gardée avec votre partie|kept with your game/);
      expect(html).not.toMatch(/détail de vos actions|detail of your actions/);
      expect(html).not.toMatch(/ces effacements|these deletions/);
    }
  });

  it("dit tout ce que gardent la ligne d'un jour et celle de la première visite, et jusqu'à quand", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) =>
      renderToStaticMarkup(createElement(LegalPanel, { lang })),
    );
    expect(fr).toContain(
      "une ligne par jour où vous venez\u00A0: la première et la dernière heure où vous êtes là, le nombre de visites et d’actions, le temps passé, où en est votre partie, la sorte d’appareil, la langue, et si le jeu est installé.",
    );
    expect(fr).toContain(
      "votre toute première visite\u00A0: sa date et son heure, la sorte d’appareil, la langue, et le lien ou le site d’où vous venez. Ces lignes restent tant que votre compte existe.",
    );
    expect(en).toContain(
      "one line for each day you come: the time of day when you are first there and last there, the number of visits and actions, the time spent, how far your game has gone, the kind of device, the language, and whether the game is installed.",
    );
    expect(en).toContain(
      "your very first visit: its date and time, the kind of device, the language, and the link or site you came from. These lines stay as long as your account exists.",
    );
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
