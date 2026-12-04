import { describe, expect, it } from "vitest";
import {
  CHEAT,
  CHEAT_REPORT_ACCOUNTS,
  CheatJudgmentSchema,
  CheatSchema,
  CheatViewReadSchema,
  CheatViewSchema,
  SanctionNoticeSchema,
} from "./index";

describe("la lutte contre la triche", () => {
  it("la marque de l'IP est gardée 30 jours, comme l'a décidé le propriétaire (ADR 0054)", () => {
    expect(CHEAT.markDays).toBe(30);
  });

  it("« un seul profite » : 3 pillages sur 7 jours, la proposition de départ", () => {
    expect(CHEAT.windowDays).toBe(7);
    expect(CHEAT.minRaids).toBe(3);
  });

  it("un signalement est gardé 30 jours après la fin de sa saison", () => {
    expect(CHEAT.reportDays).toBe(30);
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30, friendsGapPercent: 20 };
    expect(CheatSchema.safeParse({ ...ok, reportDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, reportDays: 31 }).success).toBe(false);
  });

  it("refuse une durée nulle, plus longue que 30 jours, ou un champ inconnu", () => {
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30, friendsGapPercent: 20 };
    expect(CheatSchema.safeParse(ok).success).toBe(true);
    expect(CheatSchema.safeParse({ ...ok, markDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, markDays: 31 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, markDays: 1.5 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, extra: 1 }).success).toBe(false);
  });

  it("des amis qui jouent ensemble : 20 % d'écart, comme l'a écrit le propriétaire (ADR 0061)", () => {
    expect(CHEAT.friendsGapPercent).toBe(20);
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30, friendsGapPercent: 20 };
    expect(CheatSchema.safeParse({ ...ok, friendsGapPercent: -1 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, friendsGapPercent: 101 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, friendsGapPercent: 2.5 }).success).toBe(false);
  });

  it("refuse une fenêtre ou un seuil de pillages hors bornes", () => {
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30, friendsGapPercent: 20 };
    expect(CheatSchema.safeParse({ ...ok, windowDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, windowDays: 31 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, minRaids: 1 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, minRaids: 2.5 }).success).toBe(false);
  });
});

