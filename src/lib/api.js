import axios from 'axios'

export const API_ENABLED = Boolean(import.meta.env.VITE_API_URL)

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
})

function adminConfig(adminKey) {
  if (!adminKey.trim()) {
    throw new Error('Enter your admin access key before saving backend changes.')
  }
  return { headers: { 'x-admin-key': adminKey } }
}

export async function fetchMatches() {
  const { data } = await api.get('/matches')
  return data
}

export async function fetchTeams() {
  const { data } = await api.get('/teams')
  return data.map((team) => ({ ...team, id: team.id || team._id }))
}

export async function fetchPlayers() {
  const { data } = await api.get('/players')
  return data.map((player) => ({ ...player, id: player.id || player._id }))
}

export async function createMatch(match, adminKey) {
  try {
    const { data } = await api.post('/matches', match, adminConfig(adminKey))
    return data
  } catch (error) {
    throw new Error(
      error.response?.data?.message || `Could not add match: ${error.message}`,
    )
  }
}

export async function updateMatch(id, patch, adminKey) {
  try {
    const { data } = await api.patch(
      `/matches/${encodeURIComponent(id)}`,
      patch,
      adminConfig(adminKey),
    )
    return data
  } catch (error) {
    throw new Error(
      error.response?.data?.message || `Could not update match: ${error.message}`,
    )
  }
}
