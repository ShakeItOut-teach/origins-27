/**
 * Les ondes de la membrane : chacune ajoute au rayon `amplitude` × sin(`lobes` × angle +
 * `speed` × temps). L'icône du jeu (`scripts/make-icons.cjs`) les recopie, un test les compare.
 */
export const MEMBRANE_WAVES = [
  { amplitude: 0.04, lobes: 3, speed: 0.9 },
  { amplitude: 0.025, lobes: 5, speed: -1.3 },
  { amplitude: 0.012, lobes: 9, speed: 2.1 },
] as const;
