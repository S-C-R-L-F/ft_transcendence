<script setup lang="ts">
import { ref, computed } from 'vue'
// Permet de naviguer par code
import { useRouter } from 'vue-router'
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'
// ?raw = modificateur qui permet de charger le fichier comme du simple texte brut et mets son contenu dans une variable. cela permet de personnaliser l'icône directement via le CSS

// Permet d'utiliser le routeur de Vue pour naviguer entre les pages du site
const router = useRouter()

const userName = ref('')
const userMail = ref('')
const userPassword = ref('')
const userPassword2 = ref('')

// regles de validation des inputs
const USERNAME_REGEX = /^[a-zA-Z0-9]{6,15}$/
const MAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,40}$/

// États pour savoir si l'utilisateur a quitté le champ (blur)
const userNameTouched = ref(false)
const mailTouched = ref(false)
const passwordTouched = ref(false)
const password2Touched = ref(false)

// computed se recalcule automatiquement à chaque modification de userName
const isUserNameValid = computed(() => USERNAME_REGEX.test(userName.value))
const isMailValid = computed(() => MAIL_REGEX.test(userMail.value))
const isPasswordValid = computed(() => PASSWORD_REGEX.test(userPassword.value))
const isPassword2Valid = computed(() => userPassword.value === userPassword2.value)
const isFormValid = computed(() => isUserNameValid.value && isMailValid.value && isPasswordValid.value && isPassword2Valid.value)

// Etat d'affichage du password (masqué par defaut)
const showPassword = ref(false)
const showPassword2 = ref(false)

// Etat de chargement en cours(le boutton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// Message d'erreur à afficher si l'inscription échoue
const errorMessage = ref('')

// Fonction pour gérer la soumission du formulaire
async function handleRegister() 
{
  // On réinitialise le message d'erreur avant de tenter l'inscription
  errorMessage.value = '' 
  // Re-check de la validité du formulaire avant de soumettre les données
  if (!isFormValid.value)
    return
  // On met l'état de soumission à true pour désactiver le bouton et indiquer un chargement
  submitState.value = true
try 
  {
    const url = "https://localhost:8443/register" // (l'URL dépend de l'API) '/api/register'
    const response = await fetch(url, 
    {
      // on precise un envoie au serveur avec POST
      method: 'POST',
      // on precise au serveur que le corps de la requête est en JSON(Content-Type)
      headers: { 'Content-Type': 'application/json' },
      // on fourni les données dans body de la requête, on les convertit en JSON avec JSON.stringify
      body: JSON.stringify(
      {
        userName: userName.value,
        userMail: userMail.value,
        userPassword: userPassword.value,
        userPassword2: userPassword2.value
      })
    })
    // On récupere la reponse du backend, on la convertit en JSON pour l'utiliser pour afficher un message de succès ou autre
    // si n'est pas du JSON valide, donne null à la place d'une exception
    const backendResponse = await response.json().catch(() => null);
    // si le back refuse (pseudo déjà pris, erreur de format ...) on lance une erreur pour la catch
    if (!response.ok) 
    {
      // Renvoie sur la console la reponse du back et le statut HTTP(400, 404, 500 ...) pour debug
      console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
      //ou console.error('DEBUG: Réponse du back :', backendResponse, `Statut : ${ response.status }`)
      // si backendResponse.message est défini, on l'utilise sinon on utilise le message par défaut 'Une erreur est survenue'
      // backendResponse?.message le ?(optional chaining) = lis .message seulement si backendResponse n’est pas null ou undefined
      let userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
      if (response.status === 404)
        userErrorMsg = "Le service d'inscription est indisponible."
      if (response.status === 409)
        userErrorMsg = "Le pseudo ou l'e-mail est déjà utilisé."
      if (response.status === 500)
        userErrorMsg = "Une erreur interne du serveur est survenue."
      if (response.status === 400)
        console.error("DEBUG: Les données envoyées sont invalides.")

      throw new Error(backendResponse?.message ?? userErrorMsg)
    }
    console.log('Inscription réussie :', backendResponse)
    // si le back accepte l'inscription, on peut rediriger l'utilisateur vers la page de loggin
     router.push('/login')
  } 
  catch (receivedError) 
  {
      // console.error = console.log mais en rouge
      //ne contient pas le statut http (donc on garrde le double log avec celui du if (!response.ok))
      console.error('DEBUG: Erreur reçue par le catch:', receivedError)
      // Si fetch n'a pas pu joindre le serveur (réseau, CORS, serveur éteint)
      if (receivedError instanceof TypeError) 
      {
        console.error('DEBUG: TypeError, fetch n\'a pas pu joindre le serveur')
        errorMessage.value = 'Impossible de joindre le serveur. Réessaie plus tard.'
      }
      // Si le back renvoie une erreur avec un message, renvoie l'erreur ou msg par defaut
      // instanceof Error verifie si receivedError est une instance de la classe Error, si oui = l'objet a une propriété message
      else if (receivedError instanceof Error) 
      {
        console.error('DEBUG: Error, le back a renvoyé une erreur avec un message')
        errorMessage.value =  receivedError.message
      }
      else
      {
        console.error('DEBUG: Erreur inconnue. Valeur inattendue de type ni TypeError, ni Error', typeof receivedError)
        errorMessage.value = 'Erreur inconnue lors de l\'inscription.'
      }
  } 
  finally 
  {
    //console.log('Fin de la tentative d\'inscription') dégrise le bouton envoie
    submitState.value = false
  }

}
// creer la condition pour passer chargement à true si les champs sont remplis et valides
</script>

