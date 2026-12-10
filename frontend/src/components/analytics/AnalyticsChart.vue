
<script setup lang="ts">
import { computed } from 'vue'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend } from 'chart.js'
import { Line, Bar, Doughnut } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'

// Register the Chart.js elements used by our three chart types.
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
)

type SupportedChartType = 'line' | 'bar' | 'doughnut'

interface AnalyticsDataset {
  label: string
  data: number[]
  backgroundColor?: string | string[]
  borderColor?: string | string[]
  borderWidth?: number
  borderRadius?: number
  tension?: number
}

const props = withDefaults(defineProps<{
  type: SupportedChartType
  labels: string[]
  datasets: AnalyticsDataset[]
  height?: number
}>(), {
  height: 320
})

// Select the Vue component matching the requested chart type.
const chartComponent = computed(() => {
  if (props.type === 'bar') {
    return Bar
  }

  if (props.type === 'doughnut') {
    return Doughnut
  }

  return Line
})

// Convert the received props into Chart.js data.
const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets
}) as ChartData<SupportedChartType>)

// Common options for all our analytics charts.
const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: props.type === 'doughnut',
      position: 'bottom' as const
    },
    tooltip: {
      enabled: true
    }
  },
  scales: props.type === 'doughnut' ? {} : {
    y: {
      beginAtZero: true,
      ticks: {
        precision: 0
      }
    }
  }
}) as ChartOptions<SupportedChartType>)
</script>

<template>
  <div class="analytics-chart" :style="{ height: `${height}px` }">
    <component
      :is="chartComponent"
      :data="chartData as any"
      :options="chartOptions"
    />
  </div>
</template>

<style scoped>

.analytics-chart {
  position: relative;
  width: 100%;
  padding: 1rem;
  background-color: #fff4e8;
  border: 1px solid #f1c49f;
  border-radius: 10px;
}

</style>
