# Test technique — Changement de domaine sur Render

## Exploration des domaines personnalisés et des sous-domaines Render.

## 1. Objectif du test

Vérifier s'il était possible de remplacer l'adresse actuelle du frontend Koto (`https://koto-frontend.onrender.com`) par une adresse plus courte et professionnelle, comme `https://koto.onrender.com`, sans compromettre le fonctionnement de l'application.

## 2. Démarche effectuée

J'ai exploré les fonctionnalités de gestion des domaines dans Render et examiné les modifications nécessaires dans le projet :

- Configuration CORS dans `index.js`.
- URL du frontend dans le pipeline CI/CD (`.github/workflows/ci.yml`).
- Configuration des URL dans Supabase Auth.
- Modification du nom du service dans les paramètres Render.

J'ai également testé une autre appellation : `koto-listing.onrender.com`.

## 3. Résultat et observations

Le résultat du test indiquait qu'un changement de nom du service ne garantissait pas automatiquement la disponibilité du nouveau sous-domaine.

Une erreur HTTP 404 a été rencontrée lors de la vérification du frontend par GitHub Actions, tandis que le backend répondait correctement. 

Le test automatique après déploiement a échoué car Render ne pouvait pas établir la connexion avec mon Frontend, car malgré le changement d'appellation les URLs connectant mon api aux services Render n'ont pas changés. Il faut donc acheter le domaine ensuite le configurer sur Render.

Pour éviter toute interruption du service, j'ai finalement restauré les anciennes URL et conservé la configuration initiale.