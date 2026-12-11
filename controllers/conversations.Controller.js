const pool = require('../config/database');

//Créer ou récupérer une conversation.

const creerOuRecupererConversation  = async (req, res) => {

     console.log('La route POST creerOuRecupererConversation est exécutée');
    try {
        //1. récupérer une conversation
        const { listing_id } = req.body; 

        //2.Valider l'identifiant
    const listingId = Number(listing_id);

    if(!Number.isSafeInteger(listingId) || listingId <= 0){
        return res.status(400).json({
            success: false,
            message: `Identifiant de l'annonce invalide `
        });
    }
        //3. Identifier l'acheteur connecté
        const buyerId = req.user.id;

        // 4. Retrouver le vendeur de l'annonce
        const resultatAnnonce = await pool.query(
            `SELECT user_id
            FROM listings
            WHERE id = $1`,
            [listingId]   
        );

        // Vérifier que l'annonce existe
    if (resultatAnnonce.rows.length === 0) {
        return res.status(404).json({
        success: false,
        message: 'Annonce introuvable.'
    });
    }

        // Récupérer l'identifiant du vendeur
        const sellerId = resultatAnnonce.rows[0].user_id;

        //Vérifier que l'utilisateur ne contacte pas sa propre annonce
        if(buyerId === sellerId){
            return res.status(403).json({
                success: false,
                message: 'Tu ne peux pas démarrer une conversation avec toi-même!'
                //403? Parce que l'utilisateur est authentifié, 
                // mais qu'il n'a pas le droit d'effectuer cette action.
            });
        }

        //5. Créer une conversation si elle n'existe pas.
        const nouvelleConversation = await pool.query(
            `INSERT INTO conversations
            (listing_id, buyer_id, seller_id)
            VALUES ($1, $2, $3)
            ON CONFLICT (listing_id, buyer_id)
            DO NOTHING
            RETURNING id, listing_id, buyer_id, seller_id, created_at`,
            [listingId, buyerId, sellerId]
            );
        
        //6. Vérifier si une nouvelle conversation a été créee
        if(nouvelleConversation.rows.length > 0){
            return res.status(201).json({
                success: true,
                message: 'Conversation crée avec succès',
                conversation: nouvelleConversation.rows[0]
            });
        }

        //7. Récupérer la conversation existante
        const conversationExistante = await pool.query(
            `SELECT id, listing_id, buyer_id, seller_id, created_at
            FROM conversations
            WHERE listing_id = $1
            AND buyer_id = $2`,
            [listingId, buyerId]
        );

        if(conversationExistante.rows.length === 0){
            return res.status(500).json({
                success: false,
                message: 'Impossible de récupérer la conversation'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Conversation existante récupérée',
            conversation: conversationExistante.rows[0]
        });
    } 

    catch(error){
        console.error('Erreur lors de la création de la conversation :', error);
        
        return res.status(500).json({
            success: false,
            message: 'Impossible de créer la conversation.'
        });
    }
}


//fonction pour récupérer les conversations de l'utilisateur connecté
const recupererConversations = async (req, res) => {

    console.log('La route GET recupererConversations est exécutée');

    try {
        const userId = req.user.id;

        console.log("Utilisateur connecté :", userId);
// alias conversations c et listings l
        const resultat = await pool.query(
            `SELECT
                c.id,
                c.listing_id,
                c.buyer_id,
                c.seller_id,
                c.created_at,
                l.title AS listing_title,

                CASE
                    WHEN c.buyer_id = $1
                    THEN vendeur.first_name
                    ELSE acheteur.first_name
                END AS autre_prenom,

                CASE
                    WHEN c.buyer_id = $1
                    THEN vendeur.last_name
                    ELSE acheteur.last_name
                END AS autre_nom

            FROM conversations c

            JOIN listings l
                ON l.id = c.listing_id

            JOIN users acheteur
                ON acheteur.id = c.buyer_id

            JOIN users vendeur
                ON vendeur.id = c.seller_id

            WHERE c.buyer_id = $1
               OR c.seller_id = $1

            ORDER BY c.created_at DESC`,

            [userId]
        );

        return res.status(200).json({
            success: true,
            conversations: resultat.rows
        });

    } catch (error) {

        console.error(
            'Erreur lors de la récupération des conversations :',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Impossible de récupérer les conversations.'
        });
    }
};


