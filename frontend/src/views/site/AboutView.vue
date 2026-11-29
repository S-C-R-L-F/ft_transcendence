<script setup lang="ts">
	import aboutWallpaper from '@/assets/site/AboutViewWallpaper.png'
	// import aboutWallpaper from '@/assets/site/About-background.png'
	// import aboutWallpaper from '@/assets/site/About-background.svg'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
  	import BackLink from '@/components/site/BackLink.vue'

 	const authentificationStore = useAuthentificationStore()
</script>

<template>
	<div class="team-page flex-grow-1  pb-5 d-flex flex-column">
		<nav aria-label="Return-home" class="team d-flex justify-content-end align-items-end py-3 px-5 ">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
			{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<div class="flex-grow-1 d-flex flex-column align-items-center justify-content-center mb-5">
			<BContainer class="text-center">
				<!-- Titre de la page -->
				<div class="mb-4">
					<h1 class="display-5 fw-bold text-white">L'Équipe</h1>
					<p class="lead fw-bold text-white">Découvrez les créateurs du projet.</p>
				</div>
				<!-- Affichage de l'image -->
				<div class="image-container">
					<img
					:src="aboutWallpaper"
					alt="Créateurs du projet"
					class="img-fluid rounded-4 shadow-lg team-logo"
					/>
				</div>
			</BContainer>
		</div>
	</div>
</template>

<style scoped>
.team-page {
  /* background-color: #0d1117; */
  background-color: #070b16;
}


.image-container {
  width: 100%;
  max-width: min(1100px, 100%);
  margin: 0 auto;
}

.team-logo {
  width: 100%;
  height: auto;
}

.team {
  background-color: #070b16;	
}
</style>
