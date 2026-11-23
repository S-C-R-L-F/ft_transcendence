<script setup lang="ts">
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import ChatCard from '@/assets/site/CardBack/ChatCard.svg'
	import GameCard from '@/assets/site/CardBack/GameCard.svg'
GameCard
	// recupere le store d'authentification pour l'utiliser dans le composant
	const authentificationStore = useAuthentificationStore()
</script>


<template>
  <BContainer class="py-5">
	  <!-- Titre de bienvenue -->
	  <div class="text-center mb-5">
	    <h1 class="display-5 fw-bold">Bienvenue sur ta session</h1>
		<h1 class="display-5 fw-bold">{{ authentificationStore.currentUserName }}</h1>
	  </div>

	  <!-- Deux cartes côte à côte (empilées sur mobile) -->
	   <BRow class="justify-content-center g-4 mb-4">
	    <BCol md="5" lg="4">
	      <!-- <BCard class="text-center h-100 shadow-sm"> -->
	        <div class="image-container">
					<img
					:src="ChatCard"
					alt="Chat-Img"
					class="img-fluid  "
					/>
			</div>
			<div class="d-grid gap-2">
				<BButton class="bchat w-100" id="tictac" squared to="/chat" >Entrer sur le Tchat</BButton>
			</div>
	      <!-- </BCard> -->
	    </BCol>
		<BCol md="5" lg="4">
	      <!-- <BCard class="text-center h-100 shadow-sm"> -->
	        <div class="image-container">
					<img
					:src="GameCard"
					alt="Game-Img"
					class="img-fluid  "
					/>
				</div>
	        <BButton class="btic w-100" id="tictac" squared to="/tictactoe" >Commencer une partie</BButton>
	      <!-- </BCard> -->
	    </BCol>
	</BRow>
</BContainer>
</template>²


<style scoped>
/* .BButton {
  background-color: black;
  border-color: black;
} */
.bchat{
	--bs-btn-bg: black;
  	--bs-btn-border-color: black;
	--bs-btn-color: #d36bff;
	/* Couleurs au survol (hover) */
	--bs-btn-hover-bg: #2d2e31;
	--bs-btn-hover-border-color: #2d2e31;
	--bs-btn-hover-color: #d36bff;
}
.btic{
	--bs-btn-bg: black;
  	--bs-btn-border-color: black;
	--bs-btn-color: #08d9d6;
	/* Couleurs au survol (hover) */
	--bs-btn-hover-bg: #2d2e31;
	--bs-btn-hover-border-color: #2d2e31;
	--bs-btn-hover-color: #08d9d6;
}
</style>


<!-- <BRow class="justify-content-center g-4 mb-4">
  <BCol md="5" lg="4">
	<BCard class="text-center h-100 shadow-sm">
	  <h2 id="tictactoe" class="h4">TicTacToe</h2>
	  // to="/login" : BButton se comporte comme un RouterLink
	  <BButton to="/tictactoe" id="tictac" variant="primary" class="w-100">Jouer</BButton>
	</BCard>
  </BCol>

  <BCol md="5" lg="4">
	<BCard class="text-center h-100 shadow-sm">
	  <h2 id="tchat" class="h4">Chat</h2>
	  // to="/login" : BButton se comporte comme un RouterLink
	  <BButton to="/chat" id="chat" variant="outline-primary" class="w-100">Discuter</BButton>
	</BCard>
  </BCol> -->