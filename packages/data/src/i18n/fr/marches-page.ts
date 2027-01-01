export const frMarchesPage = {
  "march.all": "Vos marches",
  "march.balanced": "Équilibrée",
  "march.custom": "Personnalisée",
  "march.name": "Marche {n}",
  "march.ready": "Prête",
  "march.short": "Il manque {n}",
  "march.empty": "Vide",
  "march.out": "En route\u00A0: {t}",
  "march.noHero": "Sans héros",
  "march.save": "Enregistrer",
  "march.pick": "Partir avec une marche",
  "march.leads": "Mène la marche {n}",
  "march.noteBalanced":
    "Équilibrée\u00A0: le jeu partage vos cellules libres en marches égales, avec de quoi attaquer et transporter.",
  "march.noteCustom":
    "Personnalisée\u00A0: touchez une marche pour choisir son héros et ses cellules. Elle reste enregistrée.",
  "march.leaves.one":
    "Il manque {n} cellule fille à cette marche\u00A0: elle part avec celles qui restent.",
  "march.leaves.other":
    "Il manque {n} cellules filles à cette marche\u00A0: elle part avec celles qui restent.",
  "guard.hero": "Héros défenseur",
  "guard.placed": "Cellules placées",
  "guard.none": "Aucune",
  "guard.change": "Placer des cellules",
  "guard.best": "Les meilleures",
  "guard.stays": "Une cellule placée ne part jamais.",
  "guard.home": "Celles restées à la maison défendent aussi.",
} as const;

export type MarchTextKey = keyof typeof frMarchesPage;
