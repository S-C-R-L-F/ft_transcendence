<script setup lang="ts">
import {ref} from 'vue'
</script>


<template>
  <BContainer class="py-5">
      <!-- Titre de bienvenue -->
      <div class="text-center mb-5">
        <h1 class="display-5 fw-bold">TICTACTOE</h1>
      </div>

      <!-- Deux cartes côte à côte (empilées sur mobile) -->
      <BRow class="justify-content-center g-4 mb-4">
        
        <BCol md="5" lg="4">
          <BCard class="text-center h-100 shadow-sm">
            <h2 class="h4">TICTACTOE</h2>
            <!-- to="/login" : BButton se comporte comme un RouterLink -->
          </BCard>
        </BCol>
      </BRow>
    </BContainer>
</template>


<style scoped>
/* Le CSS de ce composant */
</style>
