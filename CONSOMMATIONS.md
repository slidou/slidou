# Revisites : saisie uniquement par les tags existants

Les exemples sont fictifs. Aucun fichier `*-data.js` n’a été modifié.

## Syntaxe

Dans le tableau `tags` de l’objet existant, conserver les autres tags et remplacer le tag de revisite par son cumul :

```js
tags: ["réécoute"]       // 1 réécoute, 2 écoutes au total
tags: ["réécoute x2"]    // 2 réécoutes, 3 écoutes au total
tags: ["réécoute x3"]    // 3 réécoutes, 4 écoutes au total
tags: ["réécoute ×3"]    // même résultat que x3
```

Le nombre indique les **revisites**, en plus de la première consommation. Il ne représente ni le total, ni une quantité à additionner à chaque ligne du journal. Un tag sans multiplicateur signifie exactement une revisite. Les caractères `x` et `×` sont acceptés, avec ou sans espaces autour. Utiliser un entier strictement positif.

| Catégorie | Exemple à intégrer dans `tags` | Infobulle |
| --- | --- | --- |
| Film | `"re-watched x3"` | Revu 3 fois · 4 visionnages au total |
| Série, par saison | `"re-watched ×3"` | Revue 3 fois · 4 visionnages au total |
| Anime | `"re-watched x3"` | Revu 3 fois · 4 visionnages au total |
| Manga | `"re-read x2"` | Relu 2 fois · 3 lectures au total |
| Livre | `"re-read ×2"` | Relu 2 fois · 3 lectures au total |
| Musique | `"réécoute x3"` | Réécouté 3 fois · 4 écoutes au total |
| Jeu vidéo | `"rejoué ×2"` | Rejoué 2 fois · 3 parties terminées au total |

Pour une mixtape, l’accord devient « Réécoutée ». Les séries restent détaillées par saison conformément aux données existantes ; renseigner le tag dans l’objet de la saison concernée. Un anime ou manga correspond à l’entrée MAL existante. Compter l’œuvre ou l’entrée complète : saison entière, manga entier, album/EP/single/mixtape entier ; pour les jeux, les parties ou campagnes terminées, jamais les sessions ni les heures.

Exemple en préservant les tags de collection :

```js
tags: ["réécoute x3", "archived", "bought"]
```

Après une nouvelle écoute complète, remplacer `réécoute x3` par `réécoute x4`. Ne pas ajouter un second tag pour incrémenter. Si plusieurs variantes existent malgré tout (`réécoute`, `réécoute x2`, `réécoute ×3`), le système retient **3**, jamais leur somme. Les valeurs négatives, nulles, fractionnaires, textuelles ou trop grandes sont ignorées pour le comptage. En l’absence de revisite, ne pas ajouter de tag de revisite.

Aucun champ `consumption` ni aucune date supplémentaire ne sont nécessaires. Le prototype de saisie par `consumption.total` / `through` est remplacé : ces champs ne participent plus au calcul.

## Interface et filtres

La mini-icône circulaire de revisite garde son dessin, sa taille et son emplacement sur la couverture. Aucun compteur, texte permanent ou badge supplémentaire n’est affiché. Sans tag de revisite valide pour la catégorie, aucune icône de revisite n’est ajoutée.

L’infobulle apparaît au survol ou au focus clavier. Un appui/clic sur l’icône l’ouvre sans suivre le lien de la fiche ; un nouvel appui, un clic ailleurs ou Échap la ferme. L’icône est un bouton natif accessible avec Tab, Entrée et Espace. Échap conserve le focus. L’infobulle reste dans l’écran et utilise les couleurs du thème actuel.

Les filtres et barres de progression continuent à utiliser les tags de base : `re-watched`, `re-read`, `réécoute`, `rejoué`. Une œuvre portant `réécoute ×3` appartient au filtre `réécoute` et compte pour **une œuvre** dans ce filtre et sa progression. Les variantes ne créent pas de nouveaux filtres. Les données sources ne sont jamais normalisées par écriture : seule leur lecture est adaptée.

## Journal, découvertes et revisites

Le tag de l’œuvre est le cumul éditorial de référence. Le nombre de lignes du journal ne s’ajoute jamais à ce cumul, même si ces lignes répètent le tag avec un multiplicateur. Le journal reste disponible pour conserver les dates réellement renseignées, sans imposer de nouveau format de saisie.

Les fondations de lecture du journal de la première intervention sont conservées : identification conservatrice par catégorie et œuvre, distinction des notes explicites de première découverte et de revisite, exclusion des progressions partielles et dédoublonnage par œuvre, date et nature d’événement. Les notes reconnues restent volontairement strictes : `re-watched` / `revisionnage`, `re-read` / `relecture`, `réécoute`, `rejoué, terminé` / `replay terminé`, et les formulations explicites de première consommation. Les variantes de format connues après `re-watched` et la note musicale exacte `première écoute et réécoute` restent reconnues.

`getConsumptionSummary(item, type)` expose le cumul du tag (`revisits`, `total`, `atLeast: false`) et séparément les `datedEvents` connus (`date`, `kind: "first" | "revisit"`). Si le tag est absent, cette API peut uniquement fournir un minimum issu des événements fiables du journal (`atLeast: true`) ; cela n’ajoute pas de mini-icône sur la fiche. Le tag reste prioritaire s’il est renseigné.

Un tag `réécoute x3` ne crée **aucun** événement de première écoute ni trois événements datés. On ne sait pas quand ces consommations ont eu lieu et on ne les répartit pas par année. La première entrée d’une année n’est jamais requalifiée automatiquement en découverte. Ces informations restent distinctes pour le futur Bilan et le Wrapped, dont le fonctionnement actuel n’est pas modifié.

## Tests

- `node tests/consumption.cjs` : sept catégories, anciens tags, `x`/`×`, cumuls, doublons, valeurs invalides, distinction first/revisit, identité et absence de mutation.
- `node tests/consumption-ui.cjs` : mini-icônes, infobulles, filtres et progression, clavier, appui mobile, reviews, thèmes clair/sombre et intégrité des fichiers protégés.

Les résultats et captures de cette version se trouvent dans `audit/revisit-tags/`. Les anciens résultats de `audit/consumption/` décrivent le prototype précédent.
