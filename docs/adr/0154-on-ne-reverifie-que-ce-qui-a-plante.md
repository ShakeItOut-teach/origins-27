# ADR 0154 — Décision du propriétaire : on ne revérifie que ce qui a planté

Date : 2026-12-22 · État : décidé par le propriétaire (22/12/2026). Il change la passe 4 de la
revue `/revue` et ajoute ce qu'on fait quand ça bloque. Il remplace en partie l'ADR 0148
(décisions 3 et 9) et l'ADR 0126 (décisions 2 et 3). Le livre de règles, le verrou (C-14), le
verdict et les contrôles machine restent entiers.

Fichiers de la barrière touchés :

- `.claude/skills/revue/SKILL.md` : la passe 4, la section « Blocage », la clôture, l'état ;
- `docs/regles/README.md`, `docs/regles/communes.md` (C-14) et `docs/regles/pieges.md` : ce que
  la relecture suivante vérifie ;
- `scripts/regles/gardien.cjs` : l'en-tête de la commande `depuis`, dont la revue ne se sert plus.

## Contexte

La revue de la branche `remise-a-zero` (ADR 0153) a duré sept tours, les 21 et 22/12/2026 (état
`revues/remise-a-zero.json` du dépôt local). Le premier tour a gelé quinze points, tous corrigés.
Puis les tours 3 à 6 ont chacun ouvert un ou deux points neufs (T3-1, T4-1, T5-1, T6-1, T6-2),
trouvés en cherchant des régressions et du code sans parent dans les lignes des correctifs : un
essai qui ne pouvait pas échouer, des verrous pris sans recalcul, une phrase de l'ADR qui
promettait plus que le code, et une fonction du premier brouillon restée ouverte à tout visiteur
(T3-1). Chaque correction de texte rouvrait ainsi un tour sur des lignes voisines déjà validées.

Le propriétaire, le 22/12/2026, mot pour mot :

> « Ordre de code : une fois quelque chose vérifié, validé, on ne re vérifie que ce qui a planté.
> L'entièreté du code validé lui est envoyé tel quel sauf si ça bloque alors on re check tout »

Puis, mot pour mot : « Votre nouvelle règle « on ne revérifie que ce qui plante », à inscrire dans
la procédure de revue du dépôt. », et « En premier ».

Ce qui n'est pas entre guillemets n'est pas de lui. Ce qui est marqué _(lecture de l'auteur)_ est
l'interprétation de l'agent qui a écrit cet ADR, pas un mot du propriétaire ; les questions en fin
de page la lui soumettent.

## Ce que le texte dit clairement

1. Ce qui a été vérifié et validé n'est plus revérifié.
2. On ne revérifie que ce qui a planté.
3. Le code validé est envoyé tel quel.
4. Si ça bloque, on revérifie tout.

## Décision

1. **Premier passage inchangé.** Les passes 1 à 3 relisent toute la branche, une fois, sans
   plafond. _(lecture de l'auteur : est « validé » le code que ce passage a relu, avec ou sans
   point, et chaque point devenu `corrigé` ou `tranché`.)_
2. **Passe 4 : seuls les points encore ouverts.** Chacun est revérifié contre son critère. Un
   point `corrigé` ou `tranché` n'est plus jamais relu. Le vérificateur répond à deux questions et
   à rien d'autre : le `critere` est-il rempli ? le `ne_doit_pas_casser` tient-il ? _(lecture de
   l'auteur : « a planté » = un critère non rempli, ou un `ne_doit_pas_casser` cassé. Le point est
   alors rouvert, avec un essai de plus.)_
3. **Plus de chasse dans les correctifs.** On ne cherche plus de régression ni de « code sans
   parent » dans les lignes d'un correctif, et aucun tour ne s'ouvre sur des lignes voisines déjà
   validées. Les axes 1 (triche, serveur et données), 6 (migrations SQL) et 7 (interface et
   charte), que l'ADR 0148 relançait sur les lignes des correctifs, disparaissent de la passe 4 :
   ils cherchaient des défauts neufs dans du code déjà validé. _(lecture de l'auteur)_
4. **Le code que personne n'a relu passe une fois.** Un commit qui ne cite aucun point ouvert, et
   une résolution de conflit dans une fusion, n'ont jamais été vérifiés : ils passent par les
   passes 1 à 3, limitées à leurs lignes, et forment un tour gelé. Les reconnaître est mécanique
   (le message du commit, `git show <fusion>`), pas une relecture. Chaque commit de correction cite
   donc les points qu'il règle. _(lecture de l'auteur : la consigne ne parle que de ce qui a été
   validé.)_
5. **Fichiers croisés et sortis.** La passe 4 ne relit plus les effets croisés des fichiers que la
   base a changés, ni ce que couvraient les fichiers sortis : une fusion de la base sans conflit
   joint deux côtés validés. Un fichier sorti par un correctif est couvert par le
   `ne_doit_pas_casser` de son point ; sorti par un autre commit, c'est du code neuf (4).
   `pnpm gardien depuis` (ADR 0126) reste dans le script, mais la revue ne s'en sert plus. _(lecture
   de l'auteur)_
