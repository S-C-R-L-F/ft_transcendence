<script setup lang="ts">
	// import { ref, onMounted } from 'vue'
	// import { getUserInfoFromBack } from '@/services/site/getUserInfoFromBack'

	// const userName = ref('')
	// const userMail = ref('')

	// onMounted(async () =>
	// {
	// 	const userInfo = await getUserInfoFromBack()
	// 	if (userInfo)
	// 	{
	// 		userName.value = userInfo.userName
	// 		userMail.value = userInfo.userMail
	// 	}
	// })
	// dans template : {{ userName }} et {{ userMail }} pour afficher les infos de l'utilisateur connecté
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { ref } from 'vue'


	const authentificationStore = useAuthentificationStore()

	async function handleChangeProfil() 
{
	// Message d'erreur à afficher si l'inscription échoue
	const errorMessage = ref('')
	try
	{
		// On réinitialise le message d'erreur avant de tenter la connexion
  errorMessage.value = '' 
	}
	catch
	{
		errorMessage.value =  'message d\'erreur à definir'
	}
}
</script>
<!-- onMounted = fonction de Vue qui dit : exécute ce code une seule fois, quand la page vient de s’afficher -->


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
				 	<p>Pseudo : {{ authentificationStore.currentUserName }}</p>
  					<p>Mail : {{ authentificationStore.currentUserMail }}</p>
				</BCol>
			</BRow>
			<form class="review-form" @submit.prevent="handleChangeProfil">
				<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
								<!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
								<!-- <div v-if="errorMessage" class="alert alert-danger mt-3">
									{{ errorMessage }}
								</div> -->
			</form>
		</BContainer>
	</div>
</template>


<style scoped>
/* Le CSS de ce composant */
</style>


<!-- <Avatar_Essai
  v-if="currentUser"
  :user-id="currentUser.id"
  :is-current-user="true"
  @avatar-updated="loadCurrentUser"
/> -->