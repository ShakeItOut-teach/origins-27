import { applyOrder, createPlayer, partyOf, playerCell, visibleEvents } from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import type { Order } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { depthFact, eventsLegend, leftFact, whereFact } from "../game/eventFacts";
import { PageFrame } from "../game/pageFrame";
import { translate } from "../game/text";
import { EventSheet, EventsSheet, EventsView } from "./EventsSheet";
import type { PreySheet } from "./PreySheet";

const HOUR = 3_600_000;

function sheet(state: PlayerState, kind: ZoneEvent["kind"]): string {
  const event: ZoneEvent = {
    id: "e:0:0:1",
    kind,
    x: 0,
    y: 0,
    zone: 0,
    radius: 6,
    startsAt: state.now - HOUR,
    endsAt: state.now + HOUR,
    roll: 0,
  };
  return renderToStaticMarkup(
    createElement(EventSheet, {
      state,
      lang: "fr",
      event,
      onClose: () => undefined,
      onOrder: () => true,
    }),
  );
}

describe("la fiche d'un événement, sous la mer et sur la terre ferme (ADR 0115)", () => {
  const sea = createPlayer(3, 0, 10 * HOUR);
  const land: PlayerState = { ...sea, apex: { endsAt: HOUR, place: 2 } };

  it("ses icônes ont leur « ? » (G-60)", () => {
    expect(sheet(sea, "eruption")).toContain('data-testid="event-legend"');
  });

  it("sous la mer, l'éruption garde son nom de mer", () => {
    const html = sheet(sea, "eruption");
    expect(html).toContain(translate("fr", "event.eruption.name"));
    expect(html).not.toContain("volcanique");
  });

  it("un APEX lit le nom de terre, et le texte de terre", () => {
    const html = sheet(land, "eruption");
    expect(html).toContain("Éruption volcanique");
    expect(html).not.toContain(translate("fr", "event.eruption.name"));
    expect(html).not.toContain(translate("fr", "event.eruption.text"));
    expect(sheet(land, "leviathan")).toContain("Grand prédateur");
  });
});

describe("les événements en icônes et en chiffres (G-60)", () => {
  const state = createPlayer(3, 0, 10 * HOUR);
  const at = (x: number, y: number): ZoneEvent => ({
    id: `e:${String(x)}:${String(y)}:1`,
    kind: "bloom",
    x,
    y,
    zone: 0,
    radius: 2,
    startsAt: state.now - HOUR,
    endsAt: state.now + 2 * HOUR,
    roll: 0,
  });
  const home = playerCell(state);

  it("la profondeur, la distance et le temps : une icône, un chiffre ; la phrase à voix haute", () => {
    const far = at(home.x + 9, home.y);
    expect(depthFact("fr", far).parts[0]?.icon).toEqual({ kind: "line", name: "depth" });
    expect(depthFact("fr", far).label).toMatch(/^Profondeur\u00A0: [\d\s\u202F]+ m$/u);
    const where = whereFact(state, "fr", far);
    expect(where.parts).toEqual([
      { icon: { kind: "line", name: "route" }, text: String(where.label.match(/\d+/)?.[0]) },
    ]);
    expect(where.label).toMatch(/^à \d+ cases$/);
    expect(leftFact("fr", 2 * HOUR).label).toBe(
      `Fin dans ${leftFact("fr", 2 * HOUR).parts[0]?.text ?? ""}`,
    );
  });

  it("dans l'événement : votre cellule, sans chiffre", () => {
    const here = whereFact(state, "fr", at(home.x, home.y));
    expect(here).toEqual({
      label: "vous y êtes",
      parts: [{ icon: { kind: "line", name: "cell" } }],
    });
  });

  it("la légende nomme ces icônes une fois chacune, et aucune autre", () => {
    const ids = eventsLegend(state, "fr", [at(home.x + 9, home.y), at(home.x + 12, home.y)]).map(
      (entry) => entry.id,
    );
    expect(ids).toEqual(["depth", "route", "time"]);
    expect(eventsLegend(state, "fr", [])).toEqual([]);
  });

  it("le trajet y dit le chemin jusqu'à l'événement, pas les trajets de l'océan", () => {
    const route = eventsLegend(state, "fr", [at(home.x + 9, home.y)]).find(
      (entry) => entry.id === "route",
    );
    expect(route?.text).toBe(translate("fr", "legend.eventTrip"));
  });

  it("la liste : le nom et la zone écrits, le reste en icônes ; un « ? » fermé", () => {
    // Le premier jour de la saison où un événement brille dans la première zone.
    const busy =
      Array.from({ length: 27 * 24 }, (_, hour) => ({
        ...createPlayer(3, 0, hour * HOUR),
        tier: 20,
      })).find((one) => visibleEvents(one).some((event) => event.zone === 0)) ?? state;
    const html = renderToStaticMarkup(
      createElement(EventsSheet, {
        state: busy,
        lang: "fr",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(html).toContain('data-testid="event-row-');
    expect(html).not.toContain(" · ");
    expect(html).toContain('data-icon="depth"');
    expect(html).toContain('data-testid="events-legend"');
  });
});

/** Un nœud de l'arbre rendu par un composant sans état, et ce qu'il reçoit. */
type Node = ReactElement<{ readonly children?: ReactNode; readonly [key: string]: unknown }>;

/** Le premier élément de l'arbre qui répond à la question, sans rendre les composants. */
function findIn(node: ReactNode, match: (element: Node) => boolean): Node | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = findIn(child, match);
      if (found !== null) return found;
    }
    return null;
  }
  if (!isValidElement<{ readonly children?: ReactNode }>(node)) return null;
  const element = node as Node;
  if (match(element)) return element;
  return findIn(element.props.children, match);
}

