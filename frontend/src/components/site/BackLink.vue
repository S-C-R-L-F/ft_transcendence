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