6. **« Sauf si ça bloque alors on re check tout ».** Ça bloque quand l'un de ces faits est constaté
   _(liste de la session qui coordonne, pas du propriétaire)_ :
   - `pnpm check` rouge ;
   - un push refusé par le crochet ;
   - la CI rouge sur la PR ou sur `main` ;
   - `pnpm gardien bon` qui échoue ;
   - une panne en ligne après la mise en ligne.

   Alors on refait toute la revue de la branche : passes 1 à 3, sur toute la branche, comme un
   premier passage ; les points trouvés forment un nouveau tour gelé. Précisions _(lecture de
   l'auteur)_ :
   - le fait touche un commit déjà soumis à la revue, ou ce qu'elle a laissé sortir. Le
     `pnpm check` rouge que l'auteur voit en écrivant ses correctifs, et le push que le crochet
     lui refuse pour cela, n'en sont pas : ce code n'est encore ni soumis ni validé ;
   - un refus qui ne vient pas d'un contrôle n'est pas un blocage : le verrou qui refuse un push
     sans verdict, `pnpm gardien bon` qui refuse parce que HEAD a bougé ou que la base a avancé ;
   - un échec qui passe à la relance sans rien changer (machine partagée saturée) ne compte pas ;
     il est noté dans l'état ;
   - les points `tranché` restent tranchés : une réponse du propriétaire n'est pas une
     vérification ;
   - après une panne en ligne, c'est la branche close qui l'a mise en ligne qui est relue en
     entier, depuis la base nommée dans son verdict ; ses points vont à la branche qui corrige.

## Ce qui ne change pas, et pourquoi cela s'accorde avec la consigne

- **Le livre de règles reste inflexible** : un point avéré se corrige, quelle que soit sa gravité.
  La consigne dit quoi revérifier, pas quoi tolérer : un point ouvert le reste tant que son
  critère n'est pas rempli.
- **Le verrou et le verdict restent** (C-14, ADR 0148 décision 5) : `pnpm gardien bon` relance
  tous les contrôles avant d'inscrire le verdict. C'est un contrôle machine, pas une relecture ; son
  échec est même l'un des faits qui disent « ça bloque ». `pnpm gardien reporte` (ADR 0119) est la
  consigne appliquée par la machine : un verdict se garde tant que rien n'a bougé.
- **Les contrôles machine restent** (`pnpm check`, le crochet, la CI) : ils ne relisent rien, ils
  détectent un blocage. Sans eux, « sauf si ça bloque » ne se verrait pas.
- **Deux essais par point** : ils bornent le nombre de fois où un point qui plante est revérifié,
  puis le confient au propriétaire. Ils ne font rien relire de validé.
- Les documents seuls partent toujours sans verdict (ADR 0127).

## Ce que l'on accepte de perdre

- Un correctif qui crée un défaut hors de son `ne_doit_pas_casser` n'est plus cherché par un
  relecteur : une faille de triche, une migration fautive, un écart à la charte, une phrase fausse
  dans un ADR. Seuls les contrôles machine le voient : `pnpm check` (règles, types, tests) et la CI
  (base de données, poids, mondes). Sur `remise-a-zero`, les cinq points ouverts après le premier
  tour (T3-1 à T6-2) n'auraient pas été cherchés. Quatre étaient des écarts entre le texte et le
  code, ou un essai qui ne pouvait pas échouer ; T3-1 était une fonction du premier brouillon
  ouverte à tout visiteur (B-10), qu'aucun contrôle machine ne voit.
- Un défaut né de la rencontre entre la branche et un changement de la base, sans conflit, n'est
  plus cherché par un relecteur. L'ADR 0119 acceptait déjà ce risque pour un verdict gardé.

## Questions au propriétaire

1. « L'entièreté du code validé lui est envoyé tel quel » : « lui », est-ce la mise en ligne ? Je
   recommande oui : le code validé part en ligne sans être relu une fois de plus.
2. Un correctif qui touche le serveur ou la base peut ouvrir une faille de triche que rien ne
   voit. Faut-il garder, sur ces seuls correctifs, la relecture « triche et données » ? Je
   recommande oui : c'est rare, mais une faille de triche est grave et aucune machine ne la voit.
3. Du code ajouté pendant la revue, qui ne corrige aucun point, est relu une fois. D'accord ? Je
   recommande oui : il n'a jamais été vérifié.
4. Quand `main` change un fichier que la branche touche aussi, sans conflit, seuls les contrôles
   machine vérifient le mélange. D'accord ? Je recommande oui : s'ils échouent, c'est un blocage,
   et tout est relu.
5. « Ça bloque » : faut-il compter le `pnpm check` rouge de l'auteur avant qu'il pousse ses
   correctifs, ou un test lent qui passe à la relance ? Je recommande non pour les deux : sinon,
   chaque faute de frappe ou machine chargée ferait tout relire.
6. Après une panne en ligne, faut-il relire toute la branche qui l'a causée, ou seulement la
   correction ? Je recommande toute la branche, puis la correction : c'est le sens de « on re check
   tout ».
7. Quand tout est relu après un blocage, vos réponses déjà données (points tranchés) sont-elles
   reposées ? Je recommande non : elles restent acquises.

## Ce qui change dans le dépôt

- `.claude/skills/revue/SKILL.md` : la passe 4 ne revérifie que les points ouverts, par deux
  questions ; le code neuf est reconnu au message des commits ; la section « Blocage » ; la
  clôture et l'état (`blocage`) le suivent.
- `docs/regles/README.md`, `docs/regles/communes.md` (C-14), `docs/regles/pieges.md` et
  `CLAUDE.md` disent ce que la relecture suivante vérifie.
- `scripts/regles/gardien.cjs` : l'en-tête de `depuis` ne la donne plus comme l'outil de la revue.
- Les ADR 0148 et 0126 renvoient ici.
