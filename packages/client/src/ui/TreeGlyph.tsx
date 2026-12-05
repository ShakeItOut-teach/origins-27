import type { TreeGlyph as Glyph } from "../game/researchTree";

/** Les traits de chaque pictogramme, dans un carré de 24 : un rôle, une idée (charte, § 7). */
const PATHS: Readonly<Record<Glyph, string>> = {
  // Attaquer : un dard lancé vers le haut.
  attack: "M5 19 18 6M11.5 6H18v6.5M5 19l2.5-.5L6 17",
  // Défendre : un bouclier.
  shield: "M12 3l7 3v5c0 5-3.500 8.500-7 10-3.500-1.500-7-5-7-10V6z",
  // Récolter : une tige et deux feuilles.
  harvest:
    "M12 21V10M12 10c0-4 3-6.500 6.500-6.500 0 4-3 6.500-6.500 6.500zM12 14c0-3-2.500-5-5.500-5 0 3 2.500 5 5.500 5z",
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

export function TreeGlyph({ glyph }: { readonly glyph: Glyph }) {
  return (
    <g
      transform="translate(14.4 14.4) scale(0.8)"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[glyph]} />
    </g>
  );
}
