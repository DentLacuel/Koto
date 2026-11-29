# Concevoir un système de téléversement sécurisé avec Supabase Storage

## Contexte

Une fonctionnalité importante de l'application est la possibilité pour les utilisateurs de publier des annonces accompagnées de photos.

Au départ, il fallait déterminer comment gérer ces fichiers sans alourdir inutilement le backend et sans permettre à n'importe quel utilisateur de téléverser des fichiers dans le stockage de l'application.

J'utilisais déjà Supabase pour PostgreSQL et l'authentification. J'ai donc choisi Supabase Storage pour héberger les photos des annonces.

## Choix de l'architecture

Après avoir examiné les différentes possibilités, j'ai retenu une approche basée sur les URL signées (signed upload URLs).

Plutôt que de faire transiter directement les fichiers par Express avec un middleware comme Multer, j'ai choisi de laisser le navigateur envoyer les fichiers directement vers Supabase Storage.

Le backend conserve toutefois le contrôle de l'autorisation. Le fonctionnement retenu est le suivant :

- L'utilisateur sélectionne ses photos dans le formulaire de création d'annonce.

- Le frontend transmet au backend les informations concernant les fichiers.

- Express vérifie l'authentification et génère des URL de téléversement signées.

- Le navigateur utilise ces URL pour envoyer directement les fichiers vers Supabase Storage.

Une fois les téléversements effectués, le frontend transmet les informations nécessaires à la création de l'annonce. Express enregistre l'annonce et les chemins des photos dans PostgreSQL. Le bucket koto-listings a été configuré comme bucket privé.

## Solution technique

J'ai développé une route protégée : POST /api/listings/upload-urls

Cette route utilise le middleware d'authentification avant de générer les autorisations de téléversement.

J'ai également intégré des validations pour limiter les fichiers acceptés :

- Maximum de 3 photos par annonce.

- Formats acceptés : JPEG, PNG et WebP.

- Taille maximale de 5 Mo par photo.

Les fichiers sont organisés dans Storage selon une structure qui associe chaque photo à son propriétaire : users/{user_id}/{uuid}.jpg

Le backend conserve ensuite le chemin du fichier dans la table listing_photos, plutôt que d'enregistrer directement une URL publique.

Pour afficher les photos, le backend génère des URL signées de lecture, avec une durée de validité d'une heure.

Cette approche permet de conserver les fichiers privés tout en autorisant leur consultation temporaire par les utilisateurs de l'application.

## Résultat

Cette architecture a permis de mettre en place un système de téléversement et d'affichage des photos sans faire transiter les fichiers par le serveur Express. Elle a également permis de séparer les responsabilités :

- Express gère l'authentification, les validations et les autorisations.

- Supabase Storage conserve les fichiers.

- PostgreSQL conserve les informations et les chemins associés aux photos.

