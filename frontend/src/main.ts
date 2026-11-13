// demande à l'ouverture de l'application si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
/**********************************
 * main.ts = point d’entrée de l’application
 * crée l’instance Vue et monte App.vue
 * router/index.ts = gère la navigation entre les pages (routes)
 ***********************************/
// import 'bootstrap' et 'bootstrap-vue-next' pour activer les composants interactifs de Bootstrap (menus déroulants, modales, collapse, etc.);
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'
import './assets/site/custom-theme.css'

// Fonctions de création : l'application Vue, et les plugins à brancher dessus
import { createApp } from 'vue'                       // l'application
import { createPinia } from 'pinia'                   // plugin : état global

// Importe les fichiers du projet : le composant racine (App.vue) et le routeur (router/index.ts)
import App from './App.vue'
import router from './router/index.ts'

// Importe le store d'authentification pour vérifier si un utilisateur est déjà connecté
import { useAuthentificationStore } from '@/stores/site/authentificationState'
// Importe la fonction qui demande au back qui, est connecté (si cookie JWT (access_token et refresh_token) valide)
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

// fonction qui verifie au demarrage si un user est deja connecté (cookie de session valide) et met à jour le store en conséquence
// important si un F5 est fait ou si une adresse est directement tapé dans la barre de recherche du navigateur,
// car le store est réinitialisé et on perd l'information de connexion

// pas de check si le user est deja connecté resultat erreur 401
async function AtStartInitStore()
{
    // Création de l'instance principale de l'application Vue à partir du composant racine App
    const app = createApp(App)
    // Installation de Pinia (gestionnaire d'état global) avant d'accéder aux stores
    app.use(createPinia())

    // On récupère le store d'authentification = l'état d'authentification
    const authentificationStore = useAuthentificationStore()

    try
    {
        // Appel backend pour vérifier validité des cookies de session(acces/refresf)
        const backendResponse = await getCookieInfoFromBack()
        // Si django répond un pseudo, on met à jour le store pour dire que l'utilisateur est connecté
        // - Si connecté : back renvoie un objet JSON (username/email/avatar)
        // - Si non connecté/expiré : Le back renvoie null, undefined, ou un objet vide {}
        // double vérif évite erreur(TypeError) si backendResponse est null ou undefined
        if (backendResponse && backendResponse.id && backendResponse.name && backendResponse.email)
            {
                // MàJ du store user authentifié
                authentificationStore.setLogIn(backendResponse.id ?? '', backendResponse.name ?? '', backendResponse.email ?? '', backendResponse.avatar ?? null,  backendResponse.date_joined ?? null)
                // console.log('DEBUG: id récupéré depuis le back :', backendResponse.id)
                // console.log('DEBUG: username récupéré depuis le back :', backendResponse.name)
                // console.log('DEBUG: email récupéré depuis le back :', backendResponse.email)
                // console.log('DEBUG: avatar récupéré depuis le back :', backendResponse.avatar)
        }
    }
    catch(receivedError)
    {
        // Gestion des erreurs techniques (ex: serveur injoignable, erreur réseau, erreur 500 ou rejet de promesse)
        // si erreur alors le serveur est injoignable: on demarre avec un store vide
        // retour d'erreur dans le store pour affichage d'un message d'erreur à l'utilisateur
        // serveur injoignable (réseau coupé, back éteint) 
        // console.log('DEBUG: Impossible de joindre le serveur. Réessaie plus tard. :', receivedErrror)
        if (receivedError instanceof TypeError)
            authentificationStore.SetSessionError('Impossible de joindre le serveur. Réessaie plus tard.')
        // le back a répondu avec une erreur (500, 403...) : on ne montre pas le statut technique
        else
            // le back a répondu avec une erreur (500, 403...)
            // console.log('DEBUG: Impossible de vérifier ta session pour le moment. Recharge la page dans un instant. :', receivedErrror)
		    authentificationStore.SetSessionError('Impossible de vérifier ta session pour le moment. Recharge la page dans un instant.')
    }
    // L'erreur est affichée au user sans bloquer la suite : l'application démarre simplement en mode non connecté.console.log('DEBUG: impossible de vérifier la session- Erreur lors de la récupération de l’utilisateur connecté depuis le back :', receivedErrror)
    // On démarre Le router aprés MàJ du store
    // en connaissant l'état de connexion du user dès la première route
    app.use(router)
    app.mount('#app')
}

AtStartInitStore()



// // Importe fichier CSS de Bootstrap : applique les styles (boutons, grille, cartes, etc.) à toute l'application
// import 'bootstrap/dist/css/bootstrap.min.css';
// // Importe JavaScript de Bootstrap : active les composants interactifs (menus déroulants, modales, collapse, etc.)
// // import 'bootstrap';

// // Importe la fonction createApp de Vue, qui sert à créer l'application
// import { createApp } from 'vue'
// // Importe createPinia, qui sert à créer le "store" Pinia (la gestion de l'état global partagé entre composants)
// import { createPinia } from 'pinia'

// // Importe le composant racine App.vue : c'est le composant principal qui contient toute l'interface
// import App from './App.vue'
// // Importe le routeur (défini dans ./router) : il gère la navigation entre les pages sans recharger le navigateur
// import router from './router'

// // Crée l'application Vue en lui donnant App.vue comme composant racine
// const app = createApp(App)

// // Branche Pinia sur l'application : tous les composants pourront utiliser les stores (ex : utilisateur connecté, données partagées)
// app.use(createPinia())
// // Branche le routeur sur l'application : active <RouterView> et <RouterLink> et la navigation par URL
// app.use(router)

// // "Monte" l'application dans la page HTML : Vue remplit <div id="app"> (de index.html) et y affiche l'interface
// app.mount('#app')
