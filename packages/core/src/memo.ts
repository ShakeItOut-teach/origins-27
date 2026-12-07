/**
 * Une mémoire de calcul pour ce qui ne dépend que du monde et de la place d'un organisme : son
 * nom, sa teinte, ses penchants. Le moteur les relit à chaque minuit pour les 500 organismes ;
 * les retirer au sort à chaque fois ne change rien au résultat, mais coûte cher.
 *
 * Une case par place du monde, vidée quand le monde change : la mémoire ne dépasse jamais la
 * taille d'un monde (B-14). Une place hors du monde est calculée sans être retenue. Ce qui est
 * retenu est gelé : il est partagé par tous ceux qui le lisent.
 */
import { BALANCE } from "@o27/data";

export function perSlot<T>(
  draw: (worldSeed: number, slot: number) => T,
): (worldSeed: number, slot: number) => T {
  let seed = -1;
  let known: (T | undefined)[] = [];
  return (worldSeed, slot) => {
    if (!Number.isInteger(slot) || slot < 0 || slot >= BALANCE.world.organisms) {
      return draw(worldSeed, slot);
    }
    if (seed !== worldSeed) {
      seed = worldSeed;
      known = [];
    }
    const found = known[slot];
    if (found !== undefined) return found;
    const made = draw(worldSeed, slot);
    // Retenue, elle est partagée par tous ceux qui la lisent : personne ne doit la modifier.
    if (typeof made === "object" && made !== null) Object.freeze(made);
    known[slot] = made;
    return made;
  };
}
