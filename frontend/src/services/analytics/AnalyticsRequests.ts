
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
