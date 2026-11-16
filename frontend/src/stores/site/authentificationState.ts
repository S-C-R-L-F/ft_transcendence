// Permet de mettre à jour le store d'authentification avec setLogIn() ou setLogOut() 
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'


// SI USER CONNECTE APPEL LE BACK QUI RENVOIE UN 401
export const useAuthentificationStore = defineStore('authentification', () => 
{
    // La donnée partagée : nom du user qui est connecté ou null(= personne)
    const currentUser = ref<{ userName: string } | null>(null)
    // Une valeur calculée : true si quelqu'un est connecté, false si null
    // si currentUser change alors isLoggedIn est recalculé automatiquement grâce à computed()
    const isLoggedIn = computed(() => currentUser.value !== null)
    // Le pseudo de l'utilisateur connecté, ou '' si personne n'est connecté (simplifie l'affichage dans les template)
    const currentUserName = computed(() => currentUser.value?.userName ?? '')

    // Fonction qui enregistre l'utilisateur comme connecté
    function setLogIn(userName: string)
    {
        currentUser.value = { userName } 
    }

    // Fonction qui enregistre que personne n'est connecté
    function setLogOut() 
    {
        currentUser.value = null
    }

    // Ce qu'on rend accessible aux autres composants
    return { currentUser, isLoggedIn, currentUserName, setLogIn, setLogOut }
})


// //POUR NE PAS APPELER LE BACK A CHAQUE REFRESH ON STOCKE DANS LE LOCALSTORAGE SI L'UTILISATEUR EST CONNECTE OU NON
// export const useAuthentificationStore = defineStore('authentification', () => 
// {
//     // Initialisation : on regarde si une info est stockée dans le localStorage
//     // (Ici on stocke le name du user connecté)
//     const storedUser = localStorage.getItem('userName')
//     const currentUser = ref<{ userName: string } | null>(
//         storedUser ? { userName: storedUser } : null
//     )

//     const isLoggedIn = computed(() => currentUser.value !== null)
//     const currentUserName = computed(() => currentUser.value?.userName ?? '')

//     // // Fonction qui enregistre l'utilisateur comme connecté et enregistre dans le localStorage
//     function setLogIn(userName: string)
//     {
//         currentUser.value = { userName }
//         // Sauvegarde dans le localStorage pour éviter d'appeler le back au prochain refresh
//         localStorage.setItem('isLogged', 'true')
//         localStorage.setItem('userName', userName)
//     }

//     // // Fonction qui enregistre que personne n'est connecté
//     function setLogOut() 
//     {
//         currentUser.value = null
//         localStorage.removeItem('isLogged')
//         localStorage.removeItem('userName')
//     }

//     return { currentUser, isLoggedIn, currentUserName, setLogIn, setLogOut }
// })

