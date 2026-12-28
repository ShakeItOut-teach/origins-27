# ADR 0152 — Décisions du propriétaire du 21/12/2026 : les questions de la revue de la refonte

Date : 2026-12-21 · État : acceptée (réponses du propriétaire du 21/12/2026, rapportées par la
session qui coordonne la revue de la branche `refonte-v3-noyau-fixe`).
Complète l'ADR 0143 (la Carte en v3 : l'icône du camp retirée, les étiquettes de devant
transparentes, l'astuce du tableau, les tailles des gravures), l'ADR 0144 (la ligne d'un récit,
l'icône du camp retirée aussi des Récits), l'ADR 0139 (l'ouverture d'un coffre), l'ADR 0150 (la
phrase de l'appui long, les réglages de la lame), l'ADR 0151 (le chantier sur la lame, les
réglages, la file sans « + ») et la charte (`docs/identite/charte.md`, règles G-05, G-06, G-07, G-10, G-30 et G-54). Les questions 1 à 6 (équilibrage) sont
inscrites dans l'ADR 0145 (complément « Les décisions du 21/12/2026 sur l'équilibrage »).
Modifiée par l'ADR 0182 (24/12/2026) : les cases de la lame disparaissent, et avec elles les places et
les listes de séparation des décisions 12, 13 et 15 (`crowding`, `edgeSpot`, `CORE_CROWDING`) ; ce que
le propriétaire y a choisi reste.
Modifiée par l'ADR 0179 (24/12/2026) : la pastille réunie de la décision 15 disparaît, la file passe
dans une rangée sous la lame ; la décision 17 n'a plus d'objet, LP-01 est fait.

Remplacé en partie par l'ADR 0177 (24/12/2026) : au point 2, le camp d'en face dans les Récits.

Changé en partie par l'ADR 0207 (26/12/2026) : à la décision 14, quand la languette des héros est
là, au téléphone et à la tablette, l'astuce de l'appui long se pose dessous ; son texte est plus
court partout.

Complété par l'ADR 0245 (28/12/2026) : la décision 8 est faite pour la langue du joueur ; les textes des
vues à la demande restent à sortir du premier chargement.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

La revue de la refonte (skill `/revue`, ADR 0148) a laissé treize points qui demandaient une
décision du propriétaire. La session qui coordonne les lui a posés en une fois, le 21/12/2026, avec
une recommandation pour chacun. **La question posée, mot pour mot :**

> « Voici les 12 questions, avec une treizième ajoutée depuis. Pour chacune, je donne ce que je
> recommande. Vous pouvez répondre par numéro, ou « OK pour tout ».
>
> **Équilibrage**
>
> 1. **Ressources épuisées.** Un joueur présent se connecte parfois et n'a pas assez de ressources
>    pour lancer quoi que ce soit. Dans la version actuelle du jeu, la limite était de 3 connexions
>    de ce genre sur 270 ; la v3 en accepte jusqu'à 60. → Je recommande d'accepter : avec les
>    recherches, on dépense plus.
> 2. **Joueur qui ne pille jamais.** S'il joue assidûment, il peut finir tous ses organites entre
>    les jours 25 et 27. → Je recommande d'accepter.
> 3. **Pilleur et récolteur au même rang.** Le pilleur peut finir au même rang que le récolteur, à
>    condition d'avoir au moins 25 % de puissance en plus. → Je recommande d'accepter.
> 4. **Mythique garanti.** Tous les 50 coffres, le garanti donne un Mythique une fois sur cinq, soit
>    environ un joueur assidu sur deux par saison. → Je recommande d'accepter.
> 5. **Recherches impayables.** Les niveaux 19 et 20 d'une recherche coûtent plus de briques que la
>    réserve ne peut en contenir, sauf avec la recherche « Réserve ». → Je recommande de baisser ce
>    prix en briques pour que le niveau 20 tienne dans la réserve.
> 6. **Réductions de durée sans effet.** Au-delà de −75 %, ces recherches ne font plus rien :
>    Division de guerre, Nage rapide, Réparation rapide, Courant porteur. Le joueur les paie pour
>    rien. → Je recommande de cumuler ces réductions comme celles de l'entretien, pour que chaque
>    niveau garde un effet.
>
> **Charte, choix de dessin** 7. **Camp sur la carte.** Une petite icône du camp est posée sur la carte, ce que la charte
> interdit en principe. → Je recommande de garder cette icône, comme exception écrite. 8. **Taille des images sur la carte.** Elles dépassent les tailles permises (jusqu'à 132 px). → Je
> recommande de les garder, comme exception écrite. 9. **Bouton « Voir ma cellule ».** Après une remontée, il porte la même icône que le bouton de
> recentrage. → Je recommande de lui donner une autre icône. 10. **Lignes des Récits.** Toute la ligne se touche pour ouvrir le récit, ce que la charte ne
> prévoit pas. → Je recommande de la garder, comme exception écrite.
>
> **Technique** 11. **Historique de la branche.** Il faudrait couper deux anciens enregistrements de la branche en
> deux, une opération lourde et risquée. → Je recommande de laisser l'historique tel quel. 12. **Poids au chargement.** Ne charger que la langue du joueur libérerait de la place. → Je
> recommande de le faire après la mise en ligne, comme chantier séparé. 13. **Ordres sans retour à l'écran.** Un ordre en attente, envoyé sans connexion ou refusé par le
> serveur ne montre rien au joueur : en cas de refus, le jeu se corrige sans rien dire. Ce
> manque existait déjà avant la v3. → Je recommande de le faire après la mise en ligne, comme
> chantier séparé. »

**Sa réponse, mot pour mot :**

> « 1.2.3.4.5.6. ok pour tes recommandations. 7. A quoi ressemble cet icone ? Montre le moi sur la carte en question 8. Ok 9. Ok 10. Montre moi aussi 11. Ok 12. Ok pour la langue et si on change on charge l'autre. Ok après. 13. Okay »

Puis, après les captures de la carte et de la liste des Récits, et la question « 7, l'icône du
camp : c'est le petit arc vert, devant « Neige marine » et « Débris organiques » (première
capture). Je recommande de la garder », il a répondu :

