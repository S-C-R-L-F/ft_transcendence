<script setup lang="ts">
import aboutWallpaper from '@/assets/site/AboutViewWallpaper.png'
import BackToHomeLink from '@/components/site/BackToHomeLink.vue'
</script>

<template>
	<div class="team-page flex-grow-1 pt-2 pb-5 d-flex flex-column">
		<nav aria-label="Return-home" class="d-flex justify-content-end px-4 mb-2">
			<BackToHomeLink data-testid="toplink" />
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
  max-width: 700px;
  margin: 0 auto;
  /* 0 = pas de marge, auto = centrage automatique */
}

.team-logo {
  width: 100%;
  height: auto;
}
</style>
