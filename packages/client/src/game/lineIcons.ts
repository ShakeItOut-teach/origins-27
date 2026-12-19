/**
 * Les icônes au trait de la v3 (ADR 0138, ADR 0139) : une grille de 24 points, un trait de 1,5,
 * sans remplissage, la couleur du texte. Les tracés du coffre, de l'ambre et de dévorer sont ceux
 * de la maquette validée par le propriétaire (`refonte-ux/v3/icones.js`) ; les autres sont
 * dessinés au même trait. Une icône dit un rôle (charte) : chaque nom sert à une seule chose.
 */
export const LINE_ICONS = {
  /** Un coffre de héros. */
  chest:
    "M4 10.5h16v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10.5V8.5a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M4 14h16M10.4 12.3h3.2v3.6h-3.2z",
  /** L'ambre, qui fait monter les héros. */
  amber:
    "M12 3c3.5 4.6 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.4 6-11zM9.6 14.6c.7.9 2 1 2.9.3M13.3 10.4a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8",
  /** Dévorer un héros. */
  devour:
    "M9.5 5.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13M9.5 9.8a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4M19.6 9.9a2.1 2.1 0 1 1 0 4.2a2.1 2.1 0 1 1 0-4.2M16.9 12h-3.6M14.9 10.2L13.2 12l1.7 1.8",
  /** La place offensive : mener l'attaque. */
  attack: "M14.5 4.5h5v5L10 19l-5-5zM4 20l3-3M7.5 12.5l4 4",
  /** La place défensive : garder la cellule. */
  defense: "M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6z",
  /** Monter d'un niveau. */
  levelUp: "M6 13l6-6 6 6M6 19l6-6 6 6",
  /** Fait, pris, en place. */
  done: "M5 12.5l4.5 4.5L19 7.5",
  /** Ce qui ne se rattrape pas. */
  warning: "M12 3.5L21.5 20h-19zM12 10v4.5M12 17.2v.3",
  /** Fermer. */
  close: "M6 6l12 12M18 6L6 18",
  /** Aller plus loin. */
  next: "M9 5l7 7-7 7",
  /** Revenir. */
  back: "M15 5l-7 7 7 7",
  /** Une étoile d'un héros. */
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z",
  /** Des cellules d'un héros. */
  cells:
    "M8 6a3 3 0 1 1 0 6a3 3 0 1 1 0-6M15.5 5.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5M12 12.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7",
  /** Une liste : ce qu'un coffre peut donner. */
  list: "M5 5a2 2 0 1 1 0 4a2 2 0 1 1 0-4M5 10a2 2 0 1 1 0 4a2 2 0 1 1 0-4M5 15a2 2 0 1 1 0 4a2 2 0 1 1 0-4M9.5 7h10M9.5 12h10M9.5 17h7",
} as const;
export type LineIconName = keyof typeof LINE_ICONS;
