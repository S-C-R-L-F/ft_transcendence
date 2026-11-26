// Permet de mettre à jour le store d'authentification avec setLogIn() ou setLogOut()
// Permet de ne pas appeler le back à chaque refresh pour savoir si l'utilisateur est connecté ou non
// Contient les infos: currentUser, isLoggedIn, currentUserName, currentUserMail, avatar
// Ref definie l'état (sans lui, rien ne serait réactif)
// computed sont les getters
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import AvatarCalmar from '@/assets/site/Avatar/AvatarCalmar.png'

// Remplit le store avec les info de l'utilisateur connecté
export const useAuthentificationStore = defineStore('authentification', () => 
{
    // La donnée partagée : nom du user qui est connecté ou null(= personne)
    const currentUser = ref<{ id: number; userName: string; userMail: string, avatar?: string , date_joined?: string} | null>(null)
    //si erreur de connexion au demarrage
    const sessionError = ref<string | null>(null)

    // Une valeur calculée : true si quelqu'un est connecté, false si null
    // si currentUser change alors isLoggedIn est recalculé automatiquement grâce à computed()
    const isLoggedIn = computed(() => currentUser.value !== null)
    // Le pseudo de l'utilisateur connecté, ou '' si personne n'est connecté (simplifie l'affichage dans les template)
    const currentUserId = computed(() => currentUser.value?.id ?? null)
    const currentUserName = computed(() => currentUser.value?.userName ?? '')
    const currentUserMail = computed(() => currentUser.value?.userMail ?? '')
    // si currentUser.value?.avatar null, undefined ou '' on met l'avatar par défaut(AvatarCalmar)
    const currentUserAvatar = computed(() => currentUser.value?.avatar || AvatarCalmar)
    const currentUserDateJoined = computed(() => currentUser.value?.date_joined ?? '')


    // Fonction qui enregistre un message d'erreur de session
    function SetSessionError(message: string | null)
    {
	    sessionError.value = message
    }
    // Fonction qui enregistre l'utilisateur comme connecté
   function setLogIn(id: number, userName: string, userMail: string, avatar?: string, date_joined?: string)
    {
        SetSessionError(null)
        currentUser.value = { id, userName, userMail, avatar, date_joined }
    }

    // Fonction qui enregistre que personne n'est connecté
    function setLogOut() 
    {
        currentUser.value = null
    }

    // Ce qu'on rend accessible aux autres composants
    return { currentUser, sessionError, isLoggedIn, currentUserId, currentUserName, currentUserMail, currentUserAvatar, currentUserDateJoined, SetSessionError, setLogIn, setLogOut }
    // tout ce qui est retourné est exposé et rendu accessible au reste de votre application
})



// // La donnée partagée : nom du user qui est connecté ou null(= personne)
// const currentUserEmail = ref<{ userEmail: string } | null>(null)
// // Une valeur calculée : true si quelqu'un est connecté, false si null
// // si currentUser change alors isLoggedIn est recalculé automatiquement grâce à computed()
// const isLoggedIn = computed(() => currentUserEmail.value !== null)
// // Le pseudo de l'utilisateur connecté, ou '' si personne n'est connecté (simplifie l'affichage dans les template)
// const currentUserEmailName = computed(() => currentUserEmail.value?.userEmail ?? '')

// // Fonction qui enregistre l'utilisateur comme connecté
// function setLogIn(userEmail: string)
// {
//     currentUserEmail.value = { userEmail: userEmail } 
// }

// // Fonction qui enregistre que personne n'est connecté
// function setLogOut() 
// {
//     currentUserEmail.value = null
// }