<template>
  <BContainer class="d-flex justify-content-center align-items-center min-vh-100">
    <!-- <BRow class="justify-content-center g-4 mb-4"> -->
    <BRow>
  <!-- @submit.prevent="handleLogin" appel handle -->
      <form class="review-form" @submit.prevent="handleRegister">
        <h2 class="d-flex justify-content-center">Bienvenue sur notre site</h2>
        <h3 class="d-flex justify-content-center">Créez votre compte</h3>
<!-- INPUT USERNAME -->
        <div class="mt-4">
  <!-- Label avec icône d'information des regles-->
          <label for="userName" class="form-label d-flex align-items-center gap-1">
            <span>pseudo</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.'"
                  style="cursor: pointer; ">
            </span>
                  <!-- text-muted = couleur grise/atténuée -->
                  <!-- v-b-tooltip = Directive BootstrapVue pour rattacher une info-bulle au composant -->
                  <!-- .hover = modificateur qui indique déclenchement de l'affichage de la bulle quand la souris survole l'icône -->
                  <!-- cursor: pointer; = Change curseur en main cliquable quand passe sur icone -->
                  <!-- aria-label = Attribut pour synthèses vocales pour les personnes malvoyantes, cet attribut donne un texte explicite à lire à voix haute. -->
          </label>
    <!-- Champ de saisie -->
          <input id="userName" 
                v-model="userName" 
                class="form-control"
                @blur="userNameTouched = true"
                :class="{ 'is-invalid': userNameTouched && !isUserNameValid }" />
                  <!-- v-model="userName" lie l'input à la var const userName -->
                  <!-- class="form-control" = classe CSS de Bootstrap-->
                  <!-- validation dynamique du champ = :class="{ 'is-invalid': userName && !isUserNameValid }"  -->
                  <!-- : = la class CSS dépend d'une condition dynamique (un objet JavaScript)-->
                  <!-- 'is-invalid' =  classe Bootstrap qui affiche le champ en rouge si erreur-->
                  <!-- condition userName.length >= 6 && !isUserNameValid = champ devient rouge uniquement si les deux conditions sont vraies en même temps -->
    <!-- Message d'erreur en cas d'invalidation -->
          <div class="invalid-feedback">Le pseudo ne respecte pas les critères requis.</div>
      </div>
<!-- INPUT MAIL -->
        <div class="mt-4">
          <label for="userMail">e-mail</label>
          <input id="userMail" 
                v-model="userMail"
                class="form-control"
                @blur="mailTouched = true"
                :class="{ 'is-invalid': mailTouched && !isMailValid }" />
          <div class="invalid-feedback">l'e-mail ne respecte pas les critères requis.</div>
        </div>
<!-- INPUT PASSWORD --> 
        <div class="mt-4">
          <label for="userPassword" class="form-label d-flex align-items-center gap-1">
            <span>Mot de passe</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.'"
                  style="cursor: pointer; ">
            </span>
          </label>
          <div class="input-group has-validation">
            <input id="userPassword" v-model="userPassword"
            :type="showPassword ? 'text' : 'password'"
            class="form-control"
            @blur="passwordTouched = true"
            :class="{ 'is-invalid': passwordTouched && !isPasswordValid }" />
            <!-- :type rend l'attribut dynamique -->
            <button type="button"
            class="btn btn-outline-secondary"
            @click="showPassword = !showPassword"
            v-html="showPassword ? eyeSlashIcon : eyeIcon">
            </button>
            <!-- :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" -->
            <!-- input-group : classe Bootstrap qui aligne l’input et le bouton sur la même ligne -->
            <!-- has-validation : classe Bootstrap pour afficher les messages de validation sinon coins non arrondis-->
            <div class="invalid-feedback">Le mot de passe ne respecte pas les critères requis.</div>
          </div>
        </div>
<!-- 2nd INPUT PASSWORD -->
        <div class="mt-4">
          <label for="userPassword2">Confirmer le mot de passe</label>
          <div class="input-group has-validation">
            <input id="userPassword2" v-model="userPassword2" 
            :type="showPassword2 ? 'text' : 'password'"
            class="form-control"
            @blur="password2Touched = true"
            :class="{ 'is-invalid': password2Touched && !isPassword2Valid }" />
            <button type="button"
            class="btn btn-outline-secondary"
            @click="showPassword2 = !showPassword2"
            v-html="showPassword2 ? eyeSlashIcon : eyeIcon">
            </button>
            <div class="invalid-feedback">Les mots de passe ne correspondent pas.</div>
          </div>
        </div>
<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
        <!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
        <div v-if="errorMessage" class="alert alert-danger mt-3">
          {{ errorMessage }}
        </div>
<!-- BOUTON ACCESSIBLE UNIQUEMENT SI LES CHAMPS SONT VALIDES -->
        <BButton class="mt-5" type="submit" variant="primary" :disabled="!isFormValid  || submitState">Envoyer</BButton>
            <!-- :disabled="..." = binding dynamique, Vue évalue la condition isFormValid et met à jour l’attribut disabled -->
      </form>
    </BRow>
  </BContainer>
</template>

<style scoped>
/* Le CSS de ce composant */
.review-form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #ee8c8c;
  box-sizing: border-box;
}
.review-container {
  width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #fff;
}
.review-error {
  color: #b91c1c;
}
</style>

/***********************************************************************
A VERIFIER
si le back renvoie une erreur 500 avec du HTML au lieu de JSON, 
response.json() lancera lui-même une erreur, qui tombera dans le catch
************************************************************************ */
/********************************************
Succés
  200 / 201	Succès / ressource créée
Erreur c^oté client
  400	Requête invalide (données mal formées)
  401 / 403	Non authentifié / interdit
  409	Conflit (pseudo ou e-mail déjà pris)
Erreur côté serveur
  500	Erreur interne du serveur
*********************************************/