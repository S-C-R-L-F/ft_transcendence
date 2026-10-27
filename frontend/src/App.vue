<script setup lang="ts">
  import headerLogo from '@/assets/site/headerLogo.png'
  import { useAuthentificationStore } from '@/stores/site/authentificationState'

  const authentificationStore = useAuthentificationStore()
</script>

<template>
  <!-- Le HTML affiché -->
  <BApp>
    <!-- d-flex flex-column min-vh-100 : la page fait au moins la hauteur de l'écran,
    ce qui permet de coller le footer en bas -->
    <div class="d-flex flex-column min-vh-100">
    
<!-- HEADER : logo + titre du site -->
      <header>
        <BNavbar variant="dark" class="bg-dark py-0">
          <!-- py-0 : Padding-y (espacement vertical) de niveau 0. Cela supprime l'espacement vertical par défaut du navbar. -->
          <BContainer>
            <!-- RouterLink : un lien interne qui ne recharge pas la page -->
            <BNavbarBrand tag="div">
              <!-- <RouterLink to="/" class="d-flex align-items-center text-white text-decoration-none"> -->
              <div class="d-flex align-items-center text-white text-decoration-none">
                <!-- <img src="/assets/site/headerLogo.png" alt="headerLogo" width="50" height="50" class="me-5" /> -->
                <img
                :src="headerLogo"
                alt="headerLogo"
                style="height: 70px; width: auto"
                class="me-5" />
                <span class="fs-4 fw-bold">SRCLF</span>
              </div>
            </BNavbarBrand>
          </BContainer>
          <!-- Ajout du menu burger -->
          <DropDownMenu v-if="authentificationStore.isLoggedIn" />
        </BNavbar>
      </header>

<!-- BODY : la page choisie par le routeur s'affiche ici.
      flex-grow-1 : prend toute la place disponible entre header et footer -->
      <main class="flex-grow-1">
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
      <footer class="bg-light border-top py-3 mt-auto">
        <BContainer
          class="text-center d-flex flex-column flex-sm-row justify-content-center align-items-center"
        >
          <!-- d-flex : Active le display flex  -->
          <!-- flex-column : Les éléments enfants sont empilés verticalement -->
          <!-- flex-sm-row : Sur les écrans moyens et plus grands, les éléments enfants sont disposés horizontalement -->
          <!-- justify-content-center : Centre les éléments horizontalement -->
          <!-- align-items-center : Centre les éléments verticalement -->
          <RouterLink to="/terms" class="text-muted me-3">Conditions d'utilisation</RouterLink>
          <!-- me-3 : Margin-end (à droite) de niveau 3. Cela crée un espace entre les liens. -->
          <RouterLink to="/privacy" class="text-muted me-3"
            >Politique de confidentialité</RouterLink
          >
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

/* Version originale de l'exemple vue3 + vite + bootstrap-vue-next

<!-- <script setup lang="ts">
import {BApp} from 'bootstrap-vue-next'
import { RouterLink, RouterView } from 'vue-router'
import HelloWorld from './components/HelloWorld.vue'
</script> -->

<!-- <template>
  <BApp>
    Your application content
    <RouterView />
  </BApp>
  <header>
    <img alt="Vue logo" class="logo" src="@/assets/logo.svg" width="125" height="125" />

    <div class="wrapper">
      <HelloWorld msg="You did it!" />

      <nav>
        <RouterLink to="/">Home</RouterLink>
        <RouterLink to="/about">About</RouterLink>
      </nav>
    </div>
  </header>

  <RouterView />
</template> -->

<!-- <style scoped>
header {
  line-height: 1.5;
  max-height: 100vh;
}

.logo {
  display: block;
  margin: 0 auto 2rem;
}

nav {
  width: 100%;
  font-size: 12px;
  text-align: center;
  margin-top: 2rem;
}

nav a.router-link-exact-active {
  color: var(--color-text);
}

nav a.router-link-exact-active:hover {
  background-color: transparent;
}

nav a {
  display: inline-block;
  padding: 0 1rem;
  border-left: 1px solid var(--color-border);
}

nav a:first-of-type {
  border: 0;
}

@media (min-width: 1024px) {
  header {
    display: flex;
    place-items: center;
    padding-right: calc(var(--section-gap) / 2);
  }

  .logo {
    margin: 0 2rem 0 0;
  }

  header .wrapper {
    display: flex;
    place-items: flex-start;
    flex-wrap: wrap;
  }

  nav {
    text-align: left;
    margin-left: -1rem;
    font-size: 1rem;

    padding: 1rem 0;
    margin-top: 1rem;
  }
}
</style> -->
