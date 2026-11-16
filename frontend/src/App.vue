<script setup lang="ts">
  import headerLogo from '@/assets/site/headerLogo.png'
  import avatar from '@/assets/site/avatar.png'
  import { useAuthentificationStore } from '@/stores/site/authentificationState'
  import { useRoute } from 'vue-router'

  const authentificationStore = useAuthentificationStore()
  const route = useRoute();
</script>

<template>
  <!-- Le HTML affiché -->
  <BApp>
	<!-- d-flex flex-column min-vh-100 : la page fait au moins la hauteur de l'écran,
	ce qui permet de coller le footer en bas -->
	<div class="d-flex flex-column min-vh-100">
<!-- HEADER : logo + titre du site -->
	  <header v-if="route.name != 'not-found'">
	    <!-- <BNavbar variant="dark" class="bg-dark py-0"> -->
		<BNavbar :style="{ backgroundColor: '#000000' }" class="py-0">
	      <!-- py-0 : Padding-y (espacement vertical) de niveau 0. Cela supprime l'espacement vertical par défaut du navbar. -->
	      <BContainer>
	        <!-- RouterLink : un lien interne qui ne recharge pas la page -->
	        <BNavbarBrand tag="div">
	          <!-- <RouterLink to="/" class="d-flex align-items-center text-white text-decoration-none"> -->
	          <div class="d-flex align-items-center text-white text-decoration-none">
	            <!-- <img
	            :src="headerLogo"
	            alt="headerLogo"
	            style="height: 70px; width: auto"
	            class="me-5" /> -->
				<div v-if="!authentificationStore.isLoggedIn">
					<img 
					:src="headerLogo"
					alt="headerLogo"
					style="height: 70px; width: auto"
					class="me-5" />
				</div>
				<div v-if="authentificationStore.isLoggedIn">
					<img
					:src="avatar"
					alt="avatar"
					style="height: 70px; width: auto"
					class="ms-3" />
				</div>
	            <span class="fs-4 fw-bold">SRCLF</span>
	          </div>
	        </BNavbarBrand>
	      </BContainer>
	      <!-- Ajout du menu burger -->
	      <DropDownMenu v-if="authentificationStore.isLoggedIn && route.name != 'not-found'" />
	    </BNavbar>
	  </header>

<!-- BODY : la page choisie par le routeur s'affiche ici.
	  flex-grow-1 : prend toute la place disponible entre header et footer -->
	  <main class="flex-grow-1 d-flex flex-column">
<!-- menu burger -->
	    <!-- <div class="d-flex justify-content= 'flex-end'">
	      <Comp />
	    </div> -->
	    <RouterLink to="/" class="text-decoration-none">
	      <!-- <BButton variant="primary" class="m-3">Accueil</BButton> -->
	    </RouterLink>
	    <RouterView />
	  </main>

	  <!-- FOOTER : liens vers les conditions d'utilisation et la confidentialité -->
	  <footer class="bg-light border-top py-3 mt-auto" v-if="route.name != 'not-found'">
	    <BContainer
	      class="text-center d-flex flex-column flex-sm-row justify-content-center align-items-center"
	    >
	      <!-- d-flex : Active le display flex  -->
	      <!-- flex-column : Les éléments enfants sont empilés verticalement -->
	      <!-- flex-sm-row : Sur les écrans moyens et plus grands, les éléments enfants sont disposés horizontalement -->
	      <!-- justify-content-center : Centre les éléments horizontalement -->
	      <!-- align-items-center : Centre les éléments verticalement -->
	      <RouterLink to="/terms" id='link-terms' class="text-muted me-3">Conditions d'utilisation</RouterLink>
	      <!-- me-3 : Margin-end (à droite) de niveau 3. Cela crée un espace entre les liens. -->
	      <RouterLink to="/privacy" id='link-privacy' class="text-muted me-3"
	        >Politique de confidentialité</RouterLink
	      >
	      <RouterLink to="/about" id='link-about' class="text-muted">À propos</RouterLink>
	    </BContainer>
	  </footer>
	</div>

	<!-- <nav>
	<RouterLink to="/">Accueil</RouterLink>
	  <RouterLink to="/profil">Profil</RouterLink>
	</nav>
	<RouterView /> //trou dans la page, permet d'afficher le contenu de la page en fonction de la route -->
  </BApp>
</template>

<style scoped>
/* Le CSS de ce composant */
</style>
