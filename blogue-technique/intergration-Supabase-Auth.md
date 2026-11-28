# L'intégration de Supabase Auth : gérer la correspondance entre les utilisateurs authentifiés et les profils de l'application.

## Contexte

Pendant le développement de Koto, j'ai décidé d'utiliser Supabase Auth pour gérer l'authentification des utilisateurs plutôt que de développer entièrement mon propre système de connexion avec Express et des mots de passe stockés directement dans PostgreSQL.

Cette décision impliquait toutefois de faire communiquer deux éléments distincts :

Supabase Auth, responsable de l'identité et de l'authentification des utilisateurs.

La base de données PostgreSQL de Koto, qui contient les informations nécessaires au fonctionnement de l'application, notamment les annonces et les profils.

Il fallait donc établir une correspondance fiable entre un utilisateur authentifié et son profil dans la base de données de Koto.

## Problème technique

L'authentification et les données applicatives étaient gérées dans deux espaces distincts:

Un utilisateur pouvait être correctement authentifié auprès de Supabase, mais l'application devait également pouvoir retrouver son profil dans la table public.users. Sans cette correspondance, certaines fonctionnalités protégées risquaient de ne pas fonctionner correctement, même lorsque l'utilisateur possédait une session valide.

Il fallait également empêcher les utilisateurs non authentifiés d'accéder aux fonctionnalités réservées aux membres. J'ai examiné le fonctionnement de l'authentification de bout en bout.

Il ne suffisait pas de vérifier que le formulaire de connexion fonctionnait. Il fallait s'assurer que :

1. Supabase Auth pouvait authentifier l'utilisateur.

2. Un profil correspondant existait dans public.users.

3. Le backend pouvait récupérer le jeton d'accès transmis par le frontend.

4. Le middleware Express pouvait vérifier ce jeton.

5. Les routes protégées pouvaient identifier correctement l'utilisateur.

J'ai également intégré un middleware Express chargé de vérifier le jeton JWT transmis dans l'en-tête :

```shell
Authorization: Bearer <token>
```

Cette vérification permettait au backend de déterminer l'identité de l'utilisateur avant de lui donner accès aux fonctionnalités protégées.

## Solution

L'intégration a été organisée autour de trois éléments :

1. Supabase Auth : gestion de la création de compte, de la connexion et des sessions.

2. Trigger PostgreSQL : création automatique du profil applicatif dans public.users.

3. Middleware Express : validation du jeton d'accès avant l'exécution des routes protégées.

J'ai ensuite utilisé la route /api/me pour vérifier le comportement du système dans différentes situations.

# Résultats

J'ai effectué plusieurs tests pour vérifier que les contrôles d'accès fonctionnaient comme prévu :

```shell
Requête sans jeton  =  401 Unauthorized

Requête avec un jeton valide  =  Accès autorisé 200

Utilisateur authentifié sans profil applicatif  =  Accès refusé 403
```

Après avoir validé ces comportements localement, j'ai effectué un commit, envoyé les modifications sur GitHub et attendu le déploiement automatique sur Render.

J'ai ensuite testé le cycle complet en production : connexion, redirection vers la page de découverte, déconnexion et tentative de publication sans session.

Les fonctionnalités se comportaient correctement et la publication sans authentification était refusée.