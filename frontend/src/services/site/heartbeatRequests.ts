import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

export async function sendGeneralHeartbeat(): Promise<void>
{
  const response = await sendAuthRequestToBack('/api/heartbeat/', {
    method: 'POST',
  })

  if (!response.ok)
    throw new Error('Impossible d’envoyer le heartbeat')
}