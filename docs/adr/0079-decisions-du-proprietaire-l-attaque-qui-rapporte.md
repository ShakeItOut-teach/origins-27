# ADR 0079 — Les décisions du propriétaire : l'attaque qui rapporte, la Colonie qui baisse

Date : 2026-12-08 · État : acceptée (réponse du propriétaire du 08/12/2026).

## Contexte

Les trois fourches des 27 chemins sont construites dans le moteur et fermées en ligne
(RJ-04, RJ-07, RJ-08 ; ADR 0069 et 0077). Les robots ont mesuré, pour la fourche du corps
(`docs/equilibrage/journal.md`, entrée RJ-08) :

- **Colonie** (entretien de toutes les cellules −10 %) : +26 % à +38 % de puissance par
  rapport à la même saison sans corps ;
- **Coque** (défense +15 %) et **Grand prédateur** (attaque +15 %) : moins de 2 %.

Le plan (`docs/plans/2026-12-06-rejouabilite.md`, RJ-09) visait moins de 6 points d'écart entre
les branches d'une même fourche. Les robots ne perdent presque jamais un pillage : ils ne
mesurent ni le risque de l'attaque ni ce qu'elle rapporte à un joueur avisé.

## Ce que le propriétaire a dit

Quand on lui a annoncé qu'il fallait « rééquilibrer la Colonie, qui est trop forte », il a
écrit, mot pour mot (message relayé par la session qui suit les règles de développement) :

> Je préfère rappeler que les colonies qui prennent le risque d'aller dans l'attaque peuvent
> parfaitement être avantagées. Ou tout perdre aussi plus facilement... C'est le risque, mais
> un joueur très présent et avisé peut très bien être bien plus avantagé par une stratégie
> offensive qu'un joueur farm et peu présent

Il avait peut-être compris « Colonie » comme « les joueurs ». On lui a donc expliqué que la
branche Colonie n'est pas offensive : c'est un avantage sans risque, dont profite aussi un
joueur peu présent qui ne fait que récolter. La branche faite pour attaquer est le Grand
prédateur. On lui a proposé :

- de baisser la Colonie, pour que l'avantage sans risque ne soit plus la meilleure branche ;
- de rendre le Grand prédateur plus payant pour un joueur présent qui attaque bien, avec en
  contrepartie plus de risque de tout perdre ;
- de ne plus viser l'égalité entre toutes les branches : la cible de « moins de 6 points
  d'écart » ne vaudrait qu'entre les branches sans risque.

À la question « Je baisse la Colonie et je rends l'attaque (Grand prédateur) plus payante pour
les joueurs présents ? », avec deux réponses proposées par nous (« Oui, comme ça » et « Ne
touche pas Colonie »), il a répondu, mot pour mot :

> Oui, comme ça

La session qui suit les règles de développement lui a posé la même question de son côté :
« faut-il baisser la Colonie et rendre le Grand prédateur plus payant pour les joueurs
présents ? ». Sa réponse, mot pour mot :

> oui

Il n'a rien tranché sur deux autres constats, présentés à côté (audit des 250 saisons avec
les fourches) : l'Œil est la branche qui déséquilibre le plus (+22 points en milieu de
saison), et les robots ne perdent presque jamais un pillage. Ce qui est fait sur ces deux
points relève de nos lectures, plus bas, ou du plan (RJ-09), pas d'une décision de sa part.

## Décisions

1. **Un principe d'équilibrage, de lui.** Une stratégie offensive, jouée par un joueur présent
   et avisé, peut rapporter bien plus qu'une stratégie de récolte peu présente. Elle peut aussi
   tout perdre plus facilement.
2. **La Colonie baisse.** Elle ne doit plus être, chez les robots, la meilleure branche du
   corps.
3. **Le Grand prédateur rapporte plus à qui attaque bien**, avec plus de risque.
4. **La cible de RJ-09 change.** Moins de 6 points d'écart entre les branches sans risque.
   Une branche offensive a le droit de rapporter davantage à un joueur présent ; elle n'est pas
   tenue à cette cible.

## Lectures de notre part (pas ses mots)

- **Le risque passe par les troupes, pas par un malus.** L'ADR 0069 (décision 7) dit « aucun
  malus » de branche, et le propriétaire ne l'a pas changé. Le risque de « tout perdre » vient
  donc de ce qui existe déjà : la troupe du Grand prédateur attaque fort et défend mal, et une
  attaque perdue coûte des cellules. On n'ajoute pas de pénalité de branche.
- **Les chiffres sont à mesurer.** Comme les robots ne perdent presque jamais un pillage, la
  part « plus de risque » se vérifie sur des robots qui peuvent perdre, ou en ligne une fois
  les fourches ouvertes (mesure `choosePath:…` et branches des duels, C-17).
