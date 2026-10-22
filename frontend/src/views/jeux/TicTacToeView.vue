
<script setup lang="ts">
import TicTacToeBoard from '../../components/jeux/TicTacToeBoard.vue'
</script>

<template>
  <main class="page">
    <TicTacToeBoard />
  </main>
</template>

<style scoped>
.page {
  min-height: 80vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 1rem;
}
</style>
