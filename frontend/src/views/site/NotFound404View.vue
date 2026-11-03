<script setup lang="ts">
import error404Image from '@/assets/site/Erreur_404.png'
</script>

<template>
	<div
		class="not-found-page"
		:style="{ backgroundImage: `url(${error404Image})` }"
	>
		<div class="not-found-content">
			<p>Cette page n'existe pas.</p>
			<!-- Retour à l'accueil ou sur /dashboard si utilisateur connecté  -->
			<BackToHomeLink class="justify-content-center w-100 px-4" />
		</div>
  </div>
</template>

<style scoped>
.not-found-page {
	flex: 1 1 auto;
	min-height: 0;
	position: relative;
	background-color: #02030d;
	background-position: center 25%;
	background-repeat: no-repeat;
	background-size: contain;
}

.not-found-content {
	position: absolute;
	right: 0;
	bottom: clamp(7rem, 22vh, 16rem);
	left: 0;
	color: white;
	font-size: clamp(1rem, 2vw, 1.5rem);
	text-align: center;
	text-shadow: 0 2px 4px rgb(0 0 0 / 80%);
}

.not-found-content p {
	margin-bottom: 1rem;
}
</style>