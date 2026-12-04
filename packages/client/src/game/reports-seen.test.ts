import { describe, expect, it } from "vitest";
import { REPORTS_SEEN_KEY, readReportsSeen, saveReportsSeen } from "./reports-seen";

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
