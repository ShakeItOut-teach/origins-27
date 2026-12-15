import type { TreeGlyph as Glyph } from "../game/researchTree";

/** Les traits de chaque pictogramme, dans un carré de 24 : un rôle, une idée (charte, § 7). */
const PATHS: Readonly<Record<Glyph, string>> = {
  // Attaquer : une pointe et sa garde (la pointe pleine est dans FILLS).
  attack: "M15 9L4 20M3 15.500l5.500 5.500",
  // Défendre : l'écu, tout plein (FILLS).
  shield: "M12 3l7 3v5c0 5-3.500 8.500-7 10-3.500-1.500-7-5-7-10V6z",
  // Récolter : une tige (ses deux feuilles pleines sont dans FILLS).
  harvest: "M12 21V10",
  // Aller vite : deux chevrons.
  speed: "M5 6l6 6-6 6M12 6l6 6-6 6",
  // Survivre : un cœur.
  heart:
    "M12 20c-6.500-4.500-8.500-8.500-6.500-11.500 1.500-2.200 4.800-2.200 6.500.5 1.700-2.700 5-2.700 6.500-.5 2 3 0 7-6.500 11.500z",
  // Un gène : la double hélice, ses barreaux.
  gene: "M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9M9 6h6M9 18h6",
};

/**
 * Le pictogramme au centre d'un médaillon de 48, au trait, dans la couleur du texte. Il se
 * pose dans un `<svg>` : ce n'est qu'un groupe de traits, sans boîte à lui.
 */
/** Le cadenas d'un médaillon éteint, en haut à gauche : l'état se voit à la forme (charte, § 3). */
export function TreeLock() {
  return (
    <g className="research-tree-lock">
      <path className="research-tree-shackle" d="M6.400 8V5.400a2.800 2.800 0 0 1 5.600 0V8" />
      <rect
        className="research-tree-lock-body"
        x="3.800"
        y="7.600"
        width="10.400"
        height="8"
        rx="1.200"
      />
    </g>
  );
}

/**
 * Les pleins d'un pictogramme : la pointe de l'attaque et l'écu de la défense sont ceux des
 * chiffres du Centrosome (StatIcons), les feuilles de la récolte sont pleines comme eux. Une
 * même chose, un même dessin (G-04) : la branche, ses médaillons et la cellule fille.
 */
const FILLS: Readonly<Partial<Record<Glyph, string>>> = {
  attack: "M21.500 2.500L12 5.500l6.500 6.500z",
  shield:
    "M12 2l8.500 3.200v6.300c0 5.300-3.600 9-8.500 10.500C7.100 20.500 3.500 16.800 3.500 11.500V5.200z",
  harvest:
    "M12 10c0-4 3-6.500 6.500-6.500 0 4-3 6.500-6.500 6.500zM12 14.500c0-3-2.500-5-5.500-5 0 3 2.500 5 5.500 5z",
};

export function TreeGlyph({ glyph }: { readonly glyph: Glyph }) {
  const fill = FILLS[glyph];
  return (
    <g
      className="research-tree-glyph"
      transform="translate(13.2 13.2) scale(0.9)"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {fill !== undefined && <path d={fill} fill="currentColor" stroke="none" />}
      {glyph !== "shield" && <path d={PATHS[glyph]} />}
    </g>
  );
}
