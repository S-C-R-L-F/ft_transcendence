import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'

// Fonction qui envoie l'info de déconnexion au back
export async function sendLogOutToBack()
{
  const url = 'https://localhost:8443/api/logout/'
  // On demande au back de (re)poser le cookie CSRF (jeton)
  await fetch('https://localhost:8443/api/csrf/', { credentials: 'include' })
  // On envoie la déconnexion avec les cookies (session) et le jeton CSRF dans l'en-tête
  const response = await fetch(url,
  {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRFToken': getCookie('csrftoken') ?? '' }
  })
  // Pas de donnée à envoyé, donx pas de body, donc pas de Content-Type. La réponse peut être vide : on évite une exception avec catch
  const backendResponse = await response.json().catch(() => null)
  // si le back refuse, on lance une erreur pour le catch de handleLogout
  if (!response.ok)
  {
    console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
    const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
    throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
  }
  return backendResponse
}
