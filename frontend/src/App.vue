<script setup lang="ts">
	import { computed, watch, onUnmounted } from 'vue'
	import { useRoute } from 'vue-router'
  	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { sendGeneralHeartbeat } from '@/services/site/heartbeatRequests'

	const authentificationStore = useAuthentificationStore()

	const route = useRoute();
	// propriété qui extrait proprement l'image de fond en garantissant une string ou undefined
	const navBackground = computed<string | undefined>(() =>
	typeof route.meta.navBackground === 'string'
		? route.meta.navBackground
		: undefined )
	
	let heartbeatTimer: ReturnType<typeof setInterval> | null = null
	
	async function sendHeartbeatSafely()
	{
	  try
	  {
		await sendGeneralHeartbeat()
	  }
	  catch (error)
	  {
		//Heartbeat retries 10s later
	  }
	}

	function stopGeneralHeartbeat()
	{
	  if (heartbeatTimer !== null)
	  {
	    clearInterval(heartbeatTimer)
	    heartbeatTimer = null
	  }
	}
	

	function startGeneralHeartbeat()
	{
	  if (heartbeatTimer !== null)
	    return

	  sendHeartbeatSafely()

	  heartbeatTimer = setInterval(() => {
	    sendHeartbeatSafely()
	  }, 10000)
	}

	watch(
	  () => authentificationStore.isLoggedIn,
	  (isLoggedIn: boolean) => {
	    if (isLoggedIn)
	      startGeneralHeartbeat()
	    else
	      stopGeneralHeartbeat()
	  },
	  { immediate: true },
	)

	onUnmounted(() => {
	  stopGeneralHeartbeat()
	})

</script>

<template>
  <!-- Le HTML affiché -->
  <BApp>
	<!-- d-flex flex-column min-vh-100 : la page fait au moins la hauteur de l'écran,
	ce qui permet de coller le footer en bas -->
	<div class="d-flex flex-column min-vh-100">
<!-- HEADER : logo + titre du site -->
		<SiteHeader
			v-if="route.name !== undefined && route.name !== 'not-found'"
			:backgroundImage="navBackground" >
		</SiteHeader>
<!-- BODY : la page choisie par le routeur s'affiche ici -->
		<!-- Message d'erreur si AtStartInitStore échoue -->
		<div v-if="authentificationStore.sessionError"
			class="alert alert-warning alert-dismissible text-center rounded-0 mb-0"
			role="alert" data-testid="session-error">
			{{ authentificationStore.sessionError }}
			<button type="button" class="btn-close" aria-label="Fermer" @click="authentificationStore.SetSessionError(null)"></button>
		</div>
	  <main class="flex-grow-1 d-flex flex-column">
	    <RouterView />
	  </main>
	  <!-- Message d'erreur si AtStartInitStore échoue -->

<!-- FOOTER : liens vers les conditions d'utilisation et la confidentialité -->
	  <footer class="bg-light border-top py-3 mt-auto" v-if="route.name != 'not-found'">
	    <BContainer class="text-center d-flex flex-column flex-sm-row justify-content-center align-items-center">
	      <!-- d-flex : Active le display flex  -->
	      <!-- flex-column : Les éléments enfants sont empilés verticalement -->
	      <!-- flex-sm-row : Sur les écrans moyens et plus grands, les éléments enfants sont disposés horizontalement -->
	      <!-- justify-content-center : Centre les éléments horizontalement -->
	      <!-- align-items-center : Centre les éléments verticalement -->
	      <RouterLink to="/terms" id='link-terms' class="text-muted me-3">
			Conditions d'utilisation
		  </RouterLink>
	      <!-- me-3 : Margin-end (à droite) de niveau 3. Cela crée un espace entre les liens. -->
	      <RouterLink to="/privacy" id='link-privacy' class="text-muted me-3">
			Politique de confidentialité
		  </RouterLink>
	      <RouterLink to="/about" id='link-about' class="text-muted">
			À propos
		  </RouterLink>
		</BContainer>
	  </footer>
	</div>
  </BApp>
</template>

<style scoped>
/* Le CSS de ce composant */
</style>
