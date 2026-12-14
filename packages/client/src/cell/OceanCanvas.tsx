import type { PlaceKind, ZoneEventKind } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import type { LiveState } from "../game/liveView";
import type { Lang } from "../game/text";
import { StillPlate } from "../ui/StillPlate";
import type { WorldCamera } from "../game/worldView";
import { project } from "../game/worldView";
import {
  drawCarcass,
  drawEventZone,
  drawLeviathan,
  drawMarineSnow,
  drawOrganism,
  drawPredator,
  drawVent,
} from "./oceanLife";
import { drawLand } from "./land";
import { drawHomeMark } from "./oceanHome";
import { drawMovePath, drawRichWaters } from "./oceanMove";
import { drawTrails } from "./oceanTrails";
import { PLATE, blend } from "./plate";
import { mountPixi } from "./pixiHost";

export interface OceanScene {
  readonly camera: WorldCamera;
  /** Les zones d'eau, de la plus profonde à la plus proche de la surface. */
  readonly zones: readonly {
    readonly outer: number;
    /** La zone est-elle ouverte aujourd'hui ? */
    readonly open: boolean;
    /** Est-ce la zone où vit le joueur ? */
    readonly mine: boolean;
  }[];
  readonly landRadius: number;
  readonly organisms: readonly {
    readonly x: number;
    readonly y: number;
    readonly hue: number;
    /** À portée, à portée mais refermé pour l'instant, ou plus haut que le joueur. */
    readonly tone: "reach" | "closed" | "above";
    /** Allié, neutre ou ennemi de l'alliance du joueur ; `null` sans alliance. */
    readonly relation: "ally" | "neutral" | "enemy" | null;
  }[];
  readonly deposits: readonly {
    readonly x: number;
    readonly y: number;
    readonly kind: PlaceKind;
    /** Ce qu'il reste, de 0 à 1. */
    readonly fill: number;
    readonly reachable: boolean;
  }[];
  readonly predators: readonly {
    readonly x: number;
    readonly y: number;
    /** 0 = le plus faible. */
    readonly level: number;
    readonly reachable: boolean;
    /** Déjà vaincu par le joueur. */
    readonly gone: boolean;
  }[];
  /** Les événements de zone en cours. */
  readonly events: readonly {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly kind: ZoneEventKind;
    readonly reachable: boolean;
    /** Un Léviathan que le joueur a déjà vaincu. */
    readonly beaten: boolean;
  }[];
  readonly home: { readonly x: number; readonly y: number; readonly hue: number };
  /**
   * Les cellules en route : vers un gisement, un prédateur ou un rival ; ou celles d'un rival qui
   * vient attaquer le joueur (`from` : la case d'où elles partent, ADR 0105).
   */
  readonly trails: readonly {
    readonly x: number;
    readonly y: number;
    /** 0 = au départ, 1 = sur la cible. */
    readonly reach: number;
    /** Le départ, en cases ; sans lui, la cellule du joueur. */
    readonly from?: { readonly x: number; readonly y: number };
    /** Des cellules filles du joueur : l'écran les dessine en silhouettes, pas en grains (ADR 0107). */
    readonly marching?: boolean;
  }[];
  /** Les eaux riches de la semaine (R-141), en cases. */
  readonly richWaters: readonly {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
  }[];
  /** La case où va la cellule, pendant un petit déplacement. */
  readonly move: { readonly x: number; readonly y: number } | null;
}

/**
 * La teinte de l'eau : le noir de la planche au large, de plus en plus lavé de bleu de Prusse
 * vers le rivage. La profondeur vaut 0 au bord de la carte et 1 à la côte. Des paliers, comme
 * les teintes de profondeur d'une carte marine : jamais un dégradé lisse.
 */
function water(depth: number): number {
  return blend(PLATE.ground, PLATE.prussian, 0.02 + depth * 0.24);
}

/** Un nombre entre 0 et 1, toujours le même pour une case donnée. */
function grain(x: number, y: number): number {
  const mixed = Math.imul(Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b), 0xc2b2ae35);
  return ((mixed >>> 8) & 0xffff) / 0xffff;
}

/**
 * La carte de l'océan, dessinée comme une planche d'océanographie gravée (charte « Atlas ») :
 * l'eau noire qui s'éclaircit par paliers vers le rivage, des lignes de niveau au trait, la vie
 * comme on la voit au microscope à fond noir, et la terre ferme en papier, au milieu.
 */
