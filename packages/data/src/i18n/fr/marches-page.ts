export const frMarchesPage = {
  "march.all": "Vos marches",
  "march.balanced": "Équilibrée",
  "march.custom": "Personnalisée",
  "march.name": "Marche {n}",
  "march.ready": "Prête",
  "march.short": "Il manque {n}",
  "march.empty": "Vide",
  "march.noHero": "Sans héros",
  "march.save": "Enregistrer",
  "march.pick": "Partir avec une marche",
  "march.whyOut": "{m} · {s}. Prête à son retour.",
  "march.whyEmpty":
    "Une marche vide attend des cellules filles. Vos marches se règlent au {o:symbiosome}.",
  "march.leads": "Mène la marche {n}",
  "march.noteBalanced":
    "Équilibrée\u00A0: le jeu partage vos cellules libres en marches égales, avec de quoi attaquer et transporter. Celles qui défendent restent à la maison.",
  "march.noteCustom":
    "Personnalisée\u00A0: touchez une marche pour choisir son héros et ses cellules. Elle reste enregistrée.",
  "march.leaves.one":
    "Il manque {n} cellule fille à cette marche\u00A0: elle part avec celles qui restent.",
  "march.leaves.other":
    "Il manque {n} cellules filles à cette marche\u00A0: elle part avec celles qui restent.",
  "march.elsewhere": "{n} dans les autres marches",
  "march.posted": "{n} à la garde",
  "march.takes": "{h} mène la marche {n}. Elle n’aura plus de héros.",
  "march.takesOther": "{h} mène la marche {n}. La marche {m} n’aura plus de héros.",
  "march.takeIt": "Choisir ce héros",
  "guard.takes": "{h} défend votre cellule. Elle n’aura plus de héros défenseur.",
  "guard.leaves.one": "Il manquera {n} cellule fille à vos marches.",
  "guard.leaves.other": "Il manquera {n} cellules filles à vos marches.",
  "guard.hero": "Héros défenseur",
  "guard.placed": "Cellules placées",
  "guard.none": "Aucune",
  "guard.change": "Placer des cellules",
  "guard.best": "Choisir au mieux",
  "guard.stays": "Une cellule placée ne part jamais.",
  "guard.home": "Celles restées à la maison défendent aussi.",
} as const;

export type MarchTextKey = keyof typeof frMarchesPage;