> « 7.Non, mettons un effet de transparence sur ce qui est devant et on voit donc ce qui est
> derrière.
>
> Ne recommande pas par flemme mais par fluidité et harmonieux. Quelque chose qui casse l'harmonie
> et la beauté est forcément un mauvais choix.
>
> 10. Dès que c'est fait pour la première fois on enlève le récit
>     11 précise »

À la question « Tu parles de laquelle de ces deux choses ? A. L'astuce de la carte (« Gardez le
doigt sur votre cellule pour voir la carte en tableau ») : elle disparaît dès que le joueur l'a fait
une fois. B. Un récit de la liste : il disparaît de la liste dès qu'on l'a ouvert une fois. » :

> « Du A »

À la précision de la 11 (« Trois d'entre eux mélangent deux choses : un rangement sans effet […]
une vraie modification […]. Je recommande de laisser tel quel, car le joueur n'y verra jamais
rien. ») :

> « Ok pour la 11 »

À « Lignes des Récits : on touche toute la ligne pour ouvrir un récit. Je propose de garder ce
geste et de l'écrire dans la charte comme une règle. » :

> « Oui on garde »

## Décisions

1. **Questions 1 à 6 (équilibrage)** : voir l'ADR 0145, complément « Les décisions du 21/12/2026
   sur l'équilibrage », qui dit ce qui a été appliqué et ce qui reste à reprendre.

   **La suite de la question 6 : le prix de la zone 3 et Courant porteur.** Deux questions posées
   au propriétaire le 21/12/2026, mot pour mot : « Le prix d'une case de la zone 3. Les durées
   raccourcies se cumulent désormais. Traverser la zone 3 était donc devenu trop bon marché : moins
   de 4 h de production de sucre, sous le minimum voulu. L'agent a monté le prix d'une case de 490
   à 550 sucres, ce qui ramène la traversée à environ 4 h. C'est un chiffre de jeu, donc c'est à
   toi de le valider. Je recommande d'accepter : la zone 3 garde l'effort prévu. » et « Courant
   porteur ne sert à rien en fin de saison. Avec les Cils au niveau 20, les trajets atteignent déjà
   la vitesse maximale permise (−75 %). Courant porteur n'ajoute donc plus rien. Trois solutions :
   (a) Courant porteur compte au-delà de cette limite, avec une limite à lui ; (b) on baisse la
   limite générale des trajets sous −75 % ; (c) on rend les Cils moins forts sur les trajets. Je
   recommande (a). Personne ne perd ce qu'il a déjà, et chaque niveau payé garde un effet visible :
   c'est le plus fluide pour le joueur. » Sa réponse, mot pour mot : « Ok pour 550 sucres et
   Courant porteur au-delà de la limite ». Une case de la zone 3 reste à 550 sucres ; la part du
   héros de mouvement s'applique après le plancher des trajets, avec un plancher à elle (ADR 0145,
   complément « Courant porteur au-delà de la limite, la zone 3 à 550 »).

   **La limite du héros de mouvement et le niveau 3 de Courant porteur.** Question posée au
   propriétaire le 21/12/2026, mot pour mot : « 1. La limite du héros de mouvement à −90 % : un trajet de 10 minutes peut descendre à 1 minute avec un héros très fort, mais jamais en dessous. Je recommande de l'accepter. 2. Le niveau 3 de Courant porteur, qui n'ajoute rien à cause d'un arrondi : je recommande de le corriger, pour que chaque niveau payé se sente. » Sa réponse, mot pour mot : « 1 oui ok 2 oui ok validé ». Le plancher
   de la part des héros sur les trajets reste à −90 % ; la durée d'un trajet compte la force d'un
   héros de mouvement sans l'arrondir au pour cent entier, pour que chaque niveau de Courant
   porteur la raccourcisse (ADR 0145, même complément).

   **Le monde 88.** Question posée au propriétaire le 21/12/2026, mot pour mot : « 3. Le monde où
   le joueur assidu finit au jour 25. L'agent a essayé 14 réglages. Aucun ne règle ce monde sans
   en dérégler un autre. Les trois meilleurs : (a) Recherches un peu moins chères (×1,49 par niveau
   au lieu de ×1,50). Personne n'attend plus. Mais dans un autre monde, le pilleur sort des eaux un
   jour trop tôt, et il faudrait un second réglage. (b) Recherches un peu plus longues. Tout le
   monde attend plus, et un récolteur finit trop tôt ailleurs. (c) Prix de départ des recherches
   changé (400 sucres et 550 briques au lieu de 300 et 600). Les 8 mondes se resserrent entre les
   jours 22 et 24. Mais deux récolteurs finissent trop tôt, et une lignée gagne tout dans un
   monde. (d) Ne rien changer, et accepter qu'un monde sur huit finisse au jour 25. Je recommande
   (d), et ce n'est pas pour éviter le travail. En moyenne, le joueur assidu finit au jour 22 ou
   23, pile dans l'objectif, et il finit toujours avant la fin de la saison (jour 27). Chaque
   réglage essayé crée un défaut ailleurs, parfois plus grave (pilleur trop rapide, une lignée qui
   gagne tout). C'est le même genre d'accord que ta réponse n° 2 (finir entre les jours 25 et 27
   pour qui ne pille jamais). » Sa réponse, mot pour mot : « D ». Aucun chiffre de jeu ne change ;
   dans les huit mondes, un monde au plus peut voir le joueur présent finir au jour 25, jamais
   après, les autres au jour 24 au plus tard (ADR 0145, complément « le monde 88 »).

