const express = require('express');
const router = express.Router();
//MW ath Supabase
const authentifier = require('../middleware/auth.middleware');

//importer controller
const { creerOuRecupererConversation, recupererConversations,
     recupererMessages, envoyerMessage } = require('../controllers/conversations.Controller');

//créer ou récupérer une conversation
router.post('/', authentifier, creerOuRecupererConversation);
// obtenir la conversation
router.get('/', authentifier, recupererConversations);
//recupérer les messages
router.get('/:id/messages', authentifier, recupererMessages);
// créer et envoyer un message
router.post('/:id/messages', authentifier, envoyerMessage);

module.exports = router;

/*
- router.post : on ajoute une ressource.
- /:id : l'identifiant de la conversation.
- /messages : la ressource concernée.
- authentifier : vérifie l'identité de l'utilisateur.
- envoyerMessage : exécute la logique du contrôleur.
*/