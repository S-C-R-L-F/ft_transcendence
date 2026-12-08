
<script setup lang="ts">
import type { LeaderboardEntry } from '@/services/analytics/AnalyticsTypes'

defineProps<{
  leaderboard: LeaderboardEntry[]
  loading: boolean
  error: string
}>()
</script>

<template>
  <section>
    <h3 id="leaderboard-title" class="mt-4 mb-3">Classement général</h3>

    <p v-if="loading">
      Chargement du classement...
    </p>

    <p v-else-if="error">
      {{ error }}
    </p>

    <p v-else-if="leaderboard.length === 0">
      Aucun joueur dans le classement.
    </p>

    <div v-else class="table-responsive table-scroll leaderboard-scroll">
      <table class="table">
        <thead>
          <tr>
            <th>Rang</th>
            <th>Joueur</th>
            <th>Parties</th>
            <th>Victoires</th>
            <th>Taux de victoire</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="player in leaderboard" :key="player.user_id">
            <td>{{ player.rank }}</td>
            <td>{{ player.username }}</td>
            <td>{{ player.games_played }}</td>
            <td>{{ player.wins }}</td>
            <td>
              <span v-if="player.win_rate !== null">
                {{ player.win_rate }} %
              </span>
              <span v-else>N/A</span>
            </td>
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

.leaderboard-scroll {
  max-height: 450px;
}

.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #ffffff;
}
</style>
