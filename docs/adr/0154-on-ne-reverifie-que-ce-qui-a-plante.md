# ADR 0154 — Décision du propriétaire : on ne revérifie que ce qui a planté

Date : 2026-12-22 · État : décidé par le propriétaire (22/12/2026). Il change la passe 4 de la
revue `/revue` et ajoute ce qu'on fait quand ça bloque. Il remplace en partie l'ADR 0148
(décisions 3 et 9) et l'ADR 0126 (décisions 2 et 3). Le livre de règles, le verrou (C-14), le
verdict et les contrôles machine restent entiers.

Changé par l'ADR 0276 (01/01/2027) : en mode `atelier`, une seule relecture, et seulement pour les
fichiers sensibles ; en mode `lance`, rien ne change ici.

Fichiers de la barrière touchés :

- `.claude/skills/revue/SKILL.md` : la passe 4, la section « Blocage », la clôture, l'état ;
- `docs/regles/README.md`, `docs/regles/communes.md` (C-14) et `docs/regles/pieges.md` : ce que
  la relecture suivante vérifie ;
- `scripts/regles/gardien.cjs` : l'en-tête et les textes de la commande `depuis`, dont la revue ne
  se sert plus.

Remplacé en partie par l'ADR 0206 (25/12/2026 ; gardé après l'essai, ADR 0213) : un point avéré de rangement interne ne se
corrige plus avant la sortie (« Ce qui ne change pas », premier point).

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

La session qui coordonne lui a ensuite posé ces questions, le 22/12/2026, mot pour mot :

> « **Une vraie question :**
>
> 1. Garde-t-on une seule exception ? Quand une correction touche le serveur ou la base de
>    données, un relecteur vérifierait quand même la triche et les données. Je le recommande : une
>    faille de triche est rare mais grave, et aucune machine ne la voit.
>
> **Six précisions, avec ma proposition :**
>
> 2. Le code validé part en ligne sans être relu une fois de plus. **Oui.**
> 3. Du code ajouté pendant la revue, qui ne corrige rien de ce qui a été relevé, est relu une
>    fois, puisque personne ne l'a jamais vérifié. **Oui.**
> 4. Quand main change un fichier que la branche touche aussi, sans conflit, seules les
>    vérifications automatiques contrôlent le mélange. **Oui.**
> 5. Une erreur de l'auteur corrigée avant qu'il envoie son code, ou un test lent qui passe au
>    second essai, ne compte pas comme un blocage. **Oui.**
> 6. Après une panne en ligne, on relit toute la branche qui l'a causée, puis sa correction.
>    **Oui.**
> 7. Après un blocage, vos réponses déjà données restent acquises : on ne vous repose pas les
>    questions. **Oui.** »

Sa réponse, le 22/12/2026, mot pour mot : « Oui pour tout ».

Ce qui n'est pas entre guillemets n'est pas de lui. Une phrase qui renvoie à une question est
couverte par sa réponse ; le reste dit comment la revue applique la consigne, et c'est l'agent
qui l'a écrit, pas le propriétaire.

## Ce que le texte dit clairement

1. Ce qui a été vérifié et validé n'est plus revérifié.
2. On ne revérifie que ce qui a planté.
3. Le code validé est envoyé tel quel.
4. Si ça bloque, on revérifie tout.

## Décision

1. **Premier passage inchangé.** Les passes 1 à 3 relisent toute la branche, une fois, sans
   plafond. Est « validé » le code que ce passage a relu, avec ou sans point, et chaque point
   devenu `corrigé` ou `tranché`. Ce code part en ligne sans être relu une fois de plus
   (question 2).
2. **Passe 4 : seuls les points encore ouverts.** Chacun est revérifié contre son critère. Un
   point `corrigé` ou `tranché` n'est plus jamais relu. Le vérificateur répond à deux questions et
   à rien d'autre : le `critere` est-il rempli ? le `ne_doit_pas_casser` tient-il ? « A planté »
   veut dire : un critère non rempli, ou un `ne_doit_pas_casser` cassé. Le point est alors
   rouvert, avec un essai de plus.
