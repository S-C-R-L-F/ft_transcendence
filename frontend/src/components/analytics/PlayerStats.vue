
<script setup lang="ts">
import type { UserStats } from '@/services/analytics/AnalyticsTypes'
import ResultsDistributionChart from '@/components/analytics/ResultsDistributionChart.vue'

withDefaults(defineProps<{
  userStats: UserStats | null
  winRate: number | null
  currentRank: number | null
  statsLoading: boolean
  statsError: string
  leaderboardLoading: boolean
  showRank?: boolean
}>(), {
  showRank: true
})
</script>

<template>
  <section>
    <h3 id="results-distribution-title" class="mt-4 mb-1">Répartition des résultats</h3>

    <BRow class="g-3 mb-4 mt-0">
      <!-- Win rate -->
      <BCol cols="6" md="4">
        <div class="stat-tile h-100">
          <div class="stat-value">
            <span v-if="statsLoading">—</span>
            <span v-else-if="winRate !== null">
              {{ winRate.toFixed(1) }}%
            </span>
            <span v-else>—</span>
          </div>
          <div class="stat-label">Taux de victoire</div>
        </div>
      </BCol>

      <!-- Current rank -->
      <BCol v-if="showRank" cols="6" md="4">
        <div class="stat-tile h-100">
          <div class="stat-value">
            <span v-if="leaderboardLoading">—</span>
            <span v-else-if="currentRank !== null">
              #{{ currentRank }}
            </span>
            <span v-else>—</span>
          </div>
          <div class="stat-label">Classement actuel</div>
        </div>
      </BCol>

      <!-- Total matches played -->
      <BCol cols="6" md="4">
        <div class="stat-tile h-100">
          <div class="stat-value">
            <span v-if="statsLoading">—</span>
            <span v-else-if="userStats">
              {{ userStats.games_played }}
            </span>
            <span v-else>—</span>
          </div>
          <div class="stat-label">Total parties jouées</div>
        </div>
      </BCol>
    </BRow>

    <BRow class="g-3">
      <BCol cols="12">
        <p v-if="statsLoading">
          Chargement des statistiques...
        </p>

        <p v-else-if="statsError">
          {{ statsError }}
        </p>

        <ResultsDistributionChart
          v-else-if="userStats"
          :wins="userStats.wins"
          :losses="userStats.losses"
          :draws="userStats.draws"
        />
      </BCol>
    </BRow>
  </section>
</template>

<style scoped>

.stat-tile {
  background: #fff4e8;
  border: 1px solid #f1721d;
  border-radius: 10px;
  padding: 1rem;
  text-align: center;
  color: #34302c;
}

.stat-value {
  font-size: 1.6rem;
  font-weight: 600;
  color: #963d03;
}

.stat-label {
  font-size: 0.85rem;
  color: #796b60;
}

section > .row p {
  color: #796b60;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 0;
}


</style>
