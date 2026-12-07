/**
 * English texts: the 27 paths, the breath fork. Plain names first; the real biology terms are in
 * `science.ts`. No numbers: they come in as parameters, filled from `BALANCE.paths`.
 */
export const enPaths = {
  "fork.breath.name": "Breathe",
  "path.photosynthesis.name": "Light",
  "path.chemosynthesis.name": "Sulphur",
  "path.fermentation.name": "Airless",
  "path.photosynthesis.effect":
    "Sugar produced: +{percent}% in the abyss, and {perZone}% more for each zone towards the surface.",
  "path.chemosynthesis.effect":
    "Sugar produced: +{percent}% in the abyss, and {perZone}% less for each zone towards the surface.",
  "path.fermentation.effect":
    "Sugar produced: +{percent}% everywhere. Loses nothing without air: neither anoxic zone nor anoxic crisis.",
  "path.photosynthesis.beats": "The oxygen of light poisons those who live without air.",
  "path.fermentation.beats": "Without air, sulphur no longer burns.",
  "path.chemosynthesis.beats": "Sulphur puts out the light.",

  "troop.diatom.name": "Glassy",
  "troop.diatom.role": "Light path. A glass shell: it defends well and carries a little.",
  "troop.beggiatoa.name": "Filament",
  "troop.beggiatoa.role": "Sulphur path. A long filament: it strikes hard.",
  "troop.metopus.name": "Mud ciliate",
  "troop.metopus.role": "Airless path. Steady: it strikes and defends in equal measure.",
} as const;
