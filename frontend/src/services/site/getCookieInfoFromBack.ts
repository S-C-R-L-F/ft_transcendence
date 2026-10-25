// demande à django si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
//imortant si un F5 est fait ou si une adresse est directement tapé dans la barre de recherche du navigateur,
// car le store est réinitialisé et on perd l'information de connexion, donc on doit la récupérer depuis le back

export async function getCookieInfoFromBack()
{
    // credantiels: 'include' inclus le cookie à la requête pour que le back puisse vérifier si la session est valide
    const response = await fetch('https://localhost8443/api/me/', {credentials: 'include'})
    // Si django repond "pas connecté", on renvoie null
    if (!response.ok)
        return null
    // Sinon on renvoie la reponse de django {username: 'machintruc'}
    return await response.json().catch(() => null)
}
