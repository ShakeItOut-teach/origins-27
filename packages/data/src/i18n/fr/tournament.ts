/**
 * Textes français : le tournoi des APEX (ADR 0111 ; spécification du tournoi, parties 3 et 11).
 * Avant la fermeture, la fiche de la course et la Gazette l'annoncent ; après, l'écran de
 * fermeture montre le classement du monde, les alliances, le Hall of Fame et les rencontres du
 * joueur. Les cellules filles ne s'appellent jamais « troupes » ni « armée » (G-34).
 */
export const frTournament = {
  "tournament.title": "Le tournoi des APEX",
  "tournament.loading": "Lecture du tournoi…",
  "tournament.offline": "Le tournoi se lit en ligne.",
  "tournament.counting": "Le tournoi du monde {world} se compte.",
  "tournament.rule":
    "Chaque APEX affronte chacun des autres. Une rencontre, deux combats : l’un attaque, puis l’autre. Un point par combat gagné, un point à celui dont les cellules filles restantes valent le plus.",
  "tournament.empty":
    "Aucune lignée du monde {world} n’a pris pied sur la terre ferme : pas de tournoi cette saison.",
  "tournament.fame": "Hall of Fame du monde {world}",
  "tournament.winner": "Alliance gagnante",
  "tournament.winnerScore": "{points} · {apexes} APEX",
  "tournament.noWinner": "Aucune alliance n’a gagné le monde {world} cette saison.",
  "tournament.champion": "Meilleur APEX",
  "tournament.apexLine": "{lineage} · {points}",
  "tournament.caption": "{lineage} · {who}",
  "tournament.points.one": "{n} point",
  "tournament.points.other": "{n} points",
  "tournament.won.one": "{n} rencontre gagnée",
  "tournament.won.other": "{n} rencontres gagnées",
  "tournament.banners": "Les alliances",
  "tournament.standings": "Les APEX du monde {world}",
  "tournament.ocean": "Organisme de l’océan",
  "tournament.oceanNote":
    "Des organismes de l’océan sortis des eaux ont joué aussi ; leurs points ne comptent pour aucune alliance.",
  "tournament.unaligned": "Sans alliance",
  "tournament.unknownFoe": "Une autre lignée",
  "tournament.showAll": "Voir les {n} APEX",
  "tournament.mine": "Votre APEX",
  "tournament.army": "Ce qui est entré au tournoi",
  "tournament.armyFrozen": "Tel que c’était à la fermeture.",
  "tournament.armyApex": "APEX",
  "tournament.armyCompanion": "Votre compagnon",
  "tournament.armyForm": "Forme : {form}",
  "tournament.mineLine": "{place} sur {total} · {points} · {won}",
  "tournament.notApex":
    "Votre lignée n’a pas pris pied sur la terre ferme : elle n’a pas joué le tournoi.",
  "tournament.meetings": "Vos rencontres",
  "tournament.showMeetings": "Voir les {n} rencontres",
  "tournament.meetingWon": "Gagnée {mine}–{theirs}",
  "tournament.meetingLost": "Perdue {mine}–{theirs}",
  "tournament.attack": "Premier combat : vous attaquez",
  "tournament.defend": "Second combat : {name} attaque",
  "tournament.yourForce": "Votre force",
  "tournament.theirGuard": "Sa garde",
  "tournament.theirForce": "Sa force",
  "tournament.yourGuard": "Votre garde",
  "tournament.pointYou": "1 point pour vous",
  "tournament.pointThem": "1 point pour {name}",
  "tournament.third": "Le troisième point : ce que valent les cellules filles restantes",
  "tournament.yourLeft": "Les vôtres",
  "tournament.theirLeft": "Les siennes",
  "tournament.thirdBy.landing": "À valeur égale, le point va au premier sorti des eaux.",
  "tournament.thirdBy.slot":
    "À valeur égale et sortis des eaux à la même heure, le point va à la plus petite place dans l’océan.",
  "gesture.tournamentSeen": "Tournoi des APEX lu, après la fermeture",
  "gesture.tournamentMeeting": "Rencontre du tournoi ouverte",
  "apex.tournamentAhead":
    "À la fermeture, chaque lignée sortie des eaux affronte toutes les autres au tournoi des APEX.",
  "apex.tournamentLanded":
    "Le tournoi des APEX se joue à la fermeture. Vos cellules filles, votre compagnon et votre APEX y entreront tels qu’ils seront à ce moment-là.",
  "apex.tournamentLandedAlone":
    "Le tournoi des APEX se joue à la fermeture. Vos cellules filles et votre APEX y entreront tels qu’ils seront à ce moment-là.",
  "gazette.tournament":
    "À la fermeture, les APEX du monde s’affrontent au tournoi des APEX, chacun contre tous les autres.",
  "fame.title": "Hall of Fame",
  "fame.season": "Saison du {date} · monde {world}",
} as const;
