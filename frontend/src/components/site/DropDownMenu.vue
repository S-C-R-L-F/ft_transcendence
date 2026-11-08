<script setup lang="ts">
	import { ref } from 'vue'
	import {useRoute } from 'vue-router'
	import { handleLogOut } from '@/services/site/handleLogOut'

	// renvoie la route actuelle
	const route = useRoute()
	
	// Message affiché à l'utilisateur si la déconnexion échoue ('' = rien à afficher)
	const logOutErrorMessage = ref('')

	// Appelée par le clic sur "Déconnexion" : handleLogOut renvoie null si OK, sinon le message d'erreur
	async function handleLogOutClick()
	{
		logOutErrorMessage.value = await handleLogOut() ?? ''
	}
</script>

<template>
	<BDropdown no-caret variant="light">
		<template #button-content>
			<img src="@/assets/site/icons/list.svg" id="menu" alt="Menu burger" width="24" height="24" />
		</template>

			
			<BDropdownItem id="tch" v-if="route.path !== '/tchat'" to="/tchat">Tchat</BDropdownItem>
			<BDropdownItem id="tic" v-if="route.path !== '/tictactoe'" to="/tictactoe">Tic Tac Toe</BDropdownItem>
			<BDropdownItem id="prof" v-if="route.path !== '/profil'" to="/profil">Profil</BDropdownItem>
			<BDropdownDivider /><BDropdownItem id="dash" v-if="route.path !== '/dashboard'" to="/dashboard">Dashboard</BDropdownItem>
			<BDropdownItem id="out" @click="handleLogOutClick">Déconnexion</BDropdownItem>
	</BDropdown>
	<!-- Alerte affichée en haut de la page, seulement si la déconnexion a échoué -->
	<div v-if="logOutErrorMessage" class="alert alert-danger alert-dismissible position-fixed top-50 start-50 
			translate-middle text-center shadow" style="z-index: 2000; width: max-content; max-width: 90vw" role="alert">
		{{ logOutErrorMessage }}
		<button type="button" class="btn-close" aria-label="Fermer" @click="logOutErrorMessage = ''"></button>
	</div>
</template>