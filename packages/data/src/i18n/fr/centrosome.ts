/**
 * Textes français du Centrosome repensé (ADR 0096) : ce qu'on a, ce qui naît (la file), ce qu'on
 * peut faire naître, la fiche d'une cellule fille, les cellules encore fermées.
 */
export const frCentrosome = {
  "centro.perHour": "−{n} / h",
  "centro.upkeepAdds": "+{n} / h",
  "centro.upkeepOutruns": "La production ne suivra plus\u00A0: sans récolte, la famine en tuera.",
  "centro.born.title": "Naissances",
  "centro.born.lot": "{troop} × {n}",
  "centro.born.now": "en cours",
  "centro.born.left": "{d} · fin {at}",
  "centro.born.full": "File pleine : {n} lots attendent. Ajoutez au dernier, ou attendez.",
  "centro.make.title": "Faire naître",
  "centro.closed.title": "Fermées · {n}",
  "centro.strong.soft": "×{n} contre les proies molles",
  "centro.strong.aggressive": "×{n} contre les proies agressives",
  "centro.strong.fleeing": "×{n} contre les proies fuyantes",
  "centro.stat.attack": "Attaque",
  "centro.stat.defense": "Défense",
  "centro.stat.carry": "Porte",
  "centro.stat.eats": "Mange",
  "centro.stat.birth": "Naît en",
  "centro.stat.eatsValue": "{n} / h",
  "centro.stat.speed":
    "Vitesse : la même pour toutes. Un trajet dépend de la distance et de tout ce qui accélère ou ralentit votre organisme.",
  "centro.stat.title": "Fiche : {name}",
  "gesture.troopSheet": "Fiche d’une cellule fille ouverte au Centrosome",
  "gesture.lockedTroops": "Cellules filles fermées dépliées au Centrosome",
  "gesture.birthQueued": "Naissance mise en file derrière une autre",
  "gesture.birthsOutrun": "Naissance lancée au-delà de la production",
} as const;
