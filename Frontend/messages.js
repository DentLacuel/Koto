//'https://koto-cjyf.onrender.com/api' - http://localhost:3000/api
const API_BASE_URL = 'https://koto-cjyf.onrender.com/api';

// Gestion de l'actualisation automatique
let intervalActualisation = null;
let actualisationEnCours = false;
let conversationActiveId = null;

// Vérifier la session et charger les conversations
async function initialiserMessagerie() {

    try {
        const { data, error } =
            await window.kotoSupabase.auth.getSession();

        if (error) {
            throw error;
        }

        if (!data.session) {
            window.alert("Vous devez être connecté pour utiliser la messagerie");
            window.location.replace('login.html');
            return;
        }

        const accessToken = data.session.access_token;

    // Récupérer l'identifiant de conversation dans l'URL
    const parametresURL = new URLSearchParams(window.location.search);
    const conversationId = parametresURL.get('conversation');

    await chargerConversations(accessToken, conversationId);
    } catch (error) {

        console.error(`Erreur d'initialisation :`, error);

        window.location.replace('login.html');
    }
}


// Récupérer les conversations depuis le backend
async function chargerConversations(accessToken, conversationId = null) {

    const conversationsList =
        document.querySelector('#conversations-list');

    try {

        const response = await fetch(
            `${API_BASE_URL}/conversations`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            }
        );

        if (!response.ok) {
            throw new Error(`Erreur HTTP : ${response.status}`);
        }

        const resultat = await response.json();

        afficherConversations(resultat.conversations);

        // Ouvrir automatiquement une conversation si un identifiant est fourni
   
    if (conversationId !== null) {

    const conversationAouvrir = resultat.conversations.find(
        conversation => String(conversation.id) === conversationId
    );

    if (conversationAouvrir) {
        await chargerMessages(conversationAouvrir, accessToken);
    } else {
        console.warn('Conversation introuvable dans la liste.');
    }
}

    } catch (error) {

        console.error(
            'Erreur lors du chargement des conversations :',
            error
        );

        conversationsList.textContent =
            'Impossible de charger les conversations.';
    }
}


// Afficher les conversations dans la page
function afficherConversations(conversations) {

    const conversationsList =
        document.querySelector('#conversations-list');

    conversationsList.replaceChildren();

    if (!conversations || conversations.length === 0) {

        conversationsList.textContent =
            `Vous n'avez aucune conversation pour le moment.`;

        return;
    }

    conversations.forEach(conversation => {

        const bouton = document.createElement('button');

        bouton.type = 'button';
        bouton.classList.add('conversation-item');

        const nomParticipant =
            `${conversation.autre_prenom} ${conversation.autre_nom}`;

        const nom = document.createElement('h3');
        nom.textContent = nomParticipant;

        const annonce = document.createElement('p');
        annonce.textContent = conversation.listing_title;

        bouton.append(nom, annonce);

        bouton.addEventListener('click', async () => {

            // Identifier immédiatement la conversation sélectionnée
            conversationActiveId = String(conversation.id);

            // Arrêter le polling de la conversation précédente
            if (intervalActualisation !== null) {
                clearInterval(intervalActualisation);
                intervalActualisation = null;
            }

            const { data, error } =
                await window.kotoSupabase.auth.getSession();

            if (error || !data.session) {
                window.location.replace('login.html');
                return;
            }

            await chargerMessages(
                conversation,
                data.session.access_token
            );
        });

        conversationsList.appendChild(bouton);
    });
}

   // Fonction pour charger les messages
    const chargerMessages = async (conversation, accessToken) => {

    const conversationPanel =
        document.querySelector('#conversation-panel');

    try {
        const response = await fetch(
            `${API_BASE_URL}/conversations/${conversation.id}/messages`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            }
        );

        if (!response.ok) {
            throw new Error(`Erreur HTTP : ${response.status}`);
        }

        const resultat = await response.json();

        if (
            conversationActiveId !== null &&
            conversationActiveId !== String(conversation.id)
        ) {
            return;
        }

        afficherMessages(resultat.messages, conversation, accessToken);

        demarrerActualisation(conversation, accessToken);

    } catch (error) {
        console.error('Erreur de chargement des messages : ', error);

        conversationPanel.textContent =
            'Impossible de charger les messages.';
    }
};


// Fonction pour afficher les messages
const afficherMessages = (messages, conversation, accessToken) => {

    const conversationPanel =
        document.querySelector('#conversation-panel');

    conversationPanel.replaceChildren();

    // Créer l'en-tête
    const entete = document.createElement('div');
    entete.classList.add('conversation-header');

    const nomParticipant = document.createElement('h2');
    nomParticipant.textContent =
        `${conversation.autre_prenom} ${conversation.autre_nom}`;

    const titreAnnonce = document.createElement('p');
    titreAnnonce.textContent = conversation.listing_title;

    entete.append(nomParticipant, titreAnnonce);

    conversationPanel.appendChild(entete);

    // Vérifier si la conversation contient des messages
    if (!messages || messages.length === 0) {

        const messageVide = document.createElement('p');
        messageVide.textContent =
            'Aucun message dans cette conversation';
        
        messageVide.id = 'message-vide';

        conversationPanel.appendChild(messageVide);

    } else {

        // Afficher chaque message
        messages.forEach(message => {

            const bulle = creerBulleMessage(message);

            conversationPanel.appendChild(bulle);
        });
    }

    // Ajouter le formulaire après les messages
    conversationPanel.appendChild(
        creerFormulaireMessage(conversation.id, accessToken, conversation)
    );
};


