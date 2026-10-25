<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

import { sendLoginToBack } from '@/services/site/sendLoginToBack'

import { useAuthentificationStore } from '@/stores/site/authentificationState'

// Importe les icones depuis src/assets/site/icons/ 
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

// Etat de chargement en cours(le bouton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// Message d'erreur à afficher si la connexion échoue
const errorMessage = ref('')

// Accès au store Pinia pour gérer l'état d'authentification
const authentificationStore = useAuthentificationStore()

// Fonction pour gérer la soumission du formulaire
async function handleLogin() 
{
  // On réinitialise le message d'erreur avant de tenter la connexion
  errorMessage.value = '' 
  // Re-check de la validité du formulaire avant de soumettre les données
  if (!isFormValid.value)
    return
  // On met l'état de soumission à true pour désactiver le bouton et indiquer un chargement
  submitState.value = true
try 
  {
    // Appel à la fonction sendLoginToBack qui envoie les informations de connexion au backend
    const backendResponse = await sendLoginToBack(userName.value, userPassword.value)
    //si le back refuse, on passe direct dans le catch avec l'erreur renvoyée par le if (!response.ok) de sendLoginToBack()
    
    // si le back a accepté : on enregistre dans le store que l'utilisateur est connecté
    authentificationStore.setLogIn(userName.value)

    console.log('Connexion réussie :', backendResponse)
    // si le back accepte le login, on peut rediriger l'utilisateur vers la page du dashboard
    router.push('/dashboard')
  } 
  catch (receivedError) 
  {
      // console.error = console.log mais en rouge
      // ne contient pas le statut http (donc on garde le double log avec celui du if (!response.ok) de sendLoginToBack())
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
        errorMessage.value = 'Erreur inconnue lors de la connexion.'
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
                  <!-- v-b-tooltip = Directive Bootstrap-Vue-next pour rattacher une info-bulle au composant -->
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
                  <!-- validation dynamique du champ = :class="{ 'is-invalid': userNameTouched && !isUserNameValid }"  -->
                  <!-- : = la class CSS dépend d'une condition dynamique (un objet JavaScript)-->
                  <!-- 'is-invalid' =  classe Bootstrap qui affiche le champ en rouge si erreur-->
                  <!-- condition userNameTouched && !isUserNameValid = champ rouge uniquement si l'utilisateur a quitté le champ ET que le pseudo est invalide -->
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
/* .review-container {
  width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #fff;
}
.review-error {
  color: #b91c1c;
} */
</style>
