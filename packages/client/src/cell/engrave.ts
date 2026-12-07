/** Les gestes de la gravure sur la planche noire : ombre portée et volume. */
import type { Graphics } from "pixi.js";
import { PLATE } from "./plate";

/**
 * Le relief (gardé par le propriétaire le 26/11/2026). La lumière vient d'en haut à gauche : chaque corps porte une
 * ombre vers le bas à droite, un reflet du côté de la lumière, et des hachures du côté de
 * l'ombre. On reste dans la gravure : l'ombre se dit par un noir posé dessous et par des traits.
 */
export const LIGHT = (-135 * Math.PI) / 180;
export const SHADOW = { x: 0.07, y: 0.09 };

/** Le trait de la gravure sur la planche noire, et les teintes de lavis. */
export const BONE = PLATE.bone;
export const WASH = PLATE;

/** L'ombre portée d'un corps rond : le même rond, noir, décalé à l'opposé de la lumière. */
export function castShadow(g: Graphics, x: number, y: number, r: number, strength = 0.5): void {
  g.circle(x + r * SHADOW.x * 2.2, y + r * SHADOW.y * 2.2, r * 1.03).fill({
    color: 0x000000,
    alpha: strength,
  });
}

/** Le volume d'un corps rond : un reflet du côté de la lumière, des hachures du côté de l'ombre. */
export function roundVolume(g: Graphics, x: number, y: number, r: number, alpha = 1): void {
  for (let line = 0; line < 7; line++) {
    const angle = LIGHT + Math.PI - 0.75 + line * 0.25;
    const deep = 0.3 * Math.cos((line - 3) * 0.3);
    g.moveTo(x + Math.cos(angle) * r * 0.94, y + Math.sin(angle) * r * 0.94).lineTo(
      x + Math.cos(angle) * r * (0.94 - deep),
      y + Math.sin(angle) * r * (0.94 - deep),
    );
  }
  g.stroke({ width: 0.9, color: BONE, alpha: alpha * 0.45 });
  g.moveTo(x + Math.cos(LIGHT - 0.55) * r * 0.8, y + Math.sin(LIGHT - 0.55) * r * 0.8)
    .arc(x, y, r * 0.8, LIGHT - 0.55, LIGHT + 0.55)
    .stroke({ width: Math.max(1.4, r * 0.09), color: BONE, alpha: alpha * 0.7, cap: "round" });
}
