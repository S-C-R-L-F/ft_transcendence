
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
            <td>
              <RouterLink
                :to="`/users/${match.opponent.id}`"
                class="user-profil-link"
                data-testid="user-profil-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ match.opponent.username }}
              </RouterLink>
            </td>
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
  border: 1px solid #f1c49f;
  border-radius: 10px;
}

/* Table */
.table {
  margin-bottom: 0;
  color: #34302c;
  background-color: #fff4e8;
  --bs-table-bg: #fff4e8;
  --bs-table-color: #34302c;
  --bs-table-border-color: #f1c49f;
  --bs-table-hover-bg: #fbd5b5;
  --bs-table-hover-color: #34302c;
}

/* Sticky header */
.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #fbd5b5;
  color: #963d03;
  border-bottom: 2px solid #bd6b35;
  white-space: nowrap;
}

/* Table cells */
.table tbody td {
  vertical-align: middle;
  border-color: #f1c49f;
}

/* Alternating rows */
.table tbody tr:nth-child(even) {
  --bs-table-bg: #fff0dc;
}

/* Hover */
.table tbody tr:hover {
  --bs-table-bg: #fbd5b5;
}

/* Opponent profile link */
.user-profil-link {
  color: inherit;
  text-decoration: none;
  font-weight: 500;
}

.user-profil-link:hover {
  color: #963d03;
  text-decoration: underline;
}

/* Loading, error and empty states */
section > p {
  color: #796b60;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 8px;
  padding: 1rem;
}

</style>