export function OceanCanvas({ scene, lang }: { readonly scene: OceanScene; readonly lang: Lang }) {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(scene);
  const [look, setLook] = useState<LiveState>("live");
  sceneRef.current = scene;

  useEffect(() => {
    const element = host.current;
    if (element === null) return;

    const light = PLATE.bone;
    const warm = PLATE.gamboge;
    const dark = PLATE.ground;

    // Ce que la planche montre : immobile, elle ne se redessine que s'il change (charte G-53).
    const inputs = (): unknown => sceneRef.current;

    return mountPixi(element, setLook, inputs, (app, graphics, now) => {
      const current = sceneRef.current;
      const wide = app.screen.width;
      const high = app.screen.height;
      const size = Math.min(wide, high);
      const cell = size / current.camera.span;
      const t = now / 1000;
      const at = (x: number, y: number) => {
        const point = project(current.camera, x, y, high / wide);
        return { x: point.x * wide, y: point.y * high };
      };
      const inView = (point: { x: number; y: number }, margin: number): boolean =>
        point.x > -margin &&
        point.y > -margin &&
        point.x < wide + margin &&
        point.y < high + margin;
      graphics.clear();

      // L'eau : des paliers, du noir des abysses au bleu de Prusse du rivage.
      const centre = at(0, 0);
      const land = current.landRadius;
      const STEPS = 5;
      current.zones.forEach((zone, index) => {
        const inner = current.zones[index + 1]?.outer ?? land;
        for (let step = 0; step < STEPS; step++) {
          const part = step / STEPS;
          graphics
            .circle(centre.x, centre.y, (zone.outer - (zone.outer - inner) * part) * cell)
            .fill({ color: water((index + part) / current.zones.length) });
        }
        // Une zone encore fermée reste dans l'ombre.
        if (!zone.open) {
          graphics.circle(centre.x, centre.y, zone.outer * cell).fill({ color: dark, alpha: 0.5 });
        }
      });

      // La terre ferme : une côte irrégulière et ses courbes de niveau.
      const coast = (scale: number): number[] => {
        const points: number[] = [];
        for (let index = 0; index < 72; index++) {
          const angle = (index / 72) * Math.PI * 2;
          const bump = 1 + (grain(index, 7) - 0.5) * 0.14 + Math.sin(angle * 3 + 1) * 0.04;
          points.push(
            centre.x + Math.cos(angle) * land * cell * scale * bump,
            centre.y + Math.sin(angle) * land * cell * scale * bump,
          );
        }
        return points;
      };
      // Les hachures du rivage : de petits traits qui partent de la côte vers le large.
      const shore = coast(0.99);
      const offshore = coast(1.1);
      for (let index = 0; index < shore.length; index += 2) {
        graphics
          .moveTo(shore[index] ?? 0, shore[index + 1] ?? 0)
          .lineTo(offshore[index] ?? 0, offshore[index + 1] ?? 0);
      }
      graphics.stroke({ color: light, alpha: 0.5, width: 1 });
      // Le relief : la terre sort de l'eau et porte son ombre sur la mer, à l'opposé de
      // la lumière (qui vient d'en haut à gauche).
      const lift = land * cell * 0.05;
      graphics
        .poly(coast(0.985).map((value, index) => value + lift * (index % 2 === 0 ? 0.8 : 1)))
        .fill({ color: 0x000000, alpha: 0.6 });
      // La terre : du papier cerné d'encre, qui porte la forêt originelle, son lac, ses prairies.
      graphics
        .poly(coast(0.97))
        .fill({ color: PLATE.paper })
        .stroke({ color: PLATE.ink, width: 1.6 });
      drawLand(graphics, centre, land * cell * 0.97, coast(0.86));

      // Les lignes de la carte : rayons, courbes de niveau, frontières des zones.
      const edge = (current.zones[0]?.outer ?? 0) * cell;
      for (let index = 0; index < 24; index++) {
        const angle = (index * Math.PI) / 12;
        const from = (index % 2 === 0 ? land : land * 2.4) * cell;
        graphics
          .moveTo(centre.x + Math.cos(angle) * from, centre.y + Math.sin(angle) * from)
          .lineTo(centre.x + Math.cos(angle) * edge, centre.y + Math.sin(angle) * edge)
          .stroke({ color: light, alpha: 0.045, width: 1 });
      }
      if (cell * 4 > 9) {
        for (let radius = land + 4; radius * cell < edge; radius += 4) {
          graphics
            .circle(centre.x, centre.y, radius * cell)
            .stroke({ color: light, alpha: 0.04, width: 1 });
        }
      }
      current.zones.forEach((zone, index) => {
        graphics
          .circle(centre.x, centre.y, zone.outer * cell)
          .stroke({ color: light, alpha: index === 0 ? 0.45 : 0.24, width: 1.2 });
        // La frontière que le joueur devra franchir pour remonter.
        const inner = current.zones[index + 1]?.outer ?? land;
        if (zone.mine) {
          graphics
            .circle(centre.x, centre.y, inner * cell)
            .stroke({ color: warm, alpha: 0.7, width: 1.6 });
        }
      });

      drawRichWaters(graphics, current.richWaters, at, cell);

      // La neige marine : de fines particules qui descendent sans fin.
      for (let index = 0; index < 70; index++) {
        const fall = (grain(index, 3) * high + t * (4 + (index % 5) * 2.5)) % high;
        const drift = (grain(index, 11) * wide + Math.sin(t * 0.4 + index) * 6 + wide) % wide;
        graphics
          .circle(drift, fall, 0.6 + (index % 3) * 0.35)
          .fill({ color: light, alpha: 0.1 + (index % 4) * 0.03 });
      }

      // Les événements de zone : leur étendue d'abord, sous tout le reste.
      for (const event of current.events) {
        const point = at(event.x, event.y);
        const reach = event.radius * cell;
        if (!inView(point, reach)) continue;
        drawEventZone(
          graphics,
          point,
          reach,
          event.kind,
          event.reachable ? 1 : 0.55,
          t,
          grain(event.x, event.y),
        );
      }

      // Les gisements.
      const mark = Math.max(2, Math.min(15, cell * 0.85));
      for (const deposit of current.deposits) {
        const point = at(deposit.x, deposit.y);
        if (!inView(point, mark * 2)) continue;
        const alpha = (0.4 + 0.6 * deposit.fill) * (deposit.reachable ? 1 : 0.4);
        const seed = grain(deposit.x, deposit.y);
        if (deposit.kind === "sugarCluster") drawVent(graphics, point, mark, alpha, t, seed);
        else if (deposit.kind === "debris") {
          drawMarineSnow(graphics, point, mark, alpha, t, seed);
        } else drawCarcass(graphics, point, mark, alpha, seed);
      }

      // Les prédateurs.
      const beast = Math.max(2.4, Math.min(20, cell * 1.15));
      for (const predator of current.predators) {
        const point = at(predator.x, predator.y);
        if (!inView(point, beast * 2)) continue;
        const alpha = predator.gone ? 0.18 : predator.reachable ? 0.95 : 0.4;
        drawPredator(
          graphics,
          point,
          beast,
          predator.level,
          alpha,
          t,
          grain(predator.x, predator.y),
        );
      }

      // Le cœur des événements : la cheminée d'une éruption, le Léviathan.
      for (const event of current.events) {
        const point = at(event.x, event.y);
        if (!inView(point, beast * 4)) continue;
        const seed = grain(event.x, event.y);
        if (event.kind === "eruption") {
          drawVent(graphics, point, Math.max(3, mark * 1.7), 1, t, seed);
        } else if (event.kind === "leviathan") {
          drawLeviathan(
            graphics,
            point,
            Math.max(3.2, Math.min(34, cell * 2.1)),
            event.beaten ? 0.2 : event.reachable ? 1 : 0.5,
            t,
            seed,
          );
        }
      }

      // Les organismes : chacun sa forme, comme sous l'objectif.
      const radius = Math.max(1.4, Math.min(16, cell * 0.9));
      for (const organism of current.organisms) {
        const point = at(organism.x, organism.y);
        if (!inView(point, radius * 2)) continue;
        const alpha = organism.tone === "reach" ? 1 : organism.tone === "closed" ? 0.5 : 0.32;
        drawOrganism(
          graphics,
          point,
          radius,
          organism.hue,
          alpha,
          t,
          grain(organism.x, organism.y),
        );
        // L'alliance : un cerne bleu (allié), blanc (neutre) ou rouge (ennemi). L'ennemi a
        // un cerne double, pour qu'on le distingue aussi sans les couleurs.
        if (organism.relation !== null) {
          const color = PLATE[organism.relation];
          const ring = radius * 1.45 + 1.5;
          // Le cerne reste lisible même sur un organisme lointain, qui est pâli.
          const strong = organism.relation !== "neutral";
          graphics.circle(point.x, point.y, ring).stroke({
            color,
            alpha: strong ? 0.95 : 0.55,
            width: strong ? 1.8 : 0.9,
          });
          if (organism.relation === "enemy") {
            graphics.circle(point.x, point.y, ring + 3).stroke({ color, alpha: 0.95, width: 1.2 });
          }
        }
      }

      const home = at(current.home.x, current.home.y);
      drawMovePath(graphics, home, current.move, at);
      drawTrails(graphics, { home, trails: current.trails, place: at, radius, t });

      drawHomeMark(graphics, home, radius, current.home.hue, t);
    });
  }, []);

  return (
    <>
      <div ref={host} className="lens-canvas" aria-hidden="true" hidden={look === "still"} />
      {look === "still" && <StillPlate gap={{ kind: "map" }} lang={lang} />}
    </>
  );
}
