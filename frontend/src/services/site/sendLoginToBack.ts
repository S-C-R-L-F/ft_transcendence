import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'


// Fonction qui envoie les identifiants au back, récupére et renvoie sa réponse (ou lance une erreur)
export async function sendLoginToBack(userName: string, userPassword: string) 
{
    const url = 'https://localhost:8443/api/login/'
    // 1. On demande au back de poser le cookie CSRF(jeton)
    await fetch('https://localhost:8443/api/csrf/', { credentials: 'include' })
    // 2. On envoie la connexion avec le jeton dans un en-tête
    const response = await fetch(url, 
    {
      // on precise un envoi au serveur avec POST
      method: 'POST',
      // on précise que les cookies doivent être inclus dans la requête
      credentials: 'include',
      // on precise au serveur que le corps de la requête est en JSON(Content-Type)
      // et que le cookie CSRF doit être envoyé dans l'en-tête X-CSRFToken
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') ?? '' },
      // on fournit les données dans body de la requête, on les convertit en JSON avec JSON.stringify
      body: JSON.stringify({ username: userName,  password: userPassword })
    })
    // On récupere la reponse du backend, on la convertit en JSON pour l'utiliser pour afficher un message de succès ou autre
    // si n'est pas du JSON valide, donne null à la place d'une exception
    const backendResponse = await response.json().catch(() => null)
    // si le back refuse (identifiants incorrects, erreur de format ...) on lance une erreur pour le catch de LoginView.vue
    if (!response.ok) 
    {
      // Renvoie sur la console la reponse du back et le statut HTTP(400, 404, 500 ...) pour debug
      console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
      //ou console.error('DEBUG: Réponse du back :', backendResponse, `Statut : ${ response.status }`)
      // si extractBackendMessage(backendResponse) est défini, on l'utilise sinon on utilise le message par défaut 'Une erreur est survenue...'
      const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
      throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
    }
    //renvoie la reponse du back pour l'utiliser dans le composant LoginView.vue
    return backendResponse
} 
