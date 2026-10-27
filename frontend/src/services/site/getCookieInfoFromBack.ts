// demande à django si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
//imortant si un F5 est fait ou si une adresse est directement tapé dans la barre de recherche du navigateur,
// car le store est réinitialisé et on perd l'information de connexion, donc on doit la récupérer depuis le back

import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'

export async function getCookieInfoFromBack()
{
    const url = 'https://localhost:8443/api/me/'
    // credentials: 'include' inclus le cookie à la requête pour que le back puisse vérifier si la session est valide
    // On checke le cookie avec le back
    let response = await fetch(url, {credentials: 'include'})
    
    //si 401: l'acces token est expiré(ou absent), le back renvoie 401 Unauthorized
    if (response.status === 401)
    {
        console.error('statut 401 acces token expiré, on demande un refresh token :', response.status)
        // On demande un refresh token pour renvoyer un nouveau acces token(si refresh toujours valable/ existant)
        const isRefreshTokenValid = await sendRefreshTokenToBack()
        // Si refresh impossible (expiré, absent...)
        if (!isRefreshTokenValid)
            return null
        // Si le refresh token est valide, on recommence la requête d'acces token
        response = await fetch(url, {credentials: 'include'})
    }
    // si response reste null (erreur: user non connecté, refresh token expiré...)
    if (!response.ok)
    {
        return null
    }
    
    // Sinon on renvoie la reponse de django {username: 'machintruc'}
    return await response.json().catch(() => null)
}
