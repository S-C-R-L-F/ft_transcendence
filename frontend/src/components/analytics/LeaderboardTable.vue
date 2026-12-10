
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
            <td>
              <RouterLink
                :to="`/users/${player.user_id}`"
                class="user-profil-link"
                data-testid="user-profil-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ player.username }}
              </RouterLink>
            </td>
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

/* Loading, error and empty states */
section > p {
  color: #796b60;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 8px;
  padding: 1rem;
}

.user-profil-link {
  color: inherit;
  text-decoration: none;
  font-weight: 500;
}

.user-profil-link:hover {
  color: #963d03;
  text-decoration: underline;
}

</style>
