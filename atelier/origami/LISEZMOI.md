# Habillage « Origami » des Cas pratiques

Repris tel quel du jeu **Le Bon Pli** (fourni par l'équipe) : mise en page, effets, pliage de la lettre, vol de l'avion de papier.

| Fichier | Rôle | Provenance et licence |
|---|---|---|
| `mascottes/renard/perso.webp`, `boite.webp`, `avion.webp`, `grue.webp` | personnages et objets | illustrations du Bon Pli, générées par IA |
| `mascottes/renard/couverture.webp` | couverture (renard facteur) | idem |
| `paysage.webp` | décor de fond, texture papier | idem |
| `fraunces-700.woff2`, `dmsans-400.woff2`, `dmsans-700.woff2`, `caveat-700.woff2` | polices (réduites aux caractères du français) | SIL Open Font License 1.1 |
| `icones.json` | pictogrammes | Lucide, licence ISC |
| `LICENCES.txt` | texte des licences, affiché dans le jeu (Carnet → Crédits → Licences) | |

Le code du jeu est dans `../src/origami-jeu.js` et sa feuille de style dans `../src/origami.css`. `construire.py` les embarque dans l'Atelier.

## Ajouter une mascotte au menu

Créer `mascottes/<nom>/` avec trois fichiers, puis lancer `construire.py` :
- `fiche.json` : `{ "nom": "Hibou archiviste", "prenom": "Olga" }` ;
- `perso.webp` : le personnage en pied, tourné vers la droite, fond transparent, sans marge, environ 600 px de côté ;
- `couverture.webp` (facultatif) : 1672 × 941, personnage à droite, moitié gauche libre pour le titre. Sans elle, le personnage est posé sur le paysage.

Pour un essai, l'option « Ma mascotte » de l'Atelier accepte les mêmes images sans passer par le code.