// Fonction pour récupérer des messages
const recupererMessages = async (req, res) => {
    
    try{
        // 1. Récupérer et valider l'identifiant de conversation
        const conversationId = Number(req.params.id);
        
    if(!Number.isSafeInteger(conversationId) || conversationId <= 0){
        return res.status(400).json({
            success: false,
            message: `Identifiant de la conversation invalide`
        });
    }
        // 2. Récupérer l'identifiant de l'utilisateur connecté
        const userId = req.user.id;
        console.log(" Messages - L'utilisateur connecté : ", userId);
       

        // 3. Vérifier que l'utilisateur participe à la conversation
        const autorisation = await pool.query(
            `SELECT id
            FROM conversations
            WHERE id = $1
            AND (buyer_id = $2 OR seller_id = $2)`,
            [conversationId, userId]
        );

        if(autorisation.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'Conversation introuvable ou accès non autorisé.'
            });
        }

        //4. Récupérer les messages de la conversation
         const messages = await pool.query(
            `SELECT
                id,
                conversation_id,
                sender_id,
                content,
                created_at,
                sender_id = $2 AS est_mon_message
            FROM messages
            WHERE conversation_id = $1
            ORDER BY created_at ASC`,
            [conversationId, userId]
        );


        //5. retourner les messages
        return res.status(200).json({
            success : true,
            messages: messages.rows
        });
    }

    catch(error){
        console.log('Erreur lors de la récupération des conversations :', error);

        return res.status(500).json({
            success: false,
            message: `Impossible dee récupérer les messages de la conversation`
        });
    }

}

// Fonction pour envoyer des messages
const envoyerMessage = async (req, res) => {

    try{
        //Recuperer l'ID de la conversation
        const conversationId = Number(req.params.id);

        if(!Number.isSafeInteger(conversationId) || conversationId <= 0){
            return res.status(400).json({
                success: false,
                message: "Identifiant de la conversation est invalid"
            });
        }
        // Recuperer l'ID de l'utilisateur connecté
        const userId = req.user.id;

        // Récupérer contenu du message
        const { contenuConversation } = req.body;
        // 1.Vérifier si c'est du text string
        if(typeof contenuConversation !== 'string'){
            return res.status(400).json({
                success: false,
                message: "Le contenu du message doit être une chaine de caractères."});    
        }

        // 2.Vérifier suppression d'espaces
        const message = contenuConversation.trim();
        if(message === ''){
            return res.status(400).json({
                success: false,
                message: "Le message ne peut pas être vide"
            });
        }

        // 3.Vérifier max 500 char
        if(message.length > 500){
            return res.status(400).json({
                success: false,
                message: "Le message ne doit pas dépasser 500 chacatères Max"
            });
        }

        // Verifier que l'utilisateur aprticipe à la conversation (acheteur ou vendeur)
        const autorisation = await pool.query(
            `SELECT id
            FROM conversations
            WHERE id = $1
            AND (buyer_id = $2 OR seller_id = $2)`,
            [conversationId, userId]
        )
        if(autorisation.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'Conversation introuvable ou accès non autorisé'
            });
        }

        //Envoyer un message
        const contenuMessage = await pool.query(
            `INSERT INTO messages
            (conversation_id, sender_id, content)
            VALUES ($1, $2, $3)
            RETURNING id, conversation_id, sender_id, content, created_at`,
            [conversationId, userId, message]
        )
        // Vérifier INSERT : qu'un message est envoyé
        if(contenuMessage.rows.length > 0){
            return res.status(201).json({
                success: true,
                message: "Message envoyé avec succès",
                data: contenuMessage.rows[0]
            });
        }
        
    }

    catch(error){
        console.error("Erreur lors de l'envoie d'un message ", error);

        return res.status(500).json({
            success: false,
            message: "Impossible d'envoyer un message"
        });
    }
}




module.exports = {creerOuRecupererConversation, recupererConversations, recupererMessages, envoyerMessage };
