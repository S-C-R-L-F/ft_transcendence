// Foncion pour récupérer le message d'erreur du backend et l'afficher à l'utilisateur

// le back renvoie un Objet avec la liste des messages 
// si const data = { email: ["Email déjà utilisé."], username: ["Pseudo déjà utilisé."] }
// Object.keys(data);    // ["email", "username"]
// Object.values(data);  // ["Email invalide"], ["Pseudo déjà utilisé."]]
// Object.entries(data); // [["email", ["Email invalide"]], ["username", ["Pseudo déjà utilisé."]]]
export function extractBackendMessage (data : unknown) : string | null
{
  //si l'objet reçu n'est pas un objet ou est null
  if (typeof data !== 'object' || data === null) 
    return null

  // Certaines réponses d'API placent les erreurs de champs sous une clé `errors`.
  // Le format DRF direct ({ username: [...], email: [...] }) reste supporté.
  const responseData = 'errors' in data && typeof data.errors === 'object' && data.errors !== null
    ? data.errors
    : data

  //on crée un tableau de string pour recuperer les message
  const message: string[] = []
  // on parcours la valeur des message listé
  // pour chaque element du tableau Object.values(data)mis dans la var dataMessage(recrée a chaque tour)
  for (const dataMessage of Object.values(responseData))
  {
    // si c'est un tableau, on parcours chaque message du tableau et on le push dans message
    // DRF : Django REST Framework pour les erreurs de champs(Statut 400)(ex: username, email, password)
    if (Array.isArray(dataMessage))
      message.push(...dataMessage.map(String))    // .map fonction qui prend un tableau et retourne un nouveau tableau avec les éléments convertis en texte
                                                  // String = fonction qui convertit en texte
    // si c'est un texte seul pour les erreurs générales(erreur de de la requête, statut 401 403 404 405 ...)
    //on push le message dans la variable message
    else if (typeof dataMessage === 'string')
      message.push(dataMessage)
  }
  return message.length > 0 ? message.join(' ') : null
}
// 401	non connecté sur une route protégée	{ "detail": "Authentication credentials were not provided." }
// 401	mauvais identifiants au login (SimpleJWT)	{ "detail": "No active account found with the given credentials" }
// 403	connecté, mais interdit d’agir	{ "detail": "You do not have permission to perform this action." }
// 404	objet introuvable	{ "detail": "Not found." }
// 405	mauvaise méthode (un GET sur une route POST)	{ "detail": "Method \"GET\" not allowed." }
// 429	trop de requêtes (si une limite est configurée)	{ "detail": "Request was throttled. Expected available in 30 seconds." }
