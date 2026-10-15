/******************************************************************
 * App.vue = Composant racine de l'application Vue
 * Il contient l'interface principale et les composants enfants
 * Il est monté dans index.html via main.ts
 * RESUME :
 * App.vue = contenu qui vient s’afficher dans index.html
 ******************************************************************/

 <script setup lang="ts">
// La logique (variables, fonctions, imports)
// Importe des composants Bootstrap utilisés dans le template
import { BApp, BNavbar, BNavbarBrand, BContainer } from 'bootstrap-vue-next'
import { RouterLink, RouterView } from 'vue-router' // NECESSAIRE ? 
</script>



<template>
  <!-- Le HTML affiché -->
  <BApp>

    <!-- d-flex flex-column min-vh-100 : la page fait au moins la hauteur de l'écran,
    ce qui permet de coller le footer en bas -->
    <div class="d-flex flex-column min-vh-100">
         
      <!-- HEADER : logo + titre du site -->
      <BNavbar variant="dark" class="bg-dark py-0">
      <!-- py-0 : Padding-y (espacement vertical) de niveau 0. Cela supprime l'espacement vertical par défaut du navbar. -->
        <BContainer>
          <!-- RouterLink : un lien interne qui ne recharge pas la page -->
          <BNavbarBrand tag="div">
            <RouterLink to="/" class="d-flex align-items-center text-white text-decoration-none">
              <!-- <img src="/logo.png" alt="Logo" width="50" height="50" class="me-5" /> -->
              <img src="/logo.png" alt="Logo" style="height: 70px; width: auto" class="me-5" />
              <span class="fs-4 fw-bold">Mon Site</span>
            </RouterLink>
          </BNavbarBrand>
        </BContainer>
      </BNavbar>
          
      <!-- BODY : la page choisie par le routeur s'affiche ici.
      flex-grow-1 : prend toute la place disponible entre header et footer -->
      <main class="flex-grow-1">
        <RouterLink to="/HomeView" class="text-decoration-none">
          <!-- <BButton variant="primary" class="m-3">Accueil</BButton> -->
        </RouterLink>
        <RouterView />
      </main>
          
      <!-- FOOTER : liens vers les conditions d'utilisation et la confidentialité -->
      <footer class="bg-light border-top py-3 mt-auto">
        <BContainer class="text-center d-flex flex-column flex-sm-row justify-content-center align-items-center">
        <!-- d-flex : Active le display flex  -->
        <!-- flex-column : Les éléments enfants sont empilés verticalement -->
        <!-- flex-sm-row : Sur les écrans moyens et plus grands, les éléments enfants sont disposés horizontalement -->
        <!-- justify-content-center : Centre les éléments horizontalement -->
        <!-- align-items-center : Centre les éléments verticalement -->
          <RouterLink to="/terms" class="text-muted me-3">Conditions d'utilisation</RouterLink>
          <!-- me-3 : Margin-end (à droite) de niveau 3. Cela crée un espace entre les liens. -->
          <RouterLink to="/privacy" class="text-muted me-3">Politique de confidentialité</RouterLink>
          <RouterLink to="/about" class="text-muted">À propos</RouterLink>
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