describe("ce que voit le gardien", () => {
  const compte = {
    numero: 41,
    nom: "Amibe",
    palier: 4,
    zone: 1,
    place: 12,
    monde: 1,
    visiteur: true,
    role: "profite",
    pillages: 3,
    pris: 15,
    subi: 0,
    tricheurPossible: true,
  };
  const sanction = {
    id: 3,
    nom: null,
    sorte: "avertissement",
    role: "tricheur",
    etat: "en_cours",
    par: "jeu",
    creeLe: 1,
    vue: false,
  };
  const vue = {
    signalements: [{ id: 1, sorte: "meme_ip_pillages", creeLe: 1, comptes: [compte] }],
    sanctions: [sanction],
    mesures: { ecartes: 1, juges: 2, avertissements: 1, parLeJeu: 1, vues: 0 },
    marquesDuJour: 1,
  };

  it("accepte un signalement complet", () => {
    expect(CheatViewSchema.safeParse(vue).success).toBe(true);
  });

  it("refuse un champ en plus (une adresse, une marque, un e-mail n'ont pas de place)", () => {
    const avecMarque = { ...compte, marque: "a".repeat(64) };
    const refuse = { ...vue, signalements: [{ ...vue.signalements[0], comptes: [avecMarque] }] };
    expect(CheatViewSchema.safeParse(refuse).success).toBe(false);
    expect(CheatViewSchema.safeParse({ ...vue, email: "x@y.z" }).success).toBe(false);
  });

  it("21 comptes au plus par signalement, la borne de la base", () => {
    expect(CHEAT_REPORT_ACCOUNTS).toBe(21);
    const plein = (n: number) => ({
      ...vue,
      signalements: [{ ...vue.signalements[0], comptes: Array.from({ length: n }, () => compte) }],
    });
    expect(CheatViewSchema.safeParse(plein(CHEAT_REPORT_ACCOUNTS)).success).toBe(true);
    expect(CheatViewSchema.safeParse(plein(CHEAT_REPORT_ACCOUNTS + 1)).success).toBe(false);
  });

  it("refuse une sorte ou un rôle inconnus", () => {
    const sorte = { ...vue, signalements: [{ ...vue.signalements[0], sorte: "autre" }] };
    expect(CheatViewSchema.safeParse(sorte).success).toBe(false);
    const role = {
      ...vue,
      signalements: [{ ...vue.signalements[0], comptes: [{ ...compte, role: "x" }] }],
    };
    expect(CheatViewSchema.safeParse(role).success).toBe(false);
  });

  it("refuse une sanction d'une sorte qui n'existe pas encore, ou plus de 50 sanctions", () => {
    const banni = { ...vue, sanctions: [{ ...sanction, sorte: "bannissement" }] };
    expect(CheatViewSchema.safeParse(banni).success).toBe(false);
    const trop = { ...vue, sanctions: Array.from({ length: 51 }, () => sanction) };
    expect(CheatViewSchema.safeParse(trop).success).toBe(false);
  });

  it("relu par le client, un champ en plus est écarté, à chaque niveau, sans refuser la vue", () => {
    const { numero, pris, subi, tricheurPossible, ...connu } = compte;
    expect([numero, pris, subi, tricheurPossible]).toEqual([41, 15, 0, true]);
    const lecture = {
      signalements: [{ ...vue.signalements[0], comptes: [connu] }],
      marquesDuJour: vue.marquesDuJour,
    };
    const plus = {
      ...lecture,
      email: "x@y.z",
      signalements: [
        { ...lecture.signalements[0], neuf: 1, comptes: [{ ...connu, marque: "a".repeat(64) }] },
      ],
    };
    const lu = CheatViewReadSchema.safeParse(plus);
    expect(lu.success && lu.data).toEqual(lecture);
    expect(CheatViewReadSchema.safeParse({ signalements: [] }).success).toBe(false);
    const plein = {
      ...lecture,
      signalements: [
        {
          ...lecture.signalements[0],
          comptes: Array.from({ length: CHEAT_REPORT_ACCOUNTS + 1 }, () => connu),
        },
      ],
    };
    expect(CheatViewReadSchema.safeParse(plein).success).toBe(false);
  });

  it("le client écarte un champ nouveau au lieu de cacher l'onglet ; le serveur le refuse", () => {
    const plusRecent = {
      ...vue,
      nouveau: 1,
      signalements: [{ ...vue.signalements[0], comptes: [{ ...compte, puissance: 9 }] }],
      sanctions: [{ ...sanction, nouveau: true }],
    };
    expect(CheatViewSchema.safeParse(plusRecent).success).toBe(false);
    // Ce que le site d'aujourd'hui connaît : les champs de R-142c ; le reste est écarté.
    const connu = {
      nom: compte.nom,
      palier: compte.palier,
      zone: compte.zone,
      place: compte.place,
      monde: compte.monde,
      visiteur: compte.visiteur,
      role: compte.role,
      pillages: compte.pillages,
    };
    const attendu = {
      signalements: [{ ...vue.signalements[0], comptes: [connu] }],
      marquesDuJour: vue.marquesDuJour,
    };
    expect(CheatViewReadSchema.parse(plusRecent)).toEqual(attendu);
    expect(CheatViewReadSchema.parse(vue)).toEqual(attendu);
    // La réponse d'un serveur d'avant, sans les champs de R-142d, se lit tout autant.
    expect(CheatViewReadSchema.parse(attendu)).toEqual(attendu);
    // Souple sur les champs en trop seulement : une valeur qui ne va pas reste refusée.
    expect(CheatViewReadSchema.safeParse({ ...vue, marquesDuJour: -1 }).success).toBe(false);
  });
});

describe("« Triche » et la fenêtre du joueur", () => {
  it("un verdict par compte : tricheur, nourrissière ou pas concerné ; 21 comptes au plus", () => {
    const juger = {
      id: 7,
      comptes: [
        { numero: 41, verdict: "tricheur" },
        { numero: 42, verdict: "pas_concerne" },
      ],
    };
    expect(CheatJudgmentSchema.safeParse(juger).success).toBe(true);
    for (const autre of [
      { ...juger, comptes: [] },
      { ...juger, comptes: [{ numero: 41, verdict: "coupable" }] },
      { ...juger, comptes: [{ numero: 0, verdict: "tricheur" }] },
      // Un identifiant de compte n'a pas de place ici (règle B-18).
      {
        ...juger,
        comptes: [{ compte: "00000000-0000-4000-8000-000000000201", verdict: "tricheur" }],
      },
      { ...juger, id: 0 },
      { ...juger, en_plus: 1 },
      {
        ...juger,
        comptes: Array.from({ length: CHEAT_REPORT_ACCOUNTS + 1 }, () => juger.comptes[0]),
      },
    ]) {
      expect(CheatJudgmentSchema.safeParse(autre).success).toBe(false);
    }
  });

  it("la sanction à voir : un avertissement, rien d'autre", () => {
    expect(SanctionNoticeSchema.safeParse({ id: 3, sorte: "avertissement" }).success).toBe(true);
    expect(SanctionNoticeSchema.safeParse({ id: 3, sorte: "bannissement" }).success).toBe(false);
    expect(SanctionNoticeSchema.safeParse({ id: 3, sorte: "avertissement", x: 1 }).success).toBe(
      false,
    );
  });
});
