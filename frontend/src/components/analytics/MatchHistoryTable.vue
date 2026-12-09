
<script setup lang="ts">
import type { UserMatch, MatchResult } from '@/services/analytics/AnalyticsTypes'

defineProps<{
  matches: UserMatch[]
  loading: boolean
  error: string
}>()

function formatMatchDate(date: string): string {
  return new Date(date).toLocaleDateString('fr-FR')
}

function getMatchResultLabel(result: MatchResult): string {
  if (result === 'WIN') return 'Victoire'
  if (result === 'LOSS') return 'Défaite'
  return 'Égalité'
}
</script>

<template>
  <section>
    <h3 id="match-history-title" class="mt-4 mb-3">Historique des matchs</h3>

    <p v-if="loading">
      Chargement de l'historique...
    </p>

    <p v-else-if="error">
      {{ error }}
    </p>

    <p v-else-if="matches.length === 0">
      Aucun match terminé pour le moment.
    </p>

    <div v-else class="table-responsive table-scroll match-history-scroll">
      <table class="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Adversaire</th>
            <th>Résultat</th>
            <th>Symbole</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="match in matches" :key="match.id">
            <td>{{ formatMatchDate(match.ended_at) }}</td>
            <td>{{ match.opponent.username }}</td>
            <td>{{ getMatchResultLabel(match.result) }}</td>
            <td>{{ match.my_symbol }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.table-scroll {
  overflow-x: auto;
  overflow-y: auto;
}

.match-history-scroll {
  max-height: 300px;
}

.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #ffffff;
}
</style>
