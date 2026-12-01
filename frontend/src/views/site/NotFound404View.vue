<script setup lang="ts">
	import BackLink from '@/components/site/BackLink.vue'
	import error404Image from '@/assets/site/Erreur_404.svg'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'

	const authentificationStore = useAuthentificationStore()
</script>

<template>
	<div
		class="not-found-page" 
		:style="{ backgroundImage: `url(${error404Image})` }"
	>
		<!-- Retour à l'accueil ou sur /dashboard si utilisateur connecté  -->
		<nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<div class="not-found-content ">
			<!-- <p>Cette page n'existe pas.</p> -->
		</div>
  </div>
</template>

<style scoped>
.not-found-page {
	flex: 1 1 auto;
	min-height: 0;
	position: relative;
	background-color: #02030d;
	background-position: center 40%;
	background-repeat: no-repeat;
	background-size: contain;
}

.not-found-content {
	position: absolute;
	right: 0;
	top: 70%;
	left: 3%;
	color: white;
	/* 1rem = valeur minimale, vw =  valeur idéale/fluide, rem = valeur max*/
	font-size: clamp(1rem, 2vw, 1.5rem);
	text-align: center;
	text-shadow: 0 2px 4px rgb(0 0 0 / 80%);
}

.not-found-content p {
	margin-bottom: 1rem;
}

.back-link {
  border-color: #82f04a;
  color : #82f04a;
}

.back-link:hover {
  color: #caf794;
  background-color: #82f04a;
  border-color: #82f04a;
  color : black
}
</style>