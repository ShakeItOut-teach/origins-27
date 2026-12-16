/**
 * English texts: the 27 paths, the breath, sense and body forks. Plain names first; the real
 * biology terms are in `science.ts`. No numbers: they come in as parameters, filled from
 * `BALANCE.paths`.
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

  "fork.sense.name": "Sense",
  "path.magnetosomes.name": "Compass",
  "path.ocellus.name": "Eye",
  "path.pseudopods.name": "Engulfer",
  "path.magnetosomes.effect":
    "Journeys {percent}% shorter: attacks, hunts, reinforcements and gathering.",
  "path.ocellus.effect":
    "Spies {spyLevels} levels higher, and foils spies just as well. Sees attacks coming {warningMinutes} minutes ahead. Defence +{percent}%.",
  "path.pseudopods.effect": "Loot carried +{percent}%. Hunt proteins +{other}%.",
  "path.ocellus.beats": "The eye sees the swimmer coming.",
  "path.magnetosomes.beats": "The swimmer slips away from the engulfer.",
  "path.pseudopods.beats": "The engulfer swallows the eye, which cannot move.",

  "troop.nauplius.name": "Swimming larva",
  "troop.nauplius.role": "Compass path. A quick larva: it strikes hard and carries well.",
  "troop.erythropsidinium.name": "Watcher",
  "troop.erythropsidinium.role": "Eye path. It keeps watch: it defends very well.",
  "troop.foraminifer.name": "Netcaster",
  "troop.foraminifer.role":
    "Engulfer path. It casts a net of sticky threads and hauls everything in: it carries a lot.",

  "fork.body.name": "The body",
  "path.shell.name": "Shell",
  "path.colony.name": "Colony",
  "path.greatPredator.name": "Great predator",
  "path.shell.effect": "Defence +{percent}%.",
  "path.colony.effect": "Upkeep of all daughter cells {percent}% lower.",
  "path.greatPredator.effect":
    "Attack +{percent}%. Loot from won attacks +{wonLoot}%, except from a human species.",
  "path.shell.beats": "The Shell stops the Great predator.",
  "path.greatPredator.beats": "The Great predator devours the Colony.",
  "path.colony.beats": "The Colony overwhelms the Shell.",

  "troop.coccolithophore.name": "Chalk armour",
  "troop.coccolithophore.role": "Shell path. Plates of chalk: it defends very well.",
  "troop.volvox.name": "Sphere",
  "troop.volvox.role": "Colony path. A sphere of sister cells: it strikes and defends equally.",
  "troop.ctenophore.name": "Comb",
  "troop.ctenophore.role": "Great predator path. Rows of combs: it strikes very hard.",
} as const;
