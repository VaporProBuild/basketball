<script setup>
import { computed } from 'vue'

const props = defineProps({
  game: {
    type: Object,
    required: true,
  },
  sportKey: {
    type: String,
    default: 'nba',
  },
})

// ── Helpers ─────────────────────────────────────────────────────────────────
const competition = computed(() => props.game.competitions?.[0] ?? {})

const homeTeam = computed(() =>
  competition.value.competitors?.find((c) => c.homeAway === 'home') ?? null
)
const awayTeam = computed(() =>
  competition.value.competitors?.find((c) => c.homeAway === 'away') ?? null
)

// ── Status ───────────────────────────────────────────────────────────────────
const statusType = computed(() => competition.value.status?.type ?? props.game.status?.type ?? {})
const isLive = computed(() => statusType.value.state === 'in')
const isFinal = computed(() => statusType.value.state === 'post')
const isScheduled = computed(() => statusType.value.state === 'pre')

const statusDisplay = computed(() => {
  if (isScheduled.value) {
    try {
      return new Date(props.game.date).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      })
    } catch {
      return statusType.value.detail ?? ''
    }
  }
  return statusType.value.shortDetail ?? statusType.value.detail ?? ''
})

// ── Scores ───────────────────────────────────────────────────────────────────
const homeScore = computed(() => homeTeam.value?.score ?? '-')
const awayScore = computed(() => awayTeam.value?.score ?? '-')
const homeScoreNum = computed(() => parseInt(homeScore.value) || 0)
const awayScoreNum = computed(() => parseInt(awayScore.value) || 0)

const homeLeading = computed(
  () => (isLive.value || isFinal.value) && homeScoreNum.value > awayScoreNum.value
)
const awayLeading = computed(
  () => (isLive.value || isFinal.value) && awayScoreNum.value > homeScoreNum.value
)

// ── Records ──────────────────────────────────────────────────────────────────
function getRecord(competitor) {
  return competitor?.records?.find((r) => r.type === 'total')?.summary ?? ''
}

const homeRecord = computed(() => getRecord(homeTeam.value))
const awayRecord = computed(() => getRecord(awayTeam.value))

// ── Broadcast ────────────────────────────────────────────────────────────────
const broadcast = computed(
  () => competition.value.broadcasts?.[0]?.names?.[0] ?? ''
)

// ── Linescores (per-quarter) ──────────────────────────────────────────────────
const quarterLabels = computed(() => {
  const maxPeriods = Math.max(
    homeTeam.value?.linescores?.length ?? 0,
    awayTeam.value?.linescores?.length ?? 0
  )
  return Array.from({ length: maxPeriods }, (_, i) => {
    if (props.sportKey === 'mlb') return `${i + 1}`
    if (props.sportKey === 'nhl') {
      if (i < 3) return `P${i + 1}`
      if (i === 3) return 'OT'
      return 'SO'
    }
    // nba / nfl
    if (i < 4) return `Q${i + 1}`
    return i === 4 ? 'OT' : `OT${i - 3}`
  })
})

const showLinescores = computed(
  () => (isLive.value || isFinal.value) && quarterLabels.value.length > 0
)

function getQuarterScores(competitor) {
  return competitor?.linescores?.map((ls) => ls.value ?? '-') ?? []
}

// ── Logo fallback ─────────────────────────────────────────────────────────────
function onLogoError(e) {
  e.target.style.display = 'none'
}
</script>

