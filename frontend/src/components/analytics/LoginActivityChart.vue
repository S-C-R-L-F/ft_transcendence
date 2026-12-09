
<script setup lang="ts">
import AnalyticsChart from './AnalyticsChart.vue'

interface Props {
  dates: string[]
  logins: number[]
}

const props = defineProps<Props>()
</script>

<template>
  <div class="login-activity-chart">
    <AnalyticsChart
      type="bar"
      :labels="props.dates"
      :datasets="[
        {
          label: 'Connexions',
          data: props.logins,
          backgroundColor: '#bd6b35',
          borderRadius: 5
        }
      ]"
    />
  </div>
</template>

<style scoped>

.login-activity-chart {
  width: 100%;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 10px;
  padding: 1rem;
}

</style>
