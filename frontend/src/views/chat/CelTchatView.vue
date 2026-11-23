<script setup lang="ts">
  // import {ref} from 'vue'
  import { useAuthentificationStore } from '@/stores/site/authentificationState'
  import BackLink from '@/components/site/BackLink.vue'

  const authentificationStore = useAuthentificationStore()
</script>


<template>
	<nav aria-label="Return-home-top" class="d-flex justify-content-end align-items-end py-5 px-5 mb-2">
    <BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
      {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
     </BackLink>
	</nav>
  <BContainer class="py-5">
      <!-- Titre de bienvenue -->
      <div class="text-center mb-5">
        <h1 class="display-5 fw-bold">TCHAT</h1>
      </div>

      <!-- Deux cartes côte à côte (empilées sur mobile) -->
      <BRow class="justify-content-center g-4 mb-4">
        
        <BCol md="5" lg="4">
          <BCard class="text-center h-100 shadow-sm">
            <h2 class="h4">Tchat</h2>
            <!-- to="/login" : BButton se comporte comme un RouterLink -->
          </BCard>
        </BCol>
      </BRow>
    </BContainer>
</template>


<style scoped>
/* Le CSS de ce composant */
</style>