2. **Question 7 : l'icône du camp quitte la carte** (points T1-255 et T1-304 de la revue). La règle
   G-01 ne change pas (« jamais une icône au trait posée dans le monde ») : l'écart que l'ADR 0143
   prévoyait (l'icône du camp au coin de l'anneau et sous le nom) est retiré, sans exception
   écrite. Le camp se reconnaît à la forme déjà dessinée autour de chaque cible (un rond pour le
   monde, un losange pour un autre joueur, un anneau pour un allié), jamais à la seule couleur
   (G-57). **Une étiquette posée devant une autre devient transparente** : on voit ce qui est
   derrière (le nom d'une zone devant l'étiquette d'une cible, une pastille, l'astuce). La règle
   du propriétaire pour toutes les recommandations qui suivent : ce qui casse l'harmonie et la
   beauté est un mauvais choix, même s'il coûte moins de travail. Écrit par le lot de la Carte
   (`packages/client/src/ui/CutMine.tsx`, `OceanCut.css` et voisins).

   **Les Récits suivent la carte.** Question posée au propriétaire le 21/12/2026, mot pour mot :
   « Sur le rond du rival, à côté de la barre verte (et sur chaque ligne de la liste des Récits),
   il reste le petit arc vert, l'icône du camp que tu as fait retirer de la carte. Pour que ce
   soit cohérent avec la carte, je propose de l'enlever aussi des Récits et de dire le camp de la
   même façon, par la forme (rond plein ou anneau). On l'enlève aussi des Récits ? » Sa réponse,
   mot pour mot : « Oui, enlève l'icône du camp des Récits aussi ». L'icône du camp quitte aussi
   le rond du rival et les lignes de la liste des Récits (ADR 0144, ADR 0146) ; le camp s'y dit
   par la forme de la pastille de la carte, un rond pour le monde, un losange pour un autre
   joueur, un anneau pour un allié, jamais par la seule couleur (G-57). La question parlait d'un
   « rond plein ou anneau » : c'est la forme de la carte qui a été reprise. Écrit par le lot des
   Récits. Remplacé par l'ADR 0177 (24/12/2026) : le propriétaire a pris ce rond pour une
   notification ; il quitte le portrait, et rien ne le remplace, ni sur le portrait ni devant le nom.
   Sa réponse du même jour y est citée, avec l'écart à G-57 qu'il accepte.

3. **Question 8 : les tailles des gravures de la carte restent, comme exception écrite** (point
   T1-306). La charte (G-05) nomme la carte parmi ses exceptions : sur la coupe et dans ses fiches
   (ADR 0143), une gravure prend 64 px dans l'anneau de près, 96 px en décor de zone, 52 px dans
   une ligne du tableau et 132 px en tête de fiche ; les boutons de zoom gardent une icône au trait
   de 24 px, celle d'un bouton icône.

4. **Question 9 : le bouton « Voir ma cellule » de la carte de remontée a son propre dessin**
   (point T1-259), distinct de celui qui recentre la coupe sur votre cellule (G-04), et le « ? » le
   nomme. Écrit par le lot de la Carte.

