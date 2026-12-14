/**
 * English texts for the redesigned Centrosome (ADR 0096): what you have, what is being born (the
 * queue), what you can grow, a daughter cell's sheet, and the cells still locked.
 */
export const enCentrosome = {
  "centro.perHour": "−{n} / h",
  "centro.upkeepAdds": "+{n} / h",
  "centro.upkeepOutruns": "Production will fall short: without harvests, famine will kill some.",
  "centro.born.title": "Births",
  "centro.born.lot": "{troop} × {n}",
  "centro.born.now": "growing",
  "centro.born.left": "{d} · ends {at}",
  "centro.born.full": "Queue full: {n} batches waiting. Add to the last one, or wait.",
  "centro.make.title": "Grow",
  "centro.closed.title": "Locked · {n}",
  "centro.strong.soft": "×{n} against soft prey",
  "centro.strong.aggressive": "×{n} against aggressive prey",
  "centro.strong.fleeing": "×{n} against fleeing prey",
  "centro.stat.attack": "Attack",
  "centro.stat.defense": "Defence",
  "centro.stat.carry": "Carries",
  "centro.stat.eats": "Eats",
  "centro.stat.birth": "Born in",
  "centro.stat.eatsValue": "{n} / h",
  "centro.stat.speed":
    "Speed: the same for all. A trip depends on the distance and on everything that speeds up or slows down your organism.",
  "centro.stat.title": "Sheet: {name}",
  "gesture.troopSheet": "Daughter cell sheet opened in the Centrosome",
  "gesture.lockedTroops": "Locked daughter cells unfolded in the Centrosome",
  "gesture.birthQueued": "Birth queued behind another",
  "gesture.birthsOutrun": "Birth launched past production",
} as const;
