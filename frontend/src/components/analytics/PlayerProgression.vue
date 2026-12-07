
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
  background: #f8f9fb;
  border-radius: 10px;
  padding: 1rem;
  text-align: center;
}

.stat-value {
  font-size: 1.6rem;
  font-weight: 600;
  color: var(--accent);
}

.stat-label {
  font-size: 0.85rem;
  color: var(--text-muted);
}
</style>
