import { getUserStats } from '@/services/analytics/AnalyticsRequests'
import type { UserStats } from '@/services/analytics/AnalyticsTypes'
import { useAuthentificationStore } from '@/stores/site/authentificationState'


<script setup lang="ts">
import AnalyticsChart from './AnalyticsChart.vue'

interface Props {
  wins: number
  losses: number
  draws: number
}

const props = defineProps<Props>()
</script>

<template>
  <div class="results-chart">
    <AnalyticsChart
      type="doughnut"
      :labels="['Victoires', 'Défaites', 'Égalités']"
      :datasets="[
        {
          label: 'Résultats',
          data: [props.wins, props.losses, props.draws],
          backgroundColor: [
            '#2f9e44',
            '#e03131',
            '#adb5bd'
          ],
          borderWidth: 0
        }
      ]"
    />
  </div>
</template>

<style scoped>
.results-chart {
  width: 100%;
}
</style>
