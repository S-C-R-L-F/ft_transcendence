// Permet de mettre à jour le store d'authentification avec setLogIn() ou setLogOut() 
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'


export const useAuthentificationStore = defineStore('authentification', () => 
{
    // La donnée partagée : nom du user qui est connecté ou null(= personne)
    const currentUser = ref<{ userName: string , userMail: string } | null>(null)
    
    // Une valeur calculée : true si quelqu'un est connecté, false si null
    // si currentUser change alors isLoggedIn est recalculé automatiquement grâce à computed()
    const isLoggedIn = computed(() => currentUser.value !== null)
    // Le pseudo de l'utilisateur connecté, ou '' si personne n'est connecté (simplifie l'affichage dans les template)
    const currentUserName = computed(() => currentUser.value?.userName ?? '')
    const currentUserMail = computed(() => currentUser.value?.userMail ?? '')


    // Fonction qui enregistre l'utilisateur comme connecté
   function setLogIn(userName: string, userMail: string)
    {
        currentUser.value = { userName, userMail }
    }

    // Fonction qui enregistre que personne n'est connecté
    function setLogOut() 
    {
        currentUser.value = null
    }

    // Ce qu'on rend accessible aux autres composants

    return { currentUser, isLoggedIn, currentUserName, currentUserMail, setLogIn, setLogOut }
    // tout ce qui est retourné est exposé et rendu accessible au reste de votre application
    // currentUser = l’objet entier
    // currentUserName = pseudo
})

    // La donnée partagée : nom du user qui est connecté ou null(= personne)
    const currentUserEmail = ref<{ userEmail: string } | null>(null)
    // Une valeur calculée : true si quelqu'un est connecté, false si null
    // si currentUser change alors isLoggedIn est recalculé automatiquement grâce à computed()
    const isLoggedIn = computed(() => currentUserEmail.value !== null)
    // Le pseudo de l'utilisateur connecté, ou '' si personne n'est connecté (simplifie l'affichage dans les template)
    const currentUserEmailName = computed(() => currentUserEmail.value?.userEmail ?? '')

    // Fonction qui enregistre l'utilisateur comme connecté
    function setLogIn(userEmail: string)
    {
        currentUserEmail.value = { userEmail: userEmail } 
    }

    // Fonction qui enregistre que personne n'est connecté
    function setLogOut() 
    {
        currentUserEmail.value = null
    }
