# L'essentiel : ce qu'on lit en mode atelier

`docs/regles/mode.json` dit le mode du moment. **En mode `atelier`**, lis cette page et le
`CLAUDE.md` du paquet que tu touches, rien d'autre d'office (ADR 0276). Les autres règles restent
vraies : la machine contrôle celles qu'elle sait contrôler, et tu ouvres un cahier quand ton travail
en parle. **En mode `lance`**, tout le livre se lit et s'applique comme avant ([README.md](README.md)).

## Les quinze règles

1. **Le serveur décide** (B-01, B-03). Le client envoie des ordres, jamais des résultats ; les règles
   du jeu vivent dans `core`, pures et sans hasard ni horloge (B-19).
2. **Tout ce qui arrive de dehors est vérifié et borné** (B-02) par un schéma strict.
3. **Un ordre rejoué ne change rien** (B-05), et deux ordres en même temps ne perdent rien : une
   écriture se fait d'un seul coup (B-06).
4. **La base est fermée par défaut** (B-09, B-10) : accès par ligne sur chaque table, droit d'appel
   retiré à tous puis rendu au seul rôle prévu.
5. **Une migration en ligne ne se retouche jamais** (B-11) ; une nouvelle ajoute, sans rien perdre.
6. **Une partie sauvegardée se relit toujours** (B-20, C-16) : tout changement de forme de l'état
   monte le numéro de version et relit les anciennes.
7. **La session et la partie du joueur ne se perdent pas** (F-06) ; ce qui détruit un acquis demande
   une confirmation (F-13) ; effacer des données de joueurs demande l'accord du propriétaire (B-27).
8. **Aucun secret dans le dépôt** (C-08) : il est public.
9. **Le moins de données personnelles possible** (C-09) ; un joueur ne voit d'un autre qu'une liste
   fermée de champs (B-18) ; un compte supprimé l'est partout.
10. **Une seule table de déblocage** (B-23, F-03), dans `packages/data` : une mécanique non débloquée
    n'existe pas à l'écran et ses ordres sont refusés.
11. **Aucun texte en dur** (F-07) : tout vient de `data`, en français et en anglais.
12. **Téléphone d'abord** (F-10) : 375 px, doigts de 44 px, aucun défilement horizontal.
13. **Jamais d'écran blanc ou figé** (F-04, F-05) : attente, réussite et panne se voient ; le réseau
    passe par `api.ts`.
14. **Un comportement nouveau ou réparé a son test** (C-10), qui échoue sans le changement et ne
    dépend ni du réseau ni de l'heure (C-12).
15. **Aucun contrôle affaibli** (C-02) : ni test ignoré, ni seuil baissé, ni dette ajoutée.

Ce qui se voit suit la charte : ouvre `docs/identite/charte.md` (règles G, partie 13) quand tu changes
un écran, une image ou un mouvement (F-14).

## Le chemin d'un changement

1. Une branche courte, depuis `prochaine-version` pour le jeu. Code et test.
2. `pnpm rapide` : format, lint, types, règles et tests liés aux fichiers changés.
3. Pousse, et rends la main : le propriétaire regarde et essaie. On recommence, cinq à dix fois.
4. Pour mettre en ligne le lot : `pnpm gardien sensible`. **Non** : rien à relire. **Oui** : un seul
   relecteur, une fois, sur ces fichiers, puis `pnpm gardien bon "…"`.
5. Pousse sur `main` : la CI joue tous les tests une fois pour le lot. Rouge, rien ne part.
