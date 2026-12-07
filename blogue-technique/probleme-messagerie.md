# Développement de la messagerie Koto : authentification, autorisation et tests des conversations

## Le problème rencontré

Lors du développement de la messagerie pour Koto, j'ai travaillé sur deux fonctionnalités importantes : la récupération de la liste des conversations et la récupération des messages d'une conversation précise.

La première fonctionnalité devait permettre à un utilisateur connecté de consulter toutes les conversations auxquelles il participe, qu'il soit acheteur ou vendeur.

La deuxième devait permettre de consulter les messages uniquement si l'utilisateur était un participant de la conversation.

Pendant les tests avec `Thunder Client`, j'ai rencontré quelques difficultés. Au départ, j'obtenais une erreur `404 Not Found` lors de la récupération des messages. Je pensais que PostgreSQL ne trouvait pas la conversation, mais le problème pouvait aussi venir de la vérification des autorisations.

J'ai également découvert que ma requête `Thunder Client` était encore configurée en `POST` alors que je voulais effectuer un `GET`. Cette erreur m'a rappelé l'importance de vérifier la méthode HTTP avant de chercher un problème dans le backend.

## Les difficultés techniques et les corrections apportées

Une première difficulté concernait la récupération de l'identifiant de conversation à partir de l'URL.

J'utilisais `req.params.id`, mais je n'avais pas pensé à convertir cette valeur en nombre. En effet, les paramètres d'URL sont récupérés sous forme de chaînes de caractères.

J'ai donc utiliser `Number()` et `Number.isSafeInteger()` pour convertir et valider correctement l'identifiant.

Une autre difficulté concernait mes requêtes SQL, j'avais mélangé la vérification de l'existence et des autorisations d'une conversation avec la récupération des messages.

J'ai finalement séparé ces opérations en deux requêtes :

- Une première requête sur la table conversations pour vérifier que l'utilisateur connecté est bien l'acheteur ou le vendeur.

- Une deuxième requête sur la table messages pour récupérer les messages associés à cette conversation.

Cette séparation rend le code plus clair et permet de vérifier les autorisations avant de retourner des données.

## Authentification et autorisation

Ce développement m'a permis de mieux comprendre deux notions fondamentales de la sécurité informatique.

L'authentification consiste à vérifier l'identité d'un utilisateur. Dans Koto, mon  middleware pour authentifier utilise le token Supabase pour vérifier que l'utilisateur est bien connecté. Il récupère ensuite son identifiant interne et le rend disponible dans `req.user.id`.

L'autorisation, quant à elle, consiste à vérifier si cet utilisateur a le droit d'effectuer une action ou d'accéder à une ressource.

Par exemple, un utilisateur peut être correctement authentifié, mais ne pas avoir l'autorisation de consulter les messages d'une conversation entre deux autres personnes.

J'ai donc mis en place une vérification qui confirme que l'identifiant de l'utilisateur connecté correspond au `buyer_id` ou au `seller_id` de la conversation.

Cette distinction est essentielle parceque être connecté ne signifie pas avoir accès à toutes les données de l'application.

## Les tests effectués avec Thunder Client

Pour vérifier le bon fonctionnement de la messagerie, j'ai effectué plusieurs tests avec différents comptes utilisateurs.

Au cours de cette phase de validation, j'ai réalisé quatre scénarios fonctionnels principaux, en plus d'une correction de configuration de méthode HTTP.

1. Un utilisateur C consulte sa liste de conversations sans participer aux discussions de A et B.

*Résultat:*

```shell
200 OK avec une liste vide.
```
2. L'utilisateur C tente d'accéder directement aux messages d'une conversation entre A et B.

*Résultat:*

```shell
404 Not Found.
```
3. Un vendeur consulte sa liste de conversations, alors qu'il a déjà participé à d'autres discussions.

*Résultat:*

```shell
200 OK avec ses conversations.
```
4. Un participant autorisé consulte les messages d'une conversation.

*Résultat:*

```shell
200 OK avec les messages.
```

Un autre élément intéressant est apparu pendant les tests : je pensais initialement qu'un vendeur qui n'avait pas créé une conversation ne devait pas la voir dans sa liste. J'ai compris que cette interprétation était incorrecte.

Un vendeur doit pouvoir retrouver toutes les conversations auxquelles il participe, même si celles-ci ont été initiées par des acheteurs.

La requête SQL suivante répond justement à ce besoin :

```SQL
WHERE c.buyer_id = $1
OR c.seller_id = $1
```

Elle permet de récupérer les conversations dans lesquelles l'utilisateur connecté intervient comme acheteur ou comme vendeur.

## Ce que j'ai appris de cette expérience

Cette étape du développement m'a appris qu'un code qui fonctionne techniquement n'est pas nécessairement sécurisé. Il faut également vérifier les permissions de chaque utilisateur.

J'ai aussi appris à mieux utiliser Thunder Client pour tester les différentes méthodes HTTP, à interpréter les codes de réponse et à comparer les identifiants présents dans PostgreSQL avec celui de l'utilisateur connecté.

## Conclusion

la récupération des conversations et des messages fonctionne maintenant comme prévu. Les tests effectués ont permis de valider que les participants peuvent accéder à leurs discussions, tandis qu'un utilisateur extérieur ne peut pas consulter les messages d'une conversation qui ne lui appartient pas.