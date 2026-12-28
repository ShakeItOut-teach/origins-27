# Plan — le risque de l'attaque, l'activité qui paie

Date : 2026-12-08 · Décision : ADR 0080 · Livre de règles : `docs/regles/`

L'audit des 27 chemins a montré que l'attaque ne comportait aucun risque. Le propriétaire a
choisi une réponse systémique (ADR 0080). Ce plan garde ce qui reste à faire.

**Comment s'en servir.** Une tâche = une branche courte partie de `origin/main`, dans un
sous-dossier de `C:\Users\thier\Desktop\origins-27` nommé comme elle. Le test d'abord, puis le code,
et `pnpm check` au vert. Ensuite la revue `/revue <branche>` close (`pnpm gardien bon "…"`), la
fusion sur `main`, la CI et le contrôle du site en ligne. Ce qui se voit est d'abord montré au
propriétaire.

### RA-01 — Des défensifs bien gardés, un robot qui compte ses pertes

- **Rôle :** session « risque de l'attaque »
- **Fait :** le 08/12/2026 (branche `risque-attaque`, ADR 0080, décision 1) : la garde des
  défensifs passe de 1,7 à 3 fois la moyenne ; le robot qui pille compte ses pertes.

### RA-02 — Un accélérateur par nouvel ennemi

- **Rôle :** session « risque de l'attaque »
- **Fait :** le 08/12/2026 (branche `nouvel-ennemi`).
- **Quoi :** ADR 0080, décision 2. Le premier pillage réussi contre un organisme rapporte une
  accélération d'une heure, une fois l'accélérateur ouvert (palier 7) ; la liste des ennemis
  déjà pillés entre dans la sauvegarde. Le bandeau de l'attaque rentrée le dit, avec le nombre
  réellement gagné. Un test par palier : rien n'est montré ni proposé avant le palier 7. Sa
  mesure d'usage (règle C-17) et sa ligne du journal d'équilibrage, avant et après.

### RA-03 — Des réserves qui ne se remplissent plus toutes seules

- **Rôle :** session « réserves » (`equilibrage`)
- **Fait :** le 08/12/2026 (branche `ra-03-reserves`), pour la décision 3 : rangs supérieurs à
  165 % par rang, briques ×4 pour le Noyau, les organites du palier 4 et plus et les évolutions,
  Vacuole deux fois plus grande. Deux tests des robots gardent les cibles (`human.test.ts`). Les deux cibles sont atteintes (journal d'équilibrage). La décision 4 (protections)
  est faite le même jour (branche `ra-03-protections`) après le choix du propriétaire
  (« baisser les deux très faiblement ») : nuit protégée de 7 h 30 au lieu de 8 heures, pertes de
  la défense à 15,5 % au lieu de 15 %. « trois » recule d'environ 8 rangs en médiane sur 72 saisons
  (journal d'équilibrage).
- **Quoi :** ADR 0080, décisions 3 et 4. Les constructions coûtent davantage et les
  protections (part de la réserve à l'abri, boucliers) baissent, pour qu'un joueur présent
  dépense en continu et pille pour lancer son prochain bâtiment. Cible mesurée par les robots :
  la réserve d'un joueur présent n'est presque jamais pleine ; le joueur présent et avisé qui
  attaque finit devant celui qui récolte. Chiffres et mesures dans `docs/equilibrage/journal.md`.

### RA-04 — Le classement des meilleurs héros

- **Rôle :** à prendre
- **Attend :** rien : les héros viennent des coffres (ADR 0135), le compagnon n'existe plus (ADR 0170).
- **Quoi :** un classement de plus (ADR 0080, décision 6). Il devait être rangé par l'expérience du héros :
  les héros des coffres n'en ont pas, donc ce qui les classe est à redemander au propriétaire.

### RA-05 — Refaire la boucle des 200 saisons

- **Rôle :** à prendre
- **Attend :** RJ-09 (fait), RA-01, RA-02, RA-03.
- **Quoi :** la suite 3 de l'audit (`docs/audits/2026-12-08-audit-27-chemins.md`) : les mêmes
  graines (0 à 199), les mêmes profils, comparées chiffre à chiffre à l'audit du 8 décembre.
  Pour l'effet d'une branche, comparer aussi la même graine jouée avec et sans la fourche, comme
  le journal de RJ-09 (ADR 0079) : l'écart d'un monde à l'autre dépasse l'effet d'une branche.
- **À savoir (28/12/2026) :** l'audit du 8 décembre vient d'un robot qui dormait sans sa nuit protégée ; il est corrigé depuis
  (journal d'équilibrage, « La nuit du robot couvre son sommeil »). Comparer à cet audit mêle donc le changement du jeu et celui du
  robot : jouer aussi la boucle avec l'ancien robot (`packages/bots/src/human.ts` à eaa157d3).
