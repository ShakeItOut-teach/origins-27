/**
 * Textes français des niveaux des cellules filles (lot 3, ADR 0104, décision 6B) : chaque niveau
 * s'ouvre par une recherche au Réticulum, une fois ses organites assez hauts. Le jeu dit « niveau »,
 * jamais « rang » (G-34, ADR 0107) ; hors du bloc qui les titre, la phrase nomme les cellules
 * filles, pour ne pas confondre avec le niveau d'un organite. Les noms des organites passent par
 * leur clé (`{o}`), jamais écrits ici.
 */
export const frRanks = {
  "ranks.title": "Niveaux des cellules filles",
  "ranks.acquired": "Niveau acquis : {n}",
  "ranks.next": "Niveau {n}",
  "ranks.opens": "Ouvre : {list}",
  "ranks.action": "Rechercher le niveau {n}",
  "ranks.running": "Recherche du niveau {n} en cours",
  "ranks.all": "Tous les niveaux sont acquis.",
  "ranks.path": "Cellules filles de niveau {n} : recherche au {o}",
  "ranks.pathRunning": "Cellules filles de niveau {n} : recherche en cours, {d}",
  "ranks.needDay": "Un organite nécessaire s’ouvre au jour {n}.",
  "ranks.needHunt":
    "Un organite nécessaire s’ouvre dès le jour {n}, après une première chasse gagnée.",
  "ranks.done": "Niveau {n} des cellules filles acquis",
  "ranks.doneText": "Ses cellules filles rejoignent la liste des naissances.",
} as const;
