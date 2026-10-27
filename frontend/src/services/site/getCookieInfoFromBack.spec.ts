// Simule fetch pour vérifier ta logique 401 → refresh → nouvelle tentative, sans back
// ce test est inutile, il ne teste pas le back, juste la logique de getCookieInfoFromBack
//A SUPPRIMER avant push

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'
import { sendRefreshToBack } from '@/services/site/sendRefreshToBack'

// on remplace sendRefreshToBack par une fausse fonction qu'on pilote
vi.mock('@/services/site/sendRefreshToBack')

const fetchMock = vi.fn()

// fabrique une fausse réponse du back
function fakeResponse(status: number, body: unknown = null) {
  return new Response(body ? JSON.stringify(body) : null, { status })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.mocked(sendRefreshToBack).mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('getCookieInfoFromBack', () => {
  it('renvoie le pseudo quand me/ répond 200', async () => {
    fetchMock.mockResolvedValueOnce(fakeResponse(200, { username: 'machintruc' }))

    const result = await getCookieInfoFromBack()

    expect(result).toEqual({ username: 'machintruc' })
    expect(sendRefreshToBack).not.toHaveBeenCalled()
  })

  it('renouvelle puis rejoue me/ quand le premier appel répond 401', async () => {
    fetchMock
      .mockResolvedValueOnce(fakeResponse(401))
      .mockResolvedValueOnce(fakeResponse(200, { username: 'machintruc' }))
    vi.mocked(sendRefreshToBack).mockResolvedValue(true)

    const result = await getCookieInfoFromBack()

    expect(result).toEqual({ username: 'machintruc' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('renvoie null quand le refresh échoue', async () => {
    fetchMock.mockResolvedValueOnce(fakeResponse(401))
    vi.mocked(sendRefreshToBack).mockResolvedValue(false)

    const result = await getCookieInfoFromBack()

    expect(result).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('renvoie null sans tenter de refresh pour une autre erreur (500)', async () => {
    fetchMock.mockResolvedValueOnce(fakeResponse(500))

    const result = await getCookieInfoFromBack()

    expect(result).toBeNull()
    expect(sendRefreshToBack).not.toHaveBeenCalled()
  })
})