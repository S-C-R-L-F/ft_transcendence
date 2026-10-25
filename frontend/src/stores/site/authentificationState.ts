// Permet de mettre à jour le store d'authentification avec setLogIn() ou setLogOut() 
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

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