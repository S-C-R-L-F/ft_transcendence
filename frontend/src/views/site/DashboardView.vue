<script setup lang="ts">
import { computed } from 'vue'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import ChatCard from '@/assets/site/CardBack/ChatCard.svg'
	import GameCard from '@/assets/site/CardBack/GameCard.svg'
	// Get the authentication store for use in this component
	const authentificationStore = useAuthentificationStore()

	const userAvatar = computed(() => authentificationStore.currentUserAvatar)
</script>


<template>
	<div class="profil-page flex-grow-1 d-flex flex-column">
		<!-- <BContainer class="py-5"> -->
			<BContainer class="pb-5 px-3">
			<!-- Welcome heading -->
			<div class="text-center mb-5">
				<h1 class="display-5 fw-bold">Bienvenue sur ta session</h1>
				<h1 class="display-5 fw-bold">
					<img :src="userAvatar" alt="Mon avatar" class="avatar-img" data-testid="current-avatar" />
					{{ authentificationStore.currentUserName }}
				</h1>
			</div>

			<!-- Two side-by-side cards (stacked on mobile) -->
			<BRow class="justify-content-center g-4 mb-4">
				<BCol md="5" lg="4">
					<RouterLink to="/chat" id="chat" class="card-link bchat">
						<div class="image-container">
							<img
							:src="ChatCard"
							alt="Chat-Img"
							class="img-fluid  "
							/>
						</div>
						<div class="card-label">Entrer sur le Tchat</div>
						<!-- <div class="d-grid gap-2">
							<BButton class="bchat w-100" id="chat" squared to="/chat" >Entrer sur le Tchat</BButton>
						</div> -->
					</RouterLink>
				</BCol>
				<BCol md="5" lg="4">
					<RouterLink to="/tictactoe" id="tictac" class="card-link btic">
						<div class="image-container">
								<img
								:src="GameCard"
								alt="Game-Img"
								class="img-fluid  "
								/>
							</div>
							<div class="card-label">Commencer une partie</div>
						<!-- <BButton class="btic w-100" id="tictac" squared to="/tictactoe" >Start a game</BButton> -->
					<!-- </BCard> -->
					</RouterLink>
				</BCol>
			</BRow>
		</BContainer>
	</div>
</template>


<style scoped>

 .profil-page {
	--page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #f1721d; 
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd;
}
.card-link {
	display: block;
	background: black;
	border: 1px solid var(--card-border);
	border-radius: 20px;        /* rounded corners */
	overflow: hidden;           /* the image follows the rounded corners */
	text-decoration: none;
	color: var(--card-text);
	transition: transform 0.2s, background 0.2s;
}
.card-link:hover {
	background: #2d2e31;
	transform: translateY(-4px);
	
}
.card-label {
	padding: 0.75rem;
	text-align: center;
	font-weight: 600;
	color: var(--card-text);
}
.bchat { --card-text: #d36bff; }
.btic  { --card-text: #248bdf; }

.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
	background: var(--page-bg);
}

</style>
