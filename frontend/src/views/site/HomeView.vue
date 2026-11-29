<script setup lang="ts">
	// import { BContainer, BRow, BCol, BCard, BButton } from 'bootstrap-vue-next'
	import {ref} from 'vue'
	import { computed } from 'vue'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import Dashboard from './DashboardView.vue'

	const authentificationStore = useAuthentificationStore()

	const isLogged = authentificationStore.isLoggedIn
</script>


<template>
	<div class="home-page flex-grow-1 d-flex flex-column">
		<BContainer v-if="!isLogged" class="py-5 my-auto">
		<!-- Titre de bienvenue -->
		<div class="text-center mb-5">
			<h1 class="display-5 fw-bold">Bienvenue</h1>
			<p class="lead text-muted fw-bold">Connecte-toi ou crée un compte pour continuer.</p>
		</div>

		<!-- Deux cartes côte à côte (empilées sur mobile) -->
		<BRow class="justify-content-center g-4 mb-4">
			<BCol md="5" lg="4">
			<BCard class="card  text-center h-100 shadow-sm">
				<h2 class="fw-bold h4">Connexion</h2>
				<p class="text-muted">Tu as déjà un compte ?</p>
				<!-- to="/login" : BButton se comporte comme un RouterLink -->
				<BButton to="/login" id="submitBtnLogin" variant="outline-primary" class="w-100 btn-custom">Se connecter</BButton>
			</BCard>
			</BCol>

			<BCol md="5" lg="4">
			<BCard class="card  text-center h-100 shadow-sm">
				<h2 class="fw-bold h4">Inscription</h2>
				<p class="text-muted ">Nouveau ici ?</p>
				<!-- to="/login" : BButton se comporte comme un RouterLink -->
				<BButton to="/register" id="submitBtnRegister" variant="outline-primary" class="w-100 btn-custom">Créer un compte</BButton>
			</BCard>
			</BCol>
		</BRow>
		</BContainer>
		<Dashboard v-else></Dashboard>
	</div>
</template>



<style scoped>
.home-page{
	background: #e6965c;
}
.card {
	background: #fff4e8;
	border: 2px solid #f1721d;
	border-radius: 20px;
}

</style>
