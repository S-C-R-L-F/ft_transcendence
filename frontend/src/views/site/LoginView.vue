<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'

const router = useRouter()

const userName = ref('')
const userPassword = ref('')

// regles de validation des inputs
const USERNAME_REGEX = /^[a-zA-Z0-9]{6,15}$/
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,40}$/

// États pour savoir si l'utilisateur a quitté le champ (blur)
const userNameTouched = ref(false)
const passwordTouched = ref(false)

// computed se recalcule automatiquement à chaque modification de userName
const isUserNameValid = computed(() => USERNAME_REGEX.test(userName.value))
const isPasswordValid = computed(() => PASSWORD_REGEX.test(userPassword.value))
const isFormValid = computed(() => isUserNameValid.value && isPasswordValid.value)

// Etat d'affichage du password (masqué par defaut)
const showPassword = ref(false)

// Etat de chargement en cours(le boutton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// Message d'erreur à afficher si l'inscription échoue
const errorMessage = ref('')

// Fonction pour gérer la soumission du formulaire
async function handleLogin() 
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
    const url = 'https://localhost:8443/api/login/' // (l'URL dépend de l'API) '/api/register'
    // 1. On demande au back de poser le cookie CSRF
    await fetch('https://localhost:8443/api/csrf/', { credentials: 'include' })
    // 2. On envoie la connexion avec le jeton dans un en-tête
    const response = await fetch(url, 
    {
      // on precise un envoie au serveur avec POST
      method: 'POST',
      // on précise que les cookies doivent être inclus dans la requête
      credentials: 'include',
      // on precise au serveur que le corps de la requête est en JSON(Content-Type)
      // et que le cookie CSRF doit être envoyé dans l'en-tête X-CSRFToken
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') ?? '' },
      // on fourni les données dans body de la requête, on les convertit en JSON avec JSON.stringify
      body: JSON.stringify(
      {
        username: userName.value,
        password: userPassword.value,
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
      // si extractBackendMessage(backendResponse) est défini, on l'utilise sinon on utilise le message par défaut 'Une erreur est survenue'
      const  userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
      throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
    }
    console.log('Login réussie :', backendResponse)
    // si le back accepte le login, on peut rediriger l'utilisateur vers la page du dashboard
     router.push('/dashboard')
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
    console.log('Fin de la tentative de login') //dégrise le bouton envoie
    submitState.value = false
  }

}
</script>

<template>
  <BContainer class="d-flex justify-content-center align-items-center min-vh-100">
    <!-- <BRow class="justify-content-center g-4 mb-4"> -->
    <BRow>
  <!-- @submit.prevent="handleLogin" appel handle -->
      <form class="review-form" @submit.prevent="handleLogin">
        <h2 class="d-flex justify-content-center">Heureux de te revoir</h2>
        <h3 class="d-flex justify-content-center">Connecte-toi à ton compte</h3>
<!-- INPUT USERNAME -->
        <div class="mt-4">
  <!-- Label avec icône d'information des regles-->
          <label for="userName" class="form-label d-flex align-items-center gap-1">
            <span>pseudo</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Un petit rappel: des chiffres, des lettres(majuscules/minuscules), un minimum 6 caractères, et un maximum 15 caractères.'"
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

<!-- INPUT PASSWORD --> 
        <div class="mt-4">
          <label for="userPassword" class="form-label d-flex align-items-center gap-1">
            <span>Mot de passe</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Un petit rappel: au minimum 8 caractéres, avec une lettre majuscule, une minuscule, un chiffre, un caractère spécial, et au maximum 40 caractères.'"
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