5. **Question 10 : la ligne d'un récit se touche en entier, et c'est une règle de la charte**
   (point T1-294). G-10 la cite : une ligne d'une liste qui s'ouvre d'un toucher sur toute sa
   largeur (la ligne d'un récit, ADR 0144, décision 1) n'est pas une sixième sorte de bouton, mais
   une ligne, sans fond ni filet de bouton. Le geste est le plus fluide au pouce.

6. **La suite de la question 10 : l'astuce du tableau disparaît pour toujours après le premier
   appui long** (point D-1, réponse « Du A »). L'astuce de la carte « Gardez le doigt sur votre
   cellule pour voir la carte en tableau » n'est plus montrée dès que le joueur a fait cet appui
   long une fois, même après un rechargement : le client le retient dans le stockage de l'appareil,
   comme ses autres préférences de vue (règle F-19 : clé versionnée, valeur absente ou abîmée
   gérée). Écrit et testé par le lot de la Carte.

7. **Question 11 : l'historique de la branche reste tel quel** (points T1-346 et T2-11). Cinq
   commits mêlent un remaniement sans effet et un changement de comportement, contre la règle C-13
   (« Un remaniement et un changement de comportement ne voyagent pas dans le même commit ») :
   `6d0ed971` (les schémas des évolutions sortis de `schema.ts`, avec la courbe ajoutée) et
   `cdbf0657` (`EVOLUTION_IDS` sorti de `ids.ts`, avec les trois recherches des héros ajoutées),
   puis `91269b2c` (le regroupement `screen` et le renommage de `born` en `onBorn`, avec l'heure du
   jeu `now`), `46f408b9` (les `.replace` réécrits en `fillText`, avec l'icône du groupe vidé dans
   la légende) et `5277ece1` (`var(--paper)` devenu `var(--panel)`, même valeur, avec la fiche de
   côté `.sheet-side` et l'appui de `.glyph-button`). Les couper demanderait de réécrire l'histoire
   de la branche, pour aucune différence dans le jeu. **C'est un écart à C-13, accepté pour ces
   cinq commits seulement** ; la règle ne change pas pour les suivants.

8. **Question 12 : ne charger que la langue du joueur, après la mise en ligne** (point T1-65).
   Chantier séparé : le premier chargement ne porte que les textes de la langue du joueur ; s'il
   change de langue, le jeu charge l'autre (« si on change on charge l'autre »). Il retire aussi du
   premier chargement les textes des vues chargées à la demande (`hero.*`, `story.*`, `cut.*`,
   `arrival.*`). À inscrire au plan après la mise en ligne de la v3.

9. **Question 13 : les ordres en attente, hors ligne ou refusés se montreront, après la mise en
   ligne** (point T1-154). Chantier séparé : chaque écran qui envoie un ordre montre son attente,
   son envoi sans connexion et son refus, avec une capture au téléphone et à l'ordinateur de
   chacun de ces états (règles F-05 et F-10). Ce manque existait avant la v3. À inscrire au plan
   après la mise en ligne de la v3.

10. **L'ouverture d'un coffre garde son voile transparent et le halo de son chapeau.** Question
    posée au propriétaire le 21/12/2026, sur la capture de l'ouverture d'un coffre, mot pour mot :
    « Ce qu'il y a derrière se devine encore. Le bouton « Ouvrir le coffre » de la page derrière
    transparaît juste sous le titre. Le voile n'est pas assez opaque. » et « Le chapeau du coffre a
    un léger halo clair. La charte interdit les halos. » Sa réponse, mot pour mot : « Non les deux
    me vont sur les coffres ». Le voile de l'ouverture d'un coffre reste tel qu'il est, et le halo
    clair du chapeau du coffre devient une exception écrite à G-30 (« Jamais de lumière qui
    brille : ni halo »), **limitée au chapeau du coffre champignon** (coffres de récompense et
    cadeau d'alliance, ADR 0139), dans sa scène d'ouverture. Un coffre de héros s'ouvre en
    capsules, sans chapeau ni halo (ADR 0139). Rien ne change dans le code.

11. **Les recommandations de la passe 4 de la revue.** Question posée au propriétaire le
    21/12/2026, mot pour mot : « Tu valides mes 7 recommandations (dont ouvrir la demande de fusion
    sur GitHub et garder le halo), pour que je lance le lot de corrections ? » Sa réponse, mot pour
    mot : « Oui validés ». Les recommandations ci-dessous sont celles que les points de correction
    citent mot pour mot ; celle de la demande de fusion (la durée du travail `mondes` mesurée sur
    GitHub, point T1-4) s'inscrit avec sa mesure. Mesurée sur la demande de fusion n° 1 (commit
    `e1384876`, passage 51005260906) : « Robots sur plusieurs mondes » 2,4 min, dont « Les dates
    de la saison dans huit mondes » 2,0 min ; « Vérifications » 7,8 min, dont « Tests et
    couverture » 5,7 min ; « Base de données » 1,0 min. Le travail `mondes` est plus court que
    les vérifications (ADR 0142 ; inscrit aussi dans l'ADR 0145).

    - **Le halo du chapeau du coffre, avec son exception à G-54** (point T2-12). La recommandation :
      « Halo du chapeau du coffre, la question déjà posée. → A : le garder et écrire
      l'exception. » La question déjà posée, mot pour mot : « La charte interdit d'animer une forme
      floutée, parce que c'est lourd pour un téléphone. Or le coffre respire en continu, et le halo
      bouge avec lui. A. Garder le halo : j'écris une exception à cette règle, pour ce seul coffre.
      Le coût est un léger effort de plus au téléphone sur cet écran seulement. » Le lavis flou du
      chapeau du coffre champignon (`packages/client/src/ui/SporeChest.tsx`) reste, et le coffre
      continue de respirer : G-54 (« jamais une animation sur une forme floutée ou mélangée ») a
      une exception écrite pour ce seul halo, avec celle de G-30 (décision 10).
    - **Une saison de test bloquée** (point T1-5) : « Saison de test bloquée. Le délai du test ne
      peut pas l'arrêter : c'est la limite de 15 minutes de GitHub qui l'arrête. → Garder cette
      limite et corriger le commentaire qui dit le contraire. » La limite du travail `mondes`
      (`timeout-minutes: 15`, `.github/workflows/ci.yml`) reste ; les commentaires de
      `packages/bots/mondes/saison.ts` le disent. Mesuré sur la demande de fusion n° 1 (passage
      51005260906), le travail `mondes` dure 2,4 min, loin de cette limite, et moins que les
      vérifications (7,8 min).
    - **Les espacements** (points T1-39 et T1-318) : « Deux espacements hors de l'échelle (2 px
      dans les Récits, 0,2 em dans l'en-tête). → Les mettre sur les valeurs de l'échelle. »
    - **La sorte d'un bouton** (points T1-224 et T1-301) : « Sorte d'un bouton (menu du noyau et
      fiche d'alliance). Elle est écrite deux fois, une fois pour le style et une fois pour les
      tests, et les deux peuvent se contredire. → Une seule source : le style découle de la
      sorte. »
    - **Le minuteur et le niveau d'un chantier sur la lame** (point T1-322) : « Minuteur et niveau
      d'un chantier sur la lame. Empilés, ils se chevauchaient ; côte à côte, ils débordent sur le
      voisin. → Revoir leur place, avec une capture à te montrer avant de valider. »

12. **Sur la lame, pendant le chantier d'un organite, le minuteur prend la place de son niveau**
    (point T1-322, suite de la décision 11). Capture montrée au propriétaire le 21/12/2026, et la
    question, mot pour mot : « Deux choix possibles : A. Garder ainsi : plus rien ne déborde chez le
    voisin, mais l'organite reste couvert. B. Une pastille de moins pendant le chantier : le
    minuteur prend la place du niveau. L'organite redevient visible, sous deux pastilles seulement.
    Le niveau revient dès la fin du chantier, et reste lisible dans la fiche de l'organite. C'est ce
    que je recommande : c'est le plus net et l'organite se voit. Tu choisis A ou B ? » Sa réponse,
    mot pour mot : « B ». Sur la lame, un organite en chantier ne porte que le minuteur (et l'icône
    de la file si d'autres chantiers attendent) ; son niveau revient à la fin du chantier, reste
    dans sa fiche et dans ce que lit le lecteur d'écran. C'est une exception écrite à G-06
    (« Toujours un niveau visible »), limitée à la lame : le Noyau, au cœur de la cellule, garde le
    minuteur et le niveau côte à côte, et le tableau de la lame garde le minuteur à la place du
    niveau (ADR 0137). Plus large qu'une case au téléphone, le minuteur se pose là où les voisins
    lui laissent de l'eau, sans toucher leur anneau ni sortir de la lame (`ui/SlideLayer.css`) :
    sous l'organite sur la rangée du haut ou du bas, à côté de lui vers la cellule sur une colonne
    de côté, en biais vers la cellule aux deux coins du haut. Cela complète l'ADR 0151, qui posait
    le niveau en bas à droite et le minuteur dessous.

    **La file montre son seul chiffre** (point T1-322, suite ; ce choix n'est pas une réponse du
    propriétaire à une question posée, il découle de la place). Sur une case de 40 px, la file
    écrite « +2 » ne tenait pas dans la largeur de la case sans toucher un voisin : elle montre
    l'icône de la file (G-60), qui dit déjà « en attente », et le seul chiffre, « 2 », comme le
    niveau porte son seul chiffre. Le « + » n'avait pas d'autre sens que celui de l'icône ; le
    lecteur d'écran dit toujours « 2 en file ». Le propriétaire, le 22/12/2026, à propos du niveau
    et de la file qui montrent « 1 » sans « + », mot pour mot : « Oui ça me convient pour le 1 ».
    Le « + » de « possible maintenant » (tableau de la lame, G-07) reste.

13. **Sur la lame, le niveau perd sa pastille : un chiffre détouré, posé sur l'organite.** Le
    propriétaire, le 21/12/2026, mot pour mot : « J'aimerais que le niveau des éléments (noyau
    compris soit détouré et placé sur le "bâtiment" comme ça, c'est moins de superposition et on
    voit mieux l'icône ». C'est un écart à G-06 (« une étiquette en pilule »), limité à la lame :
    le niveau d'un organite et celui du Noyau sont le chiffre seul, en Plex Mono, détouré d'un trait
    net de la nuit (le jeton `--detour`, peint sous le chiffre ; ni flou ni halo, G-30), lisible
    sur une gravure claire comme sur l'eau (contraste du chiffre sur son détour bien au-delà de AA,
    F-11). Il se pose sur le dessin, en bas à droite de la case, un cran en dedans : l'anneau du
    voisin et le minuteur d'un voisin de rangée, qui passe à cheval sous sa case, ne le touchent
    pas ; celui du Noyau, au milieu de son médaillon sombre. Le tableau de la lame (un pictogramme
    sur un médaillon levé) et la fiche (l'étiquette « Niv. » à côté du nom) gardent l'étiquette :
    leur niveau n'est pas posé sur une gravure. Dans le même tour, sur une colonne de côté, l'organite
    en chantier n'est plus pris entre la file et le minuteur : les deux se posent l'un sur l'autre du
    côté de la cellule, et son dessin reste libre (`ui/SlideLayer.css`, `ui/SlideSheet.test.ts`).

14. **La phrase de l'appui long se tait après le premier, et se pose sur la lame.** Le
    propriétaire, le 21/12/2026, mot pour mot : « La phrase en dessous "gardez le doigt appuyé sur
    un organite..." Ne doit plus apparaître après l'avoir fait une fois. Donc je ne pense pas que sa
    place soit bien en dessous. On pourrait du coup agrandir la taille de notre plaque ». Cela
    change l'ADR 0150, qui la montrait sous la lame tant que les deux appuis longs n'avaient pas
    servi. Un seul appui long, sur un organite ou sur le noyau, la fait taire pour de bon : le
    relevé reste celui de l'ADR 0150, gardé sur l'appareil sous la clé `o27.lame-astuce.v1` (il ne
    suit pas le joueur d'un appareil à l'autre ; une valeur absente ou abîmée la remontre, F-19).
    Tant qu'elle se montre, c'est une bulle posée sur l'en-tête de la lame, au-dessus du nom de
    l'espèce, qui flotte (`--float`) et ne prend aucune place : la lame garde la place libérée
    une fois pour toutes, et la page ne bouge pas le jour où la phrase part (`ui/Slide.css`,
    `ui/CellStage.tsx`, `game/slideLook.ts`). G-19 reste vraie : une ligne explique l'appui long
    tant qu'il n'a pas servi, et le clavier y mène aussi.

15. **Pendant un chantier, le minuteur et la file ne font qu'une pastille.** La question posée au
    propriétaire le 21/12/2026, mot pour mot : « Je réunis le minuteur et la file en une seule
    pastille pendant le chantier ? » Sa réponse, mot pour mot : « Oui ». Un organite en chantier
    dont d'autres niveaux attendent porte une seule pastille : le minuteur (« 12 min »), le point
    d'imprimerie « · » (G-03), puis l'icône de la file à 20 px (G-05) et leur nombre, le point et la
    file en texte doux (`ui/SlotMarks.tsx`, `ui/SlotMarks.css`). Au repos, la file seule reste à
    sa place, et le niveau détouré sur l'organite (décision 13). Le lecteur d'écran dit le nom, le
    niveau, le temps qui reste, puis la file (« Noyau, niveau 3, fini dans 12 min, 1 en file ») ;
    le temps qui reste n'y était pas encore. La légende du « ? » nomme déjà l'icône de la file : elle
    ne change pas (G-60).
    Mesurée sur la lame (une case de 40 px dans les essais, 47 px au téléphone de 375 px pendant
    un chantier), la pastille réunie fait 88 px de long : à cheval sous la case, à la place du
    minuteur seul, elle toucherait l'anneau des deux voisins de rangée. Elle va donc dans l'eau,
    entre l'organite et la cellule, et sa forme suit cette eau (`ui/SlideLayer.css`) :
    - sur la rangée du haut, en long, un cran sous l'organite ; sur celle du bas, en long, au-dessus
      de lui, au-dessus aussi de la file d'un voisin de rangée ; centrée sur l'organite ; au bout
      d'une rangée, si la case de la colonne de côté qui la borde est occupée, alignée sur le bord
      extérieur de sa case (`is-edge`, `edgeSpot`) ; en biais vers la cellule aux coins du haut ;
    - sur une colonne de côté et aux coins du bas, en hauteur (le minuteur dessus, la file
      dessous, sans le point, en pilule comme toute pastille, G-45), à la place de la file au repos (un cran plus
      haut à un coin du bas, pour laisser la file du voisin de rangée), contre la case, vers la
      cellule : à côté d'une colonne, l'eau est haute et étroite, et une pastille longue
      couvrirait la cellule.

    Dans quelques coins de la lame, la file d'un voisin occupe déjà cette eau : sous la rangée du
    haut, la case de la colonne de côté juste dessous ; au-dessus de la rangée du bas, la case
    au-dessus du coin et le coin ; au-dessus d'un coin du bas, ce coin. Si ce voisin a une file,
    la pastille se sépare en deux, comme avant : le minuteur à cheval sous la case, la file à sa
    place de chantier (`crowding`, `game/slideLayout.ts`). `ui/SlideSheet.test.ts` calcule chaque
    case par les formules de la feuille : la pastille réunie ne touche ni un anneau, ni un niveau,
    ni la file d'un voisin, ni le bord de la lame, et ne se sépare que pour un voisin qu'elle
    toucherait vraiment.

    **Pour quelle taille de case ces places valent** (revue du 22/12/2026, point T4-30). Les
    pastilles gardent leur taille en pixels ; la case suit l'écran. Mesurée dans le navigateur
    pendant un chantier du Noyau, au palier 9 : 31 px au téléphone de 375 × 667, 47 px à celui de
    375 × 812, 52 px à celui de 390 × 844, 55 px à l'ordinateur de 1280 × 800, 82 px à la tablette
    de 768 × 1024. `ui/SlideSheet.test.ts` refait ses calculs à 40, 47, 55 et 82 px : aucune
    pastille n'y touche un anneau, un niveau, une file ou le bord de la lame. Les listes de
    séparation sont écrites pour 40 px : `crowding` ne sépare que ce qui toucherait jusqu'à
    55 px, `CORE_CROWDING` à 40 px seulement ; au-delà, une pastille se sépare parfois sans
    toucher, jamais l'inverse. **Sous 40 px, les pastilles de la lame se touchent** (au téléphone
    de 375 × 667 : niveaux, minuteurs, files et anneaux voisins), avec ou sans ces listes : un
    problème ouvert, qui demande que la lame mesure sa case (`crowding` recevrait la taille) ou
    que les pastilles suivent la case. Le propriétaire a choisi de mettre en ligne tel quel et de
    corriger juste après (décision 17 ; plan `docs/plans/2026-12-22-lame-petits-telephones.md`,
    LP-01).

    Deux places corrigées le même jour. La question posée au propriétaire, mot pour mot : « Je fais
    corriger ces deux places : la pastille du Noyau sous la cellule, et celle du bas centrée
    au-dessus de son organite ? » Sa réponse, mot pour mot : « Oui ».
    - **Le Noyau.** Sa pastille réunie, posée sur le médaillon, cachait le cœur du dessin. Pendant
      son chantier, son niveau détouré reste au milieu du médaillon ; sa pastille, le minuteur seul
      ou réuni à la file, se pose sous la cellule, dans l'eau, centrée sous lui, trois crans
      au-dessus de la rangée du bas, comme celle d'un organite de cette rangée
      (`ui/CellSlots.css`, la largeur de la lentille en `cqw`) : sous la membrane, à sa plus
      grande taille, et loin des anneaux, des niveaux et des files de la rangée du bas. Le nom visé
      d'un organite du bas n'a plus d'eau au-dessus de sa case : la pastille du Noyau, la file
      d'un coin du bas et le bas de la membrane la prennent. Il passe sous sa case, sur le bord
      de la lame, au-dessus de la légende, comme quand la pastille réunie d'un organite du bas
      prend cette eau (point T1-322, revue du 22/12/2026 ; ce n'est pas une réponse du
      propriétaire, et une capture le montre). Si la
      file d'un organite de la dernière case d'une colonne de côté, ou d'un coin du bas, attend
      dans cette eau (`CORE_CROWDING`, `game/coreRoom.ts`), la pastille se sépare : le minuteur
      sous la cellule, la file au-dessus du Noyau.
    - **La rangée du bas, et celle du haut.** Au bout d'une rangée, la pastille réunie était
      toujours alignée sur le bord extérieur de sa case : on ne voyait plus à qui elle était. Elle
      est maintenant centrée sur son organite, sur toutes les cases de rangée. Une seule exception,
      pour la même raison sur les deux rangées : la deuxième case depuis un coin, quand la case de
      la colonne de côté qui la borde (juste dessous en haut, juste dessus en bas) porte un
      organite. Centrée, la pastille, longue de 88 px, toucherait son anneau ; elle s'aligne alors
      sur le bord extérieur de sa case, comme avant. Les coins du haut restent en biais, et les
      colonnes de côté et les coins du bas en hauteur. `ui/SlideSheet.test.ts` vérifie le centrage case
      par case, et que l'exception tient vraiment à cet anneau.

16. **Les réglages de la lame s'ouvrent par-dessus le bas de l'écran.** La question posée au
    propriétaire le 22/12/2026, mot pour mot : « Je fais corriger le panneau des réglages pour
    qu'il s'ouvre par-dessus le bas de l'écran, et vérifier le nom de l'organite ? » Sa réponse,
    mot pour mot : « Oi » (oui). Au téléphone (375 × 812), le panneau des couleurs ou du fond,
    ouvert depuis le menu du noyau, se posait sous la lame, dans la page qui ne défile pas
    (ADR 0149) : il la poussait, et elle rapetissait (vers 230 px avec le fond), les chiffres se
    chevauchaient, le nom de l'espèce et la zone étaient coupés.
    - La lame garde toujours sa taille de repos. Le panneau est une fiche qui monte du bas de
      l'écran (`.sheet`), juste au-dessus des onglets, par-dessus la légende, le prochain pas et
      la file (`ui/SlideTools.tsx`, `ui/SlideTools.css`, couche du voile, `--layer-veil`). Son voile
      ne voile rien : la lame reste visible, et le choix s'y voit en direct.
    - Depuis l'ADR 0179 (25/12/2026), l'eau descend plus bas : la fiche des couleurs se serre à
      105 px au plus, dans les 108 px gardés sous la plaque. Une ligne de 44 px (« La
      couleur de … », « D'origine », la croix), puis les six pastilles, dont la prise n'a plus son nom
      écrit dessous (il reste dit à voix haute). Sous 660 px de haut, la place gardée n'est que de
      60 à 64 px : ce qui reste caché est mesuré dans l'ADR 0179, « À confirmer ».
    - Elle passe par le seul dialogue du jeu (F-12, `ui/Dialog.tsx`) : la phrase la nomme, le focus
      va à sa croix à l'ouverture (`ui/Dialog.tsx`, `holdDialog` de `game/dialogFocus.ts`), Échap et
      la croix la ferment, et le focus revient au noyau. Pour le fond, elle est modale : toucher à
      côté la ferme. Pour une couleur, on touche un organite sur la lame : le dialogue y laisse la
      lame libre (`modal` faux, `around`) : ni fond qui la couvre, ni `aria-modal`, Tab passe de la
      lame à la fiche, et Échap la ferme aussi depuis la lame. Le reste de la page ne reste pas
      actif sous elle : un toucher hors de la fiche et de la lame (le prochain pas, le « ? »,
      l'en-tête, un onglet) la ferme d'abord, et rien ne s'ouvre par-dessus elle (G-18 ;
      `game/dialogFocus.ts`, `holdDialog`) ; la lame quittée, le réglage se ferme pour de bon et ne
      revient pas seul (`game/keptOpen.ts`, `useKeptOpen`). Ce n'est pas une
      réponse du propriétaire : c'est l'exception que F-12 nomme désormais, la fiche non modale.
      Chargée à la demande, la fiche ne montre pas d'attente dans la page, et sa panne s'affiche
      elle aussi en fiche, sans croix (décision 18) ; sa fermeture, par Échap ou par un toucher
      sur le voile, ferme aussi le réglage et rend le focus au noyau (`ui/SlideParts.tsx`,
      `onDismiss` et `returnFocus` de `ui/OnDemand.tsx`).
    - Mesuré : à 375 × 812, la lame reste à 301 × 352 px, fiche ouverte ou non, et la fiche
      commence sous elle ; à 375 × 667, la fiche des couleurs commence sous la rangée du bas ; à
      l'ordinateur, la lame ne bouge pas et la fiche se pose au bas de la colonne.

    Le nom de l'organite : pendant les captures, après un appui sur l'organite `ribosome`, la
    fiche disait « La couleur de Réticulum lisse » ; avec la Paroi, le nom était juste. Ce n'est pas
    un défaut : dans les mots de la science, le réglage par défaut, l'organite `ribosome`
    s'appelle « Réticulum lisse » (`packages/data/src/i18n/science.ts`), et c'est bien lui qui est
    choisi (`is-picked`) et recoloré ; dans les mots simples, il s'appelle « Fabrique ».

17. **Sous 40 px de case, la lame part en ligne telle quelle et se corrige juste après.** La
    question posée au propriétaire le 22/12/2026, mot pour mot : « A. Corriger avant la mise en
    ligne : les pastilles suivent la taille de la case (un petit lot et une vérification de plus,
    quelques heures). B. Mettre en ligne tel quel, et corriger juste après (inscrit comme ta
    décision). » Sa réponse, mot pour mot : « B ».
    - Le préambule de cette question, mot pour mot : « Ce que c'est : sur un petit téléphone
      (375 × 667, type iPhone SE), en fin de partie, pendant un chantier, une case ne fait plus que
      31 pixels, et les niveaux, minuteurs et files se chevauchent. »
    - Le propriétaire a ensuite été interrogé sur l'étendue de son choix (point T4-30), mot pour
      mot : « L'étendue de votre « B ». Votre décision est écrite pour le seul écran de 375 × 667.
      Or le problème vaut pour tout téléphone assez petit pour que les cases de la lame passent
      sous 40 pixels, par exemple un écran de 360 × 640. Je conseille d'étendre le « B » à tous ces
      petits écrans, sans rien changer d'autre : mise en ligne telle quelle, correction après le
      Centrosome. » La question se terminait, avec celle de la décision 18, par : « Je corrige la
      croix, et j'étends votre « B » à tous les petits écrans ? » Sa réponse, mot pour mot : « Pour
      le B on applique aux petits téléphones en règle générale oui ».
    - Cette décision écarte donc F-10 sur tout écran où la case de la lame descend sous 40 px, à
      tout palier, jusqu'à la correction : les pastilles de la lame (niveaux, minuteurs, files,
      anneaux voisins) peuvent s'y toucher. Le cas mesuré : 31 px de case à 375 × 667, au palier
      9, pendant un chantier (décision 15, « Pour quelle taille de case ces places valent »). Les
      autres petits écrans et les autres paliers ne sont pas encore mesurés : LP-01 les mesure.
      De 40 à 82 px de case, rien ne change : aucune pastille ne touche un voisin
      (`ui/SlideSheet.test.ts`).
    - La correction se fait après la mise en ligne, sans rang fixé : la tâche LP-01 du plan
      `docs/plans/2026-12-22-lame-petits-telephones.md`. Pour l'ordre des chantiers, le
      propriétaire a écrit, mot pour mot : « Le premier chantier sera le centrosome qu'on avait
      travaillé ».

18. **La panne d'une fiche chargée à la demande se ferme sans croix.** La question posée au
    propriétaire le 22/12/2026 (point T4-2), mot pour mot : « La croix du message de panne. Hors
    connexion, la fiche des couleurs affiche un message de panne. Ce message ne se ferme que par la
    touche Échap ou en touchant à côté. Il n'a pas la croix ronde que la charte exige sur toute
    fiche, et sur un téléphone on ne voit donc aucun moyen d'en sortir. Les deux lots ne l'ont pas
    ajoutée : le premier a été jugé bon à tort, le second ne la visait pas. Je conseille corriger :
    il s'agit d'ajouter la croix et deux captures. » Posée avec celle de T4-30 (décision 17), elle
    se terminait par : « Je corrige la croix, et j'étends votre « B » à tous les petits écrans ? »
    Sa réponse, mot pour mot : « Y a t'il de l'espace pour cliquer à côté du message d'erreur et le
    fermer ? Si oui on laisse ainsi. Si non on doit ajouter la croix. » Ce qui suit n'est pas de
    lui : la recommandation de la revue (ajouter la croix) n'est pas suivie, car le voile mesuré
    ci-dessous répond « oui » à sa question.
    - Mesuré le même jour dans le vrai jeu, le morceau des réglages de la lame bloqué et Couleurs
      ouvert depuis le menu du noyau (palier 9) : la panne monte du bas de l'écran, et le voile
      libre au-dessus d'elle, qui la ferme au toucher, fait 641 px de haut au téléphone de
      375 × 812 (la fiche de 641 à 788 px), 496 px à celui de 375 × 667 (de 496 à 643 px) et
      629 px à l'ordinateur de 1280 × 800 (de 629 à 776 px, et 445 px de voile de chaque côté de
      la fiche). Un toucher au milieu de cet espace tombe sur le fond du dialogue
      (`dialog-backdrop`, `ui/Dialog.tsx`) : la panne se ferme, le réglage aussi, le focus revient
      au noyau, et rien ne se rouvre quand le réseau revient ; Échap fait de même. Captures :
      `capture/refonte-v3-noyau-fixe/corrections4/cellule/*-7-panne-reglages*` et
      `*-8-panne-fermee-par-le-voile*`, hors du dépôt.
    - L'espace existe à chaque format mesuré : on laisse ainsi. Cette décision écarte G-17 pour
      la seule fiche de panne d'un morceau chargé à la demande (`ui/OnDemand.tsx`, en mode
      `sheet`) : elle se ferme par Échap et par un toucher sur le voile, sans croix. Son contenu
      est le même pour chaque fiche qui la montre (un titre, une phrase, un bouton), et donc sa
      hauteur. Toute autre fenêtre reste tenue aux trois façons de fermer de G-17 ; quatre fenêtres
      n'ont pas encore leur croix (`ui/CombatCard.tsx`, `ui/ReturnSummary.tsx`,
      `ui/AddressMoveSheet.tsx`, `ui/LinkArrivalSheet.tsx`), un écart antérieur que cette décision
      ne couvre pas : il est porté par le plan `docs/plans/2026-12-22-fenetres-apres-mise-en-ligne.md`.

