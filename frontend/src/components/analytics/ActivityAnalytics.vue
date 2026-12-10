
<script setup lang="ts">
import type { UserActivitySummary } from '@/services/analytics/AnalyticsTypes'
import AnalyticsChart from '@/components/analytics/AnalyticsChart.vue'

type ActivityRange = '7' | '30' | '90' | 'all' | 'custom'

type ActivityDatasetVisibility = {
  logins: boolean
  played: boolean
  wins: boolean
  losses: boolean
  draws: boolean
}

type ActivityChartDataset = {
  label: string
  data: number[]
  backgroundColor: string
  borderRadius: number
}

defineProps<{
  activitySummary: UserActivitySummary | null
  activityLoading: boolean
  activityError: string
  selectedActivityRange: ActivityRange
  activityChartLabels: string[]
  activityChartDatasets: ActivityChartDataset[]
  changeActivityRange: (range: ActivityRange) => void | Promise<void>
  applyCustomActivityRange: () => void | Promise<void>
}>()

const customActivityFrom = defineModel<string>('customActivityFrom', {
  required: true
})

const customActivityTo = defineModel<string>('customActivityTo', {
  required: true
})

const activityDatasetVisibility = defineModel<ActivityDatasetVisibility>(
  'activityDatasetVisibility',
  { required: true }
)
</script>

<template>
  <section>
    <h3 id="activity-analytics-title" class="mt-4 mb-3">Activité de connexion</h3>

    <!-- Activity date filters -->
    <div class="mb-4">
      <div class="d-flex flex-wrap gap-2 mb-3">
        <BButton
          size="sm"
          :variant="selectedActivityRange === '7' ? 'primary' : 'outline-secondary'"
          @click="changeActivityRange('7')"
        >
          7 jours
        </BButton>

        <BButton
          size="sm"
          :variant="selectedActivityRange === '30' ? 'primary' : 'outline-secondary'"
          @click="changeActivityRange('30')"
        >
          30 jours
        </BButton>

        <BButton
          size="sm"
          :variant="selectedActivityRange === '90' ? 'primary' : 'outline-secondary'"
          @click="changeActivityRange('90')"
        >
          90 jours
        </BButton>

        <BButton
          size="sm"
          :variant="selectedActivityRange === 'all' ? 'primary' : 'outline-secondary'"
          @click="changeActivityRange('all')"
        >
          Tout l'historique
        </BButton>
      </div>

      <!-- Custom date range -->
      <div class="d-flex flex-wrap align-items-end gap-2">
        <div>
          <label for="activity-from" class="form-label">Du</label>
          <input
            id="activity-from"
            v-model="customActivityFrom"
            type="date"
            class="form-control form-control-sm"
          />
        </div>

        <div>
          <label for="activity-to" class="form-label">Au</label>
          <input
            id="activity-to"
            v-model="customActivityTo"
            type="date"
            class="form-control form-control-sm"
          />
        </div>

        <BButton
          size="sm"
          variant="outline-primary"
          @click="applyCustomActivityRange"
        >
          Appliquer
        </BButton>
      </div>
    </div>

    <!-- Loading and error messages -->
    <p v-if="activityLoading">
      Chargement de l'activité...
    </p>

    <p v-if="activityError" class="text-danger">
      {{ activityError }}
    </p>

    <!-- Activity summary and chart -->
    <template v-if="activitySummary">
      <!-- Activity summary -->
      <BRow class="g-3 mb-4">
        <BCol cols="6" md="6">
          <div class="stat-tile h-100">
            <div class="stat-value">
              {{ activitySummary.total_logins }}
            </div>
            <div class="stat-label">Total connexions</div>
          </div>
        </BCol>

        <BCol cols="6" md="6">
          <div class="stat-tile h-100">
            <div class="stat-value">
              {{ activitySummary.active_days }}
            </div>
            <div class="stat-label">Jours actifs</div>
          </div>
        </BCol>
      </BRow>

      <!-- Activity dataset filters -->
      <div class="d-flex flex-wrap gap-3 mb-3">
        <div class="form-check">
          <input
            id="filter-logins"
            v-model="activityDatasetVisibility.logins"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="filter-logins">
            Connexions
          </label>
        </div>

        <div class="form-check">
          <input
            id="filter-played"
            v-model="activityDatasetVisibility.played"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="filter-played">
            Parties jouées
          </label>
        </div>

        <div class="form-check">
          <input
            id="filter-wins"
            v-model="activityDatasetVisibility.wins"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="filter-wins">
            Victoires
          </label>
        </div>

        <div class="form-check">
          <input
            id="filter-losses"
            v-model="activityDatasetVisibility.losses"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="filter-losses">
            Défaites
          </label>
        </div>

        <div class="form-check">
          <input
            id="filter-draws"
            v-model="activityDatasetVisibility.draws"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="filter-draws">
            Égalités
          </label>
        </div>
      </div>

      <!-- Login activity chart -->
      <AnalyticsChart
        type="bar"
        :labels="activityChartLabels"
        :datasets="activityChartDatasets"
      />
    </template>
  </section>
</template>

<style scoped>

/* Date range buttons */
.d-flex.flex-wrap.gap-2.mb-3 :deep(.btn-primary) {
  background-color: #bd6b35;
  border-color: #b84d06;
  color: #ffffff;
}

.d-flex.flex-wrap.gap-2.mb-3 :deep(.btn-primary:hover) {
  background-color: #e6965c;
  border-color: #b84d06;
}

.d-flex.flex-wrap.gap-2.mb-3 :deep(.btn-outline-secondary) {
  color: #963d03;
  border-color: #bd6b35;
  background-color: #fff4e8;
}

.d-flex.flex-wrap.gap-2.mb-3 :deep(.btn-outline-secondary:hover) {
  background-color: #fbd5b5;
  color: #963d03;
}

/* Custom date inputs */
.form-control {
  border-color: #bd6b35;
  background-color: #fffaf4;
  color: #34302c;
}

.form-control:focus {
  border-color: #e6965c;
  box-shadow: 0 0 0 0.2rem rgba(241, 114, 29, 0.25);
}

/* Apply button */
:deep(.btn-outline-primary) {
  color: #963d03;
  border-color: #bd6b35;
  background-color: #fff4e8;
}

:deep(.btn-outline-primary:hover) {
  color: #ffffff;
  background-color: #bd6b35;
  border-color: #b84d06;
}

/* Activity summary tiles */
.stat-tile {
  background: #fff4e8;
  border: 1px solid #f1721d;
  border-radius: 10px;
  padding: 1rem;
  text-align: center;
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

/* Dataset filters */
.form-check-input {
  border-color: #bd6b35;
  cursor: pointer;
}

.form-check-input:checked {
  background-color: #bd6b35;
  border-color: #b84d06;
}

.form-check-input:focus {
  border-color: #e6965c;
  box-shadow: 0 0 0 0.2rem rgba(241, 114, 29, 0.25);
}

.form-check-label {
  color: #51463e;
  cursor: pointer;
}

</style>
