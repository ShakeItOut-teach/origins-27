import { describe, expect, it } from "vitest";
import { leavePlace, placeKey, scrollMemory, spotAt, touchOf } from "./placeScroll";
import type { ScrollPage, Spots } from "./placeScroll";

/**
 * Où l'on en était dans chaque page (ADR 0067) : chaque page rouvre à la hauteur où on l'avait
 * laissée quand on y revient par ses onglets ; la cellule rouvre toujours en haut.
 */
describe("le nom d'une page", () => {
  it("dit l'onglet et la rubrique ; deux rubriques d'un même onglet sont deux pages", () => {
    expect(placeKey({ tab: "cell", rubric: "troops" })).toBe("cell/troops");
    expect(placeKey({ tab: "cell", rubric: "genes" })).not.toBe(
      placeKey({ tab: "cell", rubric: "troops" }),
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

/** Un élément touché : un onglet ou une rubrique (ouvert ou non), un filtre d'une page, ou rien. */
function target(tab: "open" | "closed" | "filter" | null) {
  const selected = tab === "open" ? "true" : "false";
  return {
    closest: (selector: string) => {
      if (tab === null) return null;
      // Un filtre de page est un `role="tab"`, sans la marque des barres.
      if (tab === "filter" && selector !== '[role="tab"]') return null;
      return { getAttribute: (name: string) => (name === "aria-selected" ? selected : null) };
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

  it("un filtre d'une page (Rapports, Classement) n'est pas un onglet", () => {
    expect(touchOf(target("filter"))).toBe("other");
  });
});

type Listener = (event: { readonly target: unknown }) => void;

/**
 * Une fausse page : sa hauteur se règle, le défilement s'arrête au bas de la page. Les écouteurs
 * sont rangés par phase : « avant » le jeu (capture), puis « après » lui.
 */
function fakePage() {
  const listeners = new Map<string, Set<Listener>>();
  const state = { y: 0, bottom: 2000, notes: 0 };
  const slot = (type: string, capture: boolean | undefined): string =>
    `${type}/${capture === true ? "avant" : "après"}`;
  const page: ScrollPage = {
    get scrollY() {
      return state.y;
    },
    scrollTo: (_x, y) => {
      state.y = Math.max(0, Math.min(y, state.bottom));
    },
    addEventListener: (type, listener, options) => {
      const key = slot(type, options.capture);
      const set = listeners.get(key) ?? new Set();
      set.add(listener);
      listeners.set(key, set);
    },
    removeEventListener: (type, listener, options) => {
      listeners.get(slot(type, options.capture))?.delete(listener);
    },
  };
  const fire = (
    type: string,
    touched: unknown = null,
    phase: "avant" | "après" = "avant",
  ): void => {
    for (const listener of listeners.get(`${type}/${phase}`) ?? []) listener({ target: touched });
  };
  const memory = scrollMemory(page, () => {
    state.notes += 1;
  });
  /** Le joueur fait défiler la page jusqu'à cette hauteur. */
  const scroll = (y: number): void => {
    page.scrollTo(0, y);
    fire("scroll");
  };
  /** Un geste complet : le doigt se pose, le clic part, le jeu change (ou non) de page. */
  const tap = (touched: unknown, change?: string): void => {
    fire("pointerdown", touched);
    fire("click", touched);
    if (change !== undefined) memory.open(change);
    fire("click", touched, "après");
  };
  /** Le joueur touche un onglet ou une rubrique fermés : leur page s'ouvre. */
  const tapTab = (key: string): void => {
    tap(target("closed"), key);
  };
  const count = (): number => [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
  return { state, fire, scroll, tap, tapTab, memory, count };
}

describe("la mémoire des hauteurs, dans la page", () => {
  it("page laissée à 400, une autre, puis retour par l'onglet : elle rouvre à 400, comptée une fois", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    tapTab("quests/daily");
    expect(state.y).toBe(0);
    tapTab("evolve/genes");
    expect(state.y).toBe(400);
    expect(state.notes).toBe(1);
  });

  it("revenir par le retour du téléphone rouvre où on lisait", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("cell/");
    scroll(300);
    tapTab("season/contest");
    scroll(400);
    tapTab("season/gazette");
    scroll(120);
    memory.comeBack();
    memory.open("season/contest");
    expect(state.y).toBe(400);
    memory.comeBack();
    memory.open("cell/");
    expect(state.y).toBe(0);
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
    tapTab("evolve/genes");
    tapTab("cell/");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("une page jamais lue s'ouvre en haut, sans compte", () => {
    const { state, tapTab, memory } = fakePage();
    memory.open("cell/");
    tapTab("rivals/reports");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("« Me montrer » ou un bandeau (pas un onglet) ouvre en haut", () => {
    const { state, scroll, tap, tapTab, memory } = fakePage();
    memory.open("map/events");
    scroll(500);
    tapTab("cell/");
    tap(target(null), "map/events");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("un bâtiment touché dans la cellule ouvre sa page en haut, même laissée plus bas (ADR 0125)", () => {
    const { state, scroll, tap, tapTab, memory } = fakePage();
    // Les troupes, plus hautes que l'écran, lues 297 px plus bas.
    memory.open("evolve/troops");
    scroll(297);
    tapTab("cell/");
    tap(target(null), "evolve/troops");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
    // Revenir ensuite aux troupes par leur onglet rouvre là où on lisait, comme avant.
    scroll(150);
    tapTab("cell/");
    tapTab("evolve/troops");
    expect(state.y).toBe(150);
  });

  it("retoucher l'onglet déjà ouvert remonte en haut", () => {
    const { state, scroll, tap, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    tap(target("open"));
    expect(state.y).toBe(0);
  });

  it("un appui long sur l'onglet ouvert, son clic annulé, ne bouge pas la page", () => {
    const { state, scroll, fire, memory } = fakePage();
    memory.open("alliance/chat");
    scroll(400);
    fire("pointerdown", target("open"));
    fire("click", target("open"));
    expect(state.y).toBe(400);
  });

  it("un filtre de page ne fait rien : ni retour en haut, ni arrivée par un onglet", () => {
    const { state, scroll, tap, tapTab, memory } = fakePage();
    memory.open("ranking/power");
    scroll(600);
    tapTab("rivals/reports");
    scroll(300);
    tap(target("filter"));
    expect(state.y).toBe(300);
    // Ensuite, un changement de page qui ne vient pas d'un onglet ouvre en haut.
    memory.open("ranking/power");
    expect(state.y).toBe(0);
    expect(state.notes).toBe(0);
  });

  it("un onglet touché qui ne change pas de page est oublié : la page suivante, venue d'ailleurs, s'ouvre en haut", () => {
    const { state, scroll, tap, tapTab, memory } = fakePage();
    memory.open("evolve/genes");
    scroll(400);
    tapTab("cell/");
    tap(target("closed")); // le jeu n'a pas changé de page
    memory.open("evolve/genes"); // un autre chemin y emmène (un lien, un tuto)
    expect(state.y).toBe(0);
  });

  it("une page encore courte est redescendue quand elle grandit, et comptée à ce moment", () => {
    const { state, scroll, tapTab, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab("cell/");
    state.bottom = 200; // le musée se remplit après coup
    tapTab("ranking/museum");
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
    tapTab("cell/");
    state.bottom = 200;
    tapTab("ranking/museum");
    fire("scroll"); // le navigateur s'est arrêté à 200 : ce n'est pas une lecture du joueur
    tapTab("cell/");
    state.bottom = 2000;
    tapTab("ranking/museum");
    expect(state.y).toBe(900);
  });

  it("toucher la page reprend la main : la hauteur demandée est abandonnée", () => {
    const { state, scroll, tapTab, fire, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab("cell/");
    state.bottom = 200;
    tapTab("ranking/museum");
    fire("pointerdown", target(null));
    state.bottom = 2000;
    memory.grew();
    expect(state.y).toBe(200);
  });

  it("la molette ou le pavé reprennent la main, même au-dessus des onglets, et la hauteur lue est retenue", () => {
    const { state, scroll, tapTab, fire, memory } = fakePage();
    memory.open("ranking/museum");
    scroll(900);
    tapTab("cell/");
    state.bottom = 200;
    tapTab("ranking/museum");
    fire("wheel", target("closed"));
    scroll(120);
    state.bottom = 2000;
    memory.grew();
    expect(state.y).toBe(120);
    // La molette ne vaut pas arrivée par un onglet.
    memory.open("cell/");
    memory.open("ranking/museum");
    expect(state.y).toBe(0);
    tapTab("cell/");
    expect(state.notes).toBe(0);
  });

  it("après l'arrêt, plus aucun écouteur n'est actif", () => {
    const { count, memory } = fakePage();
    expect(count()).toBe(6);
    memory.stop();
    expect(count()).toBe(0);
  });
});
