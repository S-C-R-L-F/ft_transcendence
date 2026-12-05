<script setup lang="ts">
	import { ref } from 'vue'
	import {useRoute } from 'vue-router'
	import { handleLogOut } from '@/services/site/handleLogOut'

	// Returns the current route
	const route = useRoute()
	
	// Message displayed to the user if sign-out fails ('' = nothing to display)
	const errorMessage = ref('')

	// Called when "Sign out" is clicked: handleLogOut returns null on success, otherwise an error message
	async function handleLogOutClick()
	{
		errorMessage.value = await handleLogOut() ?? ''
	}
</script>

<template>
	<BDropdown no-caret variant="light">
		<template #button-content>
			<img src="@/assets/site/icons/list.svg" id="menu" alt="Menu burger" width="24" height="24" />
		</template>

		<BDropdownItem id="dash" v-if="route.path !== '/dashboard'" to="/dashboard">Dashboard</BDropdownItem>
			<BDropdownItem id="tch" v-if="route.path !== '/chat'" to="/chat">Chat</BDropdownItem>
			<BDropdownItem id="tic" v-if="route.path !== '/tictactoe'" to="/tictactoe">Tic Tac Toe</BDropdownItem>
			<BDropdownItem id="prof" v-if="route.path !== '/profil'" to="/profil">Profil</BDropdownItem>
			<BDropdownItem id="sett" v-if="route.path !== '/settings'" to="/settings">Paramètres</BDropdownItem>
			<BDropdownDivider />
			<BDropdownItem id="out" @click="handleLogOutClick">Déconnexion</BDropdownItem>
	</BDropdown>
	<!-- Alert displayed at the top of the page only if sign-out failed -->
	<div v-if="errorMessage" class="alert alert-danger alert-dismissible position-fixed top-50 start-50 
			translate-middle text-center shadow" style="z-index: 2000; width: max-content; max-width: 90vw" role="alert">
		{{ errorMessage }}
		<button type="button" class="btn-close" aria-label="Fermer" @click="errorMessage = ''"></button>
	</div>
</template>