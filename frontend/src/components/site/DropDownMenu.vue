<!-- <template>

    <BContainer>
    <BRow class="my-2">
        <BCol
        class="d-flex gap-2 d-md-flex justify-content-md-end"
        >
        <BDropdown text="Dropdown Button" no-flip top-end class="me-2">
        <BDropdownItem>First Action</BDropdownItem>
        <BDropdownItem>Second Action</BDropdownItem>
        <BDropdownItem>Third Action</BDropdownItem>
        <BDropdownDivider />
        <BDropdownItem active>Active action</BDropdownItem>
        <BDropdownItem disabled>Disabled action</BDropdownItem>
    </BDropdown>
        </BCol>
    </BRow>
    </BContainer>
</template> -->



<script setup lang="ts">
  import {useRoute, useRouter} from 'vue-router'
  import { useAuthentificationStore } from '@/stores/site/authentificationState'
  import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'

  // renvoie la route actuelle
  const route = useRoute()
  // Renvoie le routeur pour la navigation
  const router = useRouter()
  // Renvoie le store d'authentification pour gérer l'état de l'utilisateur
  const authentificationStore = useAuthentificationStore()
// crée la deconnexion de l'utilisateur et redirige vers la page de connexion
  async function handleLogOut()
  {
    try
    {
      //on attend la reponse du back (message ou corps vide-> catch)
      await sendLogOutToBack()
      //si la reponse est ok, on met à jour le store à etat déconnecté
      authentificationStore.setLogOut()
      //on redirige vers la page de connexion
      router.push('/login')
    }
    catch (error) 
    {
      console.error('Déconnexion impossible :', error)
    }
  }
</script>

<template>
  <BDropdown no-caret variant="light">
    <template #button-content>
      <img src="@/assets/site/icons/list.svg" alt="Menu burger" width="24" height="24" />
    </template>

      <BDropdownItem v-if="route.path !== '/profil'" to="/profil">Profil</BDropdownItem>
      <BDropdownItem v-if="route.path !== '/dashboard'" to="/dashboard">Dashboard</BDropdownItem>
      <BDropdownItem v-if="route.path !== '/Tchat'" to="/Tchat">Tchat</BDropdownItem>
      <BDropdownItem v-if="route.path !== '/TicTacToe'" to="/TicTacToe">Tic Tac Toe</BDropdownItem>
      <BDropdownDivider />
      <BDropdownItem @click="handleLogOut" >Déconnexion</BDropdownItem>
  </BDropdown>
</template>