<script setup lang="ts">
import { BContainer } from 'bootstrap-vue-next'
import aboutWallpaper from '@/assets/site/AboutViewWallpaper.png'
</script>

<template>
  <div class="team-page py-5 d-flex flex-column align-items-center justify-content-center">
    <BContainer class="text-center">
      <!-- Titre de la page -->
      <div class="mb-4">
        <h1 class="display-5 fw-bold text-white">L'Équipe</h1>
        <p class="lead fw-bold text-white">Découvrez les créateurs du projet.</p>
      </div>

      <!-- Affichage de l'image -->
      <div class="image-container">
        <img
          :src="aboutWallpaper"
          alt="Créateurs du projet"
          class="img-fluid rounded-4 shadow-lg team-logo"
        />
      </div>
    </BContainer>
  </div>
</template>

<style scoped>
.team-page {
  /* background-color: #0d1117; */
  background-color: #070b16;
  min-height: calc(100vh - 56px);
  /* 100vh (Viewport Height) : Représente 100 % de la hauteur totale de la fenêtre du navigateur (tout l'écran visible) */
}

.image-container {
  max-width: 700px;
  margin: 0 auto;
  /* 0 = pas de marge, auto = centrage automatique */
}

.team-logo {
  width: 100%;
  height: auto;
}
</style>
