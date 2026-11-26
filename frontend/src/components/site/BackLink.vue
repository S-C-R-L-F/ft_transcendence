<script setup lang="ts">
  defineProps<{
    to: string
  }>()
</script>

<template>
  <RouterLink :to="to" class="btn btn-outline-primary back-link">
    <span aria-hidden="true">← </span>
    <slot />
  </RouterLink>
</template>

<!-- <style scoped>
/* clamp : la taille du texte suit la largeur de l’écran  */
.back-link {
  font-size: clamp(0.75rem, 2.5vw, 1rem);
  padding: 0.25rem 0.6rem;
}
</style> -->
