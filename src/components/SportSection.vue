<script setup>
import { computed } from 'vue'
import { useScoreboard } from '../composables/useScoreboard.js'
import GameCard from './GameCard.vue'

const props = defineProps({
  sport: { type: Object, required: true },
})

const { games, loading, error, lastUpdated } = useScoreboard(props.sport)

const liveGames = computed(() => games.value.filter((g) => g.status?.type?.state === 'in'))
const upcomingGames = computed(() => games.value.filter((g) => g.status?.type?.state === 'pre'))
const finalGames = computed(() => games.value.filter((g) => g.status?.type?.state === 'post'))

const updatedTime = computed(() =>
  lastUpdated.value
    ? lastUpdated.value.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      })
    : null
)
</script>

<template>
  <section class="sport-section" :style="{ '--sport-color': sport.color }">
    <!-- Section header -->
    <div class="sport-header">
      <div class="sport-title">
        <span class="sport-emoji">{{ sport.emoji }}</span>
        <h2>{{ sport.name }}</h2>
        <span v-if="!loading && liveGames.length" class="live-chip">
          <span class="pulse-dot" />
          {{ liveGames.length }} live
        </span>
      </div>
      <span v-if="updatedTime" class="sport-updated">Updated {{ updatedTime }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="state-row">
      <div class="spinner" />
      <span>Loading…</span>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="state-row state-row--error">
      ⚠️ {{ error }}
    </div>

    <!-- No games -->
    <div v-else-if="!games.length" class="state-row">
      No {{ sport.name }} games scheduled today.
    </div>

    <!-- Games -->
    <div v-else class="sport-games">
      <div v-if="liveGames.length" class="subsection">
        <h3 class="subsection-title">
          <span class="pulse-dot pulse-dot--sm" />
          In Progress
          <span class="badge-count">{{ liveGames.length }}</span>
        </h3>
        <div class="games-grid">
          <GameCard
            v-for="g in liveGames"
            :key="g.id"
            :game="g"
            :sport-key="sport.key"
          />
        </div>
      </div>

      <div v-if="upcomingGames.length" class="subsection">
        <h3 class="subsection-title">
          Upcoming
          <span class="badge-count">{{ upcomingGames.length }}</span>
        </h3>
        <div class="games-grid">
          <GameCard
            v-for="g in upcomingGames"
            :key="g.id"
            :game="g"
            :sport-key="sport.key"
          />
        </div>
      </div>

      <div v-if="finalGames.length" class="subsection">
        <h3 class="subsection-title">
          Final
          <span class="badge-count">{{ finalGames.length }}</span>
        </h3>
        <div class="games-grid">
          <GameCard
            v-for="g in finalGames"
            :key="g.id"
            :game="g"
            :sport-key="sport.key"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sport-section {
  border: 1px solid var(--border);
  border-top: 3px solid var(--sport-color, var(--red));
  border-radius: 16px;
  overflow: hidden;
  background: var(--bg-card);
}

/* Header */
.sport-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 1.25rem;
  background: var(--bg-header);
  border-bottom: 1px solid var(--border);
  gap: 1rem;
  flex-wrap: wrap;
}

.sport-title {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.sport-emoji {
  font-size: 1.15rem;
  line-height: 1;
}

.sport-title h2 {
  font-size: 1rem;
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.01em;
}

.live-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.68rem;
  font-weight: 700;
  color: #ff3a55;
  background: rgba(200, 16, 46, 0.12);
  border: 1px solid rgba(200, 16, 46, 0.3);
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
}

.sport-updated {
  font-size: 0.7rem;
  color: var(--text-dim);
  white-space: nowrap;
}

/* States */
.state-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 2rem 1.25rem;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.state-row--error {
  color: #e05070;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.08);
  border-top-color: var(--sport-color, var(--red));
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Games */
.sport-games {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.subsection-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border);
}

.badge-count {
  margin-left: auto;
  background: var(--border);
  color: var(--text-muted);
  font-size: 0.62rem;
  padding: 0.1rem 0.42rem;
  border-radius: 999px;
}

.games-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 1rem;
}

/* Pulse dot */
.pulse-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  background: var(--red);
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
  flex-shrink: 0;
}

.pulse-dot--sm {
  width: 5px;
  height: 5px;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