## Ce qui change dans les documents

- `docs/identite/charte.md` : G-05 nomme les tailles de la carte (décision 3) ; G-10 cite la ligne
  d'un récit (décision 5) ; G-30 nomme le halo du chapeau du coffre champignon (décision 10) ;
  G-54 a son exception pour ce même halo (décision 11). G-06 a son exception pour la lame pendant un
  chantier, et G-07 dit que le minuteur y prend la place du niveau (décision 12). G-06 a une
  troisième exception : sur la lame, le niveau détouré, sans pilule (décision 13). G-07 dit que,
  pendant un chantier, le minuteur et la file ne font qu'une pastille, et où elle se pose ; celle
  du Noyau sous la cellule (décision 15). G-17 a son exception pour la fiche de panne d'un morceau
  chargé à la demande, qui se ferme sans croix (décision 18).
- `docs/regles/interface.md` : F-12 nomme la fiche non modale, seule exception au focus gardé
  dans la fiche (décision 16).
- `docs/adr/0150-decisions-du-proprietaire-l-appui-long-sur-la-lame.md` : la phrase de l'appui long, renvoi ici (décision 14) ;
  les réglages s'ouvrent par-dessus le bas de l'écran, et non plus sous la lame, renvoi ici
  (décision 16) ; la file sans « + », renvoi ici (après la décision 12).
- `docs/adr/0151-la-cellule-en-v3.md` : les réglages, une fiche par-dessus le bas de l'écran et non
  plus un panneau sous le champ, renvoi ici (décision 16) ; la file sans « + », renvoi ici (après
  la décision 12).
- `packages/bots/mondes/saison.ts` : ses commentaires disent qu'une saison qui ne finit jamais est
  arrêtée par la limite du travail `mondes` de la CI (décision 11).
- `docs/adr/0143-la-carte-en-v3.md` : l'icône du camp retirée de la carte, renvoi ici.
- `docs/adr/0145-les-recherches-grand-poste-de-depense-et-le-plafond-du-heros.md` : les décisions 1
  à 6, avec ce qui a été appliqué et mesuré.

## Conséquences

- Les points T1-255, T1-304, T1-259 et D-1 sont écrits dans le code de la Carte ; les points
  T1-306 et T1-294 dans la charte ; T1-346 et T2-11 n'ont rien à écrire dans le code.
- Deux chantiers attendent la mise en ligne : la langue chargée seule (décision 8) et le retour
  des ordres à l'écran (décision 9). Un troisième aussi : les pastilles de la lame sous 40 px
  de case (décision 17, LP-01).
