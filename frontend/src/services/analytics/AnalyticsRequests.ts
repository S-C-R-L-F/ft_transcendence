
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

export function getUserStats(userId: number) {
  return sendAuthRequestToBack(
    `/api/users/${userId}/stats/`,
    {
      method: 'GET'
    }
  )
}

export function getUserMatches(userId: number) {
  return sendAuthRequestToBack(
    `/api/users/${userId}/matches/`,
    {
      method: 'GET'
    }
  )
}

export function getLeaderboard() {
  return sendAuthRequestToBack(
    '/api/stats/leaderboard/',
    {
      method: 'GET'
    }
  )
}

export function getUserActivity(from?: string, to?: string) {
  const params = new URLSearchParams()

  if (from) {
    params.set('from', from)
  }

  if (to) {
    params.set('to', to)
  }

  let endpoint = '/api/analytics/activity/'

  if (params.toString()) {
    endpoint += `?${params.toString()}`
  }

  return sendAuthRequestToBack(endpoint, {
    method: 'GET'
  })
}
