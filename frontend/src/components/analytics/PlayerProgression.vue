
<script setup lang="ts">
import type { PlayerProgression as PlayerProgressionType } from '@/services/analytics/AnalyticsProgression'

defineProps<{
  progression: PlayerProgressionType | null
  loading: boolean
}>()
</script>

<template>
  <section>
    <h3 class="mt-4 mb-3">Progression</h3>

    <p v-if="loading" class="mb-3">
      Chargement de la progression...
    </p>

    <div v-else-if="progression" class="stat-tile mb-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
          <div class="stat-label">Niveau {{ progression.level }}</div>
          <div class="stat-value">{{ progression.levelName }}</div>
        </div>

        <div class="text-end">
          <div class="stat-value">{{ progression.xp }}</div>
          <div class="stat-label">XP</div>
        </div>
      </div>

      <div class="progress" style="height: 12px;">
        <div
          class="progress-bar"
          role="progressbar"
          :style="{ width: `${progression.progressPercent}%` }"
          :aria-valuenow="progression.progressPercent"
          aria-valuemin="0"
          aria-valuemax="100"
        ></div>
      </div>

      <p v-if="progression.isMaxLevel" class="mt-2 mb-0">
        Niveau maximum atteint !
      </p>

      <p v-else class="mt-2 mb-0 text-muted">
        {{ progression.xp }} / {{ progression.nextLevelXp }} XP
        pour atteindre le niveau suivant
      </p>
    </div>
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

/* XP progress bar */
.stat-tile .progress {
  background-color: #fbd5b5;
  border-radius: 10px;
  overflow: hidden;
}

.stat-tile .progress-bar {
  background-color: #bd6b35;
}

/* Progress messages */
.stat-tile p {
  color: #796b60;
}

.stat-tile p.text-muted {
  color: #796b60 !important;
}

</style>
