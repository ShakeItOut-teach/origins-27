# ADR 0118 — Les décisions du propriétaire : la machine contrôle la ponctuation, le nom des lignées et la page de présentation

Date : 2026-12-15 · État : décision du propriétaire du 15/12/2026. Elle complète l'ADR 0100 (les
règles strictes de la charte) et la règle F-14.

## Contexte

Le propriétaire a écrit, mot pour mot :

> « J'ai besoin d'honnêteté, on consomme une quantité folle de tokens je cherche à comprendre
> pourquoi, comment optimiser cela sans que le code descende en qualité »

Claude lui a proposé quatre réglages (ses mots, pas ceux du propriétaire). Le premier était :

> Confier au programme les contrôles mécaniques. Espaces insécables, noms officiels des lignées,
> pages fabriquées par le script : un programme les vérifie gratuitement à chaque fois, sans
> jamais oublier. Le gardien garde la vraie relecture, mais il ne refuse plus pour une virgule.

Il a répondu, mot pour mot :

> « Oui, les quatre »

Ce qui n'est pas entre guillemets n'est pas de lui.

L'exemple qui a fait la demande : l'accroche de la page de présentation (ADR 0114) a demandé trois
relectures du gardien. La première l'a refusée pour une espace ordinaire avant « : » (G-35) et
pour « tyrannosaur » au lieu de « Tyrannosaurus » (G-34). La charte marquait ces deux contrôles
« Machine, à construire ».

## Décision

1. **G-35, la ponctuation française, est contrôlée par la machine** dans les textes français du
   jeu (`fr`, `frLink`, `frScience`) et sur la page française de présentation (son texte, celui
   de ses images et de ses balises `meta`) : une espace insécable (fine ou non), jamais une espace
   ordinaire ni un signe collé au mot, avant « : ; ? ! » et à l'intérieur des guillemets « » ;
   les points de suspension en un seul signe. Une heure (« 10:30 ») et une adresse (« https:// »)
   ne sont pas de la ponctuation. Le tiret « — » reste au gardien.
2. **Les écarts sont corrigés dans le même changement, sans dette** (règle de la charte, § 13) :
   236 textes français avaient une espace ordinaire avant la ponctuation ou après « ; cinq lignes des
   textes propres à la page de présentation en avaient aussi. Le texte anglais d'une capture, qui avait
   « (in French) : », a perdu son espace à la française.
3. **G-34, pour le nom des lignées, est contrôlée par la machine** : dans chaque langue, un mot qui
   commence comme le nom d'une lignée (ses six premières lettres, sans accents) est ce nom, au
   singulier ou au pluriel, dans les textes du jeu et sur la page de présentation. Le nom savant
   de chaque planche (« Tyrannosaurus rex », en latin) n'est pas un nom du jeu et n'est pas lu.
   Les autres mots interdits de G-34 (« troupes », « e-mail »…) restent « à construire » : les
   remplacer demande de choisir chaque mot, et plusieurs sont dans des décisions récentes.
4. **La page de présentation est relue telle que la fabrique son script.**
   `scripts/make-presentation.cjs` n'écrit plus rien quand un test le charge ; le test compare,
   octet par octet, ce qu'il fabrique aux deux pages publiées. Changer un texte du jeu que la page
   montre demande donc de relancer le script dans le même changement.

## Conséquences

- Une erreur de ponctuation, un nom de lignée faux ou une page retouchée à la main fait échouer
  `pnpm check` : elle est arrêtée avant d'arriver au gardien, sans relecture.
- Le gardien relit toujours tout changement en entier. Il n'a plus à vérifier ces points à la main.
- Les autres réglages acceptés par « Oui, les quatre » sont décrits ailleurs : le verdict gardé
  quand un changement est identique (ADR à part), et deux règles de travail de l'atelier (au plus
  quatre chantiers en même temps, un modèle moins cher pour les tâches mécaniques), hors du dépôt.

## Ce qui change dans le dépôt

- `packages/data/src/charte.test.ts` : les contrôles G-35 et G-34 (lignées) des textes du jeu.
- `packages/client/src/theme/presentation.test.ts` : la page de présentation (mêmes détecteurs,
  recopiés : `data` ne lit rien du client, règle C-06).
- `packages/client/src/game/chat.ts` : une citation de la discussion se reconnaît avec des espaces
  ordinaires comme avec des insécables. Les messages gardés en base, écrits avant ce changement,
  ne sont donc pas recités dans une réponse (test dans `chat.test.ts`).
- `scripts/make-presentation.cjs` : ses textes français à la française ; il n'écrit plus rien quand
  un test le charge.
- Les textes français de `packages/data/src/i18n/`, et les deux pages refaites par le script.
- `docs/identite/charte.md` (G-34, G-35, § 12) et `docs/regles/interface.md` (règle F-14) disent
  ce que la machine contrôle désormais.
