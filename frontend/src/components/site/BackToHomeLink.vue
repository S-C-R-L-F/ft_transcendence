<template>
  <div class="d-flex justify-content-end mb-2">
    <RouterLink to="/" class="btn btn-outline-primary back-link">
       ← Retour à l'accueil
    </RouterLink>
  </div>
</template>

<style scoped>
/* clamp : la taille du texte suit la largeur de l’écran  */
.back-link {
  font-size: clamp(0.75rem, 2.5vw, 1rem);
  padding: 0.25rem 0.6rem;
}
</style>