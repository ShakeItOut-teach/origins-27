/**
 * Textes français des rangs des cellules filles (lot 3, ADR 0104, décision 6B) : chaque rang
 * s'ouvre par une recherche au Réticulum, une fois ses organites au bon niveau. Les noms des
 * organites passent par leur clé (`{o}`), jamais écrits ici (G-34).
 */
export const frRanks = {
  "ranks.title": "Rangs des cellules filles",
  "ranks.acquired": "Rang acquis : {n}",
  "ranks.next": "Rang {n}",
  "ranks.opens": "Ouvre : {list}",
  "ranks.action": "Rechercher le rang {n}",
  "ranks.running": "Recherche du rang {n} en cours",
  "ranks.all": "Tous les rangs sont acquis.",
  "ranks.path": "Rang {n} : recherche au {o}",
  "ranks.pathRunning": "Rang {n} : recherche en cours, {d}",
  "ranks.done": "Rang {n} acquis",
  "ranks.doneText": "Ses cellules filles rejoignent la liste des naissances.",
  "gesture.rankPathLink": "Cellules filles : chemin du rang suivant touché",
} as const;
