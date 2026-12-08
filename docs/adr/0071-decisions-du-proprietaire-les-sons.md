# ADR 0071 — Les décisions du propriétaire : les sons

Date : 2026-12-07 · État : acceptée (choix du propriétaire du 07/12/2026, après écoute d'une
démo). La musique de départ est passée de 35 % à 15 % par l'ADR 0072. La musique fabriquée
(point 2) est remplacée par un morceau libre retravaillé : ADR 0076. Les sons les plus chargés
sont calculés d'avance, pour ne plus grésiller au téléphone : ADR 0084.

## Contexte

Le nouveau jeu était muet. L'ancien (`archive/brouillon-v1`, `js/25-options.js`) fabriquait
tous ses sons dans le navigateur (WebAudio, aucun fichier) : dix effets (clic, réussite, échec,
pièce, chantier, coffre, alarme, victoire, défaite, bulle), une musique des abysses (une nappe
grave et des gouttes), et trois réglages : le son, la musique (35 %), les effets (60 %).

Le propriétaire a demandé : « Il nous faut travailler les bandes sons ». Une page d'écoute lui
a fait entendre trois musiques, deux familles de sons d'action, les alertes, les réglages. Ses
réponses, telles qu'il les a écrites ou choisies :

- la musique : « A. Les abysses », avec ce mot (coupé par la case) : « Il faudrait quelque
  chose de plus travaillé que le simple grésillement d'une enceinte en mus… » ;
- puis : « Une musique de fond. Le grésillement est difficilement entendable au quotidien » ;
- puis : « inspire toi des sons des profondeurs. De l'abysse, d'un calme préoccupant mais d'une
  présence du danger continue » ;
- sur la version suivante, qui avait un fond grave continu : « Non je n'aime pas le
  vrombissement de fond qui fait la musique, trouve autre chose. » ;
- quand la musique change : « Selon les jours et les moments » ;
- les sons d'action : « Mélange » (la matière pour les gestes, les instruments pour les
  réussites) ;
- l'alerte d'attaque : « Le cor » ;
- les réglages : « Musique et effets » ;
- sur la version finale, sans aucun grave : « Oui, on intègre » ;
- en l'essayant dans le jeu : « Le bruit du vent, il faut l'enlever. mettre un bruit d'eau à la
  limite, très faible ».

Ce qui n'est pas entre guillemets n'est pas de lui : ce sont nos choix pour tenir les siens.

## Décision

1. **Tout est fabriqué dans le navigateur** (WebAudio), comme dans l'ancien jeu : aucun
   fichier son, aucune licence, aucune dépendance nouvelle. Le hasard des notes est tiré d'une
   graine (`createRng`), sans `Math.random`.
2. **La musique des profondeurs, sans grondement.** Rien sous 120 Hz : des accords suspendus
   dans le médium qui ne se posent jamais (le calme préoccupant), deux notes voisines, un
   demi-ton d'écart, qui reviennent sans fin au loin (le danger toujours là), un sonar, quelques notes de
   verre. Pas de vent : les chants de créatures, qui glissaient comme lui, sont retirés. À la
   place, de temps en temps, quelques gouttes d'eau très faibles, d'un côté ou de l'autre.
3. **Selon les jours** : quatre âges (jours 1–9 les abysses, 10–18 les eaux moyennes, 19–26 le
   rivage, 27 l'APEX). À chaque âge la musique monte d'un ton, s'éclaircit et presse un peu le
   pas. **Selon les moments**, par ordre de priorité :
   - la menace (une attaque annoncée, le Léviathan qui va frapper) : plus rapide, plus tendue,
     les deux notes du danger plus fortes ;
   - la nuit protégée : plus lente, sans les notes du danger ;
   - la carte : un peu plus de gouttes, de sonar et d'écho ;
   - sinon, le calme.
4. **Le mélange** :
   - la matière pour les gestes (clic, construire, recruter, récolter, attaquer) ;
   - les instruments pour les réussites (chantier fini, cellule prête, victoire, défaite, tuto
     réussi, récompense) ;
   - deux sons au plus pour une salve d'événements, les plus importants d'abord.
5. **Les alertes** :
   - **le cor** quand une attaque ou le Léviathan approche, une fois, au moment où l'écran le
     montre ;
   - des cloches à l'avant-dernier jour de la saison ;
   - un son pour les rapports et un pour l'alliance.
     La musique baisse pendant une alerte.
6. **Les réglages**, dans le compte, fiche « Son » : le son activé ou coupé, le volume de la
   musique, celui des effets.
   - Au départ : son activé, musique 35 %, effets 60 %, comme dans l'ancien jeu.
   - Gardés sur l'appareil (`o27.son.v1`).
7. **Les règles du navigateur et du téléphone** :
   - aucun son avant le premier geste du joueur ;
   - silence quand le jeu passe à l'arrière-plan ; son coupé, le moteur s'arrête tout à fait,
     pour la batterie ;
   - sur iPhone, le jeu respecte le bouton silencieux et n'arrête pas la musique du joueur
     (`audioSession` « ambient »).
8. **Rien au premier chargement** : le moteur du son est chargé à part, après le premier geste
   ou quatre secondes après l'ouverture.
9. **Les mesures** (règle C-17), des totaux sans rien de personnel, dans `usage_gestes` :
   - une fois par ouverture, le son activé ou coupé selon l'appareil (téléphone, tablette,
     ordinateur), et la tranche de chaque volume (0, puis par quarts) ;
   - chaque fois que le joueur coupe : le son dans les cinq premières minutes, le son plus
     tard, la musique, les effets.
     Ces mesures répondent à : quelle part des joueurs coupe le son, et vite ? Quels réglages
     gardent-ils ?

10. **Le hasard du son est du décor** : comme le dessin, il est tiré d'une graine. La règle F-18
    (`docs/regles/interface.md`) et son message de lint (`eslint.config.js`) nomment désormais
    `src/sound/` à côté de `src/cell/`. Le lint ne change pas : le son n'emploie pas
    `Math.random`.

## Limites connues

Elles sont la suite du travail, dans `docs/plans/2026-12-07-sons.md`.

- Une attaque d'un vrai joueur n'a pas encore son cor. Seules les attaques des rivaux simulés
  et le Léviathan le font sonner.
- Pas de son de refus quand un ordre est refusé.
- La durée des parties avec ou sans son n'est pas encore comparée.

## Conséquences

- Un nouvel événement du jeu est muet tant qu'on ne lui donne pas un son
  (`packages/client/src/game/soundCues.ts`).
- Changer la musique ou un son se fait dans `packages/client/src/sound/`, sans toucher au jeu.
