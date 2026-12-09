
<script setup lang="ts">
import type { Achievement } from '@/services/analytics/AnalyticsProgression'

defineProps<{
  achievements: Achievement[]
  loading: boolean
}>()
</script>

<template>
  <section>
    <h3 id="succes-title" class="mt-4 mb-3">Succès</h3>

    <p v-if="loading">
      Chargement des succès...
    </p>

    <div v-else-if="achievements.length > 0">
      <BRow class="g-3">
        <BCol
          v-for="achievement in achievements"
          :key="achievement.id"
          cols="12"
          md="6"
        >
          <div
            class="stat-tile h-100"
            :class="{ 'border border-success': achievement.unlocked }"
          >
            <div class="d-flex flex-column align-items-center gap-2 mb-2">
              <strong>{{ achievement.title }}</strong>

              <span
                v-if="achievement.unlocked"
                class="badge bg-success"
              >
                Débloqué
              </span>

              <span
                v-else
                class="badge bg-secondary"
              >
                Verrouillé
              </span>
            </div>

            <p class="mb-2">{{ achievement.description }}</p>

            <div class="progress" style="height: 8px;">
              <div
                class="progress-bar"
                role="progressbar"
                :style="{
                  width: `${(achievement.progress / achievement.target) * 100}%`
                }"
                :aria-valuenow="achievement.progress"
                :aria-valuemin="0"
                :aria-valuemax="achievement.target"
              ></div>
            </div>

            <small class="text-muted">
              {{ achievement.progress }} / {{ achievement.target }}
            </small>
          </div>
        </BCol>
      </BRow>
    </div>
  </section>
</template>

<style scoped>


.stat-tile {
  border-radius: 10px;
  padding: 1rem;
  text-align: center;
  min-width: 0;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

/* Unlocked achievements */
.stat-tile.border-success {
  background: #fff0dc;
  border: 2px solid #bd6b35 !important;
}

.stat-tile.border-success strong {
  color: #963d03;
}

.stat-tile .badge.bg-success {
  background-color: #bd6b35 !important;
  color: #ffffff;
}

/* Locked achievements */
.stat-tile:not(.border-success) {
  background: #f3eee8;
  border: 1px dashed #c4b5a5 !important;
}

.stat-tile:not(.border-success) strong {
  color: #756b62;
}

.stat-tile .badge.bg-secondary {
  background-color: #d8c5b2 !important;
  color: #594332;
}

.stat-tile:not(.border-success) p {
  color: #81776e;
}

/* Progress bars */
.stat-tile .progress {
  background-color: #fbd5b5;
  border-radius: 10px;
  overflow: hidden;
}

.stat-tile .progress-bar {
  background-color: #bd6b35;
}

.stat-tile:not(.border-success) .progress {
  background-color: #ded8d1;
}

.stat-tile:not(.border-success) .progress-bar {
  background-color: #a99a8b;
}

/* Progress text */
.stat-tile small {
  display: block;
  margin-top: 0.4rem;
  color: #796b60;
}

.achievement-title {
  overflow-wrap: anywhere;
}


</style>