<template>
  <div class="card" :class="{ 'card--live': isLive, 'card--final': isFinal }">
    <!-- Status bar -->
    <div class="card-status">
      <div class="status-left">
        <span v-if="isLive" class="badge badge--live">
          <span class="pulse-dot" />
          LIVE
        </span>
        <span v-else-if="isFinal" class="badge badge--final">FINAL</span>
        <span v-else class="badge badge--pre">UPCOMING</span>
      </div>
      <span class="status-detail">{{ statusDisplay }}</span>
    </div>

    <!-- Teams -->
    <div class="card-teams">
      <!-- Away -->
      <div
        class="team-row"
        :class="{
          'team-row--leading': awayLeading,
          'team-row--trailing': isFinal && homeLeading,
        }"
      >
        <div class="team-left">
          <div class="logo-wrap">
            <img
              v-if="awayTeam?.team?.logo"
              :src="awayTeam.team.logo"
              :alt="awayTeam?.team?.abbreviation"
              class="team-logo"
              loading="lazy"
              @error="onLogoError"
            />
            <span v-else class="logo-fallback">{{ awayTeam?.team?.abbreviation }}</span>
          </div>
          <div class="team-text">
            <span class="team-name">{{ awayTeam?.team?.displayName }}</span>
            <span class="team-record">{{ awayRecord }}</span>
          </div>
        </div>
        <span class="score" :class="{ 'score--leading': awayLeading }">
          {{ awayScore }}
        </span>
      </div>

      <!-- Divider -->
      <div class="team-divider" />

      <!-- Home -->
      <div
        class="team-row"
        :class="{
          'team-row--leading': homeLeading,
          'team-row--trailing': isFinal && awayLeading,
        }"
      >
        <div class="team-left">
          <div class="logo-wrap">
            <img
              v-if="homeTeam?.team?.logo"
              :src="homeTeam.team.logo"
              :alt="homeTeam?.team?.abbreviation"
              class="team-logo"
              loading="lazy"
              @error="onLogoError"
            />
            <span v-else class="logo-fallback">{{ homeTeam?.team?.abbreviation }}</span>
          </div>
          <div class="team-text">
            <span class="team-name">{{ homeTeam?.team?.displayName }}</span>
            <span class="team-record">{{ homeRecord }}</span>
          </div>
        </div>
        <span class="score" :class="{ 'score--leading': homeLeading }">
          {{ homeScore }}
        </span>
      </div>
    </div>

    <!-- Quarter breakdown -->
    <div v-if="showLinescores" class="linescores">
      <table class="ls-table">
        <thead>
          <tr>
            <th class="ls-team-col" />
            <th v-for="label in quarterLabels" :key="label" class="ls-cell">
              {{ label }}
            </th>
            <th class="ls-cell ls-total">{{ sportKey === 'mlb' ? 'R' : 'T' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="ls-team-col">{{ awayTeam?.team?.abbreviation }}</td>
            <td
              v-for="(val, i) in getQuarterScores(awayTeam)"
              :key="i"
              class="ls-cell"
            >
              {{ val }}
            </td>
            <td class="ls-cell ls-total">{{ awayScore }}</td>
          </tr>
          <tr>
            <td class="ls-team-col">{{ homeTeam?.team?.abbreviation }}</td>
            <td
              v-for="(val, i) in getQuarterScores(homeTeam)"
              :key="i"
              class="ls-cell"
            >
              {{ val }}
            </td>
            <td class="ls-cell ls-total">{{ homeScore }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div v-if="broadcast || isScheduled" class="card-footer">
      <span v-if="broadcast" class="broadcast">📺 {{ broadcast }}</span>
      <span v-if="isScheduled" class="home-indicator">Home: {{ homeTeam?.team?.abbreviation }}</span>
    </div>
  </div>
</template>

<style scoped>
/* ── Card shell ──────────────────────────────────────────── */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
}

.card--live {
  border-color: color-mix(in srgb, var(--sport-color, #c8102e) 55%, transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--sport-color, #c8102e) 15%, transparent), 0 4px 16px rgba(0, 0, 0, 0.3);
}

/* ── Status bar ──────────────────────────────────────────── */
.card-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 1rem;
  background: var(--bg-header);
  border-bottom: 1px solid var(--border);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  padding: 0.2rem 0.55rem;
  border-radius: 5px;
}

.badge--live {
  background: color-mix(in srgb, var(--sport-color, #c8102e) 18%, transparent);
  color: color-mix(in srgb, var(--sport-color, #c8102e) 100%, white 20%);
  border: 1px solid color-mix(in srgb, var(--sport-color, #c8102e) 40%, transparent);
}

.badge--final {
  background: rgba(80, 90, 120, 0.18);
  color: #7888aa;
  border: 1px solid rgba(80, 90, 120, 0.25);
}

.badge--pre {
  background: rgba(30, 120, 220, 0.12);
  color: #5590e8;
  border: 1px solid rgba(30, 120, 220, 0.22);
}

.pulse-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  background: var(--sport-color, #c8102e);
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
  flex-shrink: 0;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.status-detail {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
}

.card--live .status-detail {
  color: var(--gold);
}

/* inherit sport color from SportSection parent */
.card {
  --sport-color: var(--sport-color, #c8102e);
}

/* ── Team rows ───────────────────────────────────────────── */
.card-teams {
  padding: 0.25rem 0;
}

.team-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.7rem 1rem;
  transition: background 0.1s;
}

.team-row--trailing {
  opacity: 0.45;
}

.team-left {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex: 1;
  min-width: 0;
}

.logo-wrap {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.team-logo {
  width: 38px;
  height: 38px;
  object-fit: contain;
}

.logo-fallback {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--text-muted);
  text-align: center;
  letter-spacing: 0.04em;
}

.team-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.team-name {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.25;
}

.team-row--leading .team-name {
  color: #fff;
}

.team-record {
  font-size: 0.68rem;
  color: var(--text-dim);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.score {
  font-size: 1.85rem;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  color: #aabbd8;
  min-width: 3rem;
  text-align: right;
  flex-shrink: 0;
  line-height: 1;
}

.score--leading {
  color: #ffffff;
}

.team-divider {
  height: 1px;
  background: var(--border);
  margin: 0 1rem;
}

/* ── Linescores ──────────────────────────────────────────── */
.linescores {
  padding: 0 1rem 0.75rem;
  overflow-x: auto;
}

.ls-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
}

.ls-table th,
.ls-table td {
  text-align: center;
  padding: 0.25rem 0.4rem;
  color: var(--text-muted);
}

.ls-table thead th {
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-dim);
  font-size: 0.65rem;
  border-bottom: 1px solid var(--border);
}

.ls-team-col {
  text-align: left !important;
  font-weight: 800;
  color: var(--text-muted) !important;
  white-space: nowrap;
  padding-right: 0.75rem !important;
  width: 2.5rem;
}

.ls-total {
  font-weight: 800;
  color: var(--text) !important;
  border-left: 1px solid var(--border);
}

/* ── Footer ──────────────────────────────────────────────── */
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 1rem;
  border-top: 1px solid var(--border);
  background: var(--bg-header);
}

.broadcast {
  font-size: 0.72rem;
  color: var(--text-dim);
}

.home-indicator {
  font-size: 0.72rem;
  color: var(--text-dim);
  margin-left: auto;
}
</style>
