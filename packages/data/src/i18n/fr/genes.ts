/**
 * Textes français : la grille des gènes (ADR 0111). Trois lignes de gènes, une colonne par
 * famille ; on prend des gènes ligne après ligne, pour toujours ; deux traits relient les choix ;
 * la dernière ligne annonce l'APEX. Aucun chiffre d'équilibrage n'est écrit ici : il entre par
 * un paramètre (règle B-24).
 */
export const frGenes = {
  "genes.take": "Prendre ces {n} gènes",
  "genes.takeOne": "Prendre ce gène",
  "genes.pickMore": "Touchez encore {n} gènes.",
  "genes.pickMoreOne": "Touchez encore un gène.",
  "genes.swap": "Croiser les traits",
  "genes.confirm.title": "Choix définitif",
  "genes.confirm.text": "Les {n} autres gènes de cette ligne ne pourront plus être pris.",
  "genes.confirm.go": "Prendre pour toujours",
  "genes.confirm.back": "Revenir",
  "genes.trait.0": "1er trait",
  "genes.trait.1": "2e trait",
  "genes.legend.0": "Premier trait",
  "genes.legend.1": "Second trait",
  "genes.discarded": "Écarté",
  "genes.row.label": "Ligne {n}",
  "genes.row.opensDay": "S’ouvre au jour {n}.",
  "genes.row.opensChapter": "S’ouvre au chapitre « {name} ».",
  "genes.row.opensAfter": "S’ouvre une fois la ligne du dessus choisie.",
  "genes.cell.owned": "{name}, pris, {trait}.",
  "genes.cell.picked": "{name}, touché, {trait}.",
  "genes.cell.open": "{name}, à prendre.",
  "genes.cell.discarded": "{name}, écarté.",
  "genes.cell.locked": "{name}, ligne fermée.",
  "genes.detail.owned": "Vous portez ce gène.",
  "genes.detail.picked": "Touché, pas encore pris.",
  "genes.detail.open": "Libre dans cette ligne : touchez-le pour le choisir.",
  "genes.detail.discarded": "Écarté : d’autres gènes ont été pris dans cette ligne.",
  "genes.detail.lineageHow": "{n} gènes de cette famille, un par ligne, ouvrent sa lignée.",
  "genes.apex.title": "Votre APEX",
  "genes.apex.text": "Vos gènes sont tous choisis. Voici la lignée qui sortira des eaux.",
  "gesture.geneGrid": "Grille des gènes ouverte",
  "gesture.geneRowConfirm": "Gènes : choix définitif montré",
  "gesture.geneTraitsSwap": "Gènes : traits croisés",
} as const;
