<script setup lang="ts">
	import { computed, watch, onUnmounted } from 'vue'
	import { useRoute } from 'vue-router'
  	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { sendGeneralHeartbeat } from '@/services/site/heartbeatRequests'

	const authentificationStore = useAuthentificationStore()

	const route = useRoute();
	// Extracts the background image while ensuring the result is a string or undefined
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
	  catch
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
  <!-- Rendered HTML -->
  <BApp>
	<!-- d-flex flex-column min-vh-100: the page is at least as tall as the screen,
	which keeps the footer at the bottom -->
	<div class="d-flex flex-column" :class="route.meta.fixedHeight ? 'vh-100' : 'min-vh-100'">
<!-- HEADER: site logo + title -->
		<SiteHeader
			v-if="route.name !== undefined && route.name !== 'not-found'"
			:backgroundImage="navBackground" >
		</SiteHeader>
<!-- BODY: the page selected by the router is displayed here -->
		<!-- Error message if AtStartInitStore fails -->
		<div v-if="authentificationStore.sessionError"
			class="alert alert-warning alert-dismissible text-center rounded-0 mb-0"
			role="alert" data-testid="session-error">
			{{ authentificationStore.sessionError }}
			<button type="button" class="btn-close" aria-label="Fermer" @click="authentificationStore.SetSessionError(null)"></button>
		</div>
	  <main class="main-content flex-grow-1 d-flex flex-column">
	    <RouterView />
	  </main>
<!-- FOOTER: links to the terms of use and privacy policy -->
	  <footer class="bg-light border-top py-3 mt-auto" v-if="route.name != 'not-found'">
	    <BContainer class="text-center d-flex flex-column flex-sm-row justify-content-center align-items-center">
	      <!-- d-flex: enables flex display -->
	      <!-- flex-column: stacks child elements vertically -->
	      <!-- flex-sm-row: lays out child elements horizontally on medium and larger screens -->
	      <!-- justify-content-center: centers elements horizontally -->
	      <!-- align-items-center: centers elements vertically -->
	      <RouterLink to="/terms" id='link-terms' class="text-muted me-3">
			Conditions d'utilisation
		  </RouterLink>
	      <!-- me-3: level 3 margin-end (right); adds spacing between the links -->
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
/* Styles for this component */
.main-content {
	min-height: 0;   /* permet à la zone centrale de rétrécir */
	overflow: hidden;
}
</style>
