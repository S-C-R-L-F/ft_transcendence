// sendAuthRequestToBack.ts se trouve dans src/services/site/sendAuthRequestToBack.ts


// EXEMPLE 1: Un GET (pas de body, pas de CSRF)

import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

export async function getProfileFromBack()
{
    const response = await sendAuthRequestToBack('https://localhost:8443/api/profile/')
    return response
}

// EXEMPLE 2: Un POST (body + X-CSRFToken)

// envoyer un mouvement au back pour le jeu , avec le token CSRF dans l'en-tête X-CSRFToken
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

import { getCookie } from '@/services/site/getCookie'
import { composablesWithExternalPath } from 'bootstrap-vue-next'

export async function sendMoveToBack(position: number)
{
    const response = await sendAuthRequestToBack('https://localhost:8443/api/tictactoe/move/',
    {
        method: 'POST',
        headers:
        {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken') ?? ''
        },
        body: JSON.stringify({ position })
    })
    return response
}

// ensuite dans vos composant, vous appellez getProfileFromBack() ou sendMoveToBack(...) et le wrapper gère l’expiration en coulisse