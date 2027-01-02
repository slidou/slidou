# Slidou

[L'antre culturelle](https://slidou.me/)

Mon journal culturel : livres, films, séries, anime, manga, musique et jeux vidéo. Collections, notes, critiques et bilans annuels, réunis au même endroit.

Site statique en HTML, CSS et JavaScript, hébergé avec GitHub Pages et installable en PWA.

## En local

Lancer depuis la racine :

```sh
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

Les fichiers `*-data.js` contiennent les collections et le journal ; les dossiers de médias regroupent leurs couvertures et illustrations. Le service worker et le manifeste assurent l'installation et l'accès hors ligne aux ressources mises en cache.

## Fragments

Le mur utilise `fragments-data.js` (déclaration statique) et le dossier `fragments/` pour les médias importés. Les ajouts se font depuis l'Atelier éditorial, puis par publication Git volontaire. Les lecteurs tiers se chargent à la demande ; un lien vers la source reste disponible. Les vidéos locales sont servies en streaming sans mise en cache du fichier complet par le service worker. Tous les fichiers publiés sont publics.

## Carte annuelle

La carte PNG est générée localement à partir du bilan. Si plusieurs découvertes éligibles existent au-delà des trois affichées, les cadenas permettent de conserver les choix et de relancer uniquement les autres. Ils ne sont jamais exportés dans le PNG ; la sélection est réinitialisée à chaque ouverture.
