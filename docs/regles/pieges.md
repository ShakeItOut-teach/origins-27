# Avant le gardien : les pièges et l'attaque de son propre travail

À lire d'office en mode `lance` seulement ; en mode `atelier`, voir [essentiel.md](essentiel.md)
(ADR 0276).

Ce n'est pas un cahier de règles : aucune règle nouvelle ici, seulement celles des trois cahiers
(`communes.md`, `backend.md`, `interface.md`) qui font refuser le plus souvent, et la façon de
les trouver soi-même avant la relecture. Décision du propriétaire : ADR 0133.

Une relecture complète du gardien coûte cher. Le passage à origins27.com (ADR 0132) en a demandé
quatre, parce que chaque refus faisait découvrir le problème suivant. L'auteur lit cette page
**avant d'écrire**, puis **attaque son travail** avant de le remettre.

## Les pièges qui font refuser le plus souvent

Relevés dans les refus réels du gardien. Pour chacun : la règle, puis la question à se poser.

1. **Un test qui ne prouve rien** (`C-10`). Enlève ta correction : ton test échoue-t-il ? Sinon,
   il ne prouve pas ce qu'il dit. Fais au moins une contre-épreuve par comportement nouveau, et
   dis-la dans ton compte rendu.
2. **Un test qui n'a jamais tourné** (`C-10`). Un test SQL, un essai de la CI seule, un script :
   l'as-tu vu passer, puis échouer quand tu casses le code ? Sinon, dis-le tel quel.
3. **La partie du joueur perdue** (`F-06`, `B-05`, `B-06`). Pour chaque écriture et chaque échange avec
   le serveur : que se passe-t-il si la réponse se perd, si la page se recharge au milieu, si
   deux onglets agissent en même temps, si le joueur revient des heures plus tard ? Une même
   chose ne doit jamais pouvoir être faite deux fois, ni être perdue des deux côtés.
4. **Un lien ou une entrée piégés** (`B-02`, `F-06`). Qu'obtient quelqu'un qui envoie ce lien,
   ce corps ou ce fragment à un autre joueur ? Toute entrée est bornée, et ce qui ouvre une
   session se prouve par l'appareil, jamais par la seule possession d'un lien.
5. **Une page blanche ou figée** (`F-04`, `F-05` à l'écran ; `B-15` côté serveur). Chaque appel
   a sa durée maximale ; chaque panne imprévue montre un écran qui dit quoi faire, avec un
   moyen de réessayer.
6. **Une requête ou une table sans borne** (`B-12`, `B-13`). Chaque requête a un index qui
   correspond à sa condition, et une limite. Chaque table a une purge, et la purge elle-même est
   bornée.
7. **Le stockage local mal tenu** (`F-19`). Une clé versionnée (`….v1`), une valeur absente,
   abîmée ou refusée par le navigateur : chaque cas est géré et testé.
8. **Un document qui dit autre chose que le code** (`C-15`). Relis ton ADR, tes textes à l'écran,
   les tâches du plan (`docs/plans/`), `CLAUDE.md` et le modèle de PR contre ce que fait vraiment
   le code, chiffres et délais compris.
9. **Une nouveauté sans mesure** (`C-17`). Que compteras-tu pour savoir si ça marche ? La mesure
   est lue quelque part (`/stats`).
10. **Un changement visible sans captures** (`F-10`, `F-05`). Téléphone (375 px) et ordinateur
    (`F-10`), et chaque état : attente, réussite, panne (`F-05`).
11. **Deux idées dans un changement** (`C-13`). Si ton compte rendu dit « et aussi », c'est
    peut-être deux changements.
12. **Les mots du propriétaire** (`C-15`). Une décision du propriétaire est citée mot pour mot,
    avec la question qu'on lui a posée. Ce qui n'est pas de lui est marqué comme tel.
13. **Un fichier de la barrière sans son ADR** (`C-02`). L'ADR nomme chaque fichier de la
    barrière qu'il touche, par son chemin entier, pas seulement son dossier : la machine ne
    vérifie que le dossier, le gardien vérifie chaque fichier.
14. **Une mécanique visible avant son déblocage** (`F-03`, `B-23`). Un écran neuf, une couche de
    la carte, une légende, une icône : chacun lit-il la table de déblocage avant de se montrer,
    et le serveur refuse-t-il l'ordre au même palier ? Joue un joueur du palier 0, puis du palier
    juste avant : rien de ce qu'il ne peut pas encore faire ne doit se voir ni se calculer.
15. **Un tirage prévisible que le joueur peut choisir** (`B-19`). Le client connaît la graine :
    il calcule d'avance chaque tirage. Si l'index d'un tirage dépend d'un moment que le joueur
    choisit (quand il gagne ou ouvre un coffre, l'ordre de ses ordres), il peut placer le bon
    tirage là où il veut. Chaque flux de hasard est indexé par un compteur à lui, que le joueur
    ne peut pas décaler ; un test le prouve en jouant les deux ordres possibles.
16. **Un pourquoi écrit en commentaire** (`C-04`, ADR 0158). Le code n'a aucun commentaire, tests
    compris, ni renvoi « voir ADR … ». Ce que le code ne dit pas par ses noms va dans l'ADR ou la
    spécification du changement. En déplaçant du code vers un fichier neuf, retire ses
    commentaires : un fichier neuf n'y a pas droit. Un commentaire retiré se note par `pnpm dette`.
    Un commentaire en dette que ton changement rend faux se retire (`pnpm dette`), il ne se
    corrige pas.

## Attaquer son propre travail

Avant de remettre au gardien, l'auteur cherche à casser ce qu'il vient d'écrire, comme le ferait
le gardien :

- Pour chaque piège ci-dessus qui touche ton changement, écris le scénario qui le déclencherait,
  puis un test qui le joue. Les cas « réseau coupé », « rechargement », « deux onglets »,
  « plus tard » et « lien piégé » sont les plus rentables.
- Lance aussi ce que seule la CI lancerait : `pnpm build` et `pnpm poids` pour l'écran, et le
  SQL sur une vraie base quand tu en as une.
- Dans ton compte rendu, ajoute une section **« Ce que j'ai essayé de casser »** : chaque
  scénario, le test qui le couvre, et ce qui reste non couvert.

Le gardien ne relit pas moins pour autant : au premier passage, il relit tout. Ensuite, il ne
revérifie que ce qui a planté, et l'axe 1 sur les lignes des correctifs qui le déclenchent
(serveur, base, ordre, ce qu'un joueur voit d'un autre, `sw.js`) (ADR 0154), et relit une fois le code qui ne corrige aucun point ; si ça bloque, il refait tout
(ADR 0154). Cette page sert à ce qu'il ne trouve rien.

## Tenir cette liste à jour

Quand le gardien refuse pour un piège absent de cette liste, il le signale dans son verdict
(« piège nouveau »). Celui qui coordonne l'ajoute ici, avec la règle concernée.
