<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { SPORTS } from './config/sports.js'
import SportSection from './components/SportSection.vue'

const REFRESH_INTERVAL = 5

const activeSports = ref(new Set(SPORTS.map((s) => s.key)))

function toggleSport(key) {
  const next = new Set(activeSports.value)
  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }
  activeSports.value = next
}

const visibleSports = computed(() => SPORTS.filter((s) => activeSports.value.has(s.key)))

const gameDate = computed(() =>
  new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
)

// ── Global refresh countdown ──────────────────────────────
const countdown = ref(REFRESH_INTERVAL)
const isUpdating = ref(false)

// We track the epoch-ms of the next scheduled refresh so the countdown
// stays perfectly in sync with the actual fetch intervals.
let nextRefreshAt = Date.now() + REFRESH_INTERVAL * 1000
let countdownTick = null

function tickCountdown() {
  const remaining = Math.ceil((nextRefreshAt - Date.now()) / 1000)
  if (remaining <= 0) {
    isUpdating.value = true
    countdown.value = 0
    nextRefreshAt = Date.now() + REFRESH_INTERVAL * 1000
    // Brief flash of "Updating…" then reset
    setTimeout(() => { isUpdating.value = false }, 600)
  } else {
    isUpdating.value = false
    countdown.value = remaining
  }
}

onMounted(() => {
  tickCountdown()
  countdownTick = setInterval(tickCountdown, 250)
})

onUnmounted(() => clearInterval(countdownTick))

// Expose REFRESH_INTERVAL to SportSection children via provide
import { provide } from 'vue'
provide('refreshInterval', REFRESH_INTERVAL)
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <div class="brand-row">
          <div class="brand">
            <span class="brand-badge">
              <span class="pulse-dot" />
              LIVE
            </span>
            <h1>Sports Scoreboard</h1>
          </div>
          <div class="header-right">
            <span class="meta-date">{{ gameDate }}</span>
            <div class="refresh-timer" :class="{ 'refresh-timer--updating': isUpdating }">
              <svg class="timer-ring" viewBox="0 0 36 36" aria-hidden="true">
                <circle class="timer-ring__bg" cx="18" cy="18" r="15" />
                <circle
                  class="timer-ring__arc"
                  cx="18" cy="18" r="15"
                  :style="{
                    strokeDashoffset: isUpdating
                      ? 0
                      : (1 - countdown / REFRESH_INTERVAL) * 94.25
                  }"
                />
              </svg>
              <div class="timer-text">
                <span v-if="isUpdating" class="timer-label timer-label--updating">↻</span>
                <template v-else>
                  <span class="timer-seconds">{{ countdown }}</span>
                  <span class="timer-label">sec</span>
                </template>
              </div>
            </div>
          </div>
        </div>

        <div class="sport-filters" role="group" aria-label="Sport filters">
          <button
            v-for="sport in SPORTS"
            :key="sport.key"
            class="sport-pill"
            :class="{ 'sport-pill--active': activeSports.has(sport.key) }"
            :style="activeSports.has(sport.key) ? { '--pill-color': sport.color } : {}"
            :aria-pressed="activeSports.has(sport.key)"
            @click="toggleSport(sport.key)"
          >
            <span>{{ sport.emoji }}</span>
            <span>{{ sport.name }}</span>
          </button>
        </div>
      </div>
    </header>

    <main class="main">
      <div v-if="!visibleSports.length" class="no-selection">
        <p>👆 Select a sport above to see today's games.</p>
      </div>

      <div v-else class="sections">
        <SportSection
          v-for="sport in visibleSports"
          :key="sport.key"
          :sport="sport"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* ── Header ──────────────────────────────────────────────── */
.header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: linear-gradient(135deg, #0c0e1e 0%, #10152a 60%, #0a0c1c 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 4px 32px rgba(0, 0, 0, 0.6);
}

.header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0.9rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: rgba(200, 16, 46, 0.16);
  color: #ff3a55;
  border: 1px solid rgba(200, 16, 46, 0.35);
  font-size: 0.63rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  padding: 0.22rem 0.6rem;
  border-radius: 5px;
}

.pulse-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  background: #ff3a55;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
  flex-shrink: 0;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

h1 {
  font-size: 1.3rem;
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.02em;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.meta-date {
  font-size: 0.82rem;
  color: var(--text-muted);
}

/* ── Refresh countdown ───────────────────────────────────── */
.refresh-timer {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
}

.timer-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.timer-ring__bg {
  fill: none;
  stroke: rgba(255, 255, 255, 0.07);
  stroke-width: 3;
}

.timer-ring__arc {
  fill: none;
  stroke: #ff3a55;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 94.25;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.22s linear;
}

.refresh-timer--updating .timer-ring__arc {
  stroke: #4caf88;
  transition: none;
}

.timer-text {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
  gap: 1px;
}

.timer-seconds {
  font-size: 1rem;
  font-weight: 900;
  color: #fff;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.timer-label {
  font-size: 0.5rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.timer-label--updating {
  font-size: 1rem;
  color: #4caf88;
  font-size: 1.1rem;
  animation: spin-once 0.5s ease;
}

@keyframes spin-once {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* ── Sport filter pills ──────────────────────────────────── */
.sport-filters {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.sport-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.38rem 0.9rem;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s ease;
  letter-spacing: 0.01em;
  user-select: none;
}

.sport-pill:hover {
  border-color: rgba(255, 255, 255, 0.18);
  color: var(--text);
  background: rgba(255, 255, 255, 0.04);
}

.sport-pill--active {
  background: color-mix(in srgb, var(--pill-color, #c8102e) 18%, transparent);
  border-color: color-mix(in srgb, var(--pill-color, #c8102e) 55%, transparent);
  color: #fff;
}

.sport-pill--active:hover {
  background: color-mix(in srgb, var(--pill-color, #c8102e) 26%, transparent);
}

/* ── Main ────────────────────────────────────────────────── */
.main {
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  padding: 2rem 1.5rem;
}

.no-selection {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 40vh;
  color: var(--text-muted);
  font-size: 0.95rem;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}
</style>
