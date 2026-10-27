// demande au back un nouvel acces token via le refresh token 
// - si le refresh token valide, le back renvoie un nouvel acces token et on renvoie true
// - si refresh token expiré, le back renvoie ???? et on renvoie false

import { getCookie } from '@/services/site/getCookie'

export async function sendRefreshTokenToBack()
{
    // 1. On demande au back de poser le cookie CSRF(jeton)
    await fetch('https://localhost:8443/api/csrf/', { credentials: 'include' })
    const response = await fetch('https://localhost:8443/api/token/refresh/',
    {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-CSRFToken': getCookie('csrfToken') ?? ''}
    })
    return response.ok
}