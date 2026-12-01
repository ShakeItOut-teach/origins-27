# ADR 0028 — La décision du propriétaire : un nom et un code pour chaque joueur

Date : 2026-12-01 · État : acceptée (réponse du propriétaire du 01/12/2026)

## Contexte

L'ADR 0027 laissait ouvert, au point 4 de sa liste « Ce qui reste à préciser pour R-139 », la
façon de reconnaître un joueur : son ami doit pouvoir le désigner à l'inscription (question
15), et le podium APEX doit écrire « par X » (question 12). On a conseillé au propriétaire un
nom choisi par le joueur, suivi d'un code donné par le jeu (par exemple « Thierry#4821 »), et
on lui a posé la question : « Pour reconnaître un joueur : un nom libre avec un code, ou un nom
unique ? »

Cet ADR garde sa réponse mot pour mot, avec ce qu'elle décide et ce qu'elle laisse ouvert. Ce
qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de comprendre
ses mots : elle reste à lui faire confirmer.

## La réponse

« nom + code et ça peut etre aussi son discord »

## Décision

- Chaque joueur a un nom qu'il choisit, suivi d'un code donné par le jeu. Deux joueurs peuvent
  choisir le même nom ; le code les distingue. C'est ce nom et ce code qu'on donne pour
  s'inscrire comme ami, et que montre le podium.
- « ça peut etre aussi son discord » : le joueur peut aussi se faire reconnaître par son
  Discord. Deux lectures sont possibles, à lui faire choisir :
  - **lecture a** : il peut écrire son pseudo Discord comme nom, à la main ;
  - **lecture b** : il peut relier son compte Discord au jeu, qui reprend alors son nom
    Discord, et s'en servir pour se connecter.

## Faits

- **Correction de l'ADR 0027.** Sa réponse 12 dit « un joueur n'a pas de nom dans le jeu
  aujourd'hui ». C'est inexact. Un joueur n'a pas de nom qu'il choisit, mais les autres le
  voient sous le nom de son espèce, que le jeu fabrique à partir de ce qu'il a fait
  (`species.text` : « Le nom de votre espèce vient de ce que vous avez fait de votre cellule :
  ses gènes, la zone où elle vit, sa bannière. »). La vitrine du joueur, que voient les autres,
  porte ce nom : `humanCard` y met `speciesOf(state).name` (`packages/core/src/vitrine.ts`),
  et `HumanCard.name` est décrit comme « Le nom de son espèce. »
  (`packages/core/src/types/crowd.ts`). Le classement le montre (`row.name` dans
  `packages/client/src/ui/RankingSheet.tsx`), et la discussion du banc le recopie depuis la
  vitrine (`v_moi ->> 'name'` dans `supabase/migrations/20261128000001_politique_et_discussion.sql`). Il
  change avec la partie et peut être le même pour deux joueurs : il ne peut donc pas servir à
  désigner un ami.
- Le jeu ne relie aujourd'hui aucun compte Discord. Il ne propose que l'e-mail
  (`packages/client/src/game/accountLinks.ts`) et un lien vers le serveur Discord du jeu
  (`DISCORD_URL` dans `packages/client/src/game/config.ts`).
- L'ancien jeu prévoyait une connexion par Discord, à activer plus tard (`README.md` de la
  branche `archive/brouillon-v1` : « Discord dès qu'il sera activé »).

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0027.

1. Le Discord : lecture a (le pseudo écrit à la main) ou lecture b (le compte Discord relié) ?
2. Le 2e et le 3e ont-ils aussi une apparence argent et bronze (ADR 0027, réponse 5) ?
3. Les 8 h sont-elles l'heure de Paris ?
4. Le rang du podium APEX : par la puissance, avec les troupes tuées montrées à côté ?
5. Arriver avec un ami : même monde, près de lui, puis dans son alliance au jour 9 ? Le
   déplacement une fois par saison est-il gardé ?
6. La notification « tout court » : celle du téléphone ou du navigateur ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Le nom et le code entrent dans R-139. Ils seront conçus avant d'être construits : où le
  joueur choisit son nom, ce qui est refusé (longueur, mots injurieux), et comment on le
  signale, comme on signale un message de la discussion.
- Le nom d'espèce reste : il dit ce qu'est l'organisme, le nom choisi dit qui le joue.
- La lecture b demanderait une connexion nouvelle par Discord, donc un ADR à elle (un service
  extérieur de plus pour les comptes).
