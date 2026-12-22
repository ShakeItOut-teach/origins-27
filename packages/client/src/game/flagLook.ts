/**
 * Les états d'un élément rendu, posés deux fois d'un même appel : la classe `is-…` que lit la
 * feuille de style, et l'attribut `data-…` que lisent les essais (F-22), comme la sorte d'un
 * bouton (game/buttonKind.ts). Les deux ne peuvent pas se contredire.
 */

/** Les attributs `data-…` d'un élément : `"true"` pour un état présent, absents sinon. */
export type FlagData = Readonly<Record<`data-${string}`, "true" | undefined>>;

/** Les classes et les attributs de ces états, dans l'ordre où ils sont donnés. */
export function flagLook(flags: Readonly<Record<string, boolean>>): {
  readonly className: string;
  readonly data: FlagData;
} {
  const names = Object.keys(flags);
  return {
    className: names
      .filter((name) => flags[name] === true)
      .map((name) => `is-${name}`)
      .join(" "),
    data: Object.fromEntries(
      names.map((name) => [`data-${name}`, flags[name] === true ? "true" : undefined]),
    ),
  };
}
