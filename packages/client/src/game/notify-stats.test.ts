import { describe, expect, it } from "vitest";
import { readNotifyStats } from "./notify-stats";

describe("la mesure des notifications", () => {
  it("une ligne par sorte, dans l'ordre de data, zéro là où rien n'est venu", () => {
    const stats = readNotifyStats({
      jours: [
        {
          sorte: "build",
          envoyees: 5,
          visites: "2",
          abonnements: 3,
          desabonnements: 1,
          perdues: 0,
          en_retard: 4,
        },
        { sorte: "inconnue", envoyees: 9 },
      ],
      abonnes: { build: 4, attack: 2 },
    });
    const zero = { sent: 0, visits: 0, subscribed: 0, unsubscribed: 0, lost: 0, late: 0 };
    expect(stats).toEqual([
      { kind: "attack", subscribers: 2, ...zero },
      { kind: "shield", subscribers: 0, ...zero },
      {
        kind: "build",
        subscribers: 4,
        sent: 5,
        visits: 2,
        subscribed: 3,
        unsubscribed: 1,
        lost: 0,
        late: 4,
      },
      { kind: "crisis", subscribers: 0, ...zero },
    ]);
  });

  it("rien si le serveur ne l'a pas donnée", () => {
    expect(readNotifyStats(undefined)).toBeNull();
    expect(readNotifyStats([])).toBeNull();
  });
});
