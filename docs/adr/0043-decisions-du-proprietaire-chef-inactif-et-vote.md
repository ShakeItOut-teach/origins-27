# ADR 0043 — Les décisions du propriétaire : rester sans alliance, le chef rétrogradé, le vote, la sanction et le groupement

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

Mise à jour du 02/12/2026 : le propriétaire a répondu ensuite aux points 1 et 2 (ADR 0044). La
liste « Ce qui reste à préciser pour R-139 » de l'ADR 0044 remplace celle-ci.

## Contexte

L'ADR 0042 laissait 8 points ouverts. Le propriétaire a répondu aux trois premiers, puis, dans
un second message, aux points 4 et 6, en citant nos questions. Les points 5, 7 et 8 restent
ouverts.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Rester sans alliance

Question : « Après sa première alliance, un joueur peut-il rester sans alliance tant qu'il n'en
choisit pas une ? » Réponse : « oui »

- Décision : après sa première alliance, un joueur peut rester sans alliance tant qu'il n'en
  choisit pas une. La lecture de l'ADR 0042 (section 1) est confirmée : il n'est plus inscrit
  d'office.

## 2. Le chef rétrogradé

Question : « Le chef rétrogradé : est-ce valable où qu'il vive ? « Choisira son sort », c'est le
garder ou l'exclure ? » Réponse : « C'est le garder ou l'exclure oui. et oui ou qu'il vive »

- Décision : le chef inactif est rétrogradé où qu'il vive. La lecture de l'ADR 0035 (section 4)
  est confirmée : la règle vaut pour tout chef inactif, où qu'il vive, et pas seulement pour
  un chef qui vit plus profond.
- Décision : « choisira son sort » veut dire que le nouveau chef le garde dans l'alliance ou
  l'en exclut. Les deux lectures de l'ADR 0042 (section 2) sont confirmées.

## 3. Le vote sans vice-chef

Question : « Une alliance de 10 membres ou moins n'a-t-elle aucun vice-chef ? Et sans
vice-chef, comment remplace-t-on un chef inactif ? Le vote devait se faire parmi les 4
vice-chefs. » Réponse : « Ca sera parmis tous les membres alors »

- Décision : quand l'alliance n'a pas de vice-chef, le nouveau chef est choisi « parmis tous les
  membres ».
- Lecture, à confirmer : son « alors » accepte qu'une alliance de 10 membres ou moins n'a aucun
  vice-chef ; sa réponse ne le dit pas en toutes lettres.
- Lecture, à confirmer : le vote parmi tous les membres ne vaut que pour une alliance sans
  vice-chef ; une alliance qui en a garde le vote de 12 h parmi ses 4 vice-chefs (ADR 0036).

## 4. La deuxième sanction

Question : « La deuxième sanction : le joueur retourne-t-il à la première zone, ou descend-il
d'une seule zone ? » Réponse : « descend toutes les zones à la premiere »

- Décision : à la deuxième sanction, le joueur descend toutes les zones jusqu'à la première. Sa
  réponse confirme la lecture de l'ADR 0042 (section 7) pour la zone : le joueur redescend
  jusqu'à la première zone, comme le compte banni de l'ADR 0036 (« téléporté à la première
  zone »).
- Lecture, à confirmer : cette deuxième sanction est le bannissement de l'ADR 0036, que le
  propriétaire peut annuler, en rendant ou non les troupes (ADR 0042, section 4).

## 5. Le groupement de l'alliance

Question : « Le groupement de l'alliance : y en a-t-il un dans chaque zone où ses membres
montent ? » Réponse : « Invisible des gens mais oui yen a une pour chaque »

- Décision : il y a un groupement de l'alliance « pour chaque » zone. La lecture de
  l'ADR 0042 (section 5) est confirmée.
- Décision : ce groupement est « Invisible des gens ».
- Lecture, à confirmer : « Invisible des gens » veut dire que rien ne montre aux joueurs, sur la
  carte, l'endroit réservé à une alliance ; ils voient seulement les membres qui s'y trouvent.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0042.

1. Une alliance de 10 membres ou moins n'a-t-elle aucun vice-chef ? Le vote parmi tous les
   membres vaut-il seulement quand l'alliance n'a pas de vice-chef ?
2. Les comptes « nourrissière » qui récidivent : votre phrase vaut-elle votre accord écrit pour
   effacer ces comptes ? Et votre « oui » pour effacer une cellule vaut-il aussi pour leurs
   cellules ?
3. Le point rouge du stock : voulez-vous qu'on l'ajoute ? L'effet que vous décrivez, c'est
   l'objet qu'on voit partir vers le stock ? Les objets autres que les téléportations ont-ils
   seulement le point rouge, sans rappel ?
4. Les 4 rangs : comptent-ils le chef et les simples membres ? Qui choisit leurs noms ?
5. Le groupement « Invisible des gens » : rien ne montre aux joueurs l'endroit réservé à une
   alliance, et ils voient seulement les membres qui s'y trouvent ?
6. La deuxième sanction est-elle le bannissement de l'ADR 0036, que vous pouvez annuler ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139. L'arbre d'alliance et le monde de la terre ferme sont des chantiers à part, hors R-139.

## Conséquences

- Un joueur qui a quitté sa première alliance peut rester sans alliance : `ensureAlliance` ne
  devra inscrire d'office que pour la première.
- Le chef inactif est rétrogradé où qu'il vive ; le nouveau chef le garde ou l'exclut.
- Sans vice-chef, le nouveau chef est choisi parmi tous les membres (point 1 pour le reste).
- Un tricheur à sa deuxième sanction redescend jusqu'à la première zone.
- Chaque alliance a un groupement dans chaque zone, que les joueurs ne voient pas comme tel
  (lecture à confirmer, point 5).
