import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import {
  REPORTS_SEEN_KEY,
  freshReports,
  markReportsRead,
  readThrough,
  readReportsSeen,
  saveReportsSeen,
  useNewReports,
} from "./reports-seen";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

/** Un petit stockage en mémoire, comme celui du navigateur. */
function shelf(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    items,
  };
}

/** Un stockage plein ou bloqué : il refuse tout. */
const broken = {
  getItem: (): string | null => {
    throw new Error("bloqué");
  },
  setItem: (): void => {
    throw new Error("plein");
  },
};

describe("les rapports lus, gardés sur l'appareil", () => {
  it("absent : rien n'a été lu", () => {
    expect(readReportsSeen(shelf())).toBe(0);
  });

  it("ancien : un instant gardé par une version précédente se relit tel quel", () => {
    expect(readReportsSeen(shelf({ [REPORTS_SEEN_KEY]: "1764800000000" }))).toBe(1764800000000);
  });

  it("abîmé : on repart de zéro", () => {
    expect(readReportsSeen(shelf({ [REPORTS_SEEN_KEY]: "pas un nombre" }))).toBe(0);
    expect(readReportsSeen(shelf({ [REPORTS_SEEN_KEY]: "-5" }))).toBe(0);
    expect(readReportsSeen(shelf({ [REPORTS_SEEN_KEY]: "Infinity" }))).toBe(0);
  });

  it("garde l'instant écrit et le relit", () => {
    const storage = shelf();
    expect(saveReportsSeen(storage, 1764900000000)).toBe(true);
    expect(storage.items.get(REPORTS_SEEN_KEY)).toBe("1764900000000");
    expect(readReportsSeen(storage)).toBe(1764900000000);
  });

  it("stockage plein ou bloqué : rien ne casse", () => {
    expect(readReportsSeen(broken)).toBe(0);
    expect(saveReportsSeen(broken, 1764900000000)).toBe(false);
  });
});

describe("les rapports nouveaux, lus dans la rubrique Rapports", () => {
  const REPORTS = [{ at: 100 }, { at: 200 }, { at: 300 }];

  it("compte les rapports arrivés après le dernier vu", () => {
    expect(freshReports(REPORTS, 0)).toBe(3);
    expect(freshReports(REPORTS, 200)).toBe(1);
    expect(freshReports([], 0)).toBe(0);
  });

  it("rien de neuf : rien n'est écrit, même dans la rubrique", () => {
    const storage = shelf();
    expect(
      markReportsRead(storage, { reading: true, fresh: freshReports(REPORTS, 300), now: 400 }),
    ).toBeNull();
    expect(storage.items.size).toBe(0);
  });

  it("des rapports neufs, lus ailleurs : ils restent nouveaux", () => {
    const storage = shelf();
    expect(markReportsRead(storage, { reading: false, fresh: 2, now: 400 })).toBeNull();
    expect(storage.items.size).toBe(0);
  });

  it("des rapports neufs affichés dans la rubrique : l'instant est gardé, le compte retombe à 0", () => {
    const storage = shelf({ [REPORTS_SEEN_KEY]: "100" });
    const fresh = freshReports(REPORTS, readReportsSeen(storage));
    expect(fresh).toBe(2);
    const seen = markReportsRead(storage, { reading: true, fresh, now: 400 });
    expect(seen).toBe(400);
    expect(readReportsSeen(storage)).toBe(400);
    expect(freshReports(REPORTS, seen ?? 0)).toBe(0);
  });

  it("stockage bloqué pendant la lecture : rien ne casse, la pastille s'efface quand même", () => {
    expect(markReportsRead(broken, { reading: true, fresh: 1, now: 400 })).toBe(400);
  });
});

describe("les rapports lus sur une carte de combat", () => {
  const REPORTS = [
    { at: 400, kind: "hunt" },
    { at: 300, kind: "defense" },
    { at: 200, kind: "raid" },
    { at: 100, kind: "harvest" },
  ];

  it("le dernier vu avance sur les rapports montrés qui se suivent, du plus ancien au plus récent", () => {
    expect(readThrough(REPORTS, 100, (report) => report.at === 200 || report.at === 300)).toBe(300);
  });

  it("il s'arrête au premier rapport neuf qui n'a pas été montré : la pastille le garde", () => {
    expect(readThrough(REPORTS, 0, (report) => report.at === 200)).toBe(0);
    expect(readThrough(REPORTS, 100, (report) => report.at === 300)).toBe(100);
  });

  it("rien de montré : rien ne change", () => {
    expect(readThrough(REPORTS, 100, () => false)).toBe(100);
  });
});

describe("un combat lu sur sa carte, une récolte pas encore vue (ADR 0177)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  interface Row {
    readonly at: number;
    readonly kind: string;
  }
  const HARVEST: Row = { at: 100, kind: "harvest" };
  const BATTLE: Row = { at: 200, kind: "raid" };
  const FRESH: Row = { at: 300, kind: "raid" };

  function visit(reports: readonly Row[]) {
    const storage = shelf();
    vi.stubGlobal("window", { localStorage: storage });
    const read = (reading: boolean) => ({
      reading,
      now: 400,
      shown: (row: Row) => row === BATTLE,
    });
    const useVisit = (reading: boolean) => useNewReports(reports, read(reading));
    const live = mountLive<boolean>(useVisit, false);
    const now = () => live.tree() as ReturnType<typeof useNewReports<Row>>;
    return {
      storage,
      now,
      open: () => {
        live.set(true);
      },
    };
  }

  it("un combat lu sur sa carte n'a plus la marque, même après une récolte pas vue", () => {
    const { now, open } = visit([FRESH, BATTLE, HARVEST]);
    open();
    expect([HARVEST, BATTLE, FRESH].map((row) => now().isNew(row))).toEqual([true, false, true]);
  });

  it("la pastille ne compte pas un combat montré après une récolte pas vue", () => {
    const { storage, now, open } = visit([BATTLE, HARVEST]);
    expect(now().fresh).toBe(1);
    expect(storage.items.size).toBe(0);
    open();
    expect(now().fresh).toBe(0);
    expect(storage.items.get(REPORTS_SEEN_KEY)).toBe("400");
  });
});
