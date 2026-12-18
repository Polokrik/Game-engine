# Deux modèles de jeux HTML repérés : ce qu'on en retient

Version 0.1 · 2026-12-18 · Analyse de « Le Bon Pli · Mission AI Act » et de « Cloud Panic! Black Friday ». Les fichiers sources ne sont pas versionnés dans ce dépôt : on s'en inspire, on ne les recopie pas.

## 1. Le Bon Pli : cas pratiques à choix multiples

**Ce que fait le jeu**
- 5 lettres, soit 5 cas : une situation de travail, un expéditeur, une question.
- 4 propositions (« timbres ») : le joueur en choisit **2 justes**.
- Une erreur ouvre l'explication de **sa conséquence** (« why »). Les bonnes réponses restent posées et le joueur corrige.
- Un indice par cas.
- La fiche résultat donne :
  - ce qui se passe grâce au bon choix ;
  - la règle ;
  - la référence (article du texte) ;
  - une question dépliable **« Et si… ? »** qui nuance la règle sur un cas voisin.
- Un mini-jeu d'adresse sépare les cas : lancer un avion de papier avec un angle et du vent, avec un bonus « grue d'or ». Il n'a aucun lien avec le contenu : c'est une pause et une récompense.
- Le bilan note sur 100 et permet de revoir chaque cas.
- **SCORM 1.2 intégré** : score, statut réussi à 80 et plus, reprise de la partie. Sans LMS, la partie est gardée dans le navigateur.

**Ce qui se réutilise**
- Le contenu est entièrement **tabulaire**, déjà séparé du code dans le fichier (`MISSIONS`). C'est le candidat idéal pour un **3e type de jeu de l'Atelier : « Cas pratiques »** (nom de travail), avec ces colonnes :
  - titre, lieu, expéditeur, situation ;
  - propositions avec juste ou faux, et la conséquence de chaque proposition fausse ;
  - indice ;
  - résultat, règle, référence ;
  - « Et si… ? » et sa nuance.
- **Pédagogiquement plus fort que nos deux jeux actuels.** On applique une règle à une situation au lieu de la reconnaître. Chaque erreur explique sa conséquence. Le « Et si… ? » entraîne à distinguer les cas limites.
- Variantes simples : N bonnes réponses sur M ; intermède d'adresse activable ou non ; habillage (lettres et timbres, dossiers, tickets d'incident…).

**Point qui remet en cause une de nos hypothèses.** Nous écrivons partout « le score d'un jeu ne remonte pas au LMS ». C'est vrai pour un jeu **placé dans un bloc Rise**, mais faux pour un jeu **livré comme paquet SCORM autonome** : Le Bon Pli le fait en une centaine de lignes. À tester avec le LMS des clients avant de le promettre. Si cela fonctionne, l'Atelier pourrait proposer « Exporter en paquet SCORM » pour tous les jeux.

## 2. Cloud Panic : récit animé autour d'une simulation

**Ce que fait le jeu**
- Une histoire en 8 étapes, avec un voyage dans le temps (Black Friday 2025, puis 2026).
- Une **simulation animée** : boutique et serveurs en fausse 3D, visiteurs en points lumineux, courbe du trafic en direct, panne « 503 » qui secoue l'écran, confettis.
- 2 décisions à choix :
  - une mauvaise réponse affiche « Raté ! » avec sa conséquence, puis « Réessayer » ;
  - une bonne réponse affiche le récapitulatif « ce qu'aurait donné chaque option ».
- Des cartes « À retenir » révélées une à une, puis un bilan avant et après.
- Pas de score. Format court de type « brise-glace ».

**Pourquoi on ne peut pas en faire un modèle tel quel :** l'animation **est** le contenu. On voit la demande dépasser la capacité, puis le site tomber. Changer de sujet, c'est refaire l'animation.

**Trois variantes possibles**

| Variante | Ce que l'auteur fournit | Ce que l'Atelier fournit | Effort de développement | Quand |
|---|---|---|---|---|
| **V1 · Récit à décisions** | Scènes (texte, illustration ou émoji), décisions, conséquences, cartes « À retenir » | Enchaînement des scènes, voyage dans le temps, récapitulatif des options, sons, thème | Moyen | Après « Cas pratiques » : les deux partagent les choix avec conséquences |
| **V2 · Simulation à jauges** | Libellés, chiffres, seuils, icônes, choix et leur effet sur les jauges | 2 ou 3 animations paramétrables : « flux contre capacité » (visiteurs et serveurs, appels et conseillers, commandes et stock), « jauges qui montent ou baissent » (budget, risque, satisfaction) | Élevé | Seulement si au moins 2 sujets réels s'y prêtent |
| **V3 · Sur mesure** | Le besoin et le contenu | Rien de plus : jeu unique fait par l'équipe learning ou avec une IA, puis relu. L'Atelier peut prêter ses briques (sons, scores, SCORM) | Élevé à chaque jeu | Lancement, séminaire, sujet à fort enjeu |

**À ne pas faire :** construire un moteur d'animation générique. C'est de la complexité fabriquée : on n'a aujourd'hui qu'un seul exemple de besoin.

## 3. Recommandation

1. **Construire « Cas pratiques »**, sur le modèle du Bon Pli : contenu tabulaire, importable depuis Excel, et le meilleur gain pédagogique. On commence sans l'intermède d'adresse, ajouté ensuite en option.
2. **Tester l'export SCORM autonome** avec le LMS des clients, à partir du paquet du Bon Pli. C'est 30 minutes, et cela peut lever notre plus grosse limite.
3. Ensuite seulement : V1 « Récit à décisions ». V2 et V3 attendent une demande réelle.

Pour l'assistant IA : ces formats restent **« à venir »** tant qu'ils ne sont pas dans l'Atelier ([FORM-5]).
