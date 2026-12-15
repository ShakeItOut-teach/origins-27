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
  "centro.stat.attack": "Attaque",
  "centro.stat.defense": "Défense",
  "centro.stat.carry": "Porte",
  "centro.stat.eats": "Mange",
  "centro.stat.birth": "Naît en",
  "centro.stat.eatsValue": "{n} / h",
  "centro.stat.speed":
    "Vitesse : la même pour toutes. Un trajet dépend de la distance et de tout ce qui accélère ou ralentit votre organisme.",
  "centro.stat.title": "Fiche : {name}",
  "gesture.troopSheet": "Cellule fille choisie au Centrosome",
  "gesture.lockedTroops": "«\u00A0?\u00A0» d’une cellule fille fermée ouvert au Centrosome",
  "gesture.birthQueued": "Naissance mise en file derrière une autre",
  "gesture.birthsOutrun": "Naissance lancée au-delà de la production",
  "centro.force.attack": "Attaque de toutes vos cellules filles : {n}",
  "centro.force.defense": "Défense de toutes vos cellules filles : {n}",
  "centro.force.carry": "Ce qu’elles portent ensemble : {n}",
  "centro.force.upkeep": "Ce qu’elles mangent par heure : {n}",
  "centro.card.label": "{name}, vous en avez {n}",
  "centro.card.stats": "Attaque {attack}, défense {defense}, naît en {time}",
  "centro.add": "+{n}",
  "centro.bar.eats": "Mange {n} par heure",
  "centro.help.open": "Comment marche le Centrosome ?",
  "centro.help.intro":
    "Le Centrosome fait naître vos cellules filles. Elles chassent, attaquent les rivaux et gardent la cellule.",
  "centro.help.attack": "Sa force quand elle part chasser ou attaquer.",
  "centro.help.defense": "Sa force à la maison, quand un rival vous attaque.",
  "centro.help.carry": "Le sucre qu’elle rapporte d’une attaque.",
  "centro.help.eats":
    "Ce qu’elle mange chaque heure. Si la réserve se vide, les cellules en trop meurent de faim.",
  "centro.help.time": "Le temps qu’elle met à naître.",
  "centro.help.level": "Son niveau, en couleur : plus il est haut, plus elle est forte.",
  "centro.help.closed":
    "Sous un cadenas, celles dont le niveau reste à rechercher\u00A0: leur «\u00A0?\u00A0» dit comment les ouvrir.",
  "centro.help.make":
    "« +1 » en fait naître une. Touchez une carte pour en faire naître plus d’un coup.",
  "centro.locked.label": "{name}, fermée",
  "centro.locked.why": "Comment ouvrir {name}\u00A0?",
  "gesture.foldHelpCentrosome": "Aide « ? » ouverte : Centrosome",
} as const;
