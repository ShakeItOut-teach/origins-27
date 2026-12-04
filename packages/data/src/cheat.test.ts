import { describe, expect, it } from "vitest";
import {
  CHEAT,
  CHEAT_REPORT_ACCOUNTS,
  CheatSchema,
  CheatViewReadSchema,
  CheatViewSchema,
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
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30 };
    expect(CheatSchema.safeParse({ ...ok, reportDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, reportDays: 31 }).success).toBe(false);
  });

  it("refuse une durée nulle, plus longue que 30 jours, ou un champ inconnu", () => {
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30 };
    expect(CheatSchema.safeParse(ok).success).toBe(true);
    expect(CheatSchema.safeParse({ ...ok, markDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, markDays: 31 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, markDays: 1.5 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, extra: 1 }).success).toBe(false);
  });

  it("refuse une fenêtre ou un seuil de pillages hors bornes", () => {
    const ok = { markDays: 30, windowDays: 7, minRaids: 3, reportDays: 30 };
    expect(CheatSchema.safeParse({ ...ok, windowDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, windowDays: 31 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, minRaids: 1 }).success).toBe(false);
    expect(CheatSchema.safeParse({ ...ok, minRaids: 2.5 }).success).toBe(false);
  });
});

describe("ce que voit le gardien", () => {
  const compte = {
    nom: "Amibe",
    palier: 4,
    zone: 1,
    place: 12,
    monde: 1,
    visiteur: true,
    role: "profite",
    pillages: 3,
  };
  const vue = {
    signalements: [{ id: 1, sorte: "meme_ip_pillages", creeLe: 1, comptes: [compte] }],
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

  it("relu par le client, un champ en plus est écarté, à chaque niveau, sans refuser la vue", () => {
    const avecMarque = { ...compte, marque: "a".repeat(64) };
    const plus = {
      ...vue,
      email: "x@y.z",
      signalements: [{ ...vue.signalements[0], neuf: 1, comptes: [avecMarque] }],
    };
    const lu = CheatViewReadSchema.safeParse(plus);
    expect(lu.success && lu.data).toEqual(vue);
    expect(CheatViewReadSchema.safeParse({ signalements: [] }).success).toBe(false);
    const plein = {
      ...vue,
      signalements: [
        {
          ...vue.signalements[0],
          comptes: Array.from({ length: CHEAT_REPORT_ACCOUNTS + 1 }, () => compte),
        },
      ],
    };
    expect(CheatViewReadSchema.safeParse(plein).success).toBe(false);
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
});
