<script setup lang="ts">
// import { BContainer, BRow, BCol, BCard, BButton } from 'bootstrap-vue-next'
import {ref} from 'vue'
import { computed } from 'vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import Dashboard from './DashboardView.vue'

const authentificationStore = useAuthentificationStore()
const errorMessage = computed(() => authentificationStore.sessionError)

const isLogged = authentificationStore.isLoggedIn
</script>


<template>
	<BContainer v-if="!isLogged" class="py-5 my-auto">
	  <!-- Message d'erreur si AtStartInitStore échoue -->
	  <div v-if="errorMessage" class="alert alert-danger text-center" role="alert">
			{{ errorMessage }}
	  </div>
	  <!-- Titre de bienvenue -->
	  <div class="text-center mb-5">
	    <h1 class="display-5 fw-bold">Bienvenue</h1>
	    <p class="lead text-muted">Connecte-toi ou crée un compte pour continuer.</p>
	  </div>

	  <!-- Deux cartes côte à côte (empilées sur mobile) -->
	  <BRow class="justify-content-center g-4 mb-4">
	    <BCol md="5" lg="4">
	      <BCard class="text-center h-100 shadow-sm">
	        <h2 class="h4">Connexion</h2>
	        <p class="text-muted">Tu as déjà un compte ?</p>
	        <!-- to="/login" : BButton se comporte comme un RouterLink -->
	        <BButton to="/login" id="submitBtnLogin" variant="primary" class="w-100">Se connecter</BButton>
	      </BCard>
	    </BCol>

	    <BCol md="5" lg="4">
	      <BCard class="text-center h-100 shadow-sm">
	        <h2 class="h4">Inscription</h2>
	        <p class="text-muted">Nouveau ici ?</p>
	        <!-- to="/login" : BButton se comporte comme un RouterLink -->
	        <BButton to="/register" id="submitBtnRegister" variant="outline-primary" class="w-100">Créer un compte</BButton>
	      </BCard>
	    </BCol>
	  </BRow>
	</BContainer>
	<Dashboard v-else></Dashboard>
</template>



<style scoped>
/* Le CSS de ce composant */
</style>
