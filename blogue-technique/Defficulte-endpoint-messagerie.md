# Tester la création d'une conversation : distinguer les identifiants et comprendre les codes HTTP

## Contexte

Dans le cadre du développement de la messagerie de Koto, j'ai commencé à tester mon premier endpoint permettant à un acheteur de créer une conversation avec le vendeur d'une annonce ou de récupérer une conversation existante.

L'endpoint développé est :

`POST /api/conversations`

Pour effectuer les tests, j'ai utilisé Thunder Client, une extension de Visual Studio Code permettant d'envoyer des requêtes HTTP directement au backend.

L'objectif était de vérifier plusieurs comportements :
- Créer une conversation lorsqu'elle n'existe pas.
- Récupérer une conversation lorsqu'elle existe déjà.
- Empêcher un utilisateur de démarrer une conversation avec lui-même.
- Vérifier que seules les personnes authentifiées peuvent effectuer cette opération.

## Le problème rencontré

Pendant les premiers tests, j'ai rencontré plusieurs erreurs HTTP.

### 1. Erreur 400 Bad Request : un problème dans le JSON

Mon premier test a retourné un code `400 Bad Request`.

Après vérification, j'ai constaté que mon corps de requête JSON était mal structuré. Je n'avais pas correctement indiqué la propriété `listing_id` et sa valeur.

J'ai corrigé le format pour obtenir :

```json
{
    "listing_id": 25
}
```

Cette correction a permis de passer à l'étape suivante.

### 2. Erreur 401 Unauthorized : un problème d'authentification

Le test suivant a retourné `401 Unauthorized`.

J'avais pourtant récupéré mon access token après m'être connecté à Koto. Le problème venait du format de mon en-tête Authorization : j'avais oublié d'ajouter le préfixe `Bearer` devant le token.

La configuration correcte était :

`Authorization: Bearer TON_ACCESS_TOKEN`

Après cette correction, le backend a accepté le token et a pu poursuivre le traitement de la requête.

### 3. Erreur 403 Forbidden : une confusion entre les identifiants

Mon contrôleur contenait une vérification destinée à empêcher un utilisateur de démarrer une conversation avec lui-même :

```js
if (buyerId === sellerId) {
    return res.status(403).json({
        success: false,
        message: 'Tu ne peux pas démarrer une conversation avec toi-même!'
    });
}
```

J'obtenais systématiquement une réponse `403 Forbidden`.

Au départ, je pensais que cette condition était incorrecte. Après analyse, j'ai compris que le problème venait de ma manière de préparer les tests.

J'utilisais un identifiant provenant de Supabase Storage, dans le dossier `users`, en pensant qu'il correspondait à l'identifiant d'une annonce, or ce que je devais prendre c'est:

- `user_id` : identifie l'utilisateur qui a publié une annonce.
- `listing_id` : identifie l'annonce elle-même.

Mon contrôleur attendait un `listing_id`, mais je lui transmettais un identifiant d'utilisateur.

J'ai donc corrigé mon test en récupérant l'identifiant directement dans la table `listings` de PostgreSQL, en utilisant une annonce appartenant à un autre utilisateur.

## Résultat 

Après avoir corrigé mes requêtes dans Thunder Client, j'ai obtenu les résultats attendus :

1. 
```shell
Status: 201 OK
Size: 180 Bytes
Time: 923 ms
```
Indiquant la création de la nouvelle session suivant la condition mis en place:

```js
 if(nouvelleConversation.rows.length > 0){
            return res.status(201).json({
                success: true,
                message: 'Conversation crée avec succès',
                conversation: nouvelleConversation.rows[0]
            });
        }
```

Ces résultats ont permis de confirmer que mon contrôleur et mon middleware d'authentification fonctionnaient correctement pour ces scénarios.

J'ai compris qu'Il faut toujours vérifier à quelle table et à quelle colonne correspond une donnée avant de l'utiliser dans une requête. Un identifiant d'utilisateur et un identifiant d'annonce ne sont pas interchangeables.

Prendre le temps de tester progressivement les fonctionnalités backend, Thunder Client m'a permis de tester mon endpoint indépendamment du frontend. Cela m'a aidé à isoler les problèmes liés au format JSON, à l'authentification et à la logique métier.