/** Touche ce que porte la propriété d'un élément (un `onClick`, un `onClose`), et rend sa réponse. */
function press(element: Node | null, prop: string, ...args: unknown[]): unknown {
  const handler: unknown = element?.props[prop];
  if (typeof handler !== "function") throw new Error(`${prop} absent`);
  return Reflect.apply(handler, undefined, args);
}

const SEASON = 1_800_000_000_000;

/** Un joueur du palier 20 qui voit, dans sa zone, un événement de cette sorte en cours. */
function seeing(kind: ZoneEvent["kind"]): { state: PlayerState; event: ZoneEvent } {
  for (let hour = 8 * 24; hour < 27 * 24; hour++) {
    const base = createPlayer(7, SEASON, SEASON + hour * HOUR, { worldSeed: 27, slot: 4 });
    const state: PlayerState = {
      ...base,
      tier: 20,
      organelles: { ...base.organelles, mitochondrion: 5, ribosome: 3, vacuole: 5, nursery: 1 },
      troops: partyOf({ hunter: 20 }),
      energy: 100,
    };
    const event = visibleEvents(state).find((one) => one.kind === kind && one.zone === 0);
    if (event !== undefined) return { state, event };
  }
  throw new Error(`aucun événement de cette sorte dans la zone : ${kind}`);
}

/** La page des événements, sans état : la fiche ouverte est celle qu'on lui donne. */
function page(state: PlayerState, open: string | null, calls: Order[] = [], picks: unknown[] = []) {
  return EventsView({
    state,
    lang: "fr",
    open,
    onPick: (id) => picks.push(id),
    onClose: () => undefined,
    onOrder: (order) => {
      calls.push(order);
      return true;
    },
  });
}

