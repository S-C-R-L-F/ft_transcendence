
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
  background: #f8f9fb;
  border-radius: 10px;
  padding: 1rem;
  text-align: center;
  min-width: 0;
}

.achievement-title {
  overflow-wrap: anywhere;
}
</style>
