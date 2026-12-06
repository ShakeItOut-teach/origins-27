import { describe, expect, it } from "vitest";
import { leavePlace, placeKey, scrollMemory, spotAt, touchOf } from "./placeScroll";
import type { ScrollPage, Spots } from "./placeScroll";

/**
 * Où l'on en était dans chaque page (ADR 0066) : chaque page rouvre à la hauteur où on l'avait
 * laissée quand on y revient par ses onglets ; la cellule rouvre toujours en haut.
 */
describe("le nom d'une page", () => {
  it("dit l'onglet et la rubrique ; deux rubriques d'un même onglet sont deux pages", () => {
    expect(placeKey({ tab: "evolve", rubric: "troops" })).toBe("evolve/troops");
    expect(placeKey({ tab: "evolve", rubric: "genes" })).not.toBe(
      placeKey({ tab: "evolve", rubric: "troops" }),
    );
    expect(placeKey({ tab: "cell", rubric: null })).toBe("cell/");
  });
});

describe("retenir où l'on en était", () => {
  const none: Spots = new Map();

  it("une page jamais lue s'ouvre en haut", () => {
    expect(spotAt(none, "evolve/troops")).toBe(0);
  });

  it("chaque page garde sa hauteur, la dernière lecture l'emporte", () => {
    const first = leavePlace(none, "evolve/troops", 640);
    const both = leavePlace(first, "quests/daily", 300);
    const again = leavePlace(both, "evolve/troops", 120);
    expect(spotAt(again, "evolve/troops")).toBe(120);
    expect(spotAt(again, "quests/daily")).toBe(300);
    expect(spotAt(first, "evolve/troops")).toBe(640);
  });

  it("la cellule rouvre toujours en haut : elle n'est jamais cachée", () => {
    expect(leavePlace(none, "cell/", 500)).toBe(none);
    expect(spotAt(new Map([["cell/", 500]]), "cell/")).toBe(0);
  });

  it("une hauteur abîmée (négative, à virgule) est remise d'aplomb", () => {
    expect(spotAt(leavePlace(none, "rivals/rivals", -40), "rivals/rivals")).toBe(0);
    expect(spotAt(leavePlace(none, "rivals/rivals", 212.6), "rivals/rivals")).toBe(213);
  });
});

/** Un élément touché : dans un onglet (ouvert ou non), ou ailleurs. */
function target(tab: "open" | "closed" | null) {
  return {
    closest: (selector: string) =>
      tab === null || selector !== '[role="tab"]'
        ? null
        : {
            getAttribute: (name: string) =>
              name === "aria-selected" && tab === "open" ? "true" : "false",
          },
  };
}

describe("ce que le joueur touche", () => {
  it("un onglet, l'onglet déjà ouvert, ou autre chose", () => {
    expect(touchOf(target("closed"))).toBe("tab");
    expect(touchOf(target("open"))).toBe("current");
    expect(touchOf(target(null))).toBe("other");
    expect(touchOf(null)).toBe("other");
    expect(touchOf({ closest: 3 })).toBe("other");
  });
});

/** Une fausse page : sa hauteur se règle, le défilement s'arrête au bas de la page. */
function fakePage() {
  const listeners = new Map<string, Set<(event: { readonly target: unknown }) => void>>();
  const state = { y: 0, bottom: 2000, notes: 0 };
  const page: ScrollPage = {
    get scrollY() {
      return state.y;
    },
    scrollTo: (_x, y) => {
      state.y = Math.max(0, Math.min(y, state.bottom));
    },
    addEventListener: (type, listener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
  };
  const fire = (type: string, touched: unknown = null): void => {
    for (const listener of listeners.get(type) ?? []) listener({ target: touched });
  };
  /** Le joueur fait défiler la page jusqu'à cette hauteur. */
  const scroll = (y: number): void => {
    page.scrollTo(0, y);
    fire("scroll");
  };
  /** Le joueur touche un onglet ou une rubrique (fermé) : le doigt se pose, puis le clic. */
  const tapTab = (): void => {
    fire("pointerdown", target("closed"));
    fire("click", target("closed"));
  };
  const memory = scrollMemory(page, () => {
    state.notes += 1;
  });
  const count = (): number => [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
  return { state, page, fire, scroll, tapTab, memory, count };
}

describe("la mémoire des hauteurs, dans la page", () => {
  it("page laissée à 400, une autre, puis retour par l'onglet : elle rouvre à 400, comptée une fois", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    tapTab();
    memory.open("quests/daily");
    expect(state.y).toBe(0);
    tapTab();
    memory.open("evolve/genes");
    expect(state.y).toBe(400);
    expect(state.notes).toBe(1);
  });

  it("la hauteur retenue est la dernière lue, pas celle du navigateur au changement", () => {
    const { state, scroll, fire, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    fire("pointerdown", target("closed"));
    // La nouvelle page, plus courte, est déjà posée : le navigateur dit 0.
    state.y = 0;
    memory.open("quests/daily");
    fire("pointerdown", target("closed"));
    memory.open("evolve/genes");
    expect(state.y).toBe(400);
  });

  it("la cellule rouvre en haut, sans compte", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("cell/");
    scroll(300);
    tapTab();
    memory.open("evolve/genes");
    tapTab();
    memory.open("cell/");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("une page jamais lue s'ouvre en haut, sans compte", () => {
    const { state, tapTab, memory } = fakePage();
    memory.open("cell/");
    tapTab();
    memory.open("rivals/reports");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("« Me montrer » ou un bandeau (pas un onglet) ouvre en haut", () => {
    const { state, scroll, fire, tapTab, memory } = fakePage();
    memory.open("map/events");
    scroll(500);
    tapTab();
    memory.open("cell/");
    fire("pointerdown", target(null));
    fire("click", target(null));
    memory.open("map/events");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("retoucher l'onglet déjà ouvert remonte en haut", () => {
    const { state, scroll, fire, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    fire("pointerdown", target("open"));
    fire("click", target("open"));
    expect(state.y).toBe(0);
  });

  it("une page encore courte est redescendue quand elle grandit, et comptée à ce moment", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab();
    memory.open("cell/");
    state.bottom = 200; // le musée se remplit après coup
    tapTab();
    memory.open("ranking/museum");
    expect(state.y).toBe(200);
    expect(state.notes).toBe(0);
    state.bottom = 2000;
    memory.grew();
    expect(state.y).toBe(900);
    expect(state.notes).toBe(1);
  });

  it("une hauteur pas encore atteinte reste retenue si l'on repart par un onglet", () => {
    const { state, scroll, tapTab, fire, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab();
    memory.open("cell/");
    state.bottom = 200;
    tapTab();
    memory.open("ranking/museum");
    fire("scroll"); // le navigateur s'est arrêté à 200 : ce n'est pas une lecture du joueur
    tapTab();
    memory.open("cell/");
    state.bottom = 2000;
    tapTab();
    memory.open("ranking/museum");
    expect(state.y).toBe(900);
  });

  it("toucher la page reprend la main : la hauteur demandée est abandonnée", () => {
    const { state, scroll, tapTab, fire, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab();
    memory.open("cell/");
    state.bottom = 200;
    tapTab();
    memory.open("ranking/museum");
    fire("pointerdown", target(null));
    state.bottom = 2000;
    memory.grew();
    expect(state.y).toBe(200);
  });

  it("après l'arrêt, plus aucun écouteur n'est actif", () => {
    const { count, memory } = fakePage();
    expect(count()).toBe(4);
    memory.stop();
    expect(count()).toBe(0);
  });
});
