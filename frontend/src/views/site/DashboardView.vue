<script setup lang="ts">
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	// recupere le store d'authentification pour l'utiliser dans le composant
	const authentificationStore = useAuthentificationStore()
</script>


<template>
  <BContainer class="py-5">
	  <!-- Titre de bienvenue -->
	  <div class="text-center mb-5">
	    <h1 class="display-5 fw-bold">Bienvenue sur ta session {{ authentificationStore.currentUserName }}</h1>
	  </div>

	  <!-- Deux cartes côte à côte (empilées sur mobile) -->
	  <BRow class="justify-content-center g-4 mb-4">
	    <BCol md="5" lg="4">
	      <BCard class="text-center h-100 shadow-sm">
	        <h2 id="tictactoe" class="h4">TicTacToe</h2>
	        <!-- to="/login" : BButton se comporte comme un RouterLink -->
	        <BButton to="/tictactoe" id="tictac" variant="primary" class="w-100">Jouer</BButton>
	      </BCard>
	    </BCol>

	    <BCol md="5" lg="4">
	      <BCard class="text-center h-100 shadow-sm">
	        <h2 id="tchat" class="h4">Tchat</h2>
	        <!-- to="/login" : BButton se comporte comme un RouterLink -->
	        <BButton to="/tchat" id="chat" variant="outline-primary" class="w-100">Discuter</BButton>
	      </BCard>
	    </BCol>
	  </BRow>
	</BContainer>
</template>


<style scoped>
/* Le CSS de ce composant */
</style>