describe("toucher un événement de la liste ouvre sa fiche", () => {
  const { state, event } = seeing("eruption");

  it("la ligne est un bouton qui répond : il ouvre la fiche de cet événement", () => {
    const picks: unknown[] = [];
    const html = renderToStaticMarkup(page(state, null));
    expect(html).toContain(`data-testid="event-row-${event.id}"`);
    expect(html).not.toMatch(/<button(?=[^>]*data-testid="event-row-)[^>]*disabled/);
    const row = findIn(page(state, null, [], picks), (one) => {
      return one.type === "button" && one.props["data-testid"] === `event-row-${event.id}`;
    });
    press(row, "onClick");
    expect(picks).toEqual([event.id]);
  });

  it("dans l'onglet, la fiche ouverte est une fiche qui monte, pas une page (G-16)", () => {
    const picks: unknown[] = [];
    const html = renderToStaticMarkup(
      createElement(PageFrame.Provider, { value: true }, page(state, event.id)),
    );
    // La liste reste la page de l'onglet ; la fiche passe devant, avec sa croix.
    expect(html).toContain('data-testid="events-sheet"');
    expect(html).not.toMatch(
      /role="dialog"[^>]*data-testid="events-sheet"|data-testid="events-sheet"[^>]*role="dialog"/,
    );
    expect(html).toContain('data-testid="event-sheet"');
    expect(html).toMatch(
      /role="dialog"[^>]*data-testid="event-sheet"|data-testid="event-sheet"[^>]*role="dialog"/,
    );
    expect(html).toContain(translate("fr", "event.eruption.name"));
    // Ses icônes gardent leur « ? » (G-60).
    expect(html).toContain('data-testid="event-legend"');
    const sheet = findIn(page(state, event.id, [], picks), (one) => one.type === EventSheet);
    press(sheet, "onClose");
    expect(picks).toEqual([null]);
  });

  it("un événement fini n'a plus de fiche : rien ne s'ouvre sur un identifiant perdu", () => {
    const html = renderToStaticMarkup(page(state, "e:0:0:999"));
    expect(html).not.toContain('data-testid="event-sheet"');
  });
});

describe("la fiche du Léviathan, ouverte de la liste, lance la chasse", () => {
  const { state, event } = seeing("leviathan");

  it("son bouton de chasse est là, allumé, et part avec l'ordre que le moteur accepte", () => {
    const calls: Order[] = [];
    const html = renderToStaticMarkup(page(state, event.id));
    expect(html).toContain('data-testid="prey-sheet"');
    expect(html).toMatch(/<button[^>]*data-testid="prey-send"[^>]*>/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-send"/);
    const sheet: unknown = findIn(page(state, event.id, calls), (one) => one.type === EventSheet);
    if (!isValidElement<ComponentProps<typeof EventSheet>>(sheet)) throw new Error("fiche absente");
    const prey: unknown = EventSheet(sheet.props);
    if (!isValidElement<ComponentProps<typeof PreySheet>>(prey)) throw new Error("proie absente");
    const order = prey.props.order(state.troops);
    expect(order).toEqual({ type: "huntLeviathan", event: event.id, party: state.troops });
    expect(prey.props.onClose).toBe(sheet.props.onClose);
    expect(prey.props.onOrder(order)).toBe(true);
    expect(calls).toEqual([order]);
    expect(applyOrder(state, order, state.now).ok).toBe(true);
  });

  it("sa note se lit d'une phrase à trous : le lieu, la fin, et rien d'écrit dans le code (F-07)", () => {
    const html = renderToStaticMarkup(page(state, event.id));
    expect(html).toMatch(/ · [\d\s\u202F]+\u00A0?m · Fin dans [^<]+\./u);
    expect(html).not.toContain("{");
  });

  it("déjà vaincu : la fiche le dit, et le bouton s'éteint", () => {
    const beaten: PlayerState = { ...state, placeReadyAt: { [event.id]: event.endsAt } };
    const html = renderToStaticMarkup(page(beaten, event.id));
    expect(html).toContain(translate("fr", "event.leviathan.beaten"));
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-send"/);
  });

  it("plus haut que sa zone et hors de portée : la fiche dit de remonter, le bouton s'éteint", () => {
    const high: ZoneEvent = { ...event, zone: 1, x: event.x + 500, y: event.y + 500 };
    const html = renderToStaticMarkup(
      createElement(EventSheet, {
        state,
        lang: "fr",
        event: high,
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(html).toContain(translate("fr", "state.zoneClosed"));
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-send"/);
  });
});
