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
