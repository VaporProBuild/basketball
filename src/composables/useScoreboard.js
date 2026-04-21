import { ref, onMounted, onUnmounted, inject } from 'vue'

export function useScoreboard(sport) {
  const games = ref([])
  const loading = ref(true)
  const error = ref(null)
  const lastUpdated = ref(null)

  const refreshInterval = inject('refreshInterval', 5)

  async function fetchGames() {
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${sport.sport}/${sport.league}/scoreboard`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      games.value = data.events ?? []
      lastUpdated.value = new Date()
      error.value = null
    } catch {
      error.value = 'Unable to load scores. Will retry shortly.'
    } finally {
      loading.value = false
    }
  }

  let intervalId = null

  onMounted(() => {
    fetchGames()
    intervalId = setInterval(fetchGames, refreshInterval * 1000)
  })

  onUnmounted(() => clearInterval(intervalId))

  return { games, loading, error, lastUpdated }
}
