<script setup lang="ts">
// import {ref} from 'vue'
</script>


<template>
	<div class="profil-page" flex-grow-1 pt-2 pb-5 d-flex flex-column align-items-center>
		<nav aria-label="Return-home" class="d-flex justify-content-end px-4 mt-5">
			<BackToHomeLink data-testid="toplink" />
		</nav>
		<BContainer class="py-5">
			<!-- Titre de bienvenue -->
			<div class="text-center mb-5">
				<h1 class="display-5 fw-bold">PROFIL</h1>
			</div>
			<!-- Deux cartes côte à côte (empilées sur mobile) -->
			<BRow class="justify-content-center g-4 mb-4">
				
				<BCol md="5" lg="4">
				<BCard class="text-center h-100 shadow-sm">
					<h2 class="h4">PROFIL</h2>
					<!-- to="/login" : BButton se comporte comme un RouterLink -->
				</BCard>
				</BCol>
			</BRow>
		</BContainer>
	</div>
</template>


<style scoped>
/* Le CSS de ce composant */
</style>
