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
      v-if="props.wins + props.losses + props.draws > 0"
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
    <div v-else class="empty-results">
      <div class="empty-results-icon" aria-hidden="true">
        🎮
      </div>
      <h4>Aucune partie jouée pour le moment</h4>
    </div>
  </div>
</template>

<style scoped>

.results-chart {
  width: 100%;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 10px;
  padding: 1rem;
}

.empty-results {
  min-height: 320px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 2rem;
  background-color: #fff4e8;
  border: 1px dashed #bd6b35;
  border-radius: 10px;
}

.empty-results-icon {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.empty-results h4 {
  font-size: 1.1rem;
  font-weight: 600;
  color: #963d03;
  margin-bottom: 0.5rem;
}

.empty-results p {
  color: #796b60;
  max-width: 400px;
  margin-bottom: 0;
}

</style>
