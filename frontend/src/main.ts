// demande à l'ouverture de l'application si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
/**********************************
 * main.ts = point d’entrée de l’application
 * crée l’instance Vue et monte App.vue
 * router/index.ts = gère la navigation entre les pages (routes)
 ***********************************/
// import 'bootstrap' et 'bootstrap-vue-next' pour activer les composants interactifs de Bootstrap (menus déroulants, modales, collapse, etc.);
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'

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
git commit

// pas de check si le user est deja connecté resultat erreur 401
async function AtStartInitStore()
{
    const app = createApp(App)
    app.use(createPinia())

    // On récupère le store d'authentification
    const authentificationStore = useAuthentificationStore()

    try
    {
        // On demande a django qui est connecté (si acces token ou refresh token est valide) et on met à jour le store en conséquence
        const backendResponse = await getCookieInfoFromBack()
        // Si django répond un pseudo, on met à jour le store pour dire que l'utilisateur est connecté
        if (backendResponse && backendResponse.username)
            authentificationStore.setLogIn(backendResponse.username)
    }
    catch(receivedErrror)
    {
        //si erreur alors le serveur est injoignable: on demarre avec un store vide
        console.log('DEBUG: impossible de vérifier la session- Erreur lors de la récupération de l’utilisateur connecté depuis le back :', receivedErrror)
    }
    // On démarre Le router aprés avoir mis à jour le store : isLoggedIn(var de authentificationState.ts) est déjà correct
    app.use(router)
    app.mount('#app')
}

AtStartInitStore()

// //avec modif du back pas fini , getAuthStatusFromBack() n'existe pas
// async function AtStartInitStore()
// {
//     const app = createApp(App)
//     app.use(createPinia())

//     // on appelle la route api
//     const status = await getAuthStatusFromBack() // appelle /api/auth/status/
// if (status.authenticated) {
//   await getCookieInfoFromBack()
// }
//     // On récupère le store d'authentification
//     const authentificationStore = useAuthentificationStore()

//     try
//     {
//         // On demande a django qui est connecté (si acces token ou refresh token est valide) et on met à jour le store en conséquence
//         const backendResponse = await getCookieInfoFromBack()
//         // Si django répond un pseudo, on met à jour le store pour dire que l'utilisateur est connecté
//         if (backendResponse && backendResponse.username)
//             authentificationStore.setLogIn(backendResponse.username)
//     }
//     catch(receivedErrror)
//     {
//         //si erreur alors le serveur est injoignable: on demarre avec un store vide
//         console.log('DEBUG: impossible de vérifier la session- Erreur lors de la récupération de l’utilisateur connecté depuis le back :', receivedErrror)
//     }
//     // On démarre Le router aprés avoir mis à jour le store : isLoggedIn(var de authentificationState.ts) est déjà correct
//     app.use(router)
//     app.mount('#app')
// }



// // avec modif du front
// async function AtStartInitStore()
// {
//     const app = createApp(App)
//     app.use(createPinia())

//     // On récupère le store d'authentification
//     const authentificationStore = useAuthentificationStore()

//     try
//     {
//         // Si le user est deja connecté
//         if (localStorage.getItem('isLogged') === 'true') {
//             const backendResponse = await getCookieInfoFromBack()
//             // On demande a django qui est connecté (si acces token ou refresh token est valide) et on met à jour le store en conséquence
//             // Si django répond un pseudo, on met à jour le store pour dire que l'utilisateur est connecté
//             if (backendResponse && backendResponse.username)
//                 authentificationStore.setLogIn(backendResponse.username)
//         }
//     }
//     catch(receivedErrror)
//     {
//         //si erreur alors le serveur est injoignable: on demarre avec un store vide
//         console.log('DEBUG: impossible de vérifier la session- Erreur lors de la récupération de l’utilisateur connecté depuis le back :', receivedErrror)
//     }
//     // On démarre Le router aprés avoir mis à jour le store : isLoggedIn(var de authentificationState.ts) est déjà correct
//     app.use(router)
//     app.mount('#app')
// }
