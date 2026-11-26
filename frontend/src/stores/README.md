# À quoi sert le store ?
Dans Vue, chaque page (LoginView, HomeView, le menu...) est un composant, et chaque composant est isolé : il ne voit pas les variables des autres.

**l’information « qui est connecté ?** » intéresse plusieurs composants à la fois :
- LoginView doit l’enregistrer quand le user se connecte
- le menu deroulant doit savoir s’il affiche « profil / déconnexion ...» ou non
- la page chat doit connaitre le pseudo
- ...

Le store est un fichier à part, qui contient cette information en un seul endroit.
Tous les composants peuvent aller la lire ou la modifier.
C’est comme un tableau d’affichage, n’importe qui peut venir lire ou écrire dessus.



J'ai fait le store qui retient l'info de si l'utilisateur est connecté.
store/site/authentificationState.ts
```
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
```

pour l'utilsier vous devez l'importer dans le script de vos .vue
```
<script setup lang="ts">
import { useAuthentificationStore } from '@/stores/site/authentificationState'

const authentificationStore = useAuthentificationStore()

// si besoin du nom du userName dans une fonction du script (sans {{ }}, réservés au template)
// (currentUserName est mis a jour automatiquement dans authentificationState.ts: si connecté = username, si pas connecté = '')
author: authentificationStore.currentUserName
ou 
gamer: authentificationStore.currentUserName
</script>
```

et dans votre template
```
<template>
  <BContainer v-if="authentificationStore.isLoggedIn"> // ne sera affiché que si le user est connecté
    <span class="input-group-text">{{ authentificationStore.currentUserName }}</span>
  </BContainer>
  <p v-else>Connecte-toi pour utiliser le chat/jeu.</p>
```

À savoir :
- Vous ne faites que **lire** le store (`isLoggedIn`, `currentUserName`). N'appelez pas `setLogIn` / `setLogOut` : c'est `LoginView.vue` de deconnectView.vue qui s'en occupe.
- Pour l'instant, un rafraîchissement de la page (F5) remet le store à vide : il faut se reconnecter.
- je dois voir comment me connecter a la verification du back
