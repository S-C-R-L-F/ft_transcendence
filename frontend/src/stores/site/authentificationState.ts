// Updates the authentication store with setLogIn() or setLogOut()
// Avoids calling the backend after every refresh to check whether the user is logged in
// Contains: currentUser, isLoggedIn, currentUserName, currentUserMail, and avatar
// ref defines the state; without it, nothing would be reactive
// computed properties are getters
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import defaultAvatar from '@/assets/site/Avatar/AvatarJeton.svg'

const DefaultAvatar = defaultAvatar

// Populates the store with information about the logged-in user
export const useAuthentificationStore = defineStore('authentification', () => 
{
    // Shared data: the logged-in user's information, or null (= no one)
    const currentUser = ref<{ id: number; userName: string; userMail: string, avatar?: string , date_joined?: string} | null>(null)
    // Connection error during startup
    const sessionError = ref<string | null>(null)

    // A computed value: true if someone is logged in, false if the value is null
    // When currentUser changes, isLoggedIn is automatically recalculated by computed()
    const isLoggedIn = computed(() => currentUser.value !== null)
    // The logged-in user's username, or '' if no one is logged in (simplifies display in templates)
    const currentUserId = computed(() => currentUser.value?.id ?? null)
    const currentUserName = computed(() => currentUser.value?.userName ?? '')
    const currentUserMail = computed(() => currentUser.value?.userMail ?? '')
    // If currentUser.value?.avatar is null, undefined, or '', use the default avatar (DefaultAvatar)
    const currentUserAvatar = computed(() => currentUser.value?.avatar || DefaultAvatar)
    const currentUserDateJoined = computed(() => currentUser.value?.date_joined ?? '')

    // Stores a session error message
    function SetSessionError(message: string | null)
    {
	    sessionError.value = message
    }
    // Stores the user as logged in
   function setLogIn(id: number, userName: string, userMail: string, avatar?: string, date_joined?: string)
    {
        SetSessionError(null)
        currentUser.value = { id, userName, userMail, avatar, date_joined }
    }

    // Stores that no one is logged in
    function setLogOut() 
    {
        currentUser.value = null
    }

    // Expose these values to other components
    return { currentUser, sessionError, isLoggedIn, currentUserId, currentUserName, currentUserMail, currentUserAvatar, currentUserDateJoined, SetSessionError, setLogIn, setLogOut }
    // Everything returned here is exposed and made available to the rest of the application
})


// // Shared data: the logged-in user's information, or null (= no one)
// const currentUserEmail = ref<{ userEmail: string } | null>(null)
// // A computed value: true if someone is logged in, false if the value is null
// // When currentUser changes, isLoggedIn is automatically recalculated by computed()
// const isLoggedIn = computed(() => currentUserEmail.value !== null)
// // The logged-in user's username, or '' if no one is logged in (simplifies display in templates)
// const currentUserEmailName = computed(() => currentUserEmail.value?.userEmail ?? '')