3. **Plus de chasse dans les correctifs, sauf la triche.** On ne cherche plus de régression dans
   les lignes d'un correctif, et aucun tour ne s'ouvre sur des lignes voisines déjà validées.
   Les axes 6 (migrations SQL) et 7 (interface et charte), que l'ADR 0148 relançait sur les
   lignes des correctifs, disparaissent de la passe 4 : ils cherchaient des défauts neufs dans du
   code déjà validé. **Une exception** (question 1, posée pour une correction qui touche le
   serveur ou la base de données) : quand un correctif touche ce qui déclenche l'axe 1 dans la
   table du skill (`packages/server/`, `supabase/`, un ordre, ce qu'un joueur voit d'un autre,
   `sw.js` ; cette liste est une lecture de la session qui coordonne), un relecteur de l'axe 1
   (triche, serveur et données) relit les lignes de ce correctif, et seulement elles, pas les
   lignes voisines déjà validées. Ce qu'il trouve, confirmé par un relecteur neuf comme en
   passe 2, rouvre le point dont il touche les lignes (en cas de doute, chaque point que le commit
   cite) ; il ne crée pas de point.
4. **Le code que personne n'a relu passe une fois** (question 3). Un commit qui ne cite aucun
   point ouvert, un morceau d'un correctif qui ne sert aucun des points qu'il cite, une
   résolution de conflit dans une fusion, et les commits qu'amène la fusion d'une autre branche
   que la base n'ont jamais été vérifiés : ils passent par les passes 1 à 3, limitées à leurs
   lignes, et forment un tour gelé. Les reconnaître est un constat, pas une relecture : le message
   du commit, `git show --remerge-diff <fusion>`, et le vérificateur qui relève, sans le juger,
   ce qui ne sert aucun point. Chaque commit de correction cite donc les points qu'il règle.
5. **Fichiers croisés et sortis.** La passe 4 ne relit plus les effets croisés des fichiers que la
   base a changés, ni ce que couvraient les fichiers sortis : une fusion de la base sans conflit
   joint deux côtés validés. Un fichier sorti par un correctif est couvert par le
   `ne_doit_pas_casser` de son point ; sorti par un autre commit, c'est du code neuf (4).
   `pnpm gardien depuis` (ADR 0126) reste dans le script, mais la revue ne s'en sert plus
   (question 4).
6. **« Sauf si ça bloque alors on re check tout ».** Ça bloque quand l'un de ces faits est constaté
   _(liste de la session qui coordonne ; les questions 5 et 6 en précisent les bords)_ :
   - `pnpm check` rouge ;
   - un push refusé par le crochet ;
   - la CI rouge sur la PR ou sur `main` ;
   - `pnpm gardien bon` qui échoue ;
   - une panne en ligne après la mise en ligne.

   Alors on refait toute la revue de la branche : passes 1 à 3, sur toute la branche, comme un
   premier passage ; les points trouvés forment un nouveau tour gelé. Précisions :
   - le fait touche un commit déjà soumis à la revue, ou ce qu'elle a laissé sortir. Le
     `pnpm check` rouge que l'auteur voit en écrivant ses correctifs, et le push que le crochet
     lui refuse pour cela, n'en sont pas : ce code n'est encore ni soumis ni validé (question 5) ;
   - un refus qui ne vient pas d'un contrôle n'est pas un blocage : le verrou qui refuse un push
     sans verdict, le travail de CI « Verdict du gardien » rouge sur une PR qui n'a pas encore de
     verdict, `pnpm gardien bon` qui refuse parce que HEAD a bougé ou que la base a avancé. Des
     contrôles qui modifient des fichiers, eux, bloquent ;
   - un échec qui passe à la relance sans rien changer (machine partagée saturée) ne compte pas ;
     il est noté dans l'état, à part (question 5) ;
   - les points `tranché` restent tranchés : une réponse du propriétaire n'est pas une
     vérification, et ne lui est pas reposée (question 7) ;
   - après une panne en ligne, on relit toute la branche qui l'a causée, puis sa correction
     (question 6). Une branche close se relit depuis la base nommée dans son verdict ; une CI
     rouge sur `main` fait relire les branches dont le verdict est entré par ce push ;
   - le fait constaté devient un point bloquant du nouveau tour, la sortie du contrôle à
     l'appui : la revue ne se clôt pas tant qu'il n'est pas corrigé.

## Ce qui ne change pas, et pourquoi cela s'accorde avec la consigne

- **Le livre de règles reste inflexible** : un point avéré se corrige, quelle que soit sa gravité.
  La consigne dit quoi revérifier, pas quoi tolérer : un point ouvert le reste tant que son
  critère n'est pas rempli.
- **Le verrou et le verdict restent** (C-14, ADR 0148 décision 5) : `pnpm gardien bon` relance
  `pnpm check` avant d'inscrire le verdict ; la CI lance le reste (construction, poids, base,
  mondes, format des commits), et la revue la lit avant d'écrire `clos`. C'est un contrôle
  machine, pas une relecture ; son échec est même l'un des faits qui disent « ça bloque ».
  `pnpm gardien reporte` (ADR 0119) est la consigne appliquée par la machine : un verdict se garde
  tant que rien n'a bougé.
- **Les contrôles machine restent** (`pnpm check`, le crochet, la CI) : ils ne relisent rien, ils
  détectent un blocage. Sans eux, « sauf si ça bloque » ne se verrait pas.
- **Deux essais par point** : ils bornent le nombre de fois où un point qui plante est revérifié,
  puis le confient au propriétaire. Ils ne font rien relire de validé.
- Les documents seuls partent toujours sans verdict (ADR 0127).

## Ce que l'on accepte de perdre

- Un correctif qui crée un défaut hors de son `ne_doit_pas_casser` n'est plus cherché par un
  relecteur, sauf une faille de triche, de serveur ou de données dans ses propres lignes
  (décision 3). Une migration fautive, un écart à la charte, une phrase fausse dans un ADR, et un
  défaut de triche dans des lignes voisines non touchées ne sont vus que par les contrôles
  machine : `pnpm check` (règles, types, tests) et la CI (base de données, poids, mondes). Sur
  `remise-a-zero`, quatre des cinq points ouverts après le premier tour (T4-1 à T6-2) n'auraient
  pas été cherchés : des écarts entre le texte et le code, ou un essai qui ne pouvait pas échouer.
  Le cinquième, T3-1, une fonction du premier brouillon ouverte à tout visiteur (B-10), touchait
  la base ; il ne serait vu que si le relecteur de l'axe 1 le trouvait dans les lignes du
  correctif.
- Un défaut né de la rencontre entre la branche et un changement de la base, sans conflit, n'est
  plus cherché par un relecteur (question 4). L'ADR 0119 acceptait déjà ce risque pour un
  verdict gardé.

## Ce qui change dans le dépôt

- `.claude/skills/revue/SKILL.md` : la passe 4 ne revérifie que les points ouverts, par deux
  questions, plus l'axe 1 sur les lignes d'un correctif qui le déclenche ; le code neuf est
  reconnu au message des commits ; la section « Blocage » ; la clôture et l'état (`blocage`) le
  suivent.
- `docs/regles/README.md`, `docs/regles/communes.md` (C-14), `docs/regles/pieges.md` et
  `CLAUDE.md` disent ce que la relecture suivante vérifie.
- `scripts/regles/gardien.cjs` : l'en-tête et les textes de `depuis` ne la donnent plus comme
  l'outil de la revue ; `scripts/regles/regles.test.cjs` : le libellé de son essai.
- Les ADR 0148 et 0126 renvoient ici.