//Fonction formulaire d'envoi d'un message
const creerFormulaireMessage = (conversationId, accessToken, conversation) =>{ 

    const formulaire = document.createElement('form');
    formulaire.id = 'formulaire-message';
 
// Champ de rédaction
const champMessage = document.createElement('textarea');
      champMessage.id = 'contenu-message';
      champMessage.name = 'contenuConversation';
      champMessage.placeholder = 'Composer un message...';
      champMessage.maxLength = 500;
      champMessage.required = true;
      champMessage.rows = 3;

      champMessage.addEventListener('keydown', (event) => {

    if (event.key === 'Enter' && !event.shiftKey) {

        event.preventDefault();

        // Envoyer le formulaire
        champMessage.form.requestSubmit();
    }

});

// Bouton d'envoi
const boutonEnvoyer = document.createElement('button');
boutonEnvoyer.type = 'submit';
boutonEnvoyer.textContent = 'Envoyer';

formulaire.append(champMessage, boutonEnvoyer);


formulaire.addEventListener('submit', async (event) => {

    // Empêcher le rechargement de la page
    event.preventDefault();

    // Récupérer le contenu et supprimer les espaces inutiles
    const contenuConversation = champMessage.value.trim();

    // Vérifier que le message n'est pas vide
    if (!contenuConversation) {
        alert("Veuillez écrire un message avant de l'envoyer.");
        return;
    }

    // Désactiver le bouton pendant l'envoi
    boutonEnvoyer.disabled = true;

    try {

        const response = await fetch(
            `${API_BASE_URL}/conversations/${conversationId}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contenuConversation: contenuConversation
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Erreur HTTP : ${response.status}`);
        }

        // Vider le champ après l'envoi réussi
        champMessage.value = '';

        // Recharger l'historique de la conversation
        await chargerMessages(conversation, accessToken);

    } catch (error) {

        console.error("Erreur lors de l'envoi du message :", error);
        alert("Impossible d'envoyer le message.");

    } finally {

        boutonEnvoyer.disabled = false;
    }
});

return formulaire;

}


// fonction creation/actualisation bulles messages
const creerBulleMessage = (message) => {
    const bulle = document.createElement('div');
    
    bulle.classList.add('message-bubble');
    bulle.dataset.messageId = message.id;

    if (message.est_mon_message) {
        bulle.classList.add('message-sent');
    }
    else{
        bulle.classList.add('message-received');
    }

    const contenu = document.createElement('p');
    contenu.textContent = message.content;

    const date = document.createElement('small');
    date.textContent = new Date(message.created_at).toLocaleString('fr-CA');

    bulle.append(contenu, date);

    return bulle;
}

// Fonction pour actualiser les messages
const actualiserMessages = async (conversation, accessToken) => {

    try {
        const response = await fetch(`${API_BASE_URL}/conversations/${conversation.id}/messages`,{
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        if(!response.ok){
            throw new Error("Erreur lors de l'actualisation des messages");
        }

        const resultat = await response.json();

        if (conversationActiveId !== String(conversation.id)) {
            return;
        }

        //une nouvelle bulle de discussion 
        const conversationPanel = document.querySelector('#conversation-panel');

        const messagesAffiches = new Set([...conversationPanel.querySelectorAll('.message-bubble')]
                                            .map(bulle => bulle.dataset.messageId)
        );

        resultat.messages.forEach(message => {

    const messageId = String(message.id);

    // Vérifier si le message est déjà affiché

        if (!messagesAffiches.has(messageId)) {
        const messageVide = document.querySelector('#message-vide');

        if (messageVide) {
        messageVide.remove();
        }

        const bulle = creerBulleMessage(message);

        // Inserer les nouveaux messages avant le formulaire.
        const formulaire = document.querySelector('#formulaire-message');
        conversationPanel.insertBefore(bulle, formulaire);

        // Ajouter son identifiant au Set
        messagesAffiches.add(messageId);
    }
});
    }

    catch (error) {
        console.error(error);
    }
}

// fonction Actualisation des messages
const demarrerActualisation = (conversation, accessToken) => {

    // Arrêter le précédent minuteur, s'il existe
    if (intervalActualisation !== null) {
        clearInterval(intervalActualisation);
    }

    // Identifier la conversation actuellement ouverte
    conversationActiveId = String(conversation.id);

    // Réinitialiser le contrôle des requêtes
    actualisationEnCours = false;

    // Vérifier les nouveaux messages toutes les 5 secondes
    intervalActualisation = setInterval(async () => {

        // Éviter les requêtes simultanées
        if (actualisationEnCours) return;

        actualisationEnCours = true;

        try {
            await actualiserMessages(conversation, accessToken);
        } finally {
            actualisationEnCours = false;
        }

    }, 5000);
};



// Démarrer la messagerie
initialiserMessagerie();

