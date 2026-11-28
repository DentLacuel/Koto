# Un problème de communication entre le frontend et le backend après le déploiement sur Render (CORS)

## Contexte

Pendant le développement de Koto, j'ai utilisé Express.js pour construire le backend et HTML, CSS et JavaScript natif pour le frontend. En développement local, les deux parties communiquaient correctement.

Cependant, lors du déploiement de l'application sur Render, j'ai rencontré un problème de communication entre le frontend et le backend.

Le backend était accessible et fonctionnel, mais certaines requêtes provenant du frontend déployé étaient bloquées par le navigateur.

## Problème rencontré

Après avoir examiné le fonctionnement de l'application en production, j'ai constaté que le frontend n'arrivait pas à communiquer correctement avec l'API.

Le problème ne venait pas nécessairement des routes Express ou des requêtes SQL. Il fallait également tenir compte des règles de sécurité appliquées par les navigateurs lorsqu'une application tente de communiquer avec un serveur situé sur une origine différente.

En examinant la configuration CORS du backend, j'ai découvert que seules les origines utilisées pendant le développement local étaient autorisées, notamment :

```shell
http://127.0.0.1:5500

http://localhost:5500
```


Or, le frontend déployé sur Render utilisait une autre origine, chose qui provoquait l'erreur:

```shell
Cross-Origin Request Blocked: The Same Origin Policy disallows reading the remote resource at http://localhost:5500. (Reason: CORS request did not succeed). TypeError: NetworkError when attempting to fetch resource.
```

J'ai commencé par vérifier que le backend était bien accessible indépendamment du frontend. J'ai ensuite examiné la configuration CORS dans Express et comparé les origines autorisées avec l'adresse réelle du frontend déployé.

Cette vérification m'a permis de comprendre que le problème ne provenait pas de l'API elle-même, mais de sa configuration de sécurité.

Le navigateur bloquait les requêtes parce que l'origine du frontend de production ne figurait pas dans la liste des origines autorisées.

## Solution apportée

J'ai corrigé la configuration CORS du backend afin d'autoriser également l'origine du frontend hébergé sur Render.

L'objectif était de conserver les origines locales nécessaires au développement tout en permettant la communication entre les deux services en production.

Après cette modification, j'ai redéployé le backend et vérifié à nouveau les communications entre le frontend et l'API.

## Résultat

La communication entre le frontend et le backend fonctionnait correctement après la correction. Cet incident m'a permis de comprendre qu'une application peut fonctionner parfaitement en environnement local et rencontrer des problèmes en production simplement parce que les environnements ne possèdent pas les mêmes configurations.

J'ai également appris que CORS ne constitue pas un problème de connexion à la base de données ou de fonctionnement des routes. Il s'agit d'un mécanisme de sécurité du navigateur qui doit être configuré en fonction des origines réellement utilisées par l'application